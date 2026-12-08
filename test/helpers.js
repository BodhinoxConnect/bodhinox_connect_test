// Test harness: a fresh PGlite database, the app on a random port, and a cookie-keeping client.
import { createServer } from 'node:http';
import { startPglite } from '../server/pglite.js';
import { createPool, migrate } from '../server/db.js';
import { createApp } from '../server/app.js';
import { indexContent } from '../server/content.js';
import { bootstrapSuperAdmin } from '../server/index.js';

export const FIXTURE = {
  product: 'Test',
  modules: [
    { id: 'alpha', title: 'Alpha', areas: [{ id: 'a1', title: 'Area one', tests: [
      { id: 'ALP-A-01', title: 'First alpha test' },
      { id: 'ALP-A-02', title: 'Second alpha test' },
      { id: 'ALP-A-03', title: 'Third alpha test' },
    ] }] },
    { id: 'beta', title: 'Beta', areas: [{ id: 'b1', title: 'Area b', tests: [
      { id: 'BET-A-01', title: 'First beta test' },
      { id: 'BET-A-02', title: 'Second beta test', severity: 'critical' },
    ] }] },
    { id: 'planned-one', title: 'Planned', status: 'planned' },
  ],
};

export const ROOT_EMAIL = 'root@example.test';
export const ROOT_PASSWORD = 'root-password-1';
export const OWNER_EMAIL = 'Owner@Example.test';

export class Client {
  constructor(base) { this.base = base; this.cookie = ''; }
  async req(method, path, body, { headers = {}, csrf = true } = {}) {
    const h = { ...headers };
    if (csrf && method !== 'GET') h['X-Requested-With'] = 'sop';
    if (this.cookie) h.Cookie = this.cookie;
    let payload;
    if (body !== undefined) { h['Content-Type'] = 'application/json'; payload = typeof body === 'string' ? body : JSON.stringify(body); }
    const res = await fetch(this.base + path, { method, headers: h, body: payload });
    const set = res.headers.get('set-cookie');
    if (set) {
      const value = set.split(';')[0];
      this.cookie = value.endsWith('=') ? '' : value;
    }
    const type = res.headers.get('content-type') || '';
    let data = null;
    if (type.includes('application/json')) data = await res.json();
    else if (type.startsWith('text/')) data = await res.text();
    else data = Buffer.from(await res.arrayBuffer());
    return { status: res.status, data, headers: res.headers };
  }
  get(p, o) { return this.req('GET', p, undefined, o); }
  post(p, b, o) { return this.req('POST', p, b, o); }
  put(p, b, o) { return this.req('PUT', p, b, o); }
  patch(p, b, o) { return this.req('PATCH', p, b, o); }
  del(p, o) { return this.req('DELETE', p, undefined, o); }
  login(email, password) { return this.post('/api/auth/login', { email, password }); }
}

export async function setup({ publicDir, ticketLimiter, linkLimiter, publicUrl = null, env = {}, content = FIXTURE } = {}) {
  const db = await startPglite();
  const pool = createPool(db.url, { max: 1 });
  await migrate(pool);
  await migrate(pool); // idempotent
  await bootstrapSuperAdmin(pool, ROOT_EMAIL, ROOT_PASSWORD);
  const handler = createApp({
    pool, content: indexContent(content), publicDir, publicUrl, production: false, superAdminEmail: OWNER_EMAIL, ticketLimiter, linkLimiter, env,
  });
  const server = createServer(handler);
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  const admin = new Client(base);
  const r = await admin.login(ROOT_EMAIL, ROOT_PASSWORD);
  if (r.status !== 200) throw new Error(`root login failed: ${r.status}`);

  let seq = 0;
  // Registers, approves and signs in a tester. Returns { client, id, email, password }.
  async function tester(name = `Tester ${++seq}`) {
    const email = `t${Date.now()}${++seq}@example.test`;
    const password = 'tester-password-1';
    const c = new Client(base);
    const reg = await c.post('/api/auth/register', { name, email, password });
    if (reg.status !== 201) throw new Error(`register failed ${reg.status}`);
    const id = (await pool.query('SELECT id FROM users WHERE email = $1', [email])).rows[0].id;
    const ap = await admin.post(`/api/admin/users/${id}/approve`);
    if (ap.status !== 200) throw new Error(`approve failed ${ap.status}`);
    const li = await c.login(email, password);
    if (li.status !== 200) throw new Error(`login failed ${li.status}`);
    return { client: c, id, email, password, name };
  }

  return {
    base, pool, admin, tester, client: () => new Client(base),
    async stop() {
      await new Promise((ok) => server.close(ok));
      await pool.end();
      await db.stop();
    },
  };
}

export const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
