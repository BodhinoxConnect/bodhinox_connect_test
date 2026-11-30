// Tests the pure save/merge functions of the built page without a browser.
// Run: node docs/product-guide/sop-src/save-roundtrip.test.mjs   (after build.mjs)
// The functions are extracted from the built HTML (the PURE:BEGIN/PURE:END section of the
// main script), so this tests exactly what ships; nothing is duplicated here.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const HERE = dirname(fileURLToPath(import.meta.url));
const BUILT = resolve(HERE, '..', 'bodhinox-support-sop.html');
const html = readFileSync(BUILT, 'utf8');

const begin = html.indexOf('/* ===== PURE:BEGIN');
const end = html.indexOf('/* ===== PURE:END');
assert.ok(begin > 0 && end > begin, 'PURE section markers found in the built page');
const Pure = new Function(html.slice(begin, end) + '\nreturn Pure;')();

const DATA_OPEN = '<script type="application/json" id="sop-data">';
const CONTENT_OPEN = '<script type="application/json" id="sop-content">';
const count = (s, n) => s.split(n).length - 1;
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok   ${name}`); }
  catch (e) { console.error(`FAIL ${name}\n${e.stack}`); process.exitCode = 1; }
}

const tricky = {
  v: 1,
  docId: 'bodhinox-support-sop',
  savedAt: '2026-11-30T08:35:00.000Z',
  tester: 'Asha </script><script>alert(1)</script>',
  updatedAt: '2026-11-30T08:35:00.000Z',
  results: {
    'SMP-LIST-01': {
      status: 'fail',
      notes: 'Closing tag </script> and comment <!-- here --> and <script> and separators [' + LS + '|' + PS + '] emoji \u{1F600}\u{1F44D} and quotes " \' and backslash \\ and \\u003c literal',
      ticket: 'BUG-1 & <b>bold</b>',
      shots: [{ id: 's1', name: 'a.png', dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', bytes: 70, w: 1, h: 1, addedAt: '2026-11-30T08:30:00.000Z' }],
      stamp: { status: 'fail', tester: 'Asha', at: '2026-11-30T08:31:00.000Z' },
      updatedAt: '2026-11-30T08:35:00.000Z'
    }
  }
};

test('built page has exactly one sop-data and one sop-content block', () => {
  assert.equal(count(html, DATA_OPEN), 1);
  assert.equal(count(html, CONTENT_OPEN), 1);
  assert.equal(count(html, '/*__SOP_CONTENT__*/'), 0, 'placeholder was replaced');
});

test('embed then extract returns identical data, with nothing that can close the script', () => {
  const out = Pure.embedData(html, tricky);
  const blockText = Pure.readBlockText(out, 'sop-data');
  assert.ok(!blockText.includes('<'), 'no "<" inside the data block');
  assert.ok(!blockText.includes(LS) && !blockText.includes(PS), 'no raw U+2028/U+2029');
  assert.deepEqual(Pure.readDataBlock(out), tricky);
  assert.equal(count(out, DATA_OPEN), 1);
  assert.equal(count(out, CONTENT_OPEN), 1);
  assert.equal(count(out, '</' + 'script>'), count(html, '</' + 'script>'), 'same number of closing tags');
});

test('saving a saved copy again grows only by the data difference and keeps one block of each', () => {
  const first = Pure.embedData(html, tricky);
  const second = { ...tricky, savedAt: '2026-12-01T10:00:00.000Z', results: { ...tricky.results, 'SMP-LIST-02': { status: 'pass', notes: 'ok', ticket: '', shots: [], stamp: null, updatedAt: '2026-12-01T09:00:00.000Z' } } };
  const twice = Pure.embedData(first, second);
  const diff = Pure.jsonForScript(second).length - Pure.jsonForScript(tricky).length;
  assert.equal(twice.length - first.length, diff);
  assert.equal(count(twice, DATA_OPEN), 1);
  assert.equal(count(twice, CONTENT_OPEN), 1);
  assert.deepEqual(Pure.readDataBlock(twice), second);
  assert.equal(Pure.embedData(first, tricky), first, 'same data embeds to an identical file');
  const original = Pure.embedData(twice, Pure.readDataBlock(html));
  assert.equal(original, html, 'embedding the original data restores the original file byte for byte');
});

test('normalizeData keeps valid data and drops unsafe screenshot URLs', () => {
  const n = Pure.normalizeData(tricky, 'bodhinox-support-sop');
  assert.equal(n.results['SMP-LIST-01'].notes, tricky.results['SMP-LIST-01'].notes);
  assert.equal(n.results['SMP-LIST-01'].shots.length, 1);
  const bad = Pure.normalizeData({ results: { 'X-1': { status: 'nope', shots: [{ dataUrl: 'javascript:alert(1)' }, { dataUrl: 'data:text/html;base64,PGI+' }] } } }, 'd');
  assert.equal(bad.results['X-1'].status, 'notrun');
  assert.equal(bad.results['X-1'].shots.length, 0);
  assert.equal(Pure.normalizeData('nope', 'd'), null);
  assert.equal(Pure.normalizeData([1, 2], 'd'), null);
});

test('merge: newer wins per id, one-sided entries kept, unknown ids preserved', () => {
  const r = (status, at, notes = '') => ({ status, notes, ticket: '', shots: [], stamp: null, updatedAt: at });
  const file = {
    v: 1, docId: 'd', savedAt: '2026-11-30T10:00:00.000Z', tester: 'Asha', updatedAt: '2026-11-30T10:00:00.000Z',
    results: {
      'A-1': r('pass', '2026-11-30T09:00:00.000Z'),
      'A-2': r('fail', '2026-11-30T12:00:00.000Z'),
      'A-3': r('blocked', '2026-11-30T09:00:00.000Z'),
      'GONE-1': r('fail', '2026-11-01T09:00:00.000Z', 'from an old module')
    }
  };
  const browser = {
    v: 1, docId: 'd', savedAt: null, tester: 'Ravi', updatedAt: '2026-11-30T13:00:00.000Z',
    results: {
      'A-1': r('fail', '2026-11-30T11:00:00.000Z', 'newer in browser'),
      'A-2': r('pass', '2026-11-30T11:00:00.000Z', 'older in browser'),
      'A-3': r('pass', '2026-11-30T09:00:00.000Z', 'same time'),
      'B-1': r('pass', '2026-11-30T08:00:00.000Z', 'only in browser'),
      'UNKNOWN-9': r('pass', '2026-11-30T08:00:00.000Z', 'not in any module')
    }
  };
  const { data, stats } = Pure.mergeData(file, browser);
  assert.equal(data.results['A-1'].notes, 'newer in browser');
  assert.equal(data.results['A-2'].status, 'fail', 'file is newer for A-2');
  assert.equal(data.results['A-3'].status, 'blocked', 'tie keeps the file side');
  assert.equal(data.results['B-1'].notes, 'only in browser');
  assert.equal(data.results['GONE-1'].notes, 'from an old module');
  assert.equal(data.results['UNKNOWN-9'].notes, 'not in any module');
  assert.deepEqual(stats.incomingNewer, ['A-1']);
  assert.deepEqual(stats.baseNewer, ['A-2']);
  assert.deepEqual(stats.same, ['A-3']);
  assert.deepEqual(stats.onlyBase, ['GONE-1']);
  assert.deepEqual(stats.onlyIncoming.sort(), ['B-1', 'UNKNOWN-9']);
  assert.equal(data.tester, 'Ravi', 'tester from the side changed most recently');
  assert.equal(data.updatedAt, '2026-11-30T13:00:00.000Z');
  assert.equal(Pure.mergeData(file, browser, { keepBaseTester: true }).data.tester, 'Asha', 'import keeps the current tester');
  const older = { ...browser, updatedAt: '2026-11-29T00:00:00.000Z' };
  assert.equal(Pure.mergeData(file, older).data.tester, 'Asha');
});

test('merge: a browser entry saved without screenshots borrows them from the file', () => {
  const shot = tricky.results['SMP-LIST-01'].shots[0];
  const file = { v: 1, docId: 'd', savedAt: null, tester: '', updatedAt: null, results: { 'A-1': { status: 'pass', notes: 'x', ticket: '', shots: [shot], stamp: null, updatedAt: '2026-11-30T09:00:00.000Z' } } };
  const local = { v: 1, docId: 'd', savedAt: null, tester: '', updatedAt: null, results: { 'A-1': { status: 'fail', notes: 'y', ticket: '', shots: [], shotsOmitted: true, stamp: null, updatedAt: '2026-11-30T10:00:00.000Z' } } };
  const { data } = Pure.mergeData(file, local);
  assert.equal(data.results['A-1'].status, 'fail');
  assert.equal(data.results['A-1'].shots.length, 1);
  assert.equal('shotsOmitted' in data.results['A-1'], false);
});

test('CSV quoting, BOM and formula guard', () => {
  const csv = Pure.buildCsv([['a', 'b,c', 'say "hi"', 'line1\nline2', '=SUM(1)', 42]]);
  assert.equal(csv, '﻿a,"b,c","say ""hi""","line1\nline2",\'=SUM(1),42\r\n');
});

test('inline markup tokenizer keeps text as text and only allows in-page links', () => {
  const t = Pure.tokenizeInline('Use **More** and `code` see [here](#inbox/list) and [bad](javascript:x) <img onerror=x>');
  assert.deepEqual(t.map((x) => x.t), ['text', 'b', 'text', 'code', 'text', 'link', 'text']);
  assert.equal(t[5].href, '#inbox/list');
  assert.ok(t[6].v.includes('[bad](javascript:x) <img onerror=x>'), 'non-anchor link and HTML stay plain text');
});

test('file name uses tester slug and local date', () => {
  assert.equal(Pure.fileName('Asha Rao', new Date(2026, 10, 30)), 'bodhinox-support-sop-asha-rao-2026-11-30.html');
  assert.equal(Pure.fileName('', new Date(2026, 0, 2)), 'bodhinox-support-sop-tester-2026-01-02.html');
});

test('sidebar groups: every listed module maps to its group, unknown ones to More', () => {
  assert.deepEqual(Pure.GROUPS, ['Start', 'Grow', 'Sell', 'Insights', 'Settings', 'More']);
  const expect = {
    'getting-started': 'Start', 'team-roles': 'Start', 'whatsapp-setup': 'Start', inbox: 'Start', contacts: 'Start',
    automation: 'Grow', templates: 'Grow', campaigns: 'Grow', ai: 'Grow', forms: 'Grow', instagram: 'Grow',
    appointments: 'Sell', sales: 'Sell', store: 'Sell', payments: 'Sell', analytics: 'Insights', settings: 'Settings'
  };
  for (const [id, g] of Object.entries(expect)) assert.equal(Pure.groupFor(id), g, id);
  assert.equal(Pure.groupFor('sample'), 'More');
  assert.equal(Pure.groupFor('toString'), 'More', 'no prototype lookups');
});

test('server results map to the page shape; bad ids, statuses and shot ids are dropped', () => {
  const out = Pure.fromServerResults({
    'INB-LIST-01': { status: 'fail', notes: 'n', ticket: 't', updatedAt: '2026-11-30T10:00:00.000Z', stamp: { status: 'fail', at: '2026-11-30T10:00:00.000Z', tester: 'Asha' }, shots: [{ id: 'abc-1', name: 'a.png', size: 1200, width: 10, height: 20 }, { id: '../x', name: 'bad' }] },
    'INB-LIST-02': { status: 'weird', stamp: { status: 'nope', at: 'x' } },
    '<bad id>': { status: 'pass' }
  });
  assert.deepEqual(Object.keys(out), ['INB-LIST-01', 'INB-LIST-02']);
  assert.deepEqual(out['INB-LIST-01'].shots, [{ id: 'abc-1', name: 'a.png', url: '/api/shots/abc-1', bytes: 1200, w: 10, h: 20 }]);
  assert.equal(out['INB-LIST-01'].stamp.tester, 'Asha');
  assert.equal(out['INB-LIST-02'].status, 'notrun');
  assert.equal(out['INB-LIST-02'].stamp, null);
  assert.deepEqual(Pure.fromServerResults([1]), {});
  assert.deepEqual(Pure.serverBody({ status: 'pass', notes: 'x', ticket: '', shots: [1], stamp: {}, updatedAt: 'T' }), { status: 'pass', notes: 'x', ticket: '', updatedAt: 'T' });
});

test('outbox: newer queued writes win, older lose, pending shots show, deletes hide, other users ignored', () => {
  const server = {
    'A-1': { status: 'pass', notes: 'server', ticket: '', shots: [{ id: 's1', url: '/api/shots/s1' }, { id: 's2', url: '/api/shots/s2' }], stamp: null, updatedAt: '2026-11-30T10:00:00.000Z' },
    'A-2': { status: 'fail', notes: 'server newer', ticket: '', shots: [], stamp: null, updatedAt: '2026-11-30T12:00:00.000Z' }
  };
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const entries = [
    { user: 'u1', seq: 2, kind: 'put', testId: 'A-1', body: { status: 'blocked', notes: 'queued', ticket: 'T-1', updatedAt: '2026-11-30T11:00:00.000Z' }, stamp: { status: 'blocked', tester: 'Asha', at: '2026-11-30T11:00:00.000Z' } },
    { user: 'u1', seq: 3, kind: 'put', testId: 'A-2', body: { status: 'pass', notes: 'queued older', ticket: '', updatedAt: '2026-11-30T11:00:00.000Z' } },
    { user: 'u1', seq: 4, kind: 'del', testId: 'A-1', shotId: 's2' },
    { user: 'u1', seq: 5, kind: 'shot', testId: 'B-1', localId: 'L1', body: { name: 'p.png', mime: 'image/png', width: 1, height: 1, dataBase64: png } },
    { user: 'u1', seq: 6, kind: 'shot', testId: 'B-1', localId: 'L2', body: { name: 'x', mime: 'text/html', dataBase64: 'PGI+' } },
    { user: 'u2', seq: 1, kind: 'put', testId: 'A-1', body: { status: 'fail', notes: 'someone else', ticket: '', updatedAt: '2026-12-30T00:00:00.000Z' } }
  ];
  const { results, applied } = Pure.applyOutbox(server, entries, 'u1');
  assert.equal(results['A-1'].status, 'blocked');
  assert.equal(results['A-1'].notes, 'queued');
  assert.equal(results['A-1'].stamp.tester, 'Asha');
  assert.deepEqual(results['A-1'].shots.map((s) => s.id), ['s1']);
  assert.equal(results['A-2'].notes, 'server newer', 'an older queued write does not hide a newer server row');
  assert.equal(results['B-1'].shots.length, 1, 'non-image data URL is not shown');
  assert.equal(results['B-1'].shots[0].pending, true);
  assert.ok(results['B-1'].shots[0].dataUrl.startsWith('data:image/png;base64,'));
  assert.deepEqual(applied.sort(), ['A-1', 'B-1']);
  assert.equal(server['A-1'].shots.length, 2, 'the input is not changed');
});

test('save line text is truthful', () => {
  assert.equal(Pure.saveLabel({ waiting: 0 }), 'Saved');
  assert.equal(Pure.saveLabel({ waiting: 1 }), 'Saving…');
  assert.equal(Pure.saveLabel({ waiting: 0, busy: true }), 'Saving…');
  assert.equal(Pure.saveLabel({ waiting: 1, offline: true }), 'Offline — 1 change waiting');
  assert.equal(Pure.saveLabel({ waiting: 3, offline: true, failing: true }), 'Offline — 3 changes waiting');
  assert.equal(Pure.saveLabel({ waiting: 2, failing: true }), 'Couldn’t save — retrying');
  assert.equal(Pure.saveLabel({ waiting: 0, offline: true }), 'Saved', 'offline with nothing waiting is still saved');
});

test('initials and word matching', () => {
  assert.equal(Pure.initials('Asha Rao'), 'AR');
  assert.equal(Pure.initials('  ravi  '), 'R');
  assert.equal(Pure.initials(''), '?');
  assert.equal(Pure.matchWords('unread badge in inbox', ['badge', 'inbox']), true);
  assert.equal(Pure.matchWords('unread badge', ['badge', 'store']), false);
});

console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`);
