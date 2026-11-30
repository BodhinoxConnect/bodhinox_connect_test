import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setup, OWNER_EMAIL, ROOT_EMAIL } from './helpers.js';

let t;
before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sop-public-'));
  writeFileSync(join(dir, 'index.html'), '<!doctype html><title>t</title>');
  writeFileSync(join(dir, 'content.json'), '{"modules":[]}');
  t = await setup({ publicDir: dir });
});
after(() => t.stop());

const userId = async (email) => (await t.pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()])).rows[0].id;

test('register -> pending cannot sign in -> admin approves -> sign in works', async () => {
  const c = t.client();
  const reg = await c.post('/api/auth/register', { name: 'Asha', email: 'Asha@Example.test', password: 'long-enough-1' });
  assert.equal(reg.status, 201);
  assert.deepEqual(reg.data, { status: 'pending' });

  const dup = await c.post('/api/auth/register', { name: 'Asha', email: 'asha@example.test', password: 'long-enough-1' });
  assert.equal(dup.status, 409);
  assert.equal(dup.data.error, 'email_taken');

  const pending = await c.login('asha@example.test', 'long-enough-1');
  assert.equal(pending.status, 403);
  assert.equal(pending.data.error, 'pending');
  assert.equal(c.cookie, '');

  const id = await userId('asha@example.test');
  const ap = await t.admin.post(`/api/admin/users/${id}/approve`);
  assert.equal(ap.status, 200);
  assert.equal(ap.data.user.status, 'approved');

  const ok = await c.login('ASHA@example.test', 'long-enough-1');
  assert.equal(ok.status, 200);
  assert.equal(ok.data.user.email, 'asha@example.test');
  assert.equal(ok.data.user.role, 'tester');
  assert.match(ok.headers.get('set-cookie'), /^sop_session=[A-Za-z0-9_-]{43}; HttpOnly; SameSite=Lax; Path=\//);
  assert.doesNotMatch(ok.headers.get('set-cookie'), /Secure/);

  const me = await c.get('/api/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.user.name, 'Asha');
  assert.equal(me.data.user.mustChangePassword, false);

  // Only the token hash is stored.
  const token = c.cookie.split('=')[1];
  const { rows } = await t.pool.query('SELECT token_hash FROM sessions WHERE user_id = $1', [id]);
  assert.ok(rows.length >= 1);
  assert.ok(rows.every((r) => r.token_hash !== token && r.token_hash.length === 64));

  const out = await c.post('/api/auth/logout');
  assert.equal(out.status, 204);
  assert.equal((await c.get('/api/me')).status, 401);
});

test('register validation', async () => {
  const c = t.client();
  assert.equal((await c.post('/api/auth/register', { name: 'X', email: 'x@example.test', password: 'short' })).data.error, 'invalid');
  assert.equal((await c.post('/api/auth/register', { name: '', email: 'x@example.test', password: 'long-enough-1' })).data.error, 'invalid');
  assert.equal((await c.post('/api/auth/register', { name: 'X', email: 'not-an-email', password: 'long-enough-1' })).data.error, 'invalid');
  assert.equal((await c.post('/api/auth/register', '{bad json')).data.error, 'invalid_json');
});

test('registering with SUPER_ADMIN_EMAIL creates an approved admin', async () => {
  const c = t.client();
  const reg = await c.post('/api/auth/register', { name: 'Owner', email: OWNER_EMAIL.toUpperCase(), password: 'owner-password-1' });
  assert.equal(reg.status, 201);
  assert.deepEqual(reg.data, { status: 'approved' });
  const li = await c.login(OWNER_EMAIL, 'owner-password-1');
  assert.equal(li.status, 200);
  assert.equal(li.data.user.role, 'admin');
  assert.equal((await c.get('/api/admin/users')).status, 200);
  const { rows } = await t.pool.query(`SELECT action FROM audit WHERE target_user_id = $1`, [li.data.user.id]);
  assert.ok(rows.some((r) => r.action === 'bootstrap_admin'));
  // A second registration with that email is refused like any duplicate.
  const again = await t.client().post('/api/auth/register', { name: 'Imposter', email: OWNER_EMAIL, password: 'other-password-1' });
  assert.equal(again.status, 409);
});

test('rejected and disabled accounts are refused; disabling ends sessions', async () => {
  const r = t.client();
  await r.post('/api/auth/register', { name: 'Rej', email: 'rej@example.test', password: 'long-enough-1' });
  const rid = await userId('rej@example.test');
  assert.equal((await t.admin.post(`/api/admin/users/${rid}/reject`)).status, 200);
  const rl = await r.login('rej@example.test', 'long-enough-1');
  assert.equal(rl.status, 403);
  assert.equal(rl.data.error, 'rejected');

  const d = await t.tester('Dis');
  assert.equal((await d.client.get('/api/me')).status, 200);
  const dis = await t.admin.post(`/api/admin/users/${d.id}/disable`);
  assert.equal(dis.data.user.status, 'disabled');
  assert.equal((await d.client.get('/api/me')).status, 401);
  const dl = await d.client.login(d.email, d.password);
  assert.equal(dl.status, 403);
  assert.equal(dl.data.error, 'disabled');

  assert.equal((await t.admin.post(`/api/admin/users/${d.id}/enable`)).data.user.status, 'approved');
  assert.equal((await d.client.login(d.email, d.password)).status, 200);
});

test('wrong password is refused and attempts are rate limited', async () => {
  const d = await t.tester('Rate');
  const c = t.client();
  const wrong = await c.login(d.email, 'not-the-password');
  assert.equal(wrong.status, 401);
  assert.equal(wrong.data.error, 'invalid_credentials');
  const unknown = await c.login('nobody@example.test', 'whatever-123');
  assert.equal(unknown.data.error, 'invalid_credentials');
  for (let i = 0; i < 9; i++) assert.equal((await c.login(d.email, 'not-the-password')).status, 401);
  const limited = await c.login(d.email, d.password);
  assert.equal(limited.status, 429);
  assert.equal(limited.data.error, 'rate_limited');
  assert.ok(limited.data.retryAfter > 0);
  // Audit records failures without the password.
  const { rows } = await t.pool.query(`SELECT detail::text AS d FROM audit WHERE action = 'login_failed'`);
  assert.ok(rows.length >= 10);
  assert.ok(rows.every((r) => !r.d.includes('not-the-password')));
});

test('tester cannot call admin endpoints', async () => {
  const d = await t.tester('Plain');
  for (const [m, p] of [['GET', '/api/admin/overview'], ['GET', '/api/admin/users'], ['POST', `/api/admin/users/${d.id}/role`], ['GET', '/api/admin/export.csv'], ['DELETE', `/api/admin/users/${d.id}`]]) {
    const r = await d.client.req(m, p, m === 'POST' ? { role: 'admin' } : undefined);
    assert.equal(r.status, 403, `${m} ${p}`);
    assert.equal(r.data.error, 'forbidden');
  }
  const anon = await t.client().get('/api/admin/overview');
  assert.equal(anon.status, 401);
});

test('missing X-Requested-With or a foreign Origin is refused', async () => {
  const d = await t.tester('Csrf');
  const noHeader = await d.client.put('/api/my/results/ALP-A-01', { status: 'pass' }, { csrf: false });
  assert.equal(noHeader.status, 403);
  assert.equal(noHeader.data.error, 'forbidden_origin');
  const foreign = await d.client.put('/api/my/results/ALP-A-01', { status: 'pass' }, { headers: { Origin: 'https://evil.example' } });
  assert.equal(foreign.status, 403);
  const same = await d.client.put('/api/my/results/ALP-A-01', { status: 'pass' }, { headers: { Origin: t.base } });
  assert.equal(same.status, 200);
  const loginNoHeader = await t.client().post('/api/auth/login', { email: d.email, password: d.password }, { csrf: false });
  assert.equal(loginNoHeader.status, 403);
});

test('temporary password forces a change before anything else', async () => {
  const d = await t.tester('Temp');
  const set = await t.admin.post(`/api/admin/users/${d.id}/temp-password`, { password: 'temporary-pass-1' });
  assert.equal(set.status, 200);
  assert.equal(set.data.user.mustChangePassword, true);
  assert.equal((await d.client.get('/api/me')).status, 401); // old sessions ended

  const c = t.client();
  assert.equal((await c.login(d.email, d.password)).status, 401);
  const li = await c.login(d.email, 'temporary-pass-1');
  assert.equal(li.status, 200);
  assert.equal(li.data.user.mustChangePassword, true);
  const blocked = await c.get('/api/my/results');
  assert.equal(blocked.status, 403);
  assert.equal(blocked.data.error, 'password_change_required');

  assert.equal((await c.post('/api/me/password', { current: 'wrong-one-123', next: 'brand-new-pass-1' })).data.error, 'wrong_password');
  assert.equal((await c.post('/api/me/password', { current: 'temporary-pass-1', next: 'short' })).status, 400);
  assert.equal((await c.post('/api/me/password', { current: 'temporary-pass-1', next: 'brand-new-pass-1' })).status, 204);
  assert.equal((await c.get('/api/me')).data.user.mustChangePassword, false);
  assert.equal((await c.get('/api/my/results')).status, 200);
  assert.equal((await t.client().login(d.email, 'brand-new-pass-1')).status, 200);
});

test('admins cannot demote, disable, delete or reset themselves', async () => {
  const rootId = await userId(ROOT_EMAIL);
  for (const [m, p, body] of [['POST', 'role', { role: 'tester' }], ['POST', 'disable'], ['POST', 'temp-password', { password: 'another-pass-1' }], ['DELETE', '']]) {
    const r = await t.admin.req(m, `/api/admin/users/${rootId}${p ? '/' + p : ''}`, body);
    assert.equal(r.status, 409, p);
    assert.equal(r.data.error, 'self');
  }
  assert.equal((await t.admin.get('/api/me')).data.user.role, 'admin');
});

test('static pages, security headers and healthz', async () => {
  const c = t.client();
  const home = await c.get('/');
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /text\/html/);
  assert.equal(home.headers.get('cache-control'), 'no-cache');
  assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(home.headers.get('referrer-policy'), 'same-origin');
  assert.equal((await c.get('/content.json')).status, 200);
  assert.equal((await c.get('/admin')).status, 404); // no admin.html in this public dir
  assert.equal((await c.get('/index.html')).status, 404);
  assert.equal((await c.get('/../package.json')).status, 404);
  assert.equal((await c.get('/server/app.js')).status, 404);
  const h = await c.get('/healthz');
  assert.equal(h.status, 200);
  assert.equal(h.data, 'ok');
  const nf = await c.get('/api/nope');
  assert.equal(nf.status, 404);
  assert.equal(nf.data.error, 'not_found');
});
