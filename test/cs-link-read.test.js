// Read endpoints for chat's platform console (PR S4): POST /link/v1/tickets (live ticket list, paged)
// and POST /link/v1/team (the support team with load). Signed like events, read-only, staff data and
// ticket shells only, and the shared vectors.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setupCs, linkEnv, captureLogs, SECRET_IN, signatureHeader } from './cs.helpers.js';
import {
  verifySignature, kidOf, parseTicketsRequest, parseTeamRequest, decodeTicketCursor, encodeTicketCursor, TICKETS_PAGE,
} from '../server/cs/link.js';
import { RateLimiter } from '../server/security.js';

const VECTORS = JSON.parse(readFileSync(new URL('../docs/test-vectors.json', import.meta.url), 'utf8'));
const TK = VECTORS.tickets_list;
const TM = VECTORS.team_list;

let t;
before(async () => { t = await setupCs(); });
after(() => t.stop());

const tickets = (body = {}, opts) => t.signed('/link/v1/tickets', body, opts);
const team = (body = {}, opts) => t.signed('/link/v1/team', body, opts);

// Every page from the first, following next_cursor.
async function allPages(s) {
  const pages = [];
  let cursor;
  for (let i = 0; i < 50; i++) {
    const r = await s.signed('/link/v1/tickets', cursor ? { cursor } : {});
    assert.equal(r.status, 200, JSON.stringify(r.data));
    pages.push(r.data.tickets);
    cursor = r.data.next_cursor;
    if (!cursor) return pages;
  }
  throw new Error('paging did not end');
}

// ---------- shared vectors ----------
test('vectors: the tickets and team requests are signed like events', () => {
  const keys = new Map([[kidOf(VECTORS.secret), VECTORS.secret]]);
  for (const [raw, sig] of [[TK.raw_body, TK.signature], [TK.next_page_raw_body, TK.next_page_signature], [TM.raw_body, TM.signature]]) {
    assert.equal(signatureHeader(raw, VECTORS.secret, VECTORS.now), sig);
    assert.ok(verifySignature(sig, raw, keys, VECTORS.now).ok);
  }
  assert.equal(TK.path, '/link/v1/tickets');
  assert.equal(TM.path, '/link/v1/team');
  assert.equal(TK.page_size, TICKETS_PAGE);
});

test('vectors: request parsing, the cursor and the response key lists', () => {
  assert.deepEqual(parseTicketsRequest(JSON.parse(TK.raw_body)), { cursor: null });
  const { cursor } = JSON.parse(TK.next_page_raw_body);
  assert.deepEqual(decodeTicketCursor(cursor), { at: TK.cursor_decoded.updated_at, number: TK.cursor_decoded.number });
  assert.equal(encodeTicketCursor(TK.cursor_decoded.updated_at, TK.cursor_decoded.number), cursor);
  for (const raw of TK.invalid_bodies) assert.throws(() => parseTicketsRequest(JSON.parse(raw)), (e) => e.code === 'invalid', raw);
  assert.deepEqual(parseTeamRequest(JSON.parse(TM.raw_body)), {});
  for (const raw of TM.invalid_bodies) assert.throws(() => parseTeamRequest(JSON.parse(raw)), (e) => e.code === 'invalid', raw);
  assert.deepEqual(Object.keys(TK.example_response.tickets[0]), TK.ticket_keys);
  assert.deepEqual(Object.keys(TM.example_response.members[0]), TM.member_keys);
  for (const k of TK.never_keys) assert.ok(!TK.ticket_keys.includes(k), k);
  for (const k of TM.never_keys) assert.ok(!TM.member_keys.includes(k), k);
  // A cursor whose date does not exist, or with extra parts, is refused before the database sees it.
  for (const bad of ['2026-02-31T00:00:00.000000Z|1', '2026-01-01T00:00:00.000Z|1', '2026-01-01T00:00:00.000000Z|1|2', '2026-01-01T00:00:00.000000Z|-1', '2026-01-01T00:00:00.000000Z|1234567890']) {
    assert.throws(() => decodeTicketCursor(Buffer.from(bad).toString('base64url')), (e) => e.code === 'invalid', bad);
  }
});

// ---------- POST /link/v1/tickets ----------
test('tickets: allow-listed fields only, first names, no subject, text, requester or retest notes', async () => {
  const lead = await t.agent('lead', { name: 'Asha Rao Lead' });
  const tess = await t.agent('agent', { name: 'Ravi Kumar', queues: [] });
  const tk = await t.newTicket({ topic: 'broken', subject: 'READ-SECRET-SUBJECT', body: 'READ-SECRET-BODY', requester: { name: 'Priya Secret', email: 'priya.secret@customer.test' } });
  await t.pool.query(
    `UPDATE cs_tickets SET status = 'open', assignee_id = $2, retest_state = 'assigned', retest_assignee_id = $3, retest_assigned_by = $2,
       retest_assigned_at = now(), retest_note = 'READ-SECRET-RETEST-NOTE', retest_result_note = 'READ-SECRET-RESULT-NOTE',
       test_id = 'CON-PPL-01', priority = 'high', csat_comment = 'READ-SECRET-CSAT', tags = '{READ-SECRET-TAG}', updated_at = now() + interval '1 hour'
     WHERE number = $1`, [tk.number, lead.id, tess.id]);
  const r = await tickets();
  assert.equal(r.status, 200);
  const row = r.data.tickets[0];
  assert.deepEqual(row, {
    ticket_key: tk.key, account_id: '11111111-1111-4111-8111-111111111111', status: 'open', retest_state: 'assigned', priority: 'high',
    queue: 'Technical', assignee_name: 'Asha', retester_name: 'Ravi', test_id: 'CON-PPL-01',
    created_at: row.created_at, updated_at: row.updated_at,
  });
  assert.ok(!Number.isNaN(Date.parse(row.created_at)) && !Number.isNaN(Date.parse(row.updated_at)));
  assert.deepEqual(Object.keys(r.data).sort(), ['next_cursor', 'tickets']);
  for (const x of r.data.tickets) assert.deepEqual(Object.keys(x), TK.ticket_keys);
  const text = JSON.stringify(r.data);
  for (const leak of ['READ-SECRET', 'Priya', 'priya', 'customer.test', 'Rao', 'Kumar', 'Lead', lead.email, tess.email, tk.conversationId, tk.requesterId, 'scrypt']) {
    assert.ok(!text.includes(leak), leak);
  }
  // A ticket with nobody on it has null names, queue and retest.
  const plain = await t.newTicket();
  const p = (await tickets()).data.tickets.find((x) => x.ticket_key === plain.key);
  assert.deepEqual([p.status, p.assignee_name, p.retester_name, p.retest_state, p.test_id, p.queue], ['new', null, null, null, null, 'General']);
});

test('tickets: open and recently closed tickets only, newest change first', async () => {
  const s = await setupCs();
  try {
    const a = await s.newTicket();
    const b = await s.newTicket();
    const c = await s.newTicket();
    const d = await s.newTicket();
    await s.pool.query(`UPDATE cs_tickets SET updated_at = now() - interval '3 hours' WHERE number = $1`, [a.number]);
    await s.pool.query(`UPDATE cs_tickets SET updated_at = now() - interval '1 hour' WHERE number = $1`, [b.number]);
    await s.pool.query(`UPDATE cs_tickets SET status = 'closed', closed_at = now() - interval '29 days', updated_at = now() - interval '2 hours' WHERE number = $1`, [c.number]);
    await s.pool.query(`UPDATE cs_tickets SET status = 'closed', closed_at = now() - interval '31 days', updated_at = now() WHERE number = $1`, [d.number]);
    const r = await s.signed('/link/v1/tickets', {});
    assert.deepEqual(r.data.tickets.map((x) => x.ticket_key), [b.key, c.key, a.key]);
    assert.equal(r.data.next_cursor, null);
  } finally {
    await s.stop();
  }
});

test('tickets: 100 a page, every ticket once across pages, ties broken by number, cursor null at the end', async () => {
  const s = await setupCs();
  try {
    // 250 tickets in one statement share one updated_at: the keyset must still page them exactly.
    await s.pool.query(`INSERT INTO cs_tickets (conversation_id, account_id) SELECT gen_random_uuid(), '11111111-1111-4111-8111-111111111111' FROM generate_series(1, 250)`);
    await s.pool.query(`UPDATE cs_tickets SET updated_at = updated_at - interval '1 minute' WHERE number % 3 = 0`);
    const pages = await allPages(s);
    assert.deepEqual(pages.map((p) => p.length), [100, 100, 50]);
    const keys = pages.flat().map((x) => x.ticket_key);
    assert.equal(new Set(keys).size, 250);
    const order = pages.flat().map((x) => [Date.parse(x.updated_at), Number(x.ticket_key.slice(3))]);
    for (let i = 1; i < order.length; i++) {
      const [pt, pn] = order[i - 1], [ct, cn] = order[i];
      assert.ok(pt > ct || (pt === ct && pn > cn), `row ${i} out of order`);
    }
    // A cursor past the last row gives an empty page.
    const end = await s.signed('/link/v1/tickets', { cursor: encodeTicketCursor('2000-01-01T00:00:00.000000Z', 1) });
    assert.deepEqual(end.data, { tickets: [], next_cursor: null });
    // An explicit null cursor is the first page.
    assert.equal((await s.signed('/link/v1/tickets', { cursor: null })).data.tickets.length, 100);
  } finally {
    await s.stop();
  }
});

test('tickets: a bad body or cursor is 422 invalid', async () => {
  for (const body of [...TK.invalid_bodies, 'not json', '{"cursor":"MjAyNi0wMi0zMVQwMDowMDowMC4wMDAwMDBafDE"}', `{"cursor":"${'A'.repeat(201)}"}`]) {
    const r = await tickets(body);
    assert.deepEqual([r.status, r.data.error], [422, 'invalid'], body);
  }
});

// ---------- POST /link/v1/team ----------
test('team: staff fields only, load counts, tester flag, no password, MFA or session material', async () => {
  const s = await setupCs();
  try {
    const lead = await s.agent('lead', { name: 'Meera Lead' });
    const tess = await s.agent('agent', { name: 'Kiran Tester', queues: [] });
    const off = await s.outsider('Gone Person');
    const a = await s.newTicket();
    const b = await s.newTicket();
    const c = await s.newTicket();
    await s.pool.query(`UPDATE cs_tickets SET status = 'open', assignee_id = $2 WHERE number = ANY($1)`, [[a.number, b.number], lead.id]);
    await s.pool.query(`UPDATE cs_tickets SET retest_state = 'assigned', retest_assignee_id = $2, retest_note = 'TEAM-SECRET-NOTE' WHERE number = $1`, [a.number, tess.id]);
    await s.pool.query(`UPDATE cs_tickets SET status = 'solved', solved_at = now(), solved_by = $2 WHERE number = $1`, [c.number, lead.id]);
    const r = await s.signed('/link/v1/team', {});
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.data).sort(), ['generated_at', 'members']);
    assert.ok(!Number.isNaN(Date.parse(r.data.generated_at)));
    for (const m of r.data.members) assert.deepEqual(Object.keys(m), TM.member_keys);
    const by = (id) => r.data.members.find((m) => m.ref === id);
    assert.deepEqual(by(lead.id), {
      ref: lead.id, name: 'Meera Lead', email: lead.email, hub_role: 'tester', hub_status: 'approved', support_role: 'lead', tester: false,
      active: true, away: false, mfa: true, open: 2, retest: 0, solved_week: 1,
    });
    assert.deepEqual(by(tess.id), {
      ref: tess.id, name: 'Kiran Tester', email: tess.email, hub_role: 'tester', hub_status: 'approved', support_role: 'agent', tester: true,
      active: true, away: false, mfa: true, open: 0, retest: 1, solved_week: 0,
    });
    const o = by(off.id);
    assert.deepEqual([o.active, o.mfa, o.tester], [false, false, true]);
    // A disabled Quality Hub user is never active on the team.
    await s.pool.query(`UPDATE users SET status = 'disabled' WHERE id = $1`, [tess.id]);
    const after = (await s.signed('/link/v1/team', {})).data.members.find((m) => m.ref === tess.id);
    assert.deepEqual([after.active, after.hub_status], [false, 'disabled']);
    // No secret material: compare against what the database actually holds.
    const [u] = (await s.pool.query('SELECT password_hash, totp_secret_enc, mfa_recovery FROM users WHERE id = $1', [lead.id])).rows;
    const [sess] = (await s.pool.query('SELECT token_hash FROM sessions WHERE user_id = $1 LIMIT 1', [lead.id])).rows;
    const text = JSON.stringify(r.data);
    for (const leak of [u.password_hash, u.totp_secret_enc, ...u.mfa_recovery, sess.token_hash, 'scrypt', 'TEAM-SECRET', 'customer.test']) {
      assert.ok(leak && !text.includes(leak), 'secret material leaked');
    }
  } finally {
    await s.stop();
  }
});

test('team: the body must be exactly {}', async () => {
  for (const body of [...TM.invalid_bodies, 'not json']) {
    const r = await team(body);
    assert.deepEqual([r.status, r.data.error], [422, 'invalid'], body);
  }
});

// ---------- signature, kill switch, limits and logs (both routes) ----------
test('tickets and team: unsigned, wrong key, tampered and stale requests are 401; GET is 405', async () => {
  const now = Math.floor(Date.now() / 1000);
  for (const path of ['/link/v1/tickets', '/link/v1/team']) {
    const unsigned = await fetch(t.base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(unsigned.status, 401, path);
    assert.deepEqual(await unsigned.json(), { error: 'bad_signature' });
    let r = await t.signed(path, {}, { secret: 'an-unknown-secret-000000000000000000000000' });
    assert.deepEqual([r.status, r.data.error], [401, 'bad_signature'], path);
    r = await t.signed(path, '{ }', { header: signatureHeader('{}', SECRET_IN, now) });
    assert.deepEqual([r.status, r.data.error], [401, 'bad_signature'], path);
    for (const off of [-310, 310]) {
      const at = Math.floor(Date.now() / 1000) + off;
      r = await t.signed(path, {}, { at });
      assert.deepEqual([r.status, r.data.error], [401, 'stale'], `${path} ${at}`);
    }
    assert.equal((await t.signed(path, {}, { at: Math.floor(Date.now() / 1000) - 290 })).status, 200, path);
    assert.equal((await fetch(t.base + path)).status, 405, path);
    const big = await t.signed(path, JSON.stringify({ cursor: 'x'.repeat(300 * 1024) }));
    assert.deepEqual([big.status, big.data.error], [413, 'too_large'], path);
  }
});

test('tickets and team: the kill switch answers 503 link_disabled', async () => {
  const off = await setupCs({ env: linkEnv(null, { LINK_ENABLED: 'false' }) });
  try {
    for (const path of ['/link/v1/tickets', '/link/v1/team']) {
      const r = await off.signed(path, {});
      assert.deepEqual([r.status, r.data.error], [503, 'link_disabled'], path);
    }
  } finally {
    await off.stop();
  }
});

test('tickets and team: the shared limiter counts each route on its own and only signed calls', async () => {
  const limited = await setupCs({ linkLimiter: new RateLimiter({ max: 2, windowMs: 60000 }) });
  try {
    for (const path of ['/link/v1/tickets', '/link/v1/team']) {
      for (let i = 0; i < 4; i++) await fetch(limited.base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      for (let i = 0; i < 2; i++) assert.equal((await limited.signed(path, {})).status, 200, path);
      const r = await limited.signed(path, {});
      assert.deepEqual([r.status, r.data.error], [429, 'rate_limited'], path);
    }
    // The other read route, stats and events keep their own budgets.
    assert.equal((await limited.signed('/link/v1/test-cases', { id: 'ZZ-NONE-99' })).status, 200);
    assert.equal((await limited.signed('/link/v1/stats', {})).status, 200);
    assert.equal((await limited.send('ping', {})).status, 200);
  } finally {
    await limited.stop();
  }
});

test('tickets and team: logs carry the route and code only', async () => {
  const logs = await captureLogs(async () => {
    await tickets({ cursor: 'PRIVATE-CURSOR-TEXT' });
    await team({ note: 'PRIVATE-NOTE-TEXT' });
    await team({}, { at: 1 });
  });
  assert.match(logs, /link: refused tickets invalid/);
  assert.match(logs, /link: refused team invalid/);
  assert.match(logs, /link: refused team stale/);
  assert.ok(!logs.includes('PRIVATE'));
});

test('tickets and team are read-only: no ticket, agent, outbox or audit row changes', async () => {
  const count = async () => (await t.pool.query(`SELECT
    (SELECT count(*) FROM cs_outbox)::int AS o, (SELECT count(*) FROM cs_events)::int AS e, (SELECT count(*) FROM audit)::int AS a,
    (SELECT max(updated_at) FROM cs_tickets) AS tu, (SELECT max(updated_at) FROM cs_agents) AS au`)).rows[0];
  const before = await count();
  await tickets();
  await team();
  assert.deepEqual(await count(), before);
});
