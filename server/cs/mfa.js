// TOTP (RFC 6238, SHA-1, 6 digits, 30 s) for support agents, with node:crypto only.
// The shared secret is stored AES-256-GCM encrypted with MFA_ENC_KEY; recovery codes are stored as
// SHA-256 hashes (they are 50-bit random values, so a fast hash is enough) and work once each.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const STEP_SECONDS = 30;
export const DIGITS = 6;
// Codes from one step before or after the current one are accepted (clock drift).
export const WINDOW = 1;
export const RECOVERY_CODES = 10;

export function base32Encode(buf) {
  let bits = 0, value = 0, out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(text) {
  const clean = String(text).toUpperCase().replace(/[\s=-]/g, '');
  let bits = 0, value = 0;
  const out = [];
  for (const ch of clean) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error('bad base32');
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

// HOTP (RFC 4226) for one counter value.
export function hotp(secret, counter, digits = DIGITS, algorithm = 'sha1') {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const mac = createHmac(algorithm, secret).update(msg).digest();
  const off = mac[mac.length - 1] & 0x0f;
  const bin = ((mac[off] & 0x7f) << 24) | (mac[off + 1] << 16) | (mac[off + 2] << 8) | mac[off + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}

export const stepAt = (unixSeconds) => Math.floor(unixSeconds / STEP_SECONDS);
export const totp = (secret, unixSeconds, digits = DIGITS) => hotp(secret, stepAt(unixSeconds), digits);

// Returns the matching step within the window, or null. Steps at or before `lastStep` are refused,
// so a code cannot be used twice.
export function verifyTotp(secret, code, unixSeconds, lastStep = null) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return null;
  const now = stepAt(unixSeconds);
  for (let d = -WINDOW; d <= WINDOW; d++) {
    const step = now + d;
    if (lastStep !== null && lastStep !== undefined && step <= Number(lastStep)) continue;
    const expected = hotp(secret, step);
    if (timingSafeEqual(Buffer.from(expected), Buffer.from(code))) return step;
  }
  return null;
}

export const newTotpSecret = () => randomBytes(20);

export function otpauthUrl(secretB32, account, issuer = 'Bodhinox Support') {
  const label = encodeURIComponent(`${issuer}:${account}`);
  return `otpauth://totp/${label}?secret=${secretB32}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`;
}

// The 32-byte AES key comes from MFA_ENC_KEY (any string of at least 32 characters, hashed to 32 bytes).
export function mfaKey(env) {
  const raw = env && env.MFA_ENC_KEY;
  if (typeof raw !== 'string' || raw.length < 32) return null;
  return createHash('sha256').update(`sop-mfa-v1:${raw}`).digest();
}

// "v1.<iv>.<tag>.<ciphertext>" in base64url. The user id is bound as additional data, so a secret
// copied onto another user's row does not decrypt.
export function encryptSecret(key, secret, userId) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(String(userId)));
  const ct = Buffer.concat([c.update(secret), c.final()]);
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), ct.toString('base64url')].join('.');
}

export function decryptSecret(key, stored, userId) {
  const [v, iv, tag, ct] = String(stored).split('.');
  if (v !== 'v1' || !iv || !tag || !ct) throw new Error('bad mfa secret');
  const d = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  d.setAAD(Buffer.from(String(userId)));
  d.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]);
}

// Recovery codes look like "k3m9-x2pq-7hd4" (lowercase base32, dashes optional when typed).
export function newRecoveryCodes(n = RECOVERY_CODES) {
  return Array.from({ length: n }, () => {
    const s = base32Encode(randomBytes(8)).slice(0, 12).toLowerCase();
    return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
  });
}
export const normaliseRecovery = (code) => String(code).toLowerCase().replace(/[^a-z2-7]/g, '');
export const hashRecovery = (code) => createHash('sha256').update(`sop-recovery-v1:${normaliseRecovery(code)}`).digest('hex');
