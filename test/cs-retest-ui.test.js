// Retest screens (PR S3): the ticket page's retest banner and controls, the Retest view, the tester
// page's "Waiting for me" rows for customer tickets, and the retest counts on Team load and Users.
// The page code is browser script, so its pure parts and stateless renderers run here against the
// real API answers (the same fields the page reads).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { setupCs } from './cs.helpers.js';
import { FIXTURE } from './helpers.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CS_DIR = join(ROOT, 'sop-src', 'cs');
const L = new Function(`${readFileSync(join(CS_DIR, 'logic.js'), 'utf8')}\nreturn CSL;`)();
const UI = new Function('CSL', 'CSAPI', `${readFileSync(join(CS_DIR, 'ui.js'), 'utf8')}\nreturn CSUI;`)(L, {});
// The tester page's pure helpers (the PURE section of template.html, as the save tests read it).
const TPL = readFileSync(join(ROOT, 'sop-src', 'template.html'), 'utf8');
const Pure = new Function(TPL.slice(TPL.indexOf('/* ===== PURE:BEGIN'), TPL.indexOf('/* ===== PURE:END')) + '\nreturn Pure;')();

let t, lead, asha, tess;
before(async () => {
  const content = { ...FIXTURE, modules: [...FIXTURE.modules, { id: 'contacts', title: 'Contacts', areas: [{ id: 'people', title: 'People', tests: [
    { id: 'CON-PPL-01', title: 'Table loads' }] }] }] };
  t = await setupCs({ content });
  await t.agent('admin', { name: 'Ada Admin' });
  lead = await t.agent('lead', { name: 'Lena Lead' });
  asha = await t.agent('agent', { name: 'Asha Rao' });
  tess = await t.agent('agent', { name: 'Tess Tester', queues: [] });
});
after(() => t.stop());

const version = async (key) => (await t.ticketRow(key)).version;
const meOf = (who, role = 'agent') => ({ userId: who.id, role });
async function ashaTicket(opts) {
  const tk = await t.newTicket(opts);
  const r = await lead.cs.post(`/api/cs/tickets/${tk.key}/assign`, { assigneeId: asha.id, version: await version(tk.key) });
  assert.equal(r.status, 200);
  return tk;
}

// ---------- pure helpers ----------
test('views: Retest for agents, leads and the admin module; the lead member filter goes with it', () => {
  assert.deepEqual(L.viewsFor('team', 'agent').map((v) => v[0]), ['mine', 'retest', 'unassigned', 'solved_by_me']);
  assert.ok(L.viewsFor('team', 'lead').some((v) => v[0] === 'retest'));
  assert.ok(L.viewsFor('admin', 'admin').some((v) => v[0] === 'retest'));
  assert.equal(L.listQuery({ view: 'retest', member: 'u1' }), '?view=retest&member=u1');
  assert.equal(L.listQuery({ view: 'retest', member: '' }), '?view=retest');
  assert.equal(L.listQuery({ view: 'mine', member: 'u1' }), '?view=mine', 'other views never send a member');
  assert.equal(L.listReady({ view: 'retest' }), true, 'no member means everyone');
  assert.equal(L.badgeCount({ assignedToYouNew: 1, unassignedNew: 1, retestNew: 2 }, 'team'), 4);
  assert.equal(L.badgeCount({ unassigned: 3, retestNew: 2 }, 'admin'), 3);
});

test('who gets "send for retest" and who gets Passed / Still broken', () => {
  const asg = { id: 'a1', name: 'Asha' };
  const waiting = { state: 'assigned', assignee: { id: 'r1', name: 'Tess' } };
  const tk = (over) => ({ status: 'open', assignee: asg, retest: null, retestOnly: false, redacted: false, ...over });
  assert.equal(L.canSendRetest({ userId: 'a1', role: 'agent' }, tk()), true, 'the assignee');
  assert.equal(L.canSendRetest({ userId: 'l1', role: 'lead' }, tk()), true, 'a lead');
  assert.equal(L.canSendRetest({ userId: 'x', role: 'agent' }, tk()), false, 'another agent');
  for (const status of ['new', 'solved', 'closed']) assert.equal(L.canSendRetest({ userId: 'a1', role: 'agent' }, tk({ status })), false, status);
  for (const status of ['pending', 'on_hold']) assert.equal(L.canSendRetest({ userId: 'a1', role: 'agent' }, tk({ status })), true, status);
  assert.equal(L.canSendRetest({ userId: 'l1', role: 'lead' }, tk({ redacted: true })), false);
  assert.equal(L.canSendRetest({ userId: 'r1', role: 'lead' }, tk({ retestOnly: true })), false, 'never from the retest-only view');

  assert.equal(L.isRetester({ userId: 'r1', role: 'agent' }, tk({ retest: waiting })), true);
  assert.equal(L.isRetester({ userId: 'l1', role: 'lead' }, tk({ retest: waiting })), false, 'a lead is not shown the retester controls');
  assert.equal(L.isRetester({ userId: 'r1', role: 'agent' }, tk({ retest: { ...waiting, state: 'failed' } })), false);
  assert.equal(L.isRetester({ userId: 'r1', role: 'agent' }, tk({ retest: waiting, status: 'solved' })), false);
});

test('banner, list chip, picker load and timeline lines', () => {
  const at = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
  const r = { assignee: { id: 'r1', name: 'Tess Tester' }, assignedBy: { id: 'a1', name: 'Asha Rao' }, assignedAt: at, doneAt: at, note: 'Try the pager', resultNote: 'Still <b>stuck</b>' };
  assert.deepEqual(L.retestBanner({ retest: { ...r, state: 'assigned' } }), { tone: 'wait', title: 'Waiting for retest by Tess Tester', at, by: 'Asha Rao', note: 'Try the pager' });
  assert.equal(L.retestBanner({ retest: { ...r, state: 'failed' } }).title, 'Retest failed · Tess Tester');
  assert.equal(L.retestBanner({ retest: { ...r, state: 'passed', resultNote: null } }).note, '');
  assert.equal(L.retestBanner({ retest: null }), null);
  assert.equal(L.retestBanner({ retest: { ...r, assignee: null, state: 'assigned' } }).title, 'Waiting for retest by a former member');

  const wait = UI.retestBanner({ retest: { ...r, state: 'assigned' } });
  assert.match(wait, /<b>Waiting for retest by Tess Tester<\/b> · sent <time[^>]*>2 h ago<\/time> by Asha Rao/);
  assert.match(wait, /Note for the tester: Try the pager/);
  const failed = UI.retestBanner({ retest: { ...r, state: 'failed' } });
  assert.match(failed, /cs-banner cs-rt-banner warn/);
  assert.ok(failed.includes('Still &lt;b&gt;stuck&lt;/b&gt;'), 'notes are text, never markup');
  assert.match(UI.retestBanner({ retest: { ...r, state: 'passed', resultNote: null } }), /Retest passed · Tess Tester/);
  assert.equal(UI.retestBanner({ retest: null }), '');

  assert.equal(L.retestChip({ status: 'open', retest: { state: 'assigned', assignee: { name: 'Tess Tester' } } }), 'Retest · Tess Tester');
  assert.equal(L.retestChip({ status: 'pending', retest: { state: 'failed', assignee: { name: 'Tess Tester' } } }), 'Retest failed · Tess Tester');
  assert.equal(L.retestChip({ status: 'solved', retest: { state: 'passed', assignee: { name: 'Tess Tester' } } }), '');

  const rows = L.pickerRows([{ userId: 'r1', displayName: 'Tess', load: { open: 0, breaching: 0, retest: 2 } }]);
  assert.equal(rows[0].retest, 2);
  assert.equal(rows[0].meta, '0 open · 2 to retest');

  const names = { r1: 'Tess Tester' };
  const ev = (from, to, detail = {}) => L.eventText({ kind: 'retest', actor: { name: 'Asha Rao' }, from, to, detail }, (id) => names[id] || '');
  assert.equal(ev(null, 'assigned', { assignee: 'r1', chars: 5 }), 'Asha Rao marked it fixed and sent it for retest to Tess Tester');
  assert.equal(ev('assigned', 'assigned', { assignee: 'r1' }), 'Asha Rao changed the retester to Tess Tester');
  assert.equal(ev('failed', 'assigned', { assignee: 'r1' }), 'Asha Rao fixed it again and sent it for retest to Tess Tester');
  assert.equal(ev('assigned', 'passed'), 'Asha Rao: retest passed');
  assert.equal(ev('assigned', 'failed'), 'Asha Rao: retest failed, still broken');
  assert.equal(L.eventText({ kind: 'retest', actor: null, from: 'assigned', to: 'cancelled', detail: {} }), 'Retest cancelled: solved without it');
  assert.equal(L.eventText({ kind: 'retest', actor: { name: 'A' }, to: 'assigned', detail: { assignee: 'r1' } }), 'A marked it fixed and sent it for retest', 'no names known yet');
});

test('the retester panel: Passed pre-fills the reply, Still broken needs a note', () => {
  const t0 = { key: 'CS-0042', status: 'open', assignee: { id: 'a1', name: 'Asha Rao' }, retest: { state: 'assigned', assignedBy: { name: 'Asha Rao' } } };
  const start = UI.retestPanel(t0, {});
  assert.match(start, /Asha Rao marked this fixed/);
  assert.match(start, /data-cs="rt-pass">Passed</);
  assert.match(start, /data-cs="rt-fail">Still broken</);
  const pass = UI.retestPanel(t0, { mode: 'pass', text: L.RETEST_PASS_REPLY });
  assert.ok(pass.includes('This is fixed now. Please reload the page and try again. Reply here if you still see it.'));
  assert.match(pass, /data-cs-form="retest-result" data-v="pass"/);
  assert.match(pass, />Send and solve</);
  assert.match(pass, /maxlength="4000"/);
  const fail = UI.retestPanel(t0, { mode: 'fail', text: '<script>x</script>', busy: true });
  assert.match(fail, /data-v="fail"/);
  assert.match(fail, /goes back to Asha Rao/);
  assert.match(fail, /required/);
  assert.match(fail, /maxlength="2000"/);
  assert.match(fail, /type="submit" class="btn primary" disabled>Send back</);
  assert.ok(!fail.includes('<script>x'), 'typed text is escaped');
});

test('tester page: customer retest rows keep only ids and labels; the badge counts both kinds', () => {
  const rows = Pure.fromCsRetests({ retests: [
    { key: 'CS-0042', testId: 'CON-PPL-01', moduleTitle: 'Contacts', topic: 'broken', priority: 'high', assignedAt: '2026-12-08T10:00:00.000Z', assignedByName: 'Uday', subject: 'SECRET subject', requester: { email: 'x@customer.test' } },
    { key: 'CS-7', testId: 'not a test', moduleTitle: 5, assignedAt: 'nope' },
    { key: '<img onerror=x>' }, null, 'CS-1',
  ] });
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { key: 'CS-0042', testId: 'CON-PPL-01', moduleTitle: 'Contacts', assignedAt: '2026-12-08T10:00:00.000Z', assignedByName: 'Uday' });
  assert.deepEqual(rows[1], { key: 'CS-7', testId: null, moduleTitle: '', assignedAt: null, assignedByName: '' });
  assert.ok(!JSON.stringify(rows).includes('SECRET') && !JSON.stringify(rows).includes('customer.test'));
  assert.equal(Pure.csRetestLine(rows[0]), 'CS-0042 · Customer ticket · Contacts · CON-PPL-01');
  assert.equal(Pure.csRetestLine(rows[1]), 'CS-7 · Customer ticket');
  assert.deepEqual(Pure.fromCsRetests(null), []);
  assert.deepEqual(Pure.fromCsRetests({ retests: 'x' }), []);
  const bugs = [{ status: 'retest', assignee: { id: 'me' } }, { status: 'open', assignee: { id: 'me' } }];
  assert.equal(Pure.retestBadge(bugs, 'me', 2), 3);
  assert.equal(Pure.retestBadge(bugs, 'me', undefined), 1);
  assert.equal(Pure.retestBadge(bugs, 'me', -4), 1);
  assert.equal(Pure.retestBadge([], 'me', 1.5), 0);
});

// ---------- against the real API ----------
test('the retest loop as the screens drive it: send, banner, retester view, stale version, fail', async () => {
  const annotations = [{ id: randomUUID(), path: '/contacts', note: 'Pager', report: { kind: 'bug' }, test_case: { id: 'CON-PPL-01' } }];
  const tk = await ashaTicket({ topic: 'broken', annotations });
  const assignee = meOf(asha);

  // Asha's page offers "Fixed · send for retest"; the picker leaves her out.
  let d = (await asha.cs.get(`/api/cs/tickets/${tk.key}`)).data;
  assert.equal(L.canSendRetest(assignee, d.ticket), true);
  const agents = (await asha.cs.get('/api/cs/agents')).data.agents;
  assert.ok(!L.pickerRows(agents, { exclude: asha.id }).some((r) => r.id === asha.id));
  const sent = await asha.cs.post(`/api/cs/tickets/${tk.key}/retest`, { assigneeId: tess.id, note: 'Check the pager', version: d.ticket.version });
  assert.equal(sent.status, 200);

  // Asha's page: the banner and the Retest row; she is not the retester.
  d = (await asha.cs.get(`/api/cs/tickets/${tk.key}`)).data;
  assert.match(UI.retestBanner(d.ticket), /Waiting for retest by Tess Tester/);
  assert.equal(L.isRetester(assignee, d.ticket), false);
  const ev = d.events.find((e) => e.kind === 'retest');
  const names = new Map(agents.map((a) => [a.userId, a.displayName]));
  assert.equal(L.eventText(ev, (id) => names.get(id) || ''), 'Asha Rao marked it fixed and sent it for retest to Tess Tester');

  // Tess's page: the retest-only view, Passed / Still broken, no requester anywhere in what it renders.
  const tv = (await tess.cs.get(`/api/cs/tickets/${tk.key}`)).data;
  assert.equal(tv.ticket.retestOnly, true);
  assert.equal(L.isRetester(meOf(tess), tv.ticket), true);
  assert.equal(L.canSendRetest(meOf(tess), tv.ticket), false);
  assert.equal(tv.requester, null);
  assert.equal(tv.workspace.plan, undefined);
  assert.deepEqual(tv.earlierTickets, []);
  const shown = UI.retestBanner(tv.ticket) + UI.retestPanel(tv.ticket, {});
  assert.match(shown, /Note for the tester: Check the pager/);
  assert.ok(!/Priya|customer\.test/.test(shown));
  assert.equal(L.authorOf({ kind: 'customer' }, tv.ticket), 'Customer', 'the thread never names the requester');

  // The tester page row and badge, without customer text.
  const mine = Pure.fromCsRetests((await tess.cs.get('/api/cs/retests/mine')).data).find((r) => r.key === tk.key);
  assert.equal(Pure.csRetestLine(mine), `${tk.key} · Customer ticket · Contacts · CON-PPL-01`);
  const badges = (await tess.cs.get('/api/cs/badges')).data;
  assert.ok(badges.retest >= 1 && badges.retestNew >= 1);
  assert.equal((await tess.cs.post('/api/cs/seen', { scope: 'retest' })).status, 204);
  assert.equal((await tess.cs.get('/api/cs/badges')).data.retestNew, 0);

  // The Retest view: Tess sees hers with the chip; the lead filters by member.
  const list = (await tess.cs.get(`/api/cs/tickets${L.listQuery({ view: 'retest' })}`)).data.tickets;
  assert.equal(L.retestChip(list.find((x) => x.key === tk.key)), 'Retest · Tess Tester');
  const byTess = (await lead.cs.get(`/api/cs/tickets${L.listQuery({ view: 'retest', member: tess.id })}`)).data.tickets;
  assert.ok(byTess.some((x) => x.key === tk.key));
  const byAsha = (await lead.cs.get(`/api/cs/tickets${L.listQuery({ view: 'retest', member: asha.id })}`)).data.tickets;
  assert.ok(!byAsha.some((x) => x.key === tk.key));

  // A stale page: 409 conflict; the page reloads with the latest version and then succeeds.
  const stale = await tess.cs.post(`/api/cs/tickets/${tk.key}/retest-result`, { outcome: 'fail', note: 'Still stuck', version: tv.ticket.version - 1 });
  assert.equal(stale.status, 409);
  assert.equal(stale.data.error, 'conflict');
  assert.match(L.conflictText({ extra: stale.data }), /Reload/);
  const fresh = (await tess.cs.get(`/api/cs/tickets/${tk.key}`)).data.ticket;
  const fail = await tess.cs.post(`/api/cs/tickets/${tk.key}/retest-result`, { outcome: 'fail', note: 'Still stuck on page 2', version: fresh.version });
  assert.equal(fail.status, 200);
  assert.match(UI.retestBanner(fail.data.ticket), /Retest failed · Tess Tester[\s\S]*Still stuck on page 2/);
  assert.equal(L.isRetester(meOf(tess), fail.data.ticket), false, 'the panel goes away after the result');
  assert.equal(L.retestChip(fail.data.ticket), 'Retest failed · Tess Tester');
  assert.equal((await asha.cs.get('/api/cs/badges')).data.retestFailed >= 1, true);
  // A second result on the same retest is refused (409), and the page reloads instead of retrying.
  const again = await tess.cs.post(`/api/cs/tickets/${tk.key}/retest-result`, { outcome: 'fail', note: 'x', version: fail.data.ticket.version });
  assert.equal(again.status, 409);
});

test('Team load and Users show retest load; Users shows the support role and two-step', async () => {
  const tk = await ashaTicket();
  const r = await asha.cs.post(`/api/cs/tickets/${tk.key}/retest`, { assigneeId: tess.id, version: await version(tk.key) });
  assert.equal(r.status, 200);
  const waiting = Number((await t.pool.query(`SELECT count(*) FROM cs_tickets WHERE retest_assignee_id = $1 AND retest_state = 'assigned' AND status IN ('new','open','pending','on_hold')`, [tess.id])).rows[0].count);
  assert.ok(waiting >= 1);

  const stats = (await lead.cs.get('/api/cs/stats')).data;
  assert.equal(stats.members.find((m) => m.userId === tess.id).retest, waiting);
  assert.equal(stats.members.find((m) => m.userId === asha.id).retest, 0);

  const pending = t.client();
  await pending.post('/api/auth/register', { name: 'Pending Pat', email: `p${Date.now()}@example.test`, password: 'tester-password-1' });
  const users = (await t.admin.get('/api/admin/users')).data.users;
  assert.deepEqual(users.find((u) => u.id === tess.id).support, { role: 'agent', active: true, mfa: true, open: 0, retest: waiting });
  const ashaRow = users.find((u) => u.id === asha.id).support;
  assert.equal(ashaRow.role, 'agent');
  assert.ok(ashaRow.open >= 2);
  assert.equal(users.find((u) => u.id === lead.id).support.role, 'lead');
  assert.equal(users.find((u) => u.name === 'Pending Pat').support, null, 'not on the team until approved');
  // Staff data only: no secrets, no customer content.
  const body = JSON.stringify(users);
  for (const s of ['totp_secret', 'mfa_recovery', 'password_hash', 'scrypt$', 'Priya', 'customer.test']) assert.ok(!body.includes(s), s);
  // Testers never get the admin list.
  assert.equal((await tess.client.get('/api/admin/users')).status, 403);
});

test('the built pages carry the retest screens', () => {
  const ui = readFileSync(join(CS_DIR, 'ui.js'), 'utf8');
  for (const s of ['Fixed · send for retest', 'Note for the tester', 'Send and solve', 'Send back', 'To retest']) assert.ok(ui.includes(s), s);
  assert.ok(TPL.includes("api('GET', '/api/cs/retests/mine')") && TPL.includes("api('POST', '/api/cs/seen', { scope: 'retest' })"));
  assert.ok(readFileSync(join(ROOT, 'sop-src', 'admin.html'), 'utf8').includes('function supportLine('));
});
