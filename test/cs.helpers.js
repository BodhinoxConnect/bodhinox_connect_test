// Customer-support test harness: the app with link secrets, a stub Bodhinox Chat, signed inbound
// events and support agents with MFA set up.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { setup } from './helpers.js';
import { signatureHeader, kidOf } from '../server/cs/link.js';
import { totp, base32Decode } from '../server/cs/mfa.js';

export const SECRET_IN = 'in-secret-0123456789abcdef0123456789abcdef';
export const SECRET_IN_NEXT = 'in-next-secret-0123456789abcdef0123456789ab';
export const SECRET_OUT = 'out-secret-0123456789abcdef0123456789abcdef';
export const MFA_KEY = 'mfa-key-0123456789abcdef0123456789abcdef';
export const SITE = 'https://support.example.test';
export const ACCOUNT = '11111111-1111-4111-8111-111111111111';

// A stub of chat's link endpoints. Records every request with its verified signature.
export async function startChatStub() {
  const stub = {
    received: [], fileHits: 0, changes: [], status: 200, files: new Map(),
    // Override per test: (req, body) => { status, json } | undefined
    handler: null,
  };
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/raw/')) {
      stub.fileHits++;
      const f = stub.files.get(url.pathname.slice(5));
      if (!f) { res.statusCode = 404; res.end(); return; }
      res.setHeader('Content-Type', 'text/html'); // a hostile upstream type: SOP must not pass it on
      res.setHeader('Content-Length', f.length);
      res.end(f);
      return;
    }
    const sig = req.headers['x-khaga-link-signature'] || '';
    const body = raw ? JSON.parse(raw) : null;
    stub.received.push({ path: url.pathname, sig, raw, body });
    const custom = stub.handler && stub.handler(url.pathname, body);
    const send = (status, json) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(json)); };
    if (custom) return send(custom.status, custom.json);
    if (url.pathname === '/api/support-link/v1/events') return send(stub.status, stub.status < 300 ? { ok: true } : { error: 'nope' });
    if (url.pathname === '/api/support-link/v1/changes') {
      const page = stub.changes.shift() || { events: [], next_cursor: body.cursor, has_more: false };
      return send(200, page);
    }
    if (url.pathname === '/api/support-link/v1/files/url') {
      if (!stub.files.has(body.attachment_id)) return send(404, { error: 'not_found' });
      return send(200, { url: `${stub.base}/raw/${body.attachment_id}`, expires_at: new Date(Date.now() + 300000).toISOString() });
    }
    send(404, { error: 'not_found' });
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  stub.base = `http://127.0.0.1:${server.address().port}`;
  stub.events = () => stub.received.filter((r) => r.path === '/api/support-link/v1/events').map((r) => r.body);
  stub.stop = () => new Promise((ok) => server.close(ok));
  return stub;
}

export function linkEnv(stub, over = {}) {
  return {
    LINK_SECRET_IN: SECRET_IN, LINK_SECRET_IN_NEXT: SECRET_IN_NEXT, LINK_SECRET_OUT: SECRET_OUT,
    CHAT_LINK_URL: stub ? stub.base : 'http://127.0.0.1:9', MFA_ENC_KEY: MFA_KEY, ...over,
  };
}

export async function setupCs({ env, stub, publicDir, content, linkLimiter } = {}) {
  const t = await setup({ publicUrl: SITE, env: env ?? linkEnv(stub), publicDir, content, linkLimiter });
  let n = 0;

  // POSTs a signed body to /link/v1/<path>.
  t.signed = async (path, value, { secret = SECRET_IN, at = Math.floor(Date.now() / 1000), header } = {}) => {
    const raw = typeof value === 'string' ? value : JSON.stringify(value);
    const res = await fetch(t.base + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Khaga-Link-Signature': header ?? signatureHeader(raw, secret, at) }, body: raw,
    });
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
  };
  t.event = (kind, data, over = {}) => ({
    event_id: randomUUID(), kind, occurred_at: new Date().toISOString(), account_id: ACCOUNT, conversation_id: over.conversation_id ?? null,
    seq: null, data, ...over,
  });
  t.send = (kind, data, over) => t.signed('/link/v1/events', t.event(kind, data, over));

  // A new customer ticket from chat. Returns { conversationId, key, number, messageId, attachmentId }.
  t.newTicket = async ({ topic = 'question', body = 'My broadcast is stuck', subject = 'Broadcast stuck', requester = {}, account = ACCOUNT, attachments = [], annotations } = {}) => {
    const conversationId = randomUUID();
    const messageId = randomUUID();
    const requesterId = requester.user_id ?? randomUUID();
    const r = await t.send('ticket.created', {
      requester: { user_id: requesterId, name: 'Priya Shah', email: `priya${++n}@customer.test`, role: 'owner', ...requester },
      workspace: { name: 'Acme Foods', plan: 'growth', sub_status: 'active', locale: 'en', tz: 'Asia/Kolkata' },
      ticket: { topic, subject },
      context: { path: '/broadcasts/42?token=secret#x', browser: 'Chrome 131', os: 'macOS', viewport: '1440x900', build: 'abc123' },
      messages: [
        { id: randomUUID(), kind: 'khaga', body: 'Khaga tried to help', occurred_at: new Date(Date.now() - 60000).toISOString() },
        { id: messageId, kind: 'customer', body, occurred_at: new Date().toISOString(), attachments, ...(annotations ? { annotations } : {}) },
      ],
    }, { conversation_id: conversationId, account_id: account });
    if (r.status !== 200) throw new Error(`ticket.created ${r.status} ${JSON.stringify(r.data)}`);
    const row = (await t.pool.query('SELECT number FROM cs_tickets WHERE conversation_id = $1 ORDER BY created_at DESC LIMIT 1', [conversationId])).rows[0];
    return { conversationId, number: row.number, key: `CS-${String(row.number).padStart(4, '0')}`, messageId, requesterId };
  };

  // A support member with MFA set up and verified in this session. Returns the tester plus { secret }.
  t.agent = async (role = 'agent', { name, queues = [1, 2, 3] } = {}) => {
    const who = await t.tester(name);
    // Approval already made them a member (agent, no queues): set the role for the test.
    await t.pool.query(`INSERT INTO cs_agents (user_id, role, display_name) VALUES ($1, $2, $3)
      ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name`, [who.id, role, who.name]);
    if (queues.length) await t.pool.query('INSERT INTO cs_agent_queues (user_id, queue_id) SELECT $1, unnest($2::int[])', [who.id, queues]);
    const h = { headers: { Origin: SITE } };
    const e = await who.client.post('/api/cs/mfa/enroll', {}, h);
    if (e.status !== 200) throw new Error(`enroll ${e.status} ${JSON.stringify(e.data)}`);
    const secret = base32Decode(e.data.secret);
    const c = await who.client.post('/api/cs/mfa/confirm', { code: totp(secret, Math.floor(Date.now() / 1000)) }, h);
    if (c.status !== 200) throw new Error(`confirm ${c.status}`);
    who.secret = secret;
    who.recoveryCodes = c.data.recoveryCodes;
    // Requests from the support site, as the browser would send them.
    const raw = who.client;
    who.cs = {
      get: (p) => raw.get(p),
      post: (p, b) => raw.post(p, b ?? {}, h),
      patch: (p, b) => raw.patch(p, b, h),
      put: (p, b) => raw.put(p, b, h),
      del: (p) => raw.del(p, h),
    };
    return who;
  };
  // An approved Quality Hub user whose support row is turned off (not on the support team).
  t.outsider = async (name) => {
    const who = await t.tester(name);
    await t.pool.query('UPDATE cs_agents SET active = false WHERE user_id = $1', [who.id]);
    return who;
  };
  t.ticketRow = async (key) => (await t.pool.query('SELECT * FROM cs_tickets WHERE number = $1', [Number(key.slice(3))])).rows[0];
  t.outbox = async (kind) => (await t.pool.query(`SELECT * FROM cs_outbox ${kind ? 'WHERE kind = $1' : ''} ORDER BY seq_no`, kind ? [kind] : [])).rows;
  return t;
}

export { kidOf, signatureHeader };

// Captures console output while fn runs.
export async function captureLogs(fn) {
  const lines = [];
  const orig = { log: console.log, warn: console.warn, error: console.error };
  for (const k of Object.keys(orig)) console[k] = (...a) => lines.push(a.join(' '));
  try { await fn(); } finally { Object.assign(console, orig); }
  return lines.join('\n');
}
