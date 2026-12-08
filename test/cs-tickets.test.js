import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setupCs, captureLogs } from './cs.helpers.js';
import { RateLimiter } from '../server/security.js';

let t, admin, lead, asha, ravi, billingOnly;
before(async () => {
  t = await setupCs();
  admin = await t.agent('admin', { name: 'Ada Admin' });
  lead = await t.agent('lead', { name: 'Lena Lead' });
  asha = await t.agent('agent', { name: 'Asha Rao' });
  ravi = await t.agent('agent', { name: 'Ravi Kumar' });
  billingOnly = await t.agent('agent', { name: 'Bill Only', queues: [2] });
});
after(() => t.stop());

const get = async (who, key) => (await who.cs.get(`/api/cs/tickets/${key}`)).data;
const version = async (key) => (await t.ticketRow(key)).version;

test('assign: admins and leads assign any ticket; New becomes Open; event and ticket.assigned commit together', async () => {
  const tk = await t.newTicket();
  let r = await admin.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.ticket.status, 'open');
  assert.deepEqual(r.data.ticket.assignee, { id: asha.id, name: 'Asha Rao' });
  const row = await t.ticketRow(tk.key);
  const ev = (await t.pool.query(`SELECT kind, from_value, to_value, actor_id FROM cs_events WHERE ticket_id = $1 AND kind IN ('assign', 'status') ORDER BY id`, [row.id])).rows;
  assert.deepEqual(ev, [
    { kind: 'assign', from_value: null, to_value: asha.id, actor_id: admin.id },
    { kind: 'status', from_value: 'new', to_value: 'open', actor_id: admin.id },
  ]);
  const out = (await t.outbox('ticket.assigned')).filter((o) => o.ticket_id === row.id);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].payload.data, { ticket_key: tk.key, status: 'open', reassigned: false, agent_ref: asha.id, display_name: 'Asha' });
  // The stale page gets 409 with who changed it.
  r = await lead.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: ravi.id, version: 1 });
  assert.equal(r.status, 409);
  assert.equal(r.data.error, 'conflict');
  assert.equal(r.data.updatedBy, 'Ada Admin');
  assert.match(r.data.message, /updated by Ada Admin/);
  // A missing version is refused.
  assert.equal((await lead.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: ravi.id })).data.error, 'version_required');
  // Only active members can be assigned.
  const outsider = await t.outsider('Not Support');
  assert.equal((await admin.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: outsider.id, version: await version(tk.key) })).data.error, 'invalid_assignee');
});

test('members self-assign only unassigned tickets in their queues and cannot assign others', async () => {
  const tk = await t.newTicket({ topic: 'broken' }); // Technical queue
  // Bill only works Billing: the ticket is invisible to him.
  assert.equal((await billingOnly.cs.get(`/api/cs/tickets/${tk.key}`)).status, 404);
  assert.equal((await billingOnly.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: billingOnly.id, version: 1 })).status, 404);
  // Asha cannot give it to Ravi.
  let r = await asha.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: ravi.id, version: await version(tk.key) });
  assert.equal(r.status, 403);
  r = await asha.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  assert.equal(r.status, 200);
  // Now it is Asha's: Ravi can no longer see or take it.
  assert.equal((await ravi.cs.get(`/api/cs/tickets/${tk.key}`)).status, 404);
  // Asha cannot "assign" it away either; that is reassign.
  r = await asha.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: null, version: await version(tk.key) });
  assert.equal(r.status, 403);
});

test('reassign: a member hands over their own ticket with a required reason; leads any ticket', async () => {
  const tk = await t.newTicket();
  await admin.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  let r = await asha.cs.post(`/api/cs/tickets/${tk.key}/reassign`, { assigneeId: ravi.id, version: await version(tk.key) });
  assert.deepEqual([r.status, r.data.error], [400, 'reason_required']);
  r = await asha.cs.post(`/api/cs/tickets/${tk.key}/reassign`, { assigneeId: ravi.id, reason: '   ', version: await version(tk.key) });
  assert.equal(r.data.error, 'reason_required');
  // Ravi cannot reassign Asha's ticket (he cannot even see it).
  assert.equal((await ravi.cs.post(`/api/cs/tickets/${tk.key}/reassign`, { assigneeId: ravi.id, reason: 'mine now', version: await version(tk.key) })).status, 404);
  r = await asha.cs.post(`/api/cs/tickets/${tk.key}/reassign`, { assigneeId: ravi.id, reason: 'Ravi knows billing', version: await version(tk.key) });
  assert.equal(r.status, 200);
  assert.equal(r.data.ticket.assignee.id, ravi.id);
  const row = await t.ticketRow(tk.key);
  const [ev] = (await t.pool.query(`SELECT * FROM cs_events WHERE ticket_id = $1 AND kind = 'reassign'`, [row.id])).rows;
  assert.deepEqual([ev.from_value, ev.to_value, ev.detail.reason], [asha.id, ravi.id, 'Ravi knows billing']);
  const out = (await t.outbox('ticket.assigned')).filter((o) => o.ticket_id === row.id).at(-1);
  assert.equal(out.payload.data.display_name, 'Ravi');
  assert.equal(out.payload.data.reassigned, true);
  assert.ok(!JSON.stringify(out.payload).includes('knows billing'), 'the reason never crosses to chat');
  // Leads reassign anyone's ticket; the timeline names both members.
  r = await lead.cs.post(`/api/cs/tickets/${tk.key}/reassign`, { assigneeId: asha.id, reason: 'balance load', version: await version(tk.key) });
  assert.equal(r.status, 200);
  const detail = await get(lead, tk.key);
  const re = detail.events.filter((e) => e.kind === 'reassign');
  assert.deepEqual(re.map((e) => [e.fromName, e.toName]), [['Asha Rao', 'Ravi Kumar'], ['Ravi Kumar', 'Asha Rao']]);
  // Same member is refused.
  assert.equal((await lead.cs.post(`/api/cs/tickets/${tk.key}/reassign`, { assigneeId: asha.id, reason: 'x', version: await version(tk.key) })).data.error, 'same_assignee');
});

test('bulk assign: leads only, per-ticket version check', async () => {
  const a = await t.newTicket();
  const b = await t.newTicket();
  const items = [{ key: a.key, version: await version(a.key) }, { key: b.key, version: 99 }];
  assert.equal((await asha.cs.post('/api/cs/tickets/bulk-assign', { assigneeId: asha.id, items })).status, 403);
  const r = await lead.cs.post('/api/cs/tickets/bulk-assign', { assigneeId: ravi.id, items });
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.results, [{ key: a.key, ok: true }, { key: b.key, ok: false, error: 'conflict' }]);
  assert.equal((await t.ticketRow(a.key)).assignee_id, ravi.id);
  assert.equal((await t.ticketRow(b.key)).assignee_id, null);
});

test('reply and outbox commit together; a failing outbox write leaves no reply', async () => {
  const tk = await t.newTicket();
  await admin.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  const row = await t.ticketRow(tk.key);
  // Make the outbox insert fail inside the reply's transaction.
  await t.pool.query(`CREATE OR REPLACE FUNCTION cs_test_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'outbox down'; END $$`);
  await t.pool.query(`CREATE TRIGGER cs_test_fail BEFORE INSERT ON cs_outbox FOR EACH ROW WHEN (NEW.kind = 'staff.message.created') EXECUTE FUNCTION cs_test_fail()`);
  let r;
  const logs = await captureLogs(async () => {
    r = await asha.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'HIDDEN-REPLY-TEXT', version: row.version });
  });
  await t.pool.query('DROP TRIGGER cs_test_fail ON cs_outbox');
  assert.equal(r.status, 500);
  assert.ok(!logs.includes('HIDDEN-REPLY-TEXT'));
  assert.equal((await t.pool.query(`SELECT count(*)::int AS n FROM cs_messages WHERE ticket_id = $1 AND kind = 'public'`, [row.id])).rows[0].n, 0);
  assert.equal((await t.ticketRow(tk.key)).version, row.version);

  r = await asha.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'We are on it, Priya.', version: row.version, status: 'pending' });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.ticket.status, 'pending');
  const msg = (await t.pool.query('SELECT * FROM cs_messages WHERE id = $1', [r.data.messageId])).rows[0];
  assert.deepEqual([msg.kind, msg.delivery, msg.agent_id], ['public', 'pending', asha.id]);
  const out = (await t.pool.query('SELECT kind, payload, message_id FROM cs_outbox WHERE ticket_id = $1 ORDER BY seq_no', [row.id])).rows;
  const staff = out.find((o) => o.kind === 'staff.message.created');
  assert.equal(staff.message_id, r.data.messageId);
  assert.equal(staff.payload.data.message.body, 'We are on it, Priya.');
  assert.deepEqual([staff.payload.data.display_name, staff.payload.data.email], ['Asha', asha.email]);
  assert.equal(out.at(-1).kind, 'ticket.status');
  assert.equal(out.at(-1).payload.data.status, 'pending');
  // seq counts up per conversation.
  const seqs = out.map((o) => o.payload.seq);
  assert.deepEqual(seqs, [...seqs].sort((x, y) => x - y));
  const ticket = await t.ticketRow(tk.key);
  assert.ok(ticket.first_response_at);
  // The reply event holds a length, never the text.
  const ev = (await t.pool.query(`SELECT detail FROM cs_events WHERE ticket_id = $1 AND kind = 'reply'`, [row.id])).rows[0];
  assert.deepEqual(ev.detail, { chars: 'We are on it, Priya.'.length });
});

test('internal notes never reach the outbox; members work only their own tickets', async () => {
  const tk = await t.newTicket();
  await admin.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  const row = await t.ticketRow(tk.key);
  const before = (await t.outbox()).length;
  const r = await asha.cs.post(`/api/cs/tickets/${tk.key}/notes`, { body: 'INTERNAL-ONLY customer seems confused' });
  assert.equal(r.status, 201);
  assert.equal((await t.outbox()).length, before);
  assert.ok(!(await t.outbox()).some((o) => JSON.stringify(o.payload).includes('INTERNAL-ONLY')));
  assert.equal((await t.ticketRow(tk.key)).version, row.version, 'notes do not bump the version');
  const ev = (await t.pool.query(`SELECT detail FROM cs_events WHERE ticket_id = $1 AND kind = 'note'`, [row.id])).rows[0];
  assert.ok(!JSON.stringify(ev.detail).includes('INTERNAL'));
  // Lead can see it; Ravi (not assignee) cannot write.
  assert.equal((await ravi.cs.post(`/api/cs/tickets/${tk.key}/notes`, { body: 'x' })).status, 404);
});

test('status changes: solved records who and when and asks for CSAT; agents cannot close; closed is final', async () => {
  const tk = await t.newTicket();
  await admin.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  assert.equal((await asha.cs.post(`/api/cs/tickets/${tk.key}/status`, { status: 'closed', version: await version(tk.key) })).data.error, 'invalid_status');
  assert.equal((await asha.cs.post(`/api/cs/tickets/${tk.key}/status`, { status: 'on_hold', version: await version(tk.key) })).status, 200);
  const r = await asha.cs.post(`/api/cs/tickets/${tk.key}/status`, { status: 'solved', version: await version(tk.key) });
  assert.equal(r.status, 200);
  assert.equal(r.data.ticket.solvedBy, asha.id);
  assert.ok(r.data.ticket.solvedAt);
  const row = await t.ticketRow(tk.key);
  const kinds = (await t.pool.query('SELECT kind, payload FROM cs_outbox WHERE ticket_id = $1 ORDER BY seq_no', [row.id])).rows.slice(-2);
  assert.deepEqual(kinds.map((k) => k.kind), ['ticket.status', 'csat.requested']);
  assert.equal(kinds[0].payload.data.status, 'solved');
  // Solved by me shows it to Asha even if reassigned later; the admin stats count it.
  const mine = await asha.cs.get('/api/cs/tickets?view=solved_by_me');
  assert.ok(mine.data.tickets.some((x) => x.key === tk.key));
  assert.equal((await lead.cs.post(`/api/cs/tickets/${tk.key}/status`, { status: 'closed', version: await version(tk.key) })).status, 200);
  assert.equal((await lead.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'x', version: await version(tk.key) })).data.error, 'ticket_closed');
});

test('priority, queue and tags: leads change priority and queue, members tags; SLA moves with priority', async () => {
  const tk = await t.newTicket();
  await admin.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  assert.equal((await asha.cs.patch(`/api/cs/tickets/${tk.key}`, { priority: 'urgent', version: await version(tk.key) })).status, 403);
  let r = await asha.cs.patch(`/api/cs/tickets/${tk.key}`, { tags: ['Webhook', 'question'], version: await version(tk.key) });
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.ticket.tags, ['question', 'webhook']);
  assert.equal((await asha.cs.patch(`/api/cs/tickets/${tk.key}`, { tags: ['<script>'], version: await version(tk.key) })).data.error, 'invalid_tags');
  const before = await t.ticketRow(tk.key);
  r = await lead.cs.patch(`/api/cs/tickets/${tk.key}`, { priority: 'urgent', queueId: 3, version: before.version });
  assert.equal(r.status, 200);
  assert.deepEqual([r.data.ticket.priority, r.data.ticket.queue.name], ['urgent', 'Technical']);
  const after = await t.ticketRow(tk.key);
  assert.equal(after.first_response_due_at - after.created_at, 60 * 60 * 1000);
  assert.ok(after.first_response_due_at < before.first_response_due_at);
});

test('views, filters and search; agents never see others\' tickets whatever the view', async () => {
  const x = await t.newTicket({ body: 'The invoice PDF shows zebra totals', subject: 'Invoice wrong', topic: 'billing' });
  const y = await t.newTicket({ requester: { email: 'unique-person@findme.test' } });
  await admin.cs.post(`/api/cs/tickets/${y.key}/assign`, { assigneeId: ravi.id, version: await version(y.key) });
  let r = await lead.cs.get('/api/cs/tickets?view=unassigned&q=zebra');
  assert.deepEqual(r.data.tickets.map((k) => k.key), [x.key]);
  r = await lead.cs.get(`/api/cs/tickets?view=all&q=${x.key.toLowerCase()}`);
  assert.deepEqual(r.data.tickets.map((k) => k.key), [x.key]);
  r = await lead.cs.get('/api/cs/tickets?view=all&q=findme.test');
  assert.deepEqual(r.data.tickets.map((k) => k.key), [y.key]);
  r = await lead.cs.get(`/api/cs/tickets?view=by_member&member=${ravi.id}`);
  assert.ok(r.data.tickets.some((k) => k.key === y.key));
  r = await lead.cs.get('/api/cs/tickets?view=all_open&queue=2&priority=normal&tag=billing');
  assert.ok(r.data.tickets.every((k) => k.queue.name === 'Billing'));
  assert.ok(r.data.tickets.some((k) => k.key === x.key));
  const row = r.data.tickets.find((k) => k.key === x.key);
  assert.deepEqual(Object.keys(row.requester), ['id', 'name', 'email']);
  assert.equal(row.workspace.name, 'Acme Foods');
  assert.equal(row.sla.breaching, false);
  for (const bad of ['view=nope', 'status=done', 'priority=meh', 'queue=x', 'assignee=1', 'from=yesterday']) {
    assert.equal((await lead.cs.get(`/api/cs/tickets?${bad}`)).status, 400, bad);
  }
  // Asha asks for everything: only what she may see comes back.
  r = await asha.cs.get('/api/cs/tickets?view=all&q=findme.test');
  assert.equal(r.data.tickets.length, 0);
  r = await asha.cs.get('/api/cs/tickets?view=all');
  for (const k of r.data.tickets) assert.ok(k.assignee === null || k.assignee.id === asha.id || k.solvedBy === asha.id);
  // Breaching view.
  await t.pool.query(`UPDATE cs_tickets SET first_response_due_at = now() - interval '1 minute' WHERE number = $1`, [x.number]);
  r = await lead.cs.get('/api/cs/tickets?view=breaching');
  assert.equal(r.data.tickets[0].key, x.key);
  assert.equal(r.data.tickets[0].sla.breaching, true);
});

test('ticket detail: messages in order with attachments, context, timeline; the view is audited and told to chat once', async () => {
  const tk = await t.newTicket({ attachments: [{ id: '0c0c0c0c-0000-4000-8000-000000000001', kind: 'screenshot', name: 'shot.webp', mime: 'image/webp', size: 1234, width: 10, height: 10 }] });
  const d = await get(lead, tk.key);
  assert.deepEqual(d.messages.map((m) => m.kind), ['khaga', 'customer']);
  assert.equal(d.messages[1].attachments[0].scanState, 'not_scanned');
  assert.equal(d.context.path, '/broadcasts/42');
  assert.equal(d.requester.role, 'owner');
  assert.equal(d.workspace.plan, 'growth');
  assert.equal(d.events[0].kind, 'created');
  await get(lead, tk.key);
  const row = await t.ticketRow(tk.key);
  const views = (await t.pool.query(`SELECT count(*)::int AS n FROM cs_events WHERE ticket_id = $1 AND kind = 'view'`, [row.id])).rows[0].n;
  assert.equal(views, 2);
  const told = (await t.outbox('ticket.viewed')).filter((o) => o.ticket_id === row.id);
  assert.equal(told.length, 1);
  assert.equal(told[0].payload.data.agent_ref, lead.id);
});

test('duplicate: closes as a duplicate of a ticket from the same workspace only', async () => {
  const a = await t.newTicket();
  const b = await t.newTicket();
  const c = await t.newTicket({ account: '12121212-1212-4121-8121-121212121212' });
  assert.equal((await lead.cs.post(`/api/cs/tickets/${b.key}/duplicate`, { of: c.key, version: await version(b.key) })).data.error, 'invalid_duplicate');
  const r = await lead.cs.post(`/api/cs/tickets/${b.key}/duplicate`, { of: a.key, version: await version(b.key) });
  assert.equal(r.status, 200);
  assert.equal(r.data.ticket.status, 'closed');
  assert.ok(r.data.ticket.duplicateOf);
});

test('macros: leads manage, everyone renders with placeholders', async () => {
  const tk = await t.newTicket();
  assert.equal((await asha.cs.post('/api/cs/macros', { title: 'x', body: 'y' })).status, 403);
  let r = await lead.cs.post('/api/cs/macros', { title: 'Greeting', body: 'Hi {{requester.first_name}}, {{agent.first_name}} here about {{ticket.key}}. {{unknown}}', actions: { status: 'pending', tags: ['greeted'] } });
  assert.equal(r.status, 201);
  const id = r.data.macro.id;
  assert.equal((await lead.cs.post('/api/cs/macros', { title: 'Bad', actions: { status: 'closed' } })).data.error, 'invalid_actions');
  await admin.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  r = await asha.cs.post(`/api/cs/macros/${id}/render`, { ticket: tk.key });
  assert.equal(r.status, 200);
  assert.equal(r.data.body, `Hi Priya, Asha here about ${tk.key}. {{unknown}}`);
  assert.deepEqual(r.data.actions, { status: 'pending', tags: ['greeted'] });
  assert.equal((await ravi.cs.post(`/api/cs/macros/${id}/render`, { ticket: tk.key })).status, 404);
  r = await asha.cs.get('/api/cs/macros');
  assert.equal(r.data.macros.find((m) => m.id === id).uses, 1);
  assert.equal((await lead.cs.patch(`/api/cs/macros/${id}`, { title: 'Hello' })).data.macro.title, 'Hello');
  assert.equal((await lead.cs.del(`/api/cs/macros/${id}`)).status, 204);
});

test('agents: admins add, edit, set queues and away; the last admin stays; others are read-only', async () => {
  const newbie = await t.tester('New Nia');
  assert.equal((await lead.cs.post('/api/cs/agents', { email: newbie.email })).status, 403);
  // Approval already made her a member (one team): adding her again updates that row.
  let r = await admin.cs.post('/api/cs/agents', { email: newbie.email, role: 'agent', queueIds: [1] });
  assert.equal(r.status, 200);
  assert.deepEqual([r.data.agent.displayName, r.data.agent.queues, r.data.agent.mfaEnrolled], ['New Nia', [1], false]);
  assert.equal((await admin.cs.post('/api/cs/agents', { email: newbie.email })).status, 200);
  assert.equal((await admin.cs.post('/api/cs/agents', { email: 'nobody@x.test' })).data.error, 'unknown_user');
  r = await admin.cs.patch(`/api/cs/agents/${newbie.id}`, { role: 'lead', away: true, queueIds: [1, 2] });
  assert.deepEqual([r.data.agent.role, r.data.agent.away, r.data.agent.queues], ['lead', true, [1, 2]]);
  assert.equal((await admin.cs.patch(`/api/cs/agents/${admin.id}`, { role: 'agent' })).data.error, 'last_admin');
  assert.equal((await admin.cs.patch(`/api/cs/agents/${admin.id}`, { active: false })).data.error, 'last_admin');
  // The picker: members see load and away, not emails.
  r = await asha.cs.get('/api/cs/agents');
  const nia = r.data.agents.find((a) => a.userId === newbie.id);
  assert.equal(nia.away, true);
  assert.equal(nia.email, undefined);
  assert.ok('open' in nia.load && 'breaching' in nia.load);
  // Members set their own away flag.
  assert.equal((await asha.cs.patch('/api/cs/me', { away: true })).status, 204);
  assert.equal((await asha.cs.get('/api/cs/me')).data.agent.away, true);
  await asha.cs.patch('/api/cs/me', { away: false });
  // MFA reset by an admin.
  assert.equal((await admin.cs.post(`/api/cs/agents/${ravi.id}/mfa-reset`)).status, 204);
  assert.deepEqual([(await ravi.cs.get('/api/cs/tickets')).status, (await ravi.cs.get('/api/cs/tickets')).data.enrolled], [403, false]);
});

test('stats and badges', async () => {
  const s0 = (await lead.cs.get('/api/cs/stats?tz=Asia/Calcutta')).data;
  assert.equal((await asha.cs.get('/api/cs/stats')).status, 403);
  const a = await t.newTicket();
  await t.newTicket();
  const s1 = (await lead.cs.get('/api/cs/stats')).data;
  assert.equal(s1.newUnassigned, s0.newUnassigned + 2);
  await admin.cs.post(`/api/cs/tickets/${a.key}/assign`, { assigneeId: asha.id, version: await version(a.key) });
  await asha.cs.post(`/api/cs/tickets/${a.key}/reply`, { body: 'hello', version: await version(a.key) });
  await asha.cs.post(`/api/cs/tickets/${a.key}/status`, { status: 'solved', version: await version(a.key) });
  await t.send('csat.submitted', { rating: 'good' }, { conversation_id: a.conversationId });
  const s2 = (await lead.cs.get('/api/cs/stats')).data;
  assert.equal(s2.solvedToday, s1.solvedToday + 1);
  assert.equal(typeof s2.medianFirstResponseMin7d, 'number');
  assert.ok(s2.csat30d.good >= 1 && s2.csat30d.percent > 0);
  const me = s2.members.find((m) => m.userId === asha.id);
  assert.ok(me.solvedWeek >= 1);

  // Badges: new unassigned since last seen, then cleared.
  let b = (await lead.cs.get('/api/cs/badges')).data;
  assert.ok(b.unassignedNew >= 1);
  assert.equal((await lead.cs.post('/api/cs/seen', { scope: 'unassigned' })).status, 204);
  b = (await lead.cs.get('/api/cs/badges')).data;
  assert.equal(b.unassignedNew, 0);
  const c = await t.newTicket();
  await admin.cs.post(`/api/cs/tickets/${c.key}/assign`, { assigneeId: ravi.id, version: await version(c.key) });
  // Ravi's MFA was reset in an earlier test; check through Asha instead.
  await asha.cs.post('/api/cs/seen', { scope: 'mine' });
  await admin.cs.post(`/api/cs/tickets/${c.key}/reassign`, { assigneeId: asha.id, reason: 'cover', version: await version(c.key) });
  b = (await asha.cs.get('/api/cs/badges')).data;
  assert.equal(b.assignedToYouNew, 1);
});

test('separation: internal ticket APIs never show CS tickets, and /api/cs never shows BUG or FEAT tickets', async () => {
  const tester = await t.tester('Bug Reporter');
  const bug = await tester.client.post('/api/tickets', { testId: 'ALP-A-01', title: 'INTERNAL-BUG-TITLE' });
  assert.equal(bug.status, 201);
  const cs = await t.newTicket({ subject: 'CUSTOMER-SUBJECT', body: 'CUSTOMER-BODY' });
  const internal = [
    await t.admin.get('/api/admin/tickets?status=all'), await t.admin.get('/api/admin/tickets/export.csv'),
    await t.admin.get('/api/admin/overview'), await tester.client.get('/api/my/tickets'),
    await t.admin.get(`/api/admin/tickets?q=${cs.key}`),
  ];
  for (const r of internal) {
    assert.equal(r.status, 200);
    const text = typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
    assert.ok(!text.includes('CUSTOMER-') && !text.includes(cs.key), 'no CS data in internal APIs');
  }
  assert.equal((await t.admin.get(`/api/tickets/${cs.key}`)).status, 404);
  const counts = (await t.admin.get('/api/admin/tickets?status=all')).data.total;
  assert.equal(counts, (await t.pool.query('SELECT count(*)::int AS n FROM tickets')).rows[0].n);
  // And the other way.
  for (const p of ['/api/cs/tickets?view=all', '/api/cs/tickets?view=all&q=INTERNAL-BUG-TITLE', `/api/cs/tickets?q=${bug.data.ticket.key}`]) {
    const r = await lead.cs.get(p);
    assert.equal(r.status, 200);
    assert.ok(!JSON.stringify(r.data).includes('INTERNAL-BUG') && !JSON.stringify(r.data).includes(bug.data.ticket.key), p);
  }
  assert.equal((await lead.cs.get(`/api/cs/tickets/${bug.data.ticket.key}`)).status, 404);
  // Support members without SOP admin rights get nothing from the internal admin API.
  assert.equal((await asha.client.get('/api/admin/tickets')).status, 403);
});

test('cs writes are rate limited per member', async () => {
  // The limiter allows 120 writes a minute; a direct check on the class keeps this test fast.
  const l = new RateLimiter({ max: 120, windowMs: 60000 });
  for (let i = 0; i < 120; i++) assert.equal(l.hit('cs|x'), 0);
  assert.ok(l.hit('cs|x') > 0);
});
