import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, PNG } from './helpers.js';
import { RateLimiter } from '../server/security.js';

let t;
// A generous limiter here; the 60-a-minute limit has its own test file.
let R, S, X; // reporter, second tester, outsider
before(async () => {
  t = await setup({ ticketLimiter: new RateLimiter({ max: 100000, windowMs: 60000 }) });
  R = await t.tester('Reporter Rae');
  S = await t.tester('Second Sam');
  X = await t.tester('Outsider Oz');
});
after(() => t.stop());

const shot = (over = {}) => ({ name: 'bug.png', mime: 'image/png', width: 10, height: 10, dataBase64: PNG.toString('base64'), ...over });
const ALL_ACTIONS = ['start', 'send-retest', 'close', 'reopen'];


async function report(who = R, over = {}) {
  const r = await who.client.post('/api/tickets', { testId: 'ALP-A-02', title: 'Save button does nothing', description: 'Steps: click save', severity: 'high', ...over });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data.ticket;
}
const act = (n, action, body = {}) => t.admin.post(`/api/admin/tickets/${n}/${action}`, body);

test('full lifecycle: create, start, retest fail, reopened, retest pass closes and passes the result', async () => {
  await R.client.put('/api/my/results/ALP-A-02', { status: 'fail', notes: 'broken', ticket: 'old ref' });
  const tk = await report();
  assert.match(tk.key, /^BUG-\d{4}$/);
  assert.equal(tk.key, `BUG-${String(tk.number).padStart(4, '0')}`);
  assert.equal(tk.status, 'open');
  assert.equal(tk.severity, 'high');
  assert.equal(tk.moduleId, 'alpha');
  assert.equal(tk.testTitle, 'Second alpha test');
  assert.deepEqual(tk.reporter, { id: R.id, name: 'Reporter Rae' });
  assert.equal(tk.assignee, null);
  assert.equal(tk.closeReason, null);
  assert.equal(tk.shotCount, 0);
  assert.equal(tk.commentCount, 0);

  let r = await act(tk.number, 'start', { note: 'looking' });
  assert.equal(r.status, 200);
  assert.equal(r.data.ticket.status, 'in_progress');

  r = await act(tk.number, 'send-retest', { note: 'fixed in build 12' });
  assert.equal(r.data.ticket.status, 'retest');
  assert.deepEqual(r.data.ticket.assignee, { id: R.id, name: 'Reporter Rae' }); // defaults to reporter
  assert.equal((await R.client.get('/api/my/tickets')).data.toRetest.length, 1);

  const noNote = await R.client.post(`/api/tickets/${tk.number}/retest`, { outcome: 'fail' });
  assert.equal(noNote.status, 400);
  assert.equal(noNote.data.error, 'note_required');
  assert.equal((await R.client.post(`/api/tickets/${tk.number}/retest`, { outcome: 'maybe', note: 'x' })).status, 400);

  r = await R.client.post(`/api/tickets/${tk.number}/retest`, { outcome: 'fail', note: 'Still broken on Safari' });
  assert.equal(r.status, 200);
  assert.equal(r.data.ticket.status, 'reopened');
  assert.equal(r.data.ticket.assignee, null);
  assert.equal((await R.client.get('/api/my/tickets')).data.toRetest.length, 0);

  r = await act(tk.number, 'send-retest', { assigneeId: R.id });
  assert.equal(r.data.ticket.status, 'retest');
  r = await R.client.post(`/api/tickets/${tk.number}/retest`, { outcome: 'pass' });
  assert.equal(r.status, 200);
  assert.equal(r.data.ticket.status, 'closed');
  assert.equal(r.data.ticket.closeReason, 'fixed');
  assert.deepEqual(r.data.ticket.closedBy, { id: R.id, name: 'Reporter Rae' });
  assert.ok(r.data.ticket.closedAt);

  // The reporter's own result is now pass, notes kept, with a history row.
  const mine = (await R.client.get('/api/my/results')).data.results['ALP-A-02'];
  assert.equal(mine.status, 'pass');
  assert.equal(mine.notes, 'broken');
  assert.equal(mine.ticket, 'old ref');
  const hist = await t.pool.query('SELECT status FROM result_history WHERE user_id = $1 AND test_id = $2 ORDER BY id', [R.id, 'ALP-A-02']);
  assert.deepEqual(hist.rows.map((x) => x.status), ['fail', 'pass']);

  const d = await R.client.get(`/api/tickets/${tk.key}`);
  assert.equal(d.status, 200);
  assert.deepEqual(d.data.events.map((e) => [e.kind, e.fromStatus, e.toStatus]), [
    ['created', null, 'open'],
    ['status', 'open', 'in_progress'],
    ['status', 'in_progress', 'retest'],
    ['assign', null, null],
    ['status', 'retest', 'reopened'],
    ['status', 'reopened', 'retest'],
    ['assign', null, null],
    ['status', 'retest', 'closed'],
  ]);
  assert.equal(d.data.events[2].note, 'fixed in build 12');
  assert.equal(d.data.events[3].note, 'Assigned to Reporter Rae');
  assert.equal(d.data.events[4].note, 'Still broken on Safari');
  assert.deepEqual(d.data.events[1].actor.name, 'Super admin');
  assert.ok(d.data.events.every((e) => typeof e.id === 'number' && e.at));
});

test('retest pass on a test the assignee already passed writes no extra history', async () => {
  await S.client.put('/api/my/results/BET-A-01', { status: 'pass' });
  const tk = await report(R, { testId: 'BET-A-01' });
  await act(tk.number, 'send-retest', { assigneeId: S.id });
  const r = await S.client.post(`/api/tickets/${tk.number}/retest`, { outcome: 'pass' });
  assert.equal(r.data.ticket.status, 'closed');
  const hist = await t.pool.query('SELECT count(*)::int AS n FROM result_history WHERE user_id = $1 AND test_id = $2', [S.id, 'BET-A-01']);
  assert.equal(hist.rows[0].n, 1);
});

test('admin closes from every open state with every reason; missing or unknown reason refused', async () => {
  const reasons = ['fixed', 'wont_fix', 'duplicate', 'not_a_bug'];
  const into = {
    open: async () => {},
    in_progress: async (n) => act(n, 'start'),
    retest: async (n) => act(n, 'send-retest'),
    reopened: async (n) => { await act(n, 'close', { reason: 'fixed' }); await act(n, 'reopen', { note: 'came back' }); },
  };
  for (const [state, go] of Object.entries(into)) {
    for (const reason of reasons) {
      const tk = await report(R, { testId: undefined, title: `General ${state} ${reason}` });
      await go(tk.number);
      assert.equal((await t.admin.get(`/api/tickets/${tk.number}`)).data.ticket.status, state);
      const missing = await act(tk.number, 'close', { note: 'x' });
      assert.equal(missing.status, 400);
      assert.equal(missing.data.error, 'reason_required');
      const unknown = await act(tk.number, 'close', { reason: 'bored' });
      assert.equal(unknown.data.error, 'invalid_reason');
      const r = await act(tk.number, 'close', { reason, note: 'done' });
      assert.equal(r.status, 200, `${state} ${reason}`);
      assert.equal(r.data.ticket.status, 'closed');
      assert.equal(r.data.ticket.closeReason, reason);
      assert.equal(r.data.ticket.closedBy.name, 'Super admin');
    }
  }
});

test('reopen needs a note and clears the close reason', async () => {
  const tk = await report();
  await act(tk.number, 'close', { reason: 'duplicate' });
  const noNote = await act(tk.number, 'reopen', {});
  assert.equal(noNote.status, 400);
  assert.equal(noNote.data.error, 'note_required');
  const r = await act(tk.number, 'reopen', { note: 'Not a duplicate after all' });
  assert.equal(r.data.ticket.status, 'reopened');
  assert.equal(r.data.ticket.closeReason, null);
  assert.equal(r.data.ticket.closedAt, null);
  assert.equal(r.data.ticket.closedBy, null);
});

test('every forbidden move is 409 invalid_transition', async () => {
  const allowed = {
    start: ['open', 'reopened'],
    'send-retest': ['open', 'in_progress', 'reopened'],
    close: ['open', 'in_progress', 'retest', 'reopened'],
    reopen: ['closed'],
    retest: ['retest'],
  };
  const into = {
    open: async () => {},
    in_progress: async (n) => act(n, 'start'),
    retest: async (n) => act(n, 'send-retest'),
    reopened: async (n) => { await act(n, 'close', { reason: 'fixed' }); await act(n, 'reopen', { note: 'again' }); },
    closed: async (n) => act(n, 'close', { reason: 'fixed' }),
  };
  const body = { start: {}, 'send-retest': {}, close: { reason: 'fixed' }, reopen: { note: 'n' } };
  for (const [state, go] of Object.entries(into)) {
    for (const action of [...ALL_ACTIONS, 'retest']) {
      if (allowed[action].includes(state)) continue;
      const tk = await report(R, { title: `${action} from ${state}` });
      await go(tk.number);
      const r = action === 'retest'
        ? await t.admin.post(`/api/tickets/${tk.number}/retest`, { outcome: 'pass' })
        : await act(tk.number, action, body[action]);
      assert.equal(r.status, 409, `${action} from ${state}`);
      assert.equal(r.data.error, 'invalid_transition');
      assert.equal(r.data.currentStatus, state);
    }
  }
});

test('testers cannot use admin actions; only the assignee or an admin retests', async () => {
  const tk = await report();
  for (const action of ALL_ACTIONS) {
    const r = await R.client.post(`/api/admin/tickets/${tk.number}/${action}`, { reason: 'fixed', note: 'x' });
    assert.equal(r.status, 403, action);
    assert.equal(r.data.error, 'forbidden');
  }
  await act(tk.number, 'send-retest', { assigneeId: S.id });
  // The reporter can see the ticket but is not the assignee.
  const rep = await R.client.post(`/api/tickets/${tk.number}/retest`, { outcome: 'pass' });
  assert.equal(rep.status, 403);
  assert.equal(rep.data.error, 'forbidden');
  // An outsider cannot even see it.
  assert.equal((await X.client.post(`/api/tickets/${tk.number}/retest`, { outcome: 'pass' })).status, 404);
  assert.equal((await S.client.get(`/api/tickets/${tk.number}`)).status, 200);
  // Admin can retest on the tester's behalf; the assignee's result is set.
  const r = await t.admin.post(`/api/tickets/${tk.number}/retest`, { outcome: 'pass' });
  assert.equal(r.data.ticket.status, 'closed');
  assert.equal((await S.client.get('/api/my/results')).data.results['ALP-A-02'].status, 'pass');
});

test('send-retest assignee must be an approved user', async () => {
  const tk = await report();
  const pending = t.client();
  await pending.post('/api/auth/register', { name: 'Pending P', email: 'pending-p@example.test', password: 'long-enough-1' });
  const pid = (await t.pool.query('SELECT id FROM users WHERE email = $1', ['pending-p@example.test'])).rows[0].id;
  for (const assigneeId of [pid, '00000000-0000-0000-0000-000000000000', 'nope']) {
    const r = await act(tk.number, 'send-retest', { assigneeId });
    assert.equal(r.status, 400);
    assert.equal(r.data.error, 'invalid_assignee');
  }
  assert.equal((await t.admin.get(`/api/tickets/${tk.number}`)).data.ticket.status, 'open');
});

test('visibility: detail for reporter, assignee and admin; summary for everyone', async () => {
  const tk = await report(R, { testId: 'ALP-A-03', title: 'Visible to few' });
  assert.equal((await X.client.get(`/api/tickets/${tk.number}`)).status, 404);
  assert.equal((await X.client.get(`/api/tickets/${tk.key}`)).data.error, 'not_found');
  assert.equal((await X.client.get('/api/tickets/BUG-99999')).status, 404);
  assert.equal((await X.client.get('/api/tickets/abc')).status, 404);
  assert.equal((await t.client().get(`/api/tickets/${tk.number}`)).status, 401);

  const summary = await X.client.get('/api/tests/ALP-A-03/tickets');
  assert.equal(summary.status, 200);
  const row = summary.data.find((s) => s.number === tk.number);
  assert.deepEqual(row, { number: tk.number, kind: 'bug', key: tk.key, title: 'Visible to few', status: 'open', severity: 'high', canOpen: false });
  assert.ok(!JSON.stringify(summary.data).includes('Steps: click save'));
  assert.equal((await R.client.get('/api/tests/ALP-A-03/tickets')).data.find((s) => s.number === tk.number).canOpen, true);
  assert.equal((await X.client.get('/api/tests/NOPE-1/tickets')).data.error, 'unknown_test');

  const mine = await X.client.get('/api/my/tickets');
  assert.deepEqual(mine.data, { reported: [], toRetest: [] });
  const rr = await R.client.get('/api/my/tickets');
  assert.ok(rr.data.reported.some((x) => x.number === tk.number));
  assert.ok(rr.data.reported.every((x) => x.reporter.id === R.id));
});

test('comments: reporter, assignee and admin only; note required and limited', async () => {
  const tk = await report();
  const c = await R.client.post(`/api/tickets/${tk.number}/comments`, { note: 'More detail <b>here</b>' });
  assert.equal(c.status, 200);
  assert.equal(c.data.event.kind, 'comment');
  assert.equal(c.data.event.note, 'More detail <b>here</b>');
  assert.deepEqual(c.data.event.actor, { id: R.id, name: 'Reporter Rae' });
  assert.equal((await R.client.post(`/api/tickets/${tk.number}/comments`, { note: '  ' })).data.error, 'note_required');
  assert.equal((await R.client.post(`/api/tickets/${tk.number}/comments`, { note: 'x'.repeat(4001) })).status, 400);
  assert.equal((await X.client.post(`/api/tickets/${tk.number}/comments`, { note: 'hi' })).status, 404);
  assert.equal((await S.client.post(`/api/tickets/${tk.number}/comments`, { note: 'hi' })).status, 404);
  await act(tk.number, 'send-retest', { assigneeId: S.id });
  assert.equal((await S.client.post(`/api/tickets/${tk.number}/comments`, { note: 'checking' })).status, 200);
  assert.equal((await t.admin.post(`/api/tickets/${tk.number}/comments`, { note: 'thanks' })).status, 200);
  // Comments are allowed on closed tickets too.
  await act(tk.number, 'close', { reason: 'fixed' });
  assert.equal((await R.client.post(`/api/tickets/${tk.number}/comments`, { note: 'confirmed' })).status, 200);
  assert.equal((await R.client.get(`/api/tickets/${tk.number}`)).data.ticket.commentCount, 4);
});

test('edit: reporter while open, admin any time; edit events record what changed', async () => {
  const tk = await report();
  let r = await R.client.patch(`/api/tickets/${tk.number}`, { title: 'Save fails silently', severity: 'critical' });
  assert.equal(r.status, 200);
  assert.equal(r.data.ticket.title, 'Save fails silently');
  assert.equal(r.data.ticket.severity, 'critical');
  assert.equal((await R.client.patch(`/api/tickets/${tk.number}`, {})).status, 400);
  assert.equal((await R.client.patch(`/api/tickets/${tk.number}`, { severity: 'urgent' })).data.error, 'invalid_severity');
  assert.equal((await R.client.patch(`/api/tickets/${tk.number}`, { title: '' })).status, 400);
  assert.equal((await R.client.patch(`/api/tickets/${tk.number}`, { title: 'x'.repeat(201) })).status, 400);
  assert.equal((await X.client.patch(`/api/tickets/${tk.number}`, { title: 'hack' })).status, 404);

  await act(tk.number, 'send-retest', { assigneeId: S.id });
  const asg = await S.client.patch(`/api/tickets/${tk.number}`, { title: 'by assignee' });
  assert.equal(asg.status, 403);
  const locked = await R.client.patch(`/api/tickets/${tk.number}`, { description: 'later' });
  assert.equal(locked.status, 409);
  assert.equal(locked.data.error, 'not_editable');

  r = await t.admin.patch(`/api/tickets/${tk.number}`, { description: 'Admin rewrite', severity: 'low' });
  assert.equal(r.data.ticket.description, 'Admin rewrite');
  assert.equal(r.data.ticket.severity, 'low');
  const edits = (await t.admin.get(`/api/tickets/${tk.number}`)).data.events.filter((e) => e.kind === 'edit');
  assert.deepEqual(edits.map((e) => e.note), ['Changed title, severity high to critical', 'Changed description, severity critical to low']);
});

test('create validation', async () => {
  assert.equal((await R.client.post('/api/tickets', { title: '' })).status, 400);
  assert.equal((await R.client.post('/api/tickets', { title: 'x', testId: 'NOPE-1' })).data.error, 'unknown_test');
  assert.equal((await R.client.post('/api/tickets', { title: 'x', severity: 'urgent' })).data.error, 'invalid_severity');
  assert.equal((await R.client.post('/api/tickets', { title: 'x', description: 'x'.repeat(8001) })).status, 400);
  assert.equal((await R.client.post('/api/tickets', { title: 'x', shotIds: ['00000000-0000-0000-0000-000000000000'] })).data.error, 'invalid_shots');
  assert.equal((await R.client.post('/api/tickets', { title: 'x', testId: 'ALP-A-01', shotIds: 'abc' })).data.error, 'invalid_shots');
  assert.equal((await t.client().post('/api/tickets', { title: 'x' })).status, 401);
  assert.equal((await R.client.post('/api/tickets', { title: 'x' }, { csrf: false })).status, 403);
  const general = await R.client.post('/api/tickets', { title: 'General bug' });
  assert.equal(general.status, 201);
  assert.equal(general.data.ticket.testId, null);
  assert.equal(general.data.ticket.moduleId, null);
  assert.equal(general.data.ticket.testTitle, null);
  assert.equal(general.data.ticket.severity, 'medium');
  assert.equal(general.data.ticket.description, '');
});

test('numbers are unique and sequential under concurrent creates', async () => {
  const clients = [R, S, X];
  const res = await Promise.all(Array.from({ length: 15 }, (_, i) => clients[i % 3].client.post('/api/tickets', { title: `Race ${i}` })));
  assert.ok(res.every((r) => r.status === 201));
  const nums = res.map((r) => r.data.ticket.number).sort((a, b) => a - b);
  assert.equal(new Set(nums).size, 15);
  assert.equal(nums[14] - nums[0], 14);
  const next = await R.client.post('/api/tickets', { title: 'After race' });
  assert.equal(next.data.ticket.number, nums[14] + 1);
});

test('concurrent transitions: exactly one start wins', async () => {
  const tk = await report();
  const rs = await Promise.all([act(tk.number, 'start'), act(tk.number, 'start'), act(tk.number, 'close', { reason: 'fixed' })]);
  const ok = rs.filter((r) => r.status === 200);
  assert.ok(ok.length >= 1);
  assert.ok(rs.every((r) => r.status === 200 || r.data.error === 'invalid_transition'));
  const starts = (await t.admin.get(`/api/tickets/${tk.number}`)).data.events.filter((e) => e.toStatus === 'in_progress');
  assert.ok(starts.length <= 1);
});

test('ticket screenshots: copy own result shots, upload, limits, access', async () => {
  const own = await R.client.post('/api/my/results/BET-A-02/shots', shot({ name: 'mine.png' }));
  const other = await S.client.post('/api/my/results/BET-A-02/shots', shot({ name: 'theirs.png' }));
  const wrongTest = await R.client.post('/api/my/results/ALP-A-01/shots', shot());
  // Someone else's shot, or one from another test, is refused.
  for (const id of [other.data.shot.id, wrongTest.data.shot.id]) {
    const r = await R.client.post('/api/tickets', { testId: 'BET-A-02', title: 'x', shotIds: [id] });
    assert.equal(r.data.error, 'invalid_shots');
  }
  const created = await R.client.post('/api/tickets', { testId: 'BET-A-02', title: 'With shot', shotIds: [own.data.shot.id] });
  assert.equal(created.status, 201);
  const tk = created.data.ticket;
  assert.equal(tk.shotCount, 1);

  const d = await R.client.get(`/api/tickets/${tk.number}`);
  assert.equal(d.data.shots.length, 1);
  const copyId = d.data.shots[0].id;
  assert.notEqual(copyId, own.data.shot.id);
  assert.deepEqual(Object.keys(d.data.shots[0]).sort(), ['height', 'id', 'name', 'size', 'width']);
  // The copy does not show up as a result screenshot, and the original is still there.
  assert.equal((await R.client.get('/api/my/results')).data.results['BET-A-02'].shots.length, 1);
  // Ticket shots cannot be deleted through the result-shot route.
  assert.equal((await R.client.del(`/api/my/shots/${copyId}`)).status, 404);

  const up = await R.client.post(`/api/tickets/${tk.number}/shots`, shot({ name: 'more.png' }));
  assert.equal(up.status, 201);
  assert.equal(up.data.shot.name, 'more.png');
  assert.equal((await R.client.post(`/api/tickets/${tk.number}/shots`, shot({ mime: 'image/gif' }))).status, 415);
  assert.equal((await X.client.post(`/api/tickets/${tk.number}/shots`, shot())).status, 404);

  // Access: reporter, admin, the assignee (even for shots they did not upload); not outsiders.
  assert.equal((await R.client.get(`/api/shots/${copyId}`)).status, 200);
  assert.equal((await t.admin.get(`/api/shots/${up.data.shot.id}`)).status, 200);
  assert.equal((await S.client.get(`/api/shots/${up.data.shot.id}`)).status, 404);
  await act(tk.number, 'send-retest', { assigneeId: S.id });
  const sv = await S.client.get(`/api/shots/${up.data.shot.id}`);
  assert.equal(sv.status, 200);
  assert.ok(Buffer.compare(sv.data, PNG) === 0);
  const sUp = await S.client.post(`/api/tickets/${tk.number}/shots`, shot({ name: 'retest.png' }));
  assert.equal(sUp.status, 201);
  assert.equal((await X.client.get(`/api/shots/${sUp.data.shot.id}`)).status, 404);
  // A failed retest clears the assignee: S loses access to shots they did not upload.
  await S.client.post(`/api/tickets/${tk.number}/retest`, { outcome: 'fail', note: 'nope' });
  assert.equal((await S.client.get(`/api/shots/${up.data.shot.id}`)).status, 404);
  assert.equal((await S.client.get(`/api/shots/${sUp.data.shot.id}`)).status, 200);

  // Limit 12 per ticket, and none once closed.
  for (let i = 3; i < 12; i++) assert.equal((await R.client.post(`/api/tickets/${tk.number}/shots`, shot())).status, 201);
  const full = await R.client.post(`/api/tickets/${tk.number}/shots`, shot());
  assert.equal(full.status, 409);
  assert.equal(full.data.error, 'too_many');
  const tk2 = await report();
  await act(tk2.number, 'close', { reason: 'not_a_bug' });
  const closed = await R.client.post(`/api/tickets/${tk2.number}/shots`, shot());
  assert.equal(closed.status, 409);
  assert.equal(closed.data.error, 'ticket_closed');
  const events = (await R.client.get(`/api/tickets/${tk.number}`)).data.events.filter((e) => e.kind === 'screenshot');
  assert.equal(events.length, 11);
});

test('admin list: filters, search, counts, paging', async () => {
  const D = await t.tester('Dana Lister');
  const a = await D.client.post('/api/tickets', { testId: 'BET-A-01', title: 'Zebra crash on load', severity: 'critical' });
  const b = await D.client.post('/api/tickets', { title: 'Plain issue', description: 'has a 100% weird_char', severity: 'low' });
  await act(b.data.ticket.number, 'start');
  const list = await t.admin.get(`/api/admin/tickets?reporter=${D.id}`);
  assert.equal(list.status, 200);
  assert.equal(list.data.total, 2);
  assert.deepEqual(list.data.counts, { open: 1, in_progress: 1, retest: 0, reopened: 0, closed: 0 });
  assert.equal(list.data.tickets[0].number, b.data.ticket.number); // newest updated first
  assert.equal(list.data.nextCursor, null);
  assert.equal((await t.admin.get(`/api/admin/tickets?reporter=${D.id}&status=open`)).data.total, 1);
  assert.equal((await t.admin.get(`/api/admin/tickets?reporter=${D.id}&status=all`)).data.total, 2);
  assert.equal((await t.admin.get(`/api/admin/tickets?reporter=${D.id}&module=beta`)).data.tickets[0].title, 'Zebra crash on load');
  assert.equal((await t.admin.get(`/api/admin/tickets?reporter=${D.id}&severity=low`)).data.total, 1);
  assert.equal((await t.admin.get('/api/admin/tickets?q=zebra')).data.total, 1);
  assert.equal((await t.admin.get(`/api/admin/tickets?q=${encodeURIComponent('100%')}`)).data.total, 1);
  assert.equal((await t.admin.get('/api/admin/tickets?q=weird_char')).data.total, 1);
  assert.equal((await t.admin.get(`/api/admin/tickets?q=${a.data.ticket.key}`)).data.tickets[0].number, a.data.ticket.number);
  assert.equal((await t.admin.get(`/api/admin/tickets?q=${a.data.ticket.number}`)).data.tickets.some((x) => x.number === a.data.ticket.number), true);
  assert.equal((await t.admin.get('/api/admin/tickets?status=nope')).status, 400);
  assert.equal((await t.admin.get('/api/admin/tickets?severity=nope')).status, 400);
  assert.equal((await t.admin.get('/api/admin/tickets?reporter=nope')).status, 400);
  assert.equal((await t.admin.get('/api/admin/tickets?cursor=-1')).status, 400);
  assert.equal((await D.client.get('/api/admin/tickets')).status, 403);

  await t.pool.query(`INSERT INTO tickets (title) SELECT 'Bulk ' || g FROM generate_series(1, 60) g`);
  const all = await t.admin.get('/api/admin/tickets');
  assert.ok(all.data.total > 100);
  assert.equal(all.data.tickets.length, 100);
  assert.equal(all.data.nextCursor, '100');
  const page2 = await t.admin.get('/api/admin/tickets?cursor=100');
  assert.equal(page2.data.tickets.length, all.data.total - 100);
  assert.equal(new Set([...all.data.tickets, ...page2.data.tickets].map((x) => x.id)).size, all.data.total);
});

test('overview and users show ticket counts', async () => {
  const E = await t.tester('Eve Counter');
  const before = (await t.admin.get('/api/admin/overview')).data.tickets;
  const a = await E.client.post('/api/tickets', { title: 'E1', severity: 'critical' });
  const b = await E.client.post('/api/tickets', { title: 'E2', severity: 'low' });
  await E.client.post('/api/tickets', { title: 'E3', severity: 'medium' });
  await act(a.data.ticket.number, 'send-retest');
  await act(b.data.ticket.number, 'close', { reason: 'wont_fix' });
  const o = (await t.admin.get('/api/admin/overview')).data;
  assert.equal(o.tickets.retest, before.retest + 1);
  assert.equal(o.tickets.open, before.open + 1);
  assert.equal(o.tickets.closedLast7Days, before.closedLast7Days + 1);
  assert.equal(o.tickets.openBySeverity.critical, before.openBySeverity.critical + 1);
  assert.equal(o.tickets.openBySeverity.medium, before.openBySeverity.medium + 1);
  assert.equal(o.tickets.openBySeverity.low, before.openBySeverity.low);
  assert.deepEqual(Object.keys(o.tickets).sort(), ['closedLast7Days', 'features', 'in_progress', 'open', 'openBySeverity', 'reopened', 'retest']);
  const ue = o.byUser.find((u) => u.id === E.id);
  assert.equal(ue.ticketsReported, 3);
  assert.equal(ue.ticketsToRetest, 1);
  const lu = (await t.admin.get('/api/admin/users')).data.users.find((u) => u.id === E.id);
  assert.equal(lu.ticketsReported, 3);
  assert.equal(lu.ticketsToRetest, 1);
  const ur = await t.admin.get(`/api/admin/users/${E.id}/results`);
  assert.equal(ur.data.tickets.length, 3);
  assert.ok(ur.data.tickets.every((x) => x.reporter.id === E.id));
});

test('ticket CSV export: BOM, columns and formula guard', async () => {
  await R.client.post('/api/tickets', { testId: 'ALP-A-01', title: '=HYPERLINK("http://x","y")', description: '+cmd' });
  const res = await fetch(`${t.base}/api/admin/tickets/export.csv`, { headers: { Cookie: t.admin.cookie } });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/csv/);
  assert.match(res.headers.get('content-disposition'), /attachment; filename="bodhinox-tickets-/);
  const bytes = Buffer.from(await res.arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  const text = bytes.subarray(3).toString('utf8');
  const lines = text.trim().split('\r\n');
  assert.equal(lines[0], '"Key","Kind","Status","Severity","Priority","Module","Area","Test id","Test title","Title","Reporter","Assignee","Created","Updated","Closed","Close reason","Description",'
    + '"Steps to reproduce","Expected result","Actual result","How often","Environment","Account or role used",'
    + '"Problem or need","What it should do","Who needs it","Why it matters","How we will know it is done","Examples or links"');
  const { rows } = await t.pool.query('SELECT count(*)::int AS n FROM tickets');
  assert.equal(lines.length, 1 + rows[0].n);
  assert.ok(text.includes(`"'=HYPERLINK(""http://x"",""y"")"`));
  assert.ok(text.includes(`"'+cmd"`));
  assert.ok(text.includes('"Alpha","Area one","ALP-A-01","First alpha test"'));
  assert.equal((await R.client.get('/api/admin/tickets/export.csv')).status, 403);
});

test('deleting a user keeps their tickets with no reporter or assignee', async () => {
  const G = await t.tester('Gone Gary');
  const tk = (await G.client.post('/api/tickets', { title: 'Reported by Gary' })).data.ticket;
  await G.client.post(`/api/tickets/${tk.number}/comments`, { note: 'bye' });
  const tk2 = await report();
  await act(tk2.number, 'send-retest', { assigneeId: G.id });
  assert.equal((await t.admin.del(`/api/admin/users/${G.id}`)).status, 204);
  const d = await t.admin.get(`/api/tickets/${tk.number}`);
  assert.equal(d.status, 200);
  assert.equal(d.data.ticket.reporter, null);
  assert.ok(d.data.events.every((e) => e.actor === null));
  const d2 = await t.admin.get(`/api/tickets/${tk2.number}`);
  assert.equal(d2.data.ticket.assignee, null);
  assert.equal(d2.data.ticket.status, 'retest');
  // With no reporter, send-retest needs an explicit tester.
  const noOne = await act(tk.number, 'send-retest');
  assert.equal(noOne.status, 400);
  assert.equal(noOne.data.error, 'assignee_required');
  // Admin can still finish a retest whose assignee left; no result is written.
  const fin = await t.admin.post(`/api/tickets/${tk2.number}/retest`, { outcome: 'pass' });
  assert.equal(fin.data.ticket.status, 'closed');
});
