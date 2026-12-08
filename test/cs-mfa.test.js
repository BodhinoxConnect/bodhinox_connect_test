import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setupCs, SITE, SECRET_IN, SECRET_IN_NEXT, SECRET_OUT, MFA_KEY } from './cs.helpers.js';
import { hotp, totp, verifyTotp, base32Decode, base32Encode, encryptSecret, decryptSecret, mfaKey, STEP_SECONDS } from '../server/cs/mfa.js';
import { ROOT_EMAIL, ROOT_PASSWORD, OWNER_EMAIL, Client } from './helpers.js';

let t;
before(async () => { t = await setupCs(); });
after(() => t.stop());
const H = { headers: { Origin: SITE } };

test('TOTP matches RFC 6238 / RFC 4226 vectors', () => {
  const secret = Buffer.from('12345678901234567890');
  // RFC 4226 appendix D, counters 0..2.
  assert.deepEqual([0, 1, 2].map((c) => hotp(secret, c)), ['755224', '287082', '359152']);
  // RFC 6238 appendix B (SHA-1, 8 digits).
  assert.equal(totp(secret, 59, 8), '94287082');
  assert.equal(totp(secret, 1111111109, 8), '07081804');
  assert.equal(totp(secret, 2000000000, 8), '69279037');
  assert.deepEqual(base32Decode(base32Encode(secret)), secret);
});

test('TOTP window: one step either side, not two; a used step cannot be used again', () => {
  const secret = Buffer.from('abcdefghijabcdefghij');
  const now = 1_800_000_000;
  const step = Math.floor(now / STEP_SECONDS);
  assert.equal(verifyTotp(secret, totp(secret, now), now), step);
  assert.equal(verifyTotp(secret, totp(secret, now - STEP_SECONDS), now), step - 1);
  assert.equal(verifyTotp(secret, totp(secret, now + STEP_SECONDS), now), step + 1);
  assert.equal(verifyTotp(secret, totp(secret, now - 2 * STEP_SECONDS), now), null);
  assert.equal(verifyTotp(secret, totp(secret, now + 2 * STEP_SECONDS), now), null);
  assert.equal(verifyTotp(secret, totp(secret, now), now, step), null);
  for (const bad of ['', '12345', '1234567', 'abcdef', null, 123456]) assert.equal(verifyTotp(secret, bad, now), null);
});

test('the MFA secret is AES-GCM encrypted and bound to its user', () => {
  const key = mfaKey({ MFA_ENC_KEY: MFA_KEY });
  assert.equal(mfaKey({ MFA_ENC_KEY: 'short' }), null);
  const secret = Buffer.from('abcdefghijabcdefghij');
  const enc = encryptSecret(key, secret, 'user-a');
  assert.ok(!enc.includes(base32Encode(secret)));
  assert.deepEqual(decryptSecret(key, enc, 'user-a'), secret);
  assert.throws(() => decryptSecret(key, enc, 'user-b'));
  assert.throws(() => decryptSecret(mfaKey({ MFA_ENC_KEY: 'y'.repeat(40) }), enc, 'user-a'));
});

test('/api/cs is 404 for users without a support grant, including SOP admins', async () => {
  const tester = await t.outsider('Plain Tester');
  for (const c of [tester.client, t.admin]) {
    for (const p of ['/api/cs/me', '/api/cs/tickets', '/api/cs/stats', '/api/cs/agents']) {
      const r = await c.get(p);
      // The root admin is not the bootstrap super admin here (OWNER_EMAIL is), so no grant.
      assert.equal(r.status, 404, `${p} ${JSON.stringify(r.data)}`);
    }
    assert.equal((await c.post('/api/cs/mfa/enroll', {}, H)).status, 404);
  }
  assert.equal((await t.client().get('/api/cs/me')).status, 401);
});

test('agents need MFA: 403 mfa_required until enrolled and verified; disabled agents lose access', async () => {
  const who = await t.tester('Asha Rao');
  // Approval made her a member; a queue makes her support staff (12 h rule), not a tester.
  assert.equal((await t.pool.query('SELECT role FROM cs_agents WHERE user_id = $1', [who.id])).rows[0].role, 'agent');
  await t.pool.query('INSERT INTO cs_agent_queues (user_id, queue_id) VALUES ($1, 1)', [who.id]);
  let r = await who.client.get('/api/cs/tickets');
  assert.deepEqual([r.status, r.data.error, r.data.enrolled], [403, 'mfa_required', false]);
  r = await who.client.get('/api/cs/me');
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.mfa, { enrolled: false, fresh: false, recoveryLeft: 0 });

  // Verify before enrolling is refused; confirm before start is refused.
  assert.equal((await who.client.post('/api/cs/mfa/confirm', { code: '000000' }, H)).data.error, 'mfa_not_started');
  r = await who.client.post('/api/cs/mfa/enroll', {}, H);
  assert.equal(r.status, 200);
  assert.match(r.data.otpauthUrl, /^otpauth:\/\/totp\//);
  const secret = base32Decode(r.data.secret);
  const stored = (await t.pool.query('SELECT totp_secret_enc FROM users WHERE id = $1', [who.id])).rows[0].totp_secret_enc;
  assert.ok(!stored.includes(r.data.secret));
  assert.equal((await who.client.post('/api/cs/mfa/confirm', { code: '000000' }, H)).data.error, 'invalid_code');
  const now = Math.floor(Date.now() / 1000);
  r = await who.client.post('/api/cs/mfa/confirm', { code: totp(secret, now) }, H);
  assert.equal(r.status, 200);
  assert.equal(r.data.recoveryCodes.length, 10);
  const codes = r.data.recoveryCodes;
  const hashes = (await t.pool.query('SELECT mfa_recovery FROM users WHERE id = $1', [who.id])).rows[0].mfa_recovery;
  assert.ok(codes.every((c) => !hashes.includes(c)));
  assert.equal((await who.client.get('/api/cs/tickets')).status, 200);
  assert.equal((await who.client.post('/api/cs/mfa/enroll', {}, H)).data.error, 'mfa_enrolled');

  // A new session (another browser) must verify; the code used at enrolment cannot be replayed.
  const other = new Client(t.base);
  await other.login(who.email, who.password);
  assert.equal((await other.get('/api/cs/tickets')).data.error, 'mfa_required');
  assert.equal((await other.post('/api/cs/mfa/verify', { code: totp(secret, now) }, H)).data.error, 'invalid_code');
  // A recovery code works once.
  r = await other.post('/api/cs/mfa/verify', { recoveryCode: codes[0].toUpperCase() }, H);
  assert.deepEqual([r.status, r.data.recoveryLeft], [200, 9]);
  assert.equal((await other.get('/api/cs/tickets')).status, 200);
  const third = new Client(t.base);
  await third.login(who.email, who.password);
  assert.equal((await third.post('/api/cs/mfa/verify', { recoveryCode: codes[0] }, H)).data.error, 'invalid_code');
  r = await third.post('/api/cs/mfa/verify', { code: totp(secret, now + STEP_SECONDS) }, H);
  assert.equal(r.status, 200);

  // Older than 12 hours: verify again.
  await t.pool.query(`UPDATE sessions SET mfa_at = now() - interval '13 hours' WHERE user_id = $1`, [who.id]);
  assert.equal((await other.get('/api/cs/tickets')).data.error, 'mfa_required');

  // Turning the agent off removes access at once.
  await t.pool.query(`UPDATE sessions SET mfa_at = now() WHERE user_id = $1`, [who.id]);
  assert.equal((await other.get('/api/cs/tickets')).status, 200);
  await t.pool.query('UPDATE cs_agents SET active = false WHERE user_id = $1', [who.id]);
  assert.equal((await other.get('/api/cs/tickets')).status, 404);
  const audit = (await t.pool.query(`SELECT action FROM audit WHERE actor_id = $1 AND action LIKE 'mfa%' ORDER BY id`, [who.id])).rows.map((x) => x.action);
  assert.ok(audit.includes('mfa_enrolled') && audit.includes('mfa_failed') && audit.includes('mfa_recovery_used') && audit.includes('mfa_verified'));
});

test('MFA attempts are rate limited', async () => {
  const a = await t.agent('agent', { name: 'Limit Lee' });
  const c = new Client(t.base);
  await c.login(a.email, a.password);
  let last;
  for (let i = 0; i < 11; i++) last = await c.post('/api/cs/mfa/verify', { code: '000000' }, H);
  assert.equal(last.status, 429);
});

test('sign-out of a support member ends all their sessions', async () => {
  const a = await t.agent('agent', { name: 'Logout Lou' });
  const c = new Client(t.base);
  await c.login(a.email, a.password);
  assert.equal((await t.pool.query('SELECT count(*)::int AS n FROM sessions WHERE user_id = $1', [a.id])).rows[0].n, 2);
  await a.client.post('/api/auth/logout', {}, H);
  assert.equal((await t.pool.query('SELECT count(*)::int AS n FROM sessions WHERE user_id = $1', [a.id])).rows[0].n, 0);
  // Testers keep the old behaviour: only this browser signs out.
  const tester = await t.tester('Two Browsers');
  const c2 = new Client(t.base);
  await c2.login(tester.email, tester.password);
  await tester.client.post('/api/auth/logout', {}, H);
  assert.equal((await t.pool.query('SELECT count(*)::int AS n FROM sessions WHERE user_id = $1', [tester.id])).rows[0].n, 1);
});

test('writes to /api/cs from app.bodhinoxconnect.in (same site, other origin) are refused', async () => {
  const a = await t.agent('admin', { name: 'Origin Ola' });
  const tk = await t.newTicket();
  const row = await t.ticketRow(tk.key);
  for (const origin of ['https://app.bodhinoxconnect.in', 'https://evil.example']) {
    const r = await a.client.post(`/api/cs/tickets/${tk.key}/notes`, { body: 'x' }, { headers: { Origin: origin } });
    assert.deepEqual([r.status, r.data.error], [403, 'forbidden_origin']);
  }
  const r = await a.client.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: a.id, version: row.version }, { headers: { Origin: SITE }, csrf: false });
  assert.equal(r.status, 403);
  assert.equal((await a.cs.post(`/api/cs/tickets/${tk.key}/notes`, { body: 'ok' })).status, 201);
});

test('the bootstrap super admin becomes a support admin on first use', async () => {
  const c = new Client(t.base);
  assert.equal((await c.post('/api/auth/register', { name: 'Owner Person', email: OWNER_EMAIL, password: 'owner-password-1' })).status, 201);
  await c.login(OWNER_EMAIL, 'owner-password-1');
  const r = await c.get('/api/cs/me');
  assert.equal(r.status, 200);
  assert.equal(r.data.agent.role, 'admin');
  assert.ok(ROOT_EMAIL && ROOT_PASSWORD);
});

test('no secrets in HTML or JSON responses', async () => {
  const a = await t.agent('admin', { name: 'Secret Sam' });
  const tk = await t.newTicket();
  const enc = (await t.pool.query('SELECT totp_secret_enc FROM users WHERE id = $1', [a.id])).rows[0].totp_secret_enc;
  const hashes = (await t.pool.query('SELECT mfa_recovery FROM users WHERE id = $1', [a.id])).rows[0].mfa_recovery;
  const bodies = [];
  for (const p of ['/api/me', '/api/cs/me', '/api/cs/tickets?view=all', `/api/cs/tickets/${tk.key}`, '/api/cs/agents', '/api/cs/stats',
    '/api/cs/link/health', '/api/cs/badges', '/', '/admin']) {
    const r = await a.client.get(p);
    if (p.startsWith('/api/')) assert.equal(r.status, 200, p);
    bodies.push(typeof r.data === 'string' ? r.data : JSON.stringify(r.data));
  }
  bodies.push(JSON.stringify((await t.admin.get('/api/admin/users')).data));
  const all = bodies.join('\n');
  for (const s of [SECRET_IN, SECRET_IN_NEXT, SECRET_OUT, MFA_KEY, enc, ...hashes, 'password_hash', 'totp_secret', 'mfa_recovery', 'scrypt$']) {
    assert.ok(!all.includes(s), `leaked ${s.slice(0, 12)}`);
  }
});
