import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setupCs, startChatStub, linkEnv, captureLogs, SECRET_OUT, ACCOUNT } from './cs.helpers.js';
import { deliverOnce, pullChanges, retryDelayMs, MAX_ATTEMPTS, startLinkWorker } from '../server/cs/outbox.js';
import { linkConfig, verifySignature, kidOf } from '../server/cs/link.js';
import { autoClose } from '../server/cs/core.js';

let t, stub, cfg, agent;
before(async () => {
  stub = await startChatStub();
  t = await setupCs({ stub });
  cfg = linkConfig(linkEnv(stub));
  agent = await t.agent('lead', { name: 'Asha Rao' });
});
after(async () => { await t.stop(); await stub.stop(); });

// Every pending row due now (the lease and backoff are moved for the test).
const due = () => t.pool.query(`UPDATE cs_outbox SET next_attempt_at = now() WHERE status = 'pending'`);
const drain = async () => { for (let i = 0; i < 30; i++) { await due(); const r = await deliverOnce(t.pool, cfg); if (!r.claimed) break; } };
const version = async (key) => (await t.ticketRow(key)).version;

test('backoff schedule matches chat: 10 s to 4 h, 8 attempts', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 20].map((n) => retryDelayMs(n) / 1000), [10, 60, 300, 1200, 3600, 7200, 14400, 14400, 14400]);
  assert.equal(MAX_ATTEMPTS, 8);
});

test('signed ticket.created → agent reply → stub chat receives signed events in order → delivered mark', async () => {
  stub.received.length = 0;
  const tk = await t.newTicket();
  await agent.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: agent.id, version: await version(tk.key) });
  const r = await agent.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'Fixed it for you.', version: await version(tk.key), status: 'solved' });
  assert.equal(r.status, 201);
  await drain();
  const keys = new Map([[kidOf(SECRET_OUT), SECRET_OUT]]);
  const mine = stub.received.filter((x) => x.path === '/api/support-link/v1/events' && x.body.conversation_id === tk.conversationId);
  for (const x of mine) assert.ok(verifySignature(x.sig, x.raw, keys, Math.floor(Date.now() / 1000)).ok);
  assert.deepEqual(mine.map((x) => x.body.kind), ['ticket.queued', 'ticket.assigned', 'staff.message.created', 'ticket.status', 'csat.requested']);
  assert.deepEqual(mine.map((x) => x.body.seq), [1, 2, 3, 4, 5]);
  const msg = (await t.pool.query('SELECT delivery FROM cs_messages WHERE id = $1', [r.data.messageId])).rows[0];
  assert.equal(msg.delivery, 'delivered');
  const st = (await t.pool.query('SELECT last_out_at FROM cs_link_state')).rows[0];
  assert.ok(st.last_out_at);
});

test('two senders never send the same row twice', async () => {
  await drain();
  stub.received.length = 0;
  for (let i = 0; i < 6; i++) await t.newTicket();
  await due();
  const [a, b] = await Promise.all([deliverOnce(t.pool, cfg), deliverOnce(t.pool, cfg)]);
  assert.equal(a.claimed + b.claimed, 6);
  // A second round right away finds nothing: the claimed rows are delivered or leased.
  const c = await deliverOnce(t.pool, cfg);
  assert.equal(c.claimed, 0);
  const ids = stub.events().map((e) => e.event_id);
  assert.equal(ids.length, 6);
  assert.equal(new Set(ids).size, 6);
});

test('failures back off, give up after 8 attempts as failed, are never auto-cleared, and Retry redelivers', async () => {
  await drain();
  const tk = await t.newTicket();
  await agent.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: agent.id, version: await version(tk.key) });
  await drain();
  stub.status = 503;
  const r = await agent.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'SECRET-REPLY-BODY', version: await version(tk.key) });
  const row = await t.ticketRow(tk.key);
  let logs = '';
  logs += await captureLogs(async () => { await due(); await deliverOnce(t.pool, cfg); });
  let ob = (await t.pool.query(`SELECT * FROM cs_outbox WHERE message_id = $1`, [r.data.messageId])).rows[0];
  assert.deepEqual([ob.status, ob.attempts, ob.last_error], ['pending', 1, 'http_503']);
  const wait = (new Date(ob.next_attempt_at) - Date.now()) / 1000;
  assert.ok(wait > 5 && wait <= 11, `first retry in about 10 s, got ${wait}`);
  // A later event of the same thread waits behind it.
  await agent.cs.post(`/api/cs/tickets/${tk.key}/status`, { status: 'pending', version: await version(tk.key) });
  for (let i = 2; i <= 8; i++) {
    logs += await captureLogs(async () => { await due(); await deliverOnce(t.pool, cfg); });
  }
  ob = (await t.pool.query(`SELECT * FROM cs_outbox WHERE message_id = $1`, [r.data.messageId])).rows[0];
  assert.deepEqual([ob.status, ob.attempts], ['failed', 8]);
  const later = (await t.pool.query(`SELECT status, attempts FROM cs_outbox WHERE ticket_id = $1 AND kind = 'ticket.status'`, [row.id])).rows[0];
  assert.equal(later.status, 'pending');
  assert.ok(!logs.includes('SECRET-REPLY-BODY'));
  assert.match(logs, /link: send failed http_503/);
  assert.equal((await t.pool.query('SELECT delivery FROM cs_messages WHERE id = $1', [r.data.messageId])).rows[0].delivery, 'failed');
  // The ticket shows it as undelivered; health counts it.
  const d = (await agent.cs.get(`/api/cs/tickets/${tk.key}`)).data;
  assert.equal(d.messages.find((m) => m.id === r.data.messageId).delivery, 'failed');
  assert.equal(d.undelivered.length, 1);
  const h = (await t.admin.get('/api/cs/link/health')).status; // the SOP admin has no support grant
  assert.equal(h, 404);
  stub.status = 200;
  // Failed stays failed however long the worker runs.
  await due(); await deliverOnce(t.pool, cfg);
  assert.equal((await t.pool.query(`SELECT status FROM cs_outbox WHERE event_id = $1`, [ob.event_id])).rows[0].status, 'failed');

  const retry = await agent.cs.post(`/api/cs/link/outbox/${ob.event_id}/retry`);
  assert.equal(retry.status, 204);
  assert.equal((await t.pool.query('SELECT delivery FROM cs_messages WHERE id = $1', [r.data.messageId])).rows[0].delivery, 'pending');
  await drain();
  assert.equal((await t.pool.query(`SELECT status FROM cs_outbox WHERE event_id = $1`, [ob.event_id])).rows[0].status, 'delivered');
  assert.equal((await t.pool.query('SELECT delivery FROM cs_messages WHERE id = $1', [r.data.messageId])).rows[0].delivery, 'delivered');
  assert.equal((await t.pool.query(`SELECT status FROM cs_outbox WHERE ticket_id = $1 AND kind = 'ticket.status'`, [row.id])).rows[0].status, 'delivered');
  assert.equal((await agent.cs.post(`/api/cs/link/outbox/${ob.event_id}/retry`)).status, 404, 'only failed rows can be retried');
});

test('two failed replies on one ticket: each entry names its message and each Retry resends its own event', async () => {
  await drain();
  const admin = await t.agent('admin', { name: 'Retry Admin' });
  const tk = await t.newTicket();
  await agent.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: agent.id, version: await version(tk.key) });
  await drain();
  const r1 = await agent.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'SECRET-FIRST-REPLY', version: await version(tk.key) });
  const r2 = await agent.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'SECRET-SECOND-REPLY', version: await version(tk.key) });
  const ids = [r1.data.messageId, r2.data.messageId];
  // Both sends used up their attempts (as the worker leaves them after the 8th failure).
  await t.pool.query(`UPDATE cs_outbox SET status = 'failed', attempts = 8, last_error = 'http_503' WHERE message_id = ANY($1::uuid[])`, [ids]);
  await t.pool.query(`UPDATE cs_messages SET delivery = 'failed' WHERE id = ANY($1::uuid[])`, [ids]);
  const ev = new Map((await t.pool.query(`SELECT message_id, event_id FROM cs_outbox WHERE message_id = ANY($1::uuid[])`, [ids])).rows.map((x) => [x.message_id, x.event_id]));

  const d = (await agent.cs.get(`/api/cs/tickets/${tk.key}`)).data;
  assert.deepEqual(d.undelivered.map((u) => [u.messageId, u.eventId]), ids.map((id) => [id, ev.get(id)]));
  for (const u of d.undelivered) assert.deepEqual(Object.keys(u).sort(), ['attempts', 'createdAt', 'eventId', 'kind', 'lastError', 'messageId']);
  const h = (await admin.cs.get('/api/cs/link/health')).data;
  const mine = h.failed.filter((f) => f.ticketKey === tk.key);
  assert.deepEqual(new Set(mine.map((f) => `${f.messageId}:${f.eventId}`)), new Set(ids.map((id) => `${id}:${ev.get(id)}`)));
  for (const f of mine) assert.deepEqual(Object.keys(f).sort(), ['attempts', 'createdAt', 'eventId', 'kind', 'lastError', 'messageId', 'ticketKey']);
  const raw = JSON.stringify({ undelivered: d.undelivered, failed: h.failed });
  assert.ok(!raw.includes('SECRET-'), 'no message text in the failed lists');

  // The page's Retry mapping (sop-src/cs/logic.js) gives each failed reply its own event.
  const { readFileSync } = await import('node:fs');
  const L = new Function(`${readFileSync(new URL('../sop-src/cs/logic.js', import.meta.url), 'utf8')}
return CSL;`)();
  const target = (id) => L.undeliveredFor(d.messages.find((m) => m.id === id), d.undelivered).eventId;
  assert.equal(target(ids[0]), ev.get(ids[0]));
  assert.equal(target(ids[1]), ev.get(ids[1]));

  // Retrying the second reply requeues only the second reply.
  assert.equal((await agent.cs.post(`/api/cs/link/outbox/${target(ids[1])}/retry`)).status, 204);
  const state = async () => (await t.pool.query('SELECT id, delivery FROM cs_messages WHERE id = ANY($1::uuid[])', [ids])).rows.reduce((o, x) => ({ ...o, [x.id]: x.delivery }), {});
  assert.deepEqual(await state(), { [ids[0]]: 'failed', [ids[1]]: 'pending' });
  const left = (await agent.cs.get(`/api/cs/tickets/${tk.key}`)).data.undelivered;
  assert.deepEqual(left.map((u) => u.messageId), [ids[0]]);
  assert.equal((await agent.cs.post(`/api/cs/link/outbox/${target(ids[0])}/retry`)).status, 204);
  assert.deepEqual(await state(), { [ids[0]]: 'pending', [ids[1]]: 'pending' });
  await drain();
  assert.deepEqual(await state(), { [ids[0]]: 'delivered', [ids[1]]: 'delivered' });
});

test('a timeout counts as a failure and the row is redelivered safely', async () => {
  await drain();
  await t.newTicket();
  stub.handler = (path) => (path === '/api/support-link/v1/events' ? { status: 200, json: { ok: true } } : undefined);
  const slow = { ...cfg };
  // Point the sender at a port that accepts but never answers.
  const { createServer } = await import('node:http');
  const hang = createServer(() => {});
  await new Promise((ok) => hang.listen(0, '127.0.0.1', ok));
  slow.chatUrl = `http://127.0.0.1:${hang.address().port}`;
  const started = Date.now();
  await due();
  await captureLogs(() => deliverOnce(t.pool, slow, { limit: 1 }));
  assert.ok(Date.now() - started < 9000);
  hang.closeAllConnections();
  await new Promise((ok) => hang.close(ok));
  const ob = (await t.pool.query(`SELECT * FROM cs_outbox WHERE last_error = 'timeout'`)).rows;
  assert.equal(ob.length, 1);
  stub.handler = null;
  await drain();
  assert.equal((await t.pool.query(`SELECT status FROM cs_outbox WHERE event_id = $1`, [ob[0].event_id])).rows[0].status, 'delivered');
});

test('kill switch: with LINK_ENABLED=false nothing is sent and rows wait', async () => {
  await drain();
  const off = linkConfig(linkEnv(stub, { LINK_ENABLED: 'false' }));
  await t.newTicket();
  await due();
  assert.deepEqual(await deliverOnce(t.pool, off), { claimed: 0, delivered: 0, failed: 0 });
  assert.ok((await t.pool.query(`SELECT count(*)::int AS n FROM cs_outbox WHERE status = 'pending'`)).rows[0].n > 0);
  await drain();
});

test('catch-up pull fills a gap, saves the cursor and dedupes events already received', async () => {
  const tk = await t.newTicket();
  const missed = t.event('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'the one that got lost', occurred_at: new Date().toISOString() } }, { conversation_id: tk.conversationId, seq: 3 });
  const already = t.event('ping', {});
  assert.equal((await t.signed('/link/v1/events', already)).status, 200);
  stub.changes.push({ events: [already, missed], next_cursor: 'c1', has_more: true });
  stub.changes.push({ events: [], next_cursor: 'c2', has_more: false });
  const r = await pullChanges(t.pool, cfg);
  assert.deepEqual([r.applied, r.duplicates, r.error], [1, 1, null]);
  const row = await t.ticketRow(tk.key);
  assert.equal((await t.pool.query(`SELECT count(*)::int AS n FROM cs_messages WHERE ticket_id = $1 AND body = 'the one that got lost'`, [row.id])).rows[0].n, 1);
  assert.equal((await t.pool.query('SELECT changes_cursor FROM cs_link_state')).rows[0].changes_cursor, 'c2');
  const pulls = stub.received.filter((x) => x.path === '/api/support-link/v1/changes');
  assert.deepEqual(pulls.slice(-2).map((x) => x.body.cursor), [null, 'c1']);
  // An event that cannot be applied stops the pull and keeps the cursor before it.
  stub.changes.push({ events: [t.event('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'x', occurred_at: new Date().toISOString() } }, { conversation_id: randomUUID() })], next_cursor: 'c3', has_more: false });
  const r2 = await captureLogs(async () => { const x = await pullChanges(t.pool, cfg); assert.equal(x.error, 'unknown_conversation'); });
  assert.match(r2, /pull refused unknown_conversation/);
  assert.equal((await t.pool.query('SELECT changes_cursor FROM cs_link_state')).rows[0].changes_cursor, 'c2');
});

test('attachment proxy: streams chat\'s file with safe headers; never exposes the storage URL', async () => {
  const fileId = randomUUID();
  const pdfId = randomUUID();
  const tk = await t.newTicket({ attachments: [
    { id: fileId, kind: 'screenshot', name: 'shot.png', mime: 'image/png', size: 9 },
    { id: pdfId, kind: 'file', name: 'naïve "report".html', mime: 'text/html', size: 20 },
  ] });
  stub.files.set(fileId, Buffer.from('PNGBYTES!'));
  stub.files.set(pdfId, Buffer.from('<script>x</script>'));
  let r = await agent.cs.get(`/api/cs/attachments/${fileId}`);
  assert.equal(r.status, 200);
  assert.equal(Buffer.from(r.data).toString(), 'PNGBYTES!');
  assert.equal(r.headers.get('content-type'), 'image/png');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('content-security-policy'), "default-src 'none'; sandbox");
  assert.match(r.headers.get('content-disposition'), /^inline; filename="shot.png"/);
  assert.equal(r.headers.get('cache-control'), 'private, no-store');
  // An unsafe type is served as a download of opaque bytes, whatever chat's storage says.
  r = await agent.cs.get(`/api/cs/attachments/${pdfId}`);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'application/octet-stream');
  assert.match(r.headers.get('content-disposition'), /^attachment; filename="na_ve _report_.html"; filename\*=UTF-8''na%C3%AFve%20%22report%22.html$/);
  const req = stub.received.filter((x) => x.path === '/api/support-link/v1/files/url').at(-1);
  assert.deepEqual(Object.keys(req.body).sort(), ['account_id', 'attachment_id', 'conversation_id']);
  assert.equal(req.body.account_id, ACCOUNT);
  // Unknown ids, other agents' tickets and missing upstream files are 404.
  assert.equal((await agent.cs.get(`/api/cs/attachments/${randomUUID()}`)).status, 404);
  const gone = randomUUID();
  await t.newTicket({ attachments: [{ id: gone, kind: 'file', name: 'a.txt', mime: 'text/plain', size: 1 }] });
  assert.equal((await agent.cs.get(`/api/cs/attachments/${gone}`)).status, 404);
  const other = await t.agent('agent', { name: 'Other Agent', queues: [] });
  assert.equal((await other.cs.get(`/api/cs/attachments/${fileId}`)).status, 404);
  // A file larger than its recorded size is cut off.
  const big = randomUUID();
  await t.newTicket({ attachments: [{ id: big, kind: 'file', name: 'b.txt', mime: 'text/plain', size: 3 }] });
  stub.files.set(big, Buffer.from('more than three bytes'));
  assert.equal((await agent.cs.get(`/api/cs/attachments/${big}`)).status, 502);
  assert.ok(tk.key);
});

test('attachment proxy answers 503 when the link is off', async () => {
  const off = await setupCs({ env: linkEnv(null, { LINK_ENABLED: 'false' }) });
  try {
    const a = await off.agent('admin', { name: 'Off Admin' });
    await off.pool.query(`INSERT INTO cs_tickets (id, conversation_id, account_id) VALUES ('00000000-0000-4000-8000-0000000000aa', gen_random_uuid(), gen_random_uuid())`);
    const id = randomUUID();
    await off.pool.query(`INSERT INTO cs_attachments (id, ticket_id, name, mime, size) VALUES ($1, '00000000-0000-4000-8000-0000000000aa', 'x.txt', 'text/plain', 1)`, [id]);
    const r = await a.cs.get(`/api/cs/attachments/${id}`);
    assert.deepEqual([r.status, r.data.error], [503, 'link_disabled']);
    const h = await a.cs.get('/api/cs/link/health');
    assert.deepEqual([h.data.inboundEnabled, h.data.outboundEnabled], [false, false]);
  } finally {
    await off.stop();
  }
});

test('link health, test connection and auto-close', async () => {
  const admin = await t.agent('admin', { name: 'Health Admin' });
  const h = await admin.cs.get('/api/cs/link/health');
  assert.equal(h.status, 200);
  assert.deepEqual([h.data.inboundEnabled, h.data.outboundEnabled], [true, true]);
  assert.ok('pending' in h.data.outbox && 'failed' in h.data.outbox);
  assert.equal((await agent.cs.get('/api/cs/link/health')).status, 403);
  const p = await admin.cs.post('/api/cs/link/test');
  assert.deepEqual(p.data, { ok: true, status: 200 });
  assert.equal(stub.events().at(-1).kind, 'ping');

  const tk = await t.newTicket();
  await t.pool.query(`UPDATE cs_tickets SET status = 'solved', solved_at = now() - interval '5 days' WHERE number = $1`, [tk.number]);
  assert.ok(await autoClose(t.pool) >= 1);
  const row = await t.ticketRow(tk.key);
  assert.equal(row.status, 'closed');
  const last = (await t.outbox('ticket.status')).filter((o) => o.ticket_id === row.id).at(-1);
  assert.deepEqual([last.payload.data.status, last.payload.data.agent_ref], ['closed', null]);
});

test('the worker loop delivers on its own and stops cleanly', async () => {
  await drain();
  stub.received.length = 0;
  await t.newTicket();
  await due();
  const stop = startLinkWorker(t.pool, linkEnv(stub), { intervalMs: 20, pullMs: 1e9, houseMs: 1e9 });
  for (let i = 0; i < 100 && !stub.events().length; i++) await new Promise((ok) => setTimeout(ok, 20));
  await stop();
  assert.equal(stub.events().length, 1);
});
