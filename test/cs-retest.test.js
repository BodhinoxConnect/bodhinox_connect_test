// One team and the retest loop (PR S2): migration 8 and its agent backfill, a support row on approval,
// the requireAgent lead fix, the retest state machine (who may make each move), the retest-only view,
// /api/cs/retests/mine without two-step, and the testers' two-step sign-in rule.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setupCs, captureLogs, SITE } from './cs.helpers.js';
import { Client, FIXTURE } from './helpers.js';
import { startPglite } from '../server/pglite.js';
import { createPool, migrate, MIGRATIONS } from '../server/db.js';
import { deviceOf, mfaFresh, MFA_FRESH_MS, TESTER_MFA_MS } from '../server/cs/routes.js';
import { totp } from '../server/cs/mfa.js';

let t, lead, asha, ravi, tess, tom;
before(async () => {
  // The fixture plus one test whose id has the Quality Hub shape (needed to stamp a ticket's test_id).
  const content = { ...FIXTURE, modules: [...FIXTURE.modules, { id: 'contacts', title: 'Contacts', areas: [{ id: 'people', title: 'People', tests: [
    { id: 'CON-PPL-01', title: 'Table loads' }] }] }] };
  t = await setupCs({ content });
  await t.agent('admin', { name: 'Ada Admin' });
  lead = await t.agent('lead', { name: 'Lena Lead' });
  asha = await t.agent('agent', { name: 'Asha Rao' });
  ravi = await t.agent('agent', { name: 'Ravi Kumar' });
  // Testers: on the team through approval only (agent, no queues).
  tess = await t.agent('agent', { name: 'Tess Tester', queues: [] });
  tom = await t.agent('agent', { name: 'Tom Tester', queues: [] });
});
after(() => t.stop());

const H = { headers: { Origin: SITE } };
const version = async (key) => (await t.ticketRow(key)).version;
const outboxFor = async (key) => {
  const row = await t.ticketRow(key);
  return (await t.pool.query('SELECT kind, payload FROM cs_outbox WHERE ticket_id = $1 ORDER BY seq_no', [row.id])).rows;
};
// A ticket assigned to Asha (open).
async function ashaTicket(opts) {
  const tk = await t.newTicket(opts);
  const r = await lead.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return tk;
}
const sendRetest = async (who, key, to, extra = {}) => who.cs.post(`/api/cs/tickets/${key}/retest`, { assigneeId: to.id, version: await version(key), ...extra });
const result = async (who, key, body) => who.cs.post(`/api/cs/tickets/${key}/retest-result`, { version: await version(key), ...body });

// ---------- migration 8 and the backfill ----------
test('migration 8: backfills a support row for every approved user, keeps existing rows, and runs twice safely', async () => {
  const db = await startPglite();
  const pool = createPool(db.url, { max: 1 });
  try {
    await pool.query('CREATE TABLE schema_migrations (id int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    for (const m of MIGRATIONS.filter((x) => x.id < 8)) {
      await pool.query(m.sql);
      await pool.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id]);
    }
    const user = async (name, status) => (await pool.query(
      `INSERT INTO users (name, email, password_hash, status) VALUES ($1, $2, 'x', $3) RETURNING id`, [name, `${randomUUID()}@example.test`, status])).rows[0].id;
    const plain = await user('Plain Approved', 'approved');
    const leadId = await user('Old Lead', 'approved');
    const off = await user('Turned Off', 'approved');
    const pending = await user('Pending Person', 'pending');
    const disabled = await user('Disabled Person', 'disabled');
    await pool.query(`INSERT INTO cs_agents (user_id, role, display_name) VALUES ($1, 'lead', 'Kept Name')`, [leadId]);
    await pool.query(`INSERT INTO cs_agents (user_id, role, display_name, active) VALUES ($1, 'agent', 'Off Agent', false)`, [off]);
    await pool.query('INSERT INTO cs_agent_queues (user_id, queue_id) VALUES ($1, 1)', [leadId]);
    await pool.query(`INSERT INTO cs_tickets (conversation_id, account_id, subject, status) VALUES (gen_random_uuid(), gen_random_uuid(), 'kept', 'open')`);
    await pool.query(`INSERT INTO cs_seen (user_id, scope) VALUES ($1, 'mine')`, [leadId]);

    await migrate(pool);
    await migrate(pool);
    await pool.query(MIGRATIONS.find((m) => m.id === 8).sql); // the step itself is idempotent
    assert.deepEqual((await pool.query('SELECT id FROM schema_migrations ORDER BY id')).rows.map((r) => r.id), [1, 2, 3, 4, 5, 6, 7, 8]);

    const rows = new Map((await pool.query('SELECT user_id, role, display_name, active FROM cs_agents')).rows.map((r) => [r.user_id, r]));
    assert.equal(rows.size, 3);
    assert.deepEqual(rows.get(plain), { user_id: plain, role: 'agent', display_name: 'Plain Approved', active: true });
    assert.deepEqual(rows.get(leadId), { user_id: leadId, role: 'lead', display_name: 'Kept Name', active: true });
    assert.deepEqual(rows.get(off), { user_id: off, role: 'agent', display_name: 'Off Agent', active: false });
    assert.ok(!rows.has(pending) && !rows.has(disabled));
    // No queues for the backfilled member; the lead keeps hers.
    assert.deepEqual((await pool.query('SELECT user_id FROM cs_agent_queues')).rows.map((r) => r.user_id), [leadId]);

    // The ticket is kept, the new columns are empty and checked; the new kinds and scope are accepted.
    const [tk] = (await pool.query('SELECT id, subject, retest_state, retest_assignee_id FROM cs_tickets')).rows;
    assert.deepEqual([tk.subject, tk.retest_state, tk.retest_assignee_id], ['kept', null, null]);
    await pool.query(`INSERT INTO cs_events (ticket_id, kind, to_value) VALUES ($1, 'retest', 'assigned')`, [tk.id]);
    await pool.query(`INSERT INTO cs_events (ticket_id, kind) VALUES ($1, 'view')`, [tk.id]);
    await pool.query(`INSERT INTO cs_seen (user_id, scope) VALUES ($1, 'retest')`, [leadId]);
    assert.equal((await pool.query('SELECT count(*)::int AS n FROM cs_seen')).rows[0].n, 2);
    await assert.rejects(pool.query(`UPDATE cs_tickets SET retest_state = 'maybe'`), (e) => e.code === '23514');
    await pool.query('SELECT 1').catch(() => {});
    await assert.rejects(pool.query(`INSERT INTO cs_events (ticket_id, kind) VALUES ($1, 'nonsense')`, [tk.id]), (e) => e.code === '23514');
    await pool.query('SELECT 1').catch(() => {});
    await assert.rejects(pool.query(`UPDATE cs_tickets SET retest_note = $1`, ['x'.repeat(2001)]), (e) => e.code === '23514');
    await pool.query('SELECT 1').catch(() => {});
  } finally {
    await pool.end();
    await db.stop();
  }
});

// ---------- one team ----------
test('approval (and turning an account back on) makes the user a support member with no queues', async () => {
  const c = t.client();
  const email = `nina${Date.now()}@example.test`;
  assert.equal((await c.post('/api/auth/register', { name: 'Nina New', email, password: 'tester-password-1' })).status, 201);
  const id = (await t.pool.query('SELECT id FROM users WHERE email = $1', [email])).rows[0].id;
  assert.equal((await t.pool.query('SELECT 1 FROM cs_agents WHERE user_id = $1', [id])).rowCount, 0); // pending: none
  assert.equal((await t.admin.post(`/api/admin/users/${id}/approve`)).status, 200);
  assert.deepEqual((await t.pool.query('SELECT role, display_name, active FROM cs_agents WHERE user_id = $1', [id])).rows,
    [{ role: 'agent', display_name: 'Nina New', active: true }]);
  assert.equal((await t.pool.query('SELECT 1 FROM cs_agent_queues WHERE user_id = $1', [id])).rowCount, 0);
  // Approving again and disable/enable keep the one row and never change a promoted role.
  await t.pool.query(`UPDATE cs_agents SET role = 'lead' WHERE user_id = $1`, [id]);
  assert.equal((await t.admin.post(`/api/admin/users/${id}/approve`)).status, 200);
  assert.equal((await t.admin.post(`/api/admin/users/${id}/disable`)).status, 200);
  // A turned-off account cannot be given tickets or retests.
  const tk = await ashaTicket();
  assert.equal((await lead.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: id, version: await version(tk.key) })).data.error, 'invalid_assignee');
  assert.equal((await sendRetest(asha, tk.key, { id })).data.error, 'invalid_assignee');
  assert.equal((await t.admin.post(`/api/admin/users/${id}/enable`)).status, 200);
  assert.deepEqual((await t.pool.query('SELECT role FROM cs_agents WHERE user_id = $1', [id])).rows, [{ role: 'lead' }]);
  // An account turned off before migration 8 had no row: enabling it creates one.
  await t.pool.query('DELETE FROM cs_agents WHERE user_id = $1', [id]);
  assert.equal((await t.admin.post(`/api/admin/users/${id}/disable`)).status, 200);
  assert.equal((await t.admin.post(`/api/admin/users/${id}/enable`)).status, 200);
  assert.deepEqual((await t.pool.query('SELECT role FROM cs_agents WHERE user_id = $1', [id])).rows, [{ role: 'agent' }]);
});

test('the lead fix: only lead and admin are leads; any other role is treated as an agent', async () => {
  const who = await t.agent('agent', { name: 'Odd Role', queues: [1] });
  const con = (await t.pool.query(
    `SELECT conname FROM pg_constraint WHERE conrelid = 'cs_agents'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%role%'`)).rows[0].conname;
  await t.pool.query(`ALTER TABLE cs_agents DROP CONSTRAINT ${con}`);
  try {
    for (const role of ['agent', 'observer']) {
      await t.pool.query('UPDATE cs_agents SET role = $2 WHERE user_id = $1', [who.id, role]);
      assert.equal((await who.cs.get('/api/cs/stats')).status, 403, role);
      assert.equal((await who.cs.get('/api/cs/tickets')).data.view, 'mine', role);
      const tk = await ashaTicket();
      // An agent cannot open someone else's ticket, change its priority or send it for retest.
      assert.equal((await who.cs.get(`/api/cs/tickets/${tk.key}`)).status, 404, role);
      assert.equal((await sendRetest(who, tk.key, tess)).status, 404, role);
    }
  } finally {
    await t.pool.query(`UPDATE cs_agents SET role = 'agent' WHERE user_id = $1`, [who.id]);
    await t.pool.query(`ALTER TABLE cs_agents ADD CONSTRAINT ${con} CHECK (role IN ('agent', 'lead', 'admin'))`);
  }
  assert.equal((await lead.cs.get('/api/cs/stats')).status, 200);
});

// ---------- send for retest ----------
test('send for retest: the assignee or a lead picks another active member; staff-only, nothing to the customer', async () => {
  const tk = await ashaTicket();
  const before = (await outboxFor(tk.key)).length;
  // Refused: not the assignee (Ravi cannot see it; Tess is not on it), to oneself, to an outsider, stale version.
  assert.equal((await sendRetest(ravi, tk.key, tess)).status, 404);
  assert.deepEqual([(await sendRetest(tess, tk.key, tom)).status], [404]);
  assert.equal((await sendRetest(asha, tk.key, asha)).data.error, 'invalid_assignee');
  const outsider = await t.outsider('Not On Team');
  assert.equal((await sendRetest(asha, tk.key, outsider)).data.error, 'invalid_assignee');
  assert.equal((await asha.cs.post(`/api/cs/tickets/${tk.key}/retest`, { assigneeId: tess.id, version: 1 })).data.error, 'conflict');
  assert.equal((await asha.cs.post(`/api/cs/tickets/${tk.key}/retest`, { assigneeId: tess.id })).data.error, 'version_required');
  assert.equal((await sendRetest(asha, tk.key, tess, { note: 'x'.repeat(2001) })).status, 400);

  const r = await sendRetest(asha, tk.key, tess, { note: 'Reload and try the pager.' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.ticket.status, 'open');
  assert.equal(r.data.ticket.retest.state, 'assigned');
  assert.deepEqual(r.data.ticket.retest.assignee, { id: tess.id, name: 'Tess Tester' });
  assert.deepEqual(r.data.ticket.retest.assignedBy, { id: asha.id, name: 'Asha Rao' });
  assert.equal(r.data.ticket.retest.note, 'Reload and try the pager.');
  assert.equal((await outboxFor(tk.key)).length, before, 'no link event');
  const row = await t.ticketRow(tk.key);
  const ev = (await t.pool.query(`SELECT actor_id, from_value, to_value, detail FROM cs_events WHERE ticket_id = $1 AND kind = 'retest'`, [row.id])).rows;
  assert.deepEqual(ev, [{ actor_id: asha.id, from_value: null, to_value: 'assigned', detail: { assignee: tess.id, chars: 25 } }]);
  assert.ok(!JSON.stringify(ev).includes('pager'), 'the timeline holds no note text');

  // A lead changes the retester: Tess loses the ticket, Tom gets it.
  assert.equal((await sendRetest(lead, tk.key, tom)).status, 200);
  assert.equal((await tess.cs.get(`/api/cs/tickets/${tk.key}`)).status, 404);
  assert.equal((await tom.cs.get(`/api/cs/tickets/${tk.key}`)).status, 200);
});

test('send for retest is refused for a new, solved or closed ticket', async () => {
  const fresh = await t.newTicket();
  assert.equal((await sendRetest(lead, fresh.key, tess)).data.error, 'invalid_state');
  const tk = await ashaTicket();
  assert.equal((await asha.cs.post(`/api/cs/tickets/${tk.key}/status`, { status: 'solved', version: await version(tk.key) })).status, 200);
  assert.equal((await sendRetest(asha, tk.key, tess)).data.error, 'invalid_state');
  assert.equal((await lead.cs.post(`/api/cs/tickets/${tk.key}/status`, { status: 'closed', version: await version(tk.key) })).status, 200);
  assert.equal((await sendRetest(lead, tk.key, tess)).data.error, 'invalid_state');
  // Pending and on hold may be sent; the status does not change.
  const p = await ashaTicket();
  assert.equal((await asha.cs.post(`/api/cs/tickets/${p.key}/status`, { status: 'pending', version: await version(p.key) })).status, 200);
  const r = await sendRetest(asha, p.key, tess);
  assert.deepEqual([r.status, r.data.ticket.status, r.data.ticket.retest.state], [200, 'pending', 'assigned']);
});

// ---------- retest result ----------
test('retest failed: the retester (or a lead) with a required note; staff-only; the assignee gets a badge; fix again', async () => {
  const tk = await ashaTicket();
  // No retest yet.
  assert.equal((await result(lead, tk.key, { outcome: 'fail', note: 'x' })).data.error, 'no_retest');
  await sendRetest(asha, tk.key, tess);
  const before = (await outboxFor(tk.key)).length;
  // Refused: the assignee is not the retester; another tester cannot see it; bad outcome; no note.
  assert.equal((await result(asha, tk.key, { outcome: 'fail', note: 'nope' })).data.error, 'not_retester');
  assert.equal((await result(tom, tk.key, { outcome: 'fail', note: 'nope' })).status, 404);
  assert.equal((await result(tess, tk.key, { outcome: 'maybe' })).data.error, 'invalid_outcome');
  assert.equal((await result(tess, tk.key, { outcome: 'fail' })).data.error, 'note_required');
  assert.equal((await result(tess, tk.key, { outcome: 'fail', note: '   ' })).data.error, 'note_required');

  const r = await result(tess, tk.key, { outcome: 'fail', note: 'Pager still shows page 1 twice.' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual([r.data.ticket.status, r.data.ticket.retest.state, r.data.ticket.retest.resultNote], ['open', 'failed', 'Pager still shows page 1 twice.']);
  assert.ok(r.data.ticket.retest.doneAt);
  assert.equal((await outboxFor(tk.key)).length, before, 'fail sends nothing');
  assert.equal((await asha.cs.get('/api/cs/badges')).data.retestFailed >= 1, true);
  // Twice is refused: the retest is no longer waiting.
  assert.equal((await result(tess, tk.key, { outcome: 'fail', note: 'again' })).data.error, 'no_retest');
  // Fix again: failed -> assigned.
  const again = await sendRetest(asha, tk.key, tess);
  assert.deepEqual([again.status, again.data.ticket.retest.state, again.data.ticket.retest.resultNote], [200, 'assigned', null]);
  // A lead may record the result too.
  assert.equal((await result(lead, tk.key, { outcome: 'fail', note: 'Lead saw it too' })).status, 200);
});

test('retest passed: the reply and Solved commit in one transaction, with the reply event in the outbox', async () => {
  const tk = await ashaTicket();
  await sendRetest(asha, tk.key, tess);
  const before = (await outboxFor(tk.key)).length;
  assert.equal((await result(tess, tk.key, { outcome: 'pass' })).data.error, 'reply_required');
  assert.equal((await result(tess, tk.key, { outcome: 'pass', reply: 'x'.repeat(4001) })).status, 400);
  const text = 'This is fixed now. Please reload the page and try again. Reply here if you still see it.';
  const r = await result(tess, tk.key, { outcome: 'pass', reply: text });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual([r.data.ticket.status, r.data.ticket.retest.state, r.data.ticket.solvedBy], ['solved', 'passed', tess.id]);
  // The answer to the retester is the retest-only view.
  assert.equal(r.data.ticket.requester, null);
  const out = (await outboxFor(tk.key)).slice(before);
  assert.deepEqual(out.map((o) => o.kind), ['staff.message.created', 'ticket.status', 'csat.requested']);
  assert.equal(out[0].payload.data.message.body, text);
  assert.equal(out[0].payload.data.display_name, 'Tess');
  assert.equal(out[1].payload.data.status, 'solved');
  const row = await t.ticketRow(tk.key);
  const msg = (await t.pool.query(`SELECT agent_id, body, delivery FROM cs_messages WHERE ticket_id = $1 AND kind = 'public'`, [row.id])).rows;
  assert.deepEqual(msg, [{ agent_id: tess.id, body: text, delivery: 'pending' }]);
  assert.equal((await result(tess, tk.key, { outcome: 'pass', reply: text })).data.error, 'no_retest');
});

test('retest passed rolls back whole when any part fails: no message, no outbox row, the retest still waits', async () => {
  const tk = await ashaTicket();
  await sendRetest(asha, tk.key, tess);
  const row = await t.ticketRow(tk.key);
  const before = (await outboxFor(tk.key)).length;
  const msgs = async () => (await t.pool.query('SELECT count(*)::int AS n FROM cs_messages WHERE ticket_id = $1', [row.id])).rows[0].n;
  const m0 = await msgs();
  // The last write of the pass (csat.requested) fails.
  await t.pool.query(`CREATE OR REPLACE FUNCTION s2_fail_csat() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF NEW.kind = 'csat.requested' THEN RAISE EXCEPTION 'boom'; END IF; RETURN NEW; END $$`);
  await t.pool.query('CREATE TRIGGER s2_fail_csat BEFORE INSERT ON cs_outbox FOR EACH ROW EXECUTE FUNCTION s2_fail_csat()');
  try {
    let r;
    await captureLogs(async () => { r = await result(tess, tk.key, { outcome: 'pass', reply: 'Fixed.' }); });
    assert.equal(r.status, 500);
  } finally {
    await t.pool.query('DROP TRIGGER s2_fail_csat ON cs_outbox');
    await t.pool.query('DROP FUNCTION s2_fail_csat()');
  }
  const after = await t.ticketRow(tk.key);
  assert.deepEqual([after.status, after.retest_state, after.solved_by, after.version], ['open', 'assigned', null, row.version]);
  assert.equal((await outboxFor(tk.key)).length, before);
  assert.equal(await msgs(), m0);
  // And it goes through once the fault is gone.
  assert.equal((await result(tess, tk.key, { outcome: 'pass', reply: 'Fixed.' })).status, 200);
});

test('solving without a retest is allowed and clears an open retest; closing leaves it; the customer may resolve or write', async () => {
  // The assignee solves directly.
  const a = await ashaTicket();
  await sendRetest(asha, a.key, tess);
  let r = await asha.cs.post(`/api/cs/tickets/${a.key}/status`, { status: 'solved', version: await version(a.key) });
  assert.deepEqual([r.status, r.data.ticket.status, r.data.ticket.retest], [200, 'solved', null]);
  const ev = (await t.pool.query(`SELECT from_value, to_value FROM cs_events WHERE ticket_id = $1 AND kind = 'retest' ORDER BY id`, [(await t.ticketRow(a.key)).id])).rows;
  assert.deepEqual(ev.at(-1), { from_value: 'assigned', to_value: 'cancelled' });
  assert.equal((await tess.cs.get(`/api/cs/tickets/${a.key}`)).status, 404);
  // A failed retest is cleared the same way (reply with status solved).
  const f = await ashaTicket();
  await sendRetest(asha, f.key, tess);
  await result(tess, f.key, { outcome: 'fail', note: 'still broken' });
  r = await asha.cs.post(`/api/cs/tickets/${f.key}/reply`, { body: 'Solved another way.', status: 'solved', version: await version(f.key) });
  assert.deepEqual([r.status, r.data.ticket.retest], [201, null]);

  // The customer writes during the retest: status rules as today, the retest stays.
  const w = await ashaTicket();
  await sendRetest(asha, w.key, tess);
  const send = await t.send('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'Any news?', occurred_at: new Date().toISOString() } },
    { conversation_id: w.conversationId });
  assert.equal(send.status, 200, JSON.stringify(send.data));
  assert.equal((await t.ticketRow(w.key)).retest_state, 'assigned');
  // The customer marks it resolved: Solved as today, the retest is cleared.
  assert.equal((await t.send('conversation.resolved', {}, { conversation_id: w.conversationId })).status, 200);
  const wr = await t.ticketRow(w.key);
  assert.deepEqual([wr.status, wr.retest_state, wr.retest_assignee_id], ['solved', null, null]);

  // A lead closes it while the retest waits: the retest is unchanged, but no result can be recorded.
  const c = await ashaTicket();
  await sendRetest(asha, c.key, tess);
  assert.equal((await lead.cs.post(`/api/cs/tickets/${c.key}/status`, { status: 'closed', version: await version(c.key) })).status, 200);
  assert.equal((await t.ticketRow(c.key)).retest_state, 'assigned');
  assert.equal((await result(tess, c.key, { outcome: 'pass', reply: 'ok' })).data.error, 'ticket_closed');
  assert.ok(!(await tess.cs.get('/api/cs/retests/mine')).data.retests.some((x) => x.key === c.key));
});

// ---------- the retest-only view ----------
test('a retest-only viewer never sees the requester, plan, earlier tickets, others\' internal notes or undelivered events', async () => {
  const requester = { user_id: randomUUID(), name: 'Priya Shah', email: 'priya.retest@customer.test' };
  await t.newTicket({ requester, subject: 'Earlier one' });
  const tk = await ashaTicket({ requester });
  assert.equal((await asha.cs.post(`/api/cs/tickets/${tk.key}/notes`, { body: 'Staff-only: refund pending' })).status, 201);
  await t.pool.query(`INSERT INTO cs_outbox (event_id, ticket_id, kind, payload, status) VALUES ($1, $2, 'ticket.status', '{}', 'failed')`,
    [randomUUID(), (await t.ticketRow(tk.key)).id]);
  await sendRetest(asha, tk.key, tess, { note: 'Check the pager' });

  const full = (await lead.cs.get(`/api/cs/tickets/${tk.key}`)).data;
  assert.equal(full.requester.email, requester.email);
  assert.equal(full.ticket.retestOnly, false);
  assert.ok(full.earlierTickets.length >= 1 && full.undelivered.length === 1);

  const r = await tess.cs.get(`/api/cs/tickets/${tk.key}`);
  assert.equal(r.status, 200);
  const d = r.data;
  assert.equal(d.ticket.retestOnly, true);
  assert.equal(d.requester, null);
  assert.equal(d.ticket.requester, null);
  assert.equal(d.ticket.workspace.plan, null);
  assert.equal(d.workspace.plan, undefined);
  assert.equal(d.workspace.subStatus, undefined);
  assert.deepEqual([d.earlierTickets, d.undelivered], [[], []]);
  assert.ok(!d.messages.some((m) => m.kind === 'internal'));
  // Kept: subject, the public thread, the retest note.
  assert.equal(d.ticket.subject, 'Broadcast stuck');
  assert.ok(d.messages.some((m) => m.kind === 'customer'));
  assert.equal(d.ticket.retest.note, 'Check the pager');
  const json = JSON.stringify(d);
  for (const s of ['Priya', 'priya.retest', 'customer.test', 'growth', 'refund pending', 'Earlier one']) assert.ok(!json.includes(s), s);

  // The list rows are redacted too, and email or text search never matches a retest-only ticket.
  const list = (await tess.cs.get('/api/cs/tickets?view=retest')).data;
  const row = list.tickets.find((x) => x.key === tk.key);
  assert.ok(row && row.requester === null && row.retestOnly === true);
  assert.ok(!JSON.stringify(list).includes('priya.retest'));
  assert.equal((await tess.cs.get(`/api/cs/tickets?view=all&q=${encodeURIComponent('priya.retest@customer.test')}`)).data.total, 0);
  assert.equal((await tess.cs.get('/api/cs/tickets?view=all&q=refund')).data.total, 0);
  assert.equal((await tess.cs.get(`/api/cs/tickets?view=all&q=${tk.key}`)).data.total, 1);

  // Their only writes: the result and their own internal note (which they then see).
  assert.equal((await tess.cs.post(`/api/cs/tickets/${tk.key}/notes`, { body: 'Tess: retesting now' })).status, 201);
  assert.ok((await tess.cs.get(`/api/cs/tickets/${tk.key}`)).data.messages.some((m) => m.kind === 'internal' && m.body === 'Tess: retesting now'));
  const v = await version(tk.key);
  assert.equal((await tess.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'hi', version: v })).status, 403);
  assert.equal((await tess.cs.post(`/api/cs/tickets/${tk.key}/status`, { status: 'solved', version: v })).status, 403);
  assert.equal((await tess.cs.patch(`/api/cs/tickets/${tk.key}`, { tags: ['x'], version: v })).status, 403);
  assert.equal((await tess.cs.post(`/api/cs/tickets/${tk.key}/reassign`, { assigneeId: tess.id, reason: 'mine', version: v })).status, 403);
  assert.equal((await tess.cs.post(`/api/cs/tickets/${tk.key}/duplicate`, { of: tk.key, version: v })).status, 403);
  assert.equal((await sendRetest(tess, tk.key, tom)).status, 403);
  const macro = (await lead.cs.post('/api/cs/macros', { title: 'Hi', body: 'Hi {{requester.first_name}}' })).data.macro;
  assert.equal((await tess.cs.post(`/api/cs/macros/${macro.id}/render`, { ticket: tk.key })).status, 403);
  // An unassigned ticket seen only as its retester cannot be taken.
  const u = await t.newTicket();
  await t.pool.query(`UPDATE cs_tickets SET status = 'open', retest_state = 'assigned', retest_assignee_id = $2 WHERE number = $1`, [u.number, tess.id]);
  assert.equal((await tess.cs.post(`/api/cs/tickets/${u.key}/assign`, { assigneeId: tess.id, version: await version(u.key) })).status, 403);
});

test('/api/cs/retests/mine and badges work without a fresh two-step check and hold no customer text', async () => {
  const annotations = [{ id: randomUUID(), path: '/contacts', note: 'Pager', report: { kind: 'bug' }, test_case: { id: 'CON-PPL-01' } }];
  const tk = await ashaTicket({ subject: 'Secret subject line', annotations });
  await sendRetest(asha, tk.key, tess);
  // A new browser for Tess: signed in, no two-step check yet.
  const c = new Client(t.base);
  await c.login(tess.email, tess.password);
  assert.equal((await c.get(`/api/cs/tickets/${tk.key}`)).data.error, 'mfa_required');
  const r = await c.get('/api/cs/retests/mine');
  assert.equal(r.status, 200);
  const mine = r.data.retests.find((x) => x.key === tk.key);
  assert.deepEqual(Object.keys(mine).sort(), ['assignedAt', 'assignedByName', 'key', 'moduleTitle', 'priority', 'testId', 'topic']);
  assert.deepEqual([mine.testId, mine.moduleTitle, mine.assignedByName], ['CON-PPL-01', 'Contacts', 'Asha Rao']);
  assert.ok(!JSON.stringify(r.data).match(/Secret subject|Priya|customer\.test|stuck/i));
  const b = await c.get('/api/cs/badges');
  assert.equal(b.status, 200);
  assert.ok(b.data.retest >= 1 && b.data.retestNew >= 1);
  assert.equal((await c.post('/api/cs/seen', { scope: 'retest' }, H)).status, 204);
  assert.equal((await c.get('/api/cs/badges')).data.retestNew, 0);
  // Not for people off the team.
  const outsider = await t.outsider('Off Team');
  assert.equal((await outsider.client.get('/api/cs/retests/mine')).status, 404);
});

test('the retest view: mine for an agent; all waiting, or one member, for a lead', async () => {
  const a = await ashaTicket();
  await sendRetest(asha, a.key, tess);
  const b = await ashaTicket();
  await sendRetest(asha, b.key, tom);
  const keys = async (who, q = '') => (await who.cs.get(`/api/cs/tickets?view=retest${q}`)).data.tickets.map((x) => x.key);
  assert.ok((await keys(tess)).includes(a.key) && !(await keys(tess)).includes(b.key));
  assert.ok((await keys(lead)).includes(a.key) && (await keys(lead)).includes(b.key));
  const onlyTom = await keys(lead, `&member=${tom.id}`);
  assert.ok(onlyTom.includes(b.key) && !onlyTom.includes(a.key));
  assert.equal((await lead.cs.get('/api/cs/tickets?view=retest&member=nope')).data.error, 'member_required');
  // The picker shows retest load.
  const tessRow = (await asha.cs.get('/api/cs/agents')).data.agents.find((x) => x.userId === tess.id);
  assert.ok(tessRow.load.retest >= 1);
});

test('retest writes need the support site Origin and the X-Requested-With header', async () => {
  const tk = await ashaTicket();
  const body = { assigneeId: tess.id, version: await version(tk.key) };
  let r = await asha.client.post(`/api/cs/tickets/${tk.key}/retest`, body, { headers: { Origin: 'https://evil.example' } });
  assert.deepEqual([r.status, r.data.error], [403, 'forbidden_origin']);
  r = await asha.client.post(`/api/cs/tickets/${tk.key}/retest`, body, { headers: { Origin: SITE }, csrf: false });
  assert.equal(r.status, 403);
  r = await tess.client.post(`/api/cs/tickets/${tk.key}/retest-result`, { outcome: 'fail', note: 'x', version: 1 }, { headers: { Origin: 'https://evil.example' } });
  assert.equal(r.status, 403);
  assert.equal((await t.ticketRow(tk.key)).retest_state, null);
});

// ---------- two-step sign-in for testers ----------
test('mfaFresh: testers 24 h on the same device; staff 12 h and 12 h idle; no check, or another device, is never fresh', () => {
  const now = Date.parse('2026-12-08T12:00:00Z');
  const at = (ms) => new Date(now - ms).toISOString();
  const H1 = 3600 * 1000;
  const base = { mfaDevice: 'd1', device: 'd1', lastSeenAt: at(0), now };
  assert.equal(TESTER_MFA_MS, 24 * H1);
  assert.equal(MFA_FRESH_MS, 12 * H1);
  // Testers: still valid at 23 h 59 even after a long idle; not at 24 h.
  assert.equal(mfaFresh({ ...base, tester: true, mfaAt: at(24 * H1 - 60000), lastSeenAt: at(20 * H1) }), true);
  assert.equal(mfaFresh({ ...base, tester: true, mfaAt: at(24 * H1) }), false);
  assert.equal(mfaFresh({ ...base, tester: true, mfaAt: at(H1), device: 'd2' }), false);
  assert.equal(mfaFresh({ ...base, tester: true, mfaAt: at(H1), mfaDevice: null }), false);
  assert.equal(mfaFresh({ ...base, tester: true, mfaAt: null }), false);
  assert.equal(mfaFresh({ ...base, tester: true, mfaAt: at(-H1) }), false); // from the future
  // Staff keep the stricter rule.
  assert.equal(mfaFresh({ ...base, tester: false, mfaAt: at(11 * H1) }), true);
  assert.equal(mfaFresh({ ...base, tester: false, mfaAt: at(13 * H1) }), false);
  assert.equal(mfaFresh({ ...base, tester: false, mfaAt: at(H1), lastSeenAt: at(13 * H1) }), false);
  assert.equal(mfaFresh({ ...base, tester: false, mfaAt: at(H1), device: 'd2' }), false);
  // The device id hashes the browser's User-Agent; it never stores it.
  const d = deviceOf({ headers: { 'user-agent': 'Browser A' } });
  assert.equal(d, deviceOf({ headers: { 'user-agent': 'Browser A' } }));
  assert.notEqual(d, deviceOf({ headers: { 'user-agent': 'Browser B' } }));
  assert.ok(!d.includes('Browser'));
});

test('a tester is asked once per session: valid until sign-out, a new device, or 24 hours after it was given', async () => {
  const who = await t.agent('agent', { name: 'Ivy Tester', queues: [] });
  const tk = await ashaTicket();
  await sendRetest(asha, tk.key, who);
  const path = `/api/cs/tickets/${tk.key}`;
  // A fresh code each time (the used-step guard is reset: the test does not wait 30 s).
  const verify = async (w) => {
    await t.pool.query('UPDATE users SET mfa_last_step = NULL WHERE id = $1', [w.id]);
    return w.client.post('/api/cs/mfa/verify', { code: totp(w.secret, Math.floor(Date.now() / 1000)) }, H);
  };
  const sessionOf = async () => (await t.pool.query('SELECT id FROM sessions WHERE user_id = $1 ORDER BY created_at DESC', [who.id])).rows;
  assert.equal((await who.cs.get(path)).status, 200);
  assert.equal((await who.cs.get('/api/cs/me')).data.agent.tester, true);
  assert.equal((await who.cs.get('/api/cs/me')).data.mfa.fresh, true);

  // Not re-asked on every ticket or after a long idle: 23 hours on, still valid.
  await t.pool.query(`UPDATE sessions SET mfa_at = now() - interval '23 hours', last_seen_at = now() - interval '20 hours' WHERE user_id = $1`, [who.id]);
  assert.equal((await who.cs.get(path)).status, 200);
  // 24 hours after it was given: asked again, and a code makes it valid again.
  await t.pool.query(`UPDATE sessions SET mfa_at = now() - interval '24 hours 1 minute' WHERE user_id = $1`, [who.id]);
  assert.equal((await who.cs.get(path)).data.error, 'mfa_required');
  assert.equal((await verify(who)).status, 200);
  assert.equal((await who.cs.get(path)).status, 200);

  // A new device: the same session cookie from another browser is asked again.
  const other = { headers: { 'User-Agent': 'Another Browser/1.0' } };
  assert.equal((await who.client.get(path, other)).data.error, 'mfa_required');
  assert.equal((await who.cs.get(path)).status, 200, 'the first browser is unaffected');
  // A new sign-in (another device) is asked too.
  const c2 = new Client(t.base);
  await c2.login(who.email, who.password);
  assert.equal((await c2.get(path)).data.error, 'mfa_required');
  assert.equal((await sessionOf()).length, 2);

  // Sign-out ends this session and its check; the other browser keeps its own session (tester rule).
  assert.equal((await who.client.post('/api/auth/logout', {}, H)).status, 204);
  assert.equal((await who.cs.get(path)).status, 401);
  assert.equal((await sessionOf()).length, 1);
  await who.client.login(who.email, who.password);
  assert.equal((await who.cs.get(path)).data.error, 'mfa_required');
  assert.equal((await verify(who)).status, 200);
  assert.equal((await who.cs.get(path)).status, 200);

  // Given a queue, the same person is support staff: 12-hour rule and sign-out everywhere.
  await t.pool.query('INSERT INTO cs_agent_queues (user_id, queue_id) VALUES ($1, 1)', [who.id]);
  await t.pool.query(`UPDATE sessions SET mfa_at = now() - interval '13 hours' WHERE user_id = $1`, [who.id]);
  assert.equal((await who.cs.get(path)).data.error, 'mfa_required');
  await who.client.post('/api/auth/logout', {}, H);
  assert.equal((await sessionOf()).length, 0);
});
