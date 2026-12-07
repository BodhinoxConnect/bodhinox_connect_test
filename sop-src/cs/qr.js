/* A small QR code encoder for the MFA enrolment screen (byte mode, error correction level M,
 * versions 1-40), so the otpauth:// URL never leaves the page: the CSP allows no third-party
 * scripts and the key must not go to an image service. Follows ISO/IEC 18004 (the same steps as
 * Project Nayuki's reference encoder). Defines one global, CSQR: CSQR.matrix(text) -> boolean[][],
 * CSQR.svg(text, label) -> an SVG string. */
var CSQR = (function () {
  'use strict';
  // Level M: error-correction codewords per block, and number of blocks, by version (index 0 unused).
  var ECC_PER_BLOCK = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  var NUM_BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  var FORMAT_ECL_M = 0;

  function rawModules(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) { var na = Math.floor(ver / 7) + 2; r -= (25 * na - 10) * na - 55; if (ver >= 7) r -= 36; }
    return r;
  }
  function dataCodewords(ver) { return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver]; }

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
    return z & 0xff;
  }
  function rsDivisor(degree) {
    var res = []; for (var i = 0; i < degree - 1; i++) res.push(0); res.push(1);
    var root = 1;
    for (var k = 0; k < degree; k++) {
      for (var j = 0; j < res.length; j++) { res[j] = gfMul(res[j], root); if (j + 1 < res.length) res[j] ^= res[j + 1]; }
      root = gfMul(root, 0x02);
    }
    return res;
  }
  function rsRemainder(data, div) {
    var res = div.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ res.shift(); res.push(0);
      div.forEach(function (c, i) { res[i] ^= gfMul(c, f); });
    });
    return res;
  }
  function utf8(text) {
    return Array.prototype.slice.call(new TextEncoder().encode(String(text)));
  }

  function encodeData(bytes) {
    var ver;
    for (ver = 1; ver <= 40; ver++) {
      var countBits = ver <= 9 ? 8 : 16;
      if (4 + countBits + bytes.length * 8 <= dataCodewords(ver) * 8) break;
    }
    if (ver > 40) throw new Error('Text too long for a QR code.');
    var bits = [];
    var put = function (v, n) { for (var i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    put(4, 4); put(bytes.length, ver <= 9 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    var cap = dataCodewords(ver) * 8;
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (var pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
    var words = [];
    for (var k = 0; k < bits.length; k += 8) { var w = 0; for (var j = 0; j < 8; j++) w = (w << 1) | bits[k + j]; words.push(w); }
    return { ver: ver, words: words };
  }

  function withEcc(ver, data) {
    var nb = NUM_BLOCKS[ver]; var eccLen = ECC_PER_BLOCK[ver];
    var raw = Math.floor(rawModules(ver) / 8);
    var numShort = nb - (raw % nb); var shortLen = Math.floor(raw / nb);
    var div = rsDivisor(eccLen); var blocks = []; var k = 0;
    for (var i = 0; i < nb; i++) {
      var len = shortLen - eccLen + (i < numShort ? 0 : 1);
      var dat = data.slice(k, k + len); k += len;
      var ecc = rsRemainder(dat, div);
      if (i < numShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var out = [];
    for (var c = 0; c < blocks[0].length; c++) {
      for (var b = 0; b < blocks.length; b++) if (c !== shortLen - eccLen || b >= numShort) out.push(blocks[b][c]);
    }
    return out;
  }

  function alignPositions(ver) {
    if (ver === 1) return [];
    var size = ver * 4 + 17; var na = Math.floor(ver / 7) + 2;
    var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
    var res = [6];
    for (var pos = size - 7; res.length < na; pos -= step) res.splice(1, 0, pos);
    return res;
  }

  function build(ver, codewords, mask) {
    var size = ver * 4 + 17;
    var mod = []; var fn = [];
    for (var y = 0; y < size; y++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    var setF = function (x, yy, dark) { mod[yy][x] = dark; fn[yy][x] = true; };
    for (var i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)); var xx = c[0] + dx; var yy = c[1] + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) setF(xx, yy, d !== 2 && d !== 4);
      }
    });
    var al = alignPositions(ver); var last = al.length - 1;
    al.forEach(function (ax, ii) {
      al.forEach(function (ay, jj) {
        if ((ii === 0 && jj === 0) || (ii === 0 && jj === last) || (ii === last && jj === 0)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setF(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });
    var drawFormat = function (m) {
      var data = (FORMAT_ECL_M << 3) | m; var rem = data;
      for (var r = 0; r < 10; r++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var bits = ((data << 10) | rem) ^ 0x5412;
      var bit = function (k) { return ((bits >>> k) & 1) !== 0; };
      for (var a = 0; a <= 5; a++) setF(8, a, bit(a));
      setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
      for (var b = 9; b < 15; b++) setF(14 - b, 8, bit(b));
      for (var c = 0; c < 8; c++) setF(size - 1 - c, 8, bit(c));
      for (var d = 8; d < 15; d++) setF(8, size - 15 + d, bit(d));
      setF(8, size - 8, true);
    };
    drawFormat(0); // reserve the format areas before placing data
    if (ver >= 7) {
      var rem = ver;
      for (var r = 0; r < 12; r++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      var vbits = (ver << 12) | rem;
      for (var v = 0; v < 18; v++) {
        var on = ((vbits >>> v) & 1) !== 0; var p = size - 11 + (v % 3); var q = Math.floor(v / 3);
        setF(p, q, on); setF(q, p, on);
      }
    }
    var n = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j; var up = ((right + 1) & 2) === 0; var yy = up ? size - 1 - vert : vert;
          if (!fn[yy][x] && n < codewords.length * 8) { mod[yy][x] = ((codewords[n >>> 3] >>> (7 - (n & 7))) & 1) !== 0; n++; }
        }
      }
    }
    for (var my = 0; my < size; my++) for (var mx = 0; mx < size; mx++) {
      if (fn[my][mx]) continue;
      var inv;
      switch (mask) {
        case 0: inv = (mx + my) % 2 === 0; break;
        case 1: inv = my % 2 === 0; break;
        case 2: inv = mx % 3 === 0; break;
        case 3: inv = (mx + my) % 3 === 0; break;
        case 4: inv = (Math.floor(mx / 3) + Math.floor(my / 2)) % 2 === 0; break;
        case 5: inv = ((mx * my) % 2) + ((mx * my) % 3) === 0; break;
        case 6: inv = (((mx * my) % 2) + ((mx * my) % 3)) % 2 === 0; break;
        default: inv = (((mx + my) % 2) + ((mx * my) % 3)) % 2 === 0;
      }
      if (inv) mod[my][mx] = !mod[my][mx];
    }
    drawFormat(mask);
    return mod;
  }

  // Penalty rules 1, 2 and 4 of the standard (rule 3, finder-like runs, is left out: any mask is a valid code).
  function penalty(m) {
    var size = m.length; var p = 0; var dark = 0;
    for (var y = 0; y < size; y++) {
      var runX = 1; var runY = 1;
      for (var x = 0; x < size; x++) {
        if (m[y][x]) dark++;
        if (x > 0) {
          if (m[y][x] === m[y][x - 1]) { runX++; if (runX === 5) p += 3; else if (runX > 5) p++; } else runX = 1;
          if (m[x][y] === m[x - 1][y]) { runY++; if (runY === 5) p += 3; else if (runY > 5) p++; } else runY = 1;
        }
        if (x > 0 && y > 0 && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3;
      }
    }
    var total = size * size;
    var k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    return p + Math.max(0, k) * 10;
  }

  function matrix(text) {
    var enc = encodeData(utf8(text));
    var cw = withEcc(enc.ver, enc.words);
    var best = null; var bestP = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var m = build(enc.ver, cw, mask); var p = penalty(m);
      if (p < bestP) { best = m; bestP = p; }
    }
    return best;
  }

  // One path of dark squares with a 4-module quiet zone; colours come from CSS (fill: currentColor).
  function svg(text, label) {
    var m = matrix(text); var size = m.length; var q = 4; var d = '';
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (m[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
    var esc = String(label || 'QR code').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    var w = size + q * 2;
    return '<svg class="cs-qr" viewBox="0 0 ' + w + ' ' + w + '" role="img" aria-label="' + esc + '" shape-rendering="crispEdges"><rect width="' + w + '" height="' + w + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  return { matrix: matrix, svg: svg };
})();
