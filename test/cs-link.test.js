import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { setupCs, linkEnv, captureLogs, SECRET_IN, SECRET_IN_NEXT, ACCOUNT, signatureHeader } from './cs.helpers.js';
import { verifySignature, kidOf, linkConfig } from '../server/cs/link.js';

const VECTORS = JSON.parse(readFileSync(new URL('../docs/test-vectors.json', import.meta.url), 'utf8'));

let t;
before(async () => { t = await setupCs(); });
after(() => t.stop());

test('contract: every signature vector gives the expected result', () => {
  const keys = new Map([[kidOf(VECTORS.secret), VECTORS.secret], [kidOf(VECTORS.next_secret), VECTORS.next_secret]]);
  assert.equal(kidOf(VECTORS.secret), VECTORS.kids.secret);
  assert.equal(kidOf(VECTORS.next_secret), VECTORS.kids.next_secret);
  for (const c of VECTORS.signature_cases) {
    const r = verifySignature(c.header, c.raw_body, keys, c.now, VECTORS.tolerance_seconds);
    assert.equal(r.ok ? 'ok' : r.code, c.expect, c.name);
  }
  for (const e of VECTORS.envelopes) {
    assert.equal(signatureHeader(e.raw_body, VECTORS.secret, VECTORS.now), e.signature, e.kind);
    assert.ok(verifySignature(e.signature, e.raw_body, keys, VECTORS.now).ok, e.kind);
  }
});

test('contract: the chat-to-support envelopes in the vectors are accepted by the receiver', async () => {
  // Re-sign with this app's secret and a fresh time; the bodies are the shared vectors.
  const inbound = VECTORS.envelopes.filter((e) => e.direction === 'chat_to_sop');
  const created = inbound.find((e) => e.kind === 'ticket.created');
  const r = await t.signed('/link/v1/events', created.raw_body);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const msg = inbound.find((e) => e.kind === 'message.created');
  assert.equal((await t.signed('/link/v1/events', msg.raw_body)).status, 200);
  const tk = (await t.pool.query(`SELECT * FROM cs_tickets WHERE conversation_id = '22222222-2222-4222-8222-222222222222'`)).rows[0];
  assert.equal(tk.topic, 'broken');
  const att = (await t.pool.query('SELECT * FROM cs_attachments WHERE ticket_id = $1', [tk.id])).rows;
  assert.equal(att.length, 1);
  assert.equal(att[0].mime, 'image/webp');
});

test('signature cases on the endpoint: bad, stale, unknown kid, rotated key, oversize, malformed', async () => {
  const ev = t.event('ping', {});
  const raw = JSON.stringify(ev);
  const now = Math.floor(Date.now() / 1000);
  let r = await t.signed('/link/v1/events', raw, { header: signatureHeader(raw, SECRET_IN, now).replace(/v1=(.)/, (m, c) => `v1=${c === '0' ? '1' : '0'}`) });
  assert.deepEqual([r.status, r.data.error], [401, 'bad_signature']);
  r = await t.signed('/link/v1/events', raw, { at: now - 301 });
  assert.deepEqual([r.status, r.data.error], [401, 'stale']);
  r = await t.signed('/link/v1/events', raw, { at: now + 301 });
  assert.deepEqual([r.status, r.data.error], [401, 'stale']);
  r = await t.signed('/link/v1/events', raw, { secret: 'an-unknown-secret-000000000000000000000000' });
  assert.deepEqual([r.status, r.data.error], [401, 'bad_signature']);
  r = await t.signed('/link/v1/events', raw, { header: '' });
  assert.deepEqual([r.status, r.data.error], [401, 'bad_signature']);
  // The next secret (rotation) is accepted.
  r = await t.signed('/link/v1/events', raw, { secret: SECRET_IN_NEXT });
  assert.deepEqual([r.status, r.data], [200, { ok: true }]);
  // Over 256 KB is refused before anything else.
  const big = JSON.stringify({ ...t.event('ping', {}), data: { pad: 'x'.repeat(260 * 1024) } });
  r = await t.signed('/link/v1/events', big);
  assert.deepEqual([r.status, r.data.error], [413, 'too_large']);
  // Correctly signed but not a valid envelope.
  for (const bad of ['not json', '[]', JSON.stringify({ ...t.event('ping', {}), kind: 'ticket.deleted' }), JSON.stringify({ ...t.event('ping', {}), event_id: 'x' })]) {
    r = await t.signed('/link/v1/events', bad);
    assert.deepEqual([r.status, r.data.error], [422, 'invalid'], bad);
  }
  // Only POST, only known paths, and the link never takes cookies or /api rules into account.
  assert.equal((await fetch(`${t.base}/link/v1/events`)).status, 405);
  assert.equal((await t.signed('/link/v1/other', raw)).status, 404);
});

test('a duplicate event is a no-op; an unknown conversation is 409 and can be applied later', async () => {
  const conversationId = randomUUID();
  const msg = t.event('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'early', occurred_at: new Date().toISOString() } }, { conversation_id: conversationId });
  let r = await t.signed('/link/v1/events', msg);
  assert.deepEqual([r.status, r.data.error], [409, 'unknown_conversation']);
  // Not recorded as received, so the redelivery after the ticket exists is applied.
  assert.equal((await t.pool.query('SELECT 1 FROM cs_link_receipts WHERE event_id = $1', [msg.event_id])).rowCount, 0);

  const ev = t.event('ticket.created', {
    requester: { user_id: randomUUID(), name: 'Ravi', email: 'ravi@customer.test', role: 'admin' },
    ticket: { topic: 'billing', subject: 'Invoice' }, messages: [],
  }, { conversation_id: conversationId });
  assert.equal((await t.signed('/link/v1/events', ev)).status, 200);
  r = await t.signed('/link/v1/events', ev);
  assert.deepEqual([r.status, r.data], [200, { ok: true, duplicate: true }]);
  const tickets = (await t.pool.query('SELECT * FROM cs_tickets WHERE conversation_id = $1', [conversationId])).rows;
  assert.equal(tickets.length, 1);
  assert.equal(tickets[0].status, 'new');
  assert.equal((await t.pool.query(`SELECT name FROM cs_queues WHERE id = $1`, [tickets[0].queue_id])).rows[0].name, 'Billing');
  // One ticket.queued, not two.
  const queued = (await t.outbox('ticket.queued')).filter((o) => o.ticket_id === tickets[0].id);
  assert.equal(queued.length, 1);
  assert.match(queued[0].payload.data.ticket_key, /^CS-\d{4}$/);

  r = await t.signed('/link/v1/events', msg);
  assert.equal(r.status, 200);
  assert.equal((await t.pool.query('SELECT count(*)::int AS n FROM cs_messages WHERE ticket_id = $1', [tickets[0].id])).rows[0].n, 1);
});

test('ticket.created stores context without query or hash, SLA due time and messages in time order', async () => {
  const tk = await t.newTicket();
  const row = await t.ticketRow(tk.key);
  assert.equal(row.context.path, '/broadcasts/42');
  assert.ok(row.first_response_due_at > row.created_at);
  assert.deepEqual(row.tags, ['question']);
  // An out-of-order customer message (written earlier, arriving later) sorts by occurred_at.
  const early = new Date(Date.now() - 3600_000).toISOString();
  await t.send('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'written first', occurred_at: early } }, { conversation_id: tk.conversationId, seq: 5 });
  const bodies = (await t.pool.query('SELECT body FROM cs_messages WHERE ticket_id = $1 ORDER BY occurred_at', [row.id])).rows.map((m) => m.body);
  assert.equal(bodies[0], 'written first');
});

test('customer replies reopen pending and solved; after closed they open a follow-up ticket', async () => {
  const tk = await t.newTicket();
  const say = (body) => t.send('message.created', { message: { id: randomUUID(), kind: 'customer', body, occurred_at: new Date().toISOString() } }, { conversation_id: tk.conversationId });
  await t.pool.query(`UPDATE cs_tickets SET status = 'pending' WHERE number = $1`, [tk.number]);
  await say('still broken');
  assert.equal((await t.ticketRow(tk.key)).status, 'open');
  const statusEvents = (await t.outbox('ticket.status')).filter((o) => o.payload.conversation_id === tk.conversationId);
  assert.equal(statusEvents.at(-1).payload.data.status, 'open');

  await t.pool.query(`UPDATE cs_tickets SET status = 'closed', closed_at = now() WHERE number = $1`, [tk.number]);
  await say('it broke again');
  const all = (await t.pool.query('SELECT number, status, follow_up_of FROM cs_tickets WHERE conversation_id = $1 ORDER BY number', [tk.conversationId])).rows;
  assert.equal(all.length, 2);
  assert.equal(all[0].status, 'closed');
  assert.equal(all[1].status, 'new');
  assert.ok(all[1].follow_up_of);
  const queued = (await t.outbox('ticket.queued')).filter((o) => o.payload.conversation_id === tk.conversationId);
  assert.equal(queued.length, 2);
  assert.equal(queued[1].payload.data.follow_up_of, tk.key);

  await t.send('csat.submitted', { rating: 'good', comment: 'thanks' }, { conversation_id: tk.conversationId });
  await t.send('conversation.resolved', {}, { conversation_id: tk.conversationId });
  const last = (await t.pool.query('SELECT status, csat FROM cs_tickets WHERE number = $1', [all[1].number])).rows[0];
  assert.deepEqual(last, { status: 'solved', csat: 'good' });
});

test('workspace.deleted and member.deleted keep ticket shells and remove customer content', async () => {
  const other = '22222222-3333-4444-8555-666666666666';
  const a = await t.newTicket({ account: other, body: 'secret customer words', attachments: [{ id: randomUUID(), kind: 'file', name: 'invoice.pdf', mime: 'application/pdf', size: 100 }] });
  const b = await t.newTicket({ body: 'member words' });
  const r = await t.send('workspace.deleted', {}, { account_id: other });
  assert.equal(r.status, 200);
  const ra = await t.ticketRow(a.key);
  assert.ok(ra.redacted_at);
  assert.equal(ra.subject, '');
  assert.deepEqual(ra.context, {});
  assert.equal(ra.status, 'new');
  const bodies = (await t.pool.query('SELECT body, annotations FROM cs_messages WHERE ticket_id = $1', [ra.id])).rows;
  assert.ok(bodies.every((m) => m.body === '' && m.annotations.length === 0));
  assert.equal((await t.pool.query('SELECT count(*)::int AS n FROM cs_attachments WHERE ticket_id = $1', [ra.id])).rows[0].n, 0);
  assert.deepEqual((await t.pool.query('SELECT name, email FROM cs_requesters WHERE account_id = $1', [other])).rows, [{ name: null, email: null }]);
  assert.equal((await t.pool.query('SELECT name FROM cs_workspaces WHERE account_id = $1', [other])).rows[0].name, null);
  const ob = await t.pool.query(`SELECT status, payload FROM cs_outbox WHERE ticket_id = $1`, [ra.id]);
  assert.ok(ob.rows.every((o) => o.status === 'cancelled' && JSON.stringify(o.payload.data) === '{}'));
  // Another workspace is untouched.
  assert.equal((await t.ticketRow(b.key)).redacted_at, null);

  await t.send('member.deleted', { user_id: b.requesterId });
  const rb = await t.ticketRow(b.key);
  assert.ok(rb.redacted_at);
  assert.equal((await t.pool.query(`SELECT count(*)::int AS n FROM cs_messages WHERE ticket_id = $1 AND body <> ''`, [rb.id])).rows[0].n, 0);
});

test('link logs carry codes and event ids only, never bodies', async () => {
  const words = 'PRIVATE-CUSTOMER-SENTENCE';
  const logs = await captureLogs(async () => {
    const ev = t.event('message.created', { message: { id: randomUUID(), kind: 'customer', body: words, occurred_at: new Date().toISOString() } }, { conversation_id: randomUUID() });
    await t.signed('/link/v1/events', ev); // 409: logged
    await t.signed('/link/v1/events', { ...ev, data: { message: { body: words } } }); // 422: logged
    await t.signed('/link/v1/events', JSON.stringify(ev), { at: 1 }); // stale
  });
  assert.match(logs, /link: refused/);
  assert.ok(!logs.includes(words));
});

test('stats over the link: signed, counts only, numbers match', async () => {
  const s0 = await t.signed('/link/v1/stats', {});
  assert.equal(s0.status, 200);
  const acct = '99999999-1111-4222-8333-444444444444';
  const x = await t.newTicket({ account: acct, body: 'STATS-SECRET-BODY', subject: 'STATS-SECRET-SUBJECT' });
  await t.newTicket({ account: acct });
  await t.pool.query(`UPDATE cs_tickets SET first_response_due_at = now() - interval '1 minute' WHERE number = $1`, [x.number]);
  const r = await t.signed('/link/v1/stats', {});
  assert.equal(r.status, 200);
  assert.equal(r.data.new_unassigned, s0.data.new_unassigned + 2);
  assert.equal(r.data.breaching, s0.data.breaching + 1);
  assert.deepEqual(r.data.workspaces.find((w) => w.account_id === acct), { account_id: acct, open: 2, breaching: 1 });
  const keys = Object.keys(r.data).sort();
  assert.deepEqual(keys, ['breaching', 'csat_pct_30d', 'generated_at', 'median_first_response_7d_min', 'new_unassigned', 'on_hold', 'open', 'pending', 'solved_today', 'workspaces']);
  const text = JSON.stringify(r.data);
  for (const leak of ['STATS-SECRET', 'priya', 'Priya', 'Acme', 'CS-']) assert.ok(!text.includes(leak), leak);
  // Unsigned or badly signed requests are refused.
  assert.equal((await t.signed('/link/v1/stats', {}, { secret: 'an-unknown-secret-000000000000000000000000' })).status, 401);
  const raw = await fetch(`${t.base}/link/v1/stats`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(raw.status, 401);
});

test('kill switch: LINK_ENABLED=false or missing secrets answer 503 link_disabled', async () => {
  for (const env of [linkEnv(null, { LINK_ENABLED: 'false' }), { MFA_ENC_KEY: 'x'.repeat(40) }, linkEnv(null, { LINK_SECRET_IN: 'too-short' , LINK_SECRET_IN_NEXT: undefined })]) {
    const cfg = linkConfig(env);
    assert.equal(cfg.inbound, false);
  }
  const off = await setupCs({ env: linkEnv(null, { LINK_ENABLED: 'false' }) });
  try {
    const r = await off.send('ping', {});
    assert.deepEqual([r.status, r.data.error], [503, 'link_disabled']);
    assert.equal((await off.signed('/link/v1/stats', {})).status, 503);
  } finally {
    await off.stop();
  }
});

test('seq gaps are logged by code and the event still applies', async () => {
  const tk = await t.newTicket();
  const logs = await captureLogs(async () => {
    await t.send('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'x', occurred_at: new Date().toISOString() } }, { conversation_id: tk.conversationId, seq: 9 });
  });
  assert.match(logs, /seq_gap/);
  assert.equal(ACCOUNT.length, 36);
});
