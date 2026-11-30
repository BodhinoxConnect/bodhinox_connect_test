// Feedback: structured bug reports and feature requests.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, PNG } from './helpers.js';
import { RateLimiter } from '../server/security.js';

let t, R, S;
before(async () => {
  t = await setup({ ticketLimiter: new RateLimiter({ max: 100000, windowMs: 60000 }) });
  R = await t.tester('Reporter Rae');
  S = await t.tester('Second Sam');
});
after(() => t.stop());

const BUG_DETAILS = { steps: '1. Open\n2. Click save', expected: 'Saved', actual: 'Nothing happens', frequency: 'always' };
const FEAT_DETAILS = { problem: 'I export by hand', proposal: 'An export button' };
const bug = (over = {}) => ({ kind: 'bug', moduleId: 'alpha', areaId: 'a1', title: 'Save does nothing', details: { ...BUG_DETAILS }, ...over });
const feature = (over = {}) => ({ kind: 'feature', title: 'Export to PDF', priority: 'should', details: { ...FEAT_DETAILS }, ...over });
async function create(body, who = R) {
  const r = await who.client.post('/api/tickets', body);
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data.ticket;
}
// Every cell is quoted; "" is a quote inside a cell.
const parseCsvLine = (line) => [...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map((m) => m[1].replace(/""/g, '"'));
const act = (key, action, body = {}) => t.admin.post(`/api/admin/tickets/${key}/${action}`, body);

test('a structured bug: module and section, details, severity default, ticket shape', async () => {
  const tk = await create(bug({ details: { ...BUG_DETAILS, environment: ' Chrome 140 on macOS ', account: 'Owner' }, description: 'More' }));
  assert.equal(tk.kind, 'bug');
  assert.match(tk.key, /^BUG-\d{4}$/);
  assert.equal(tk.moduleId, 'alpha');
  assert.equal(tk.moduleTitle, 'Alpha');
  assert.equal(tk.areaId, 'a1');
  assert.equal(tk.areaTitle, 'Area one');
  assert.equal(tk.testId, null);
  assert.equal(tk.severity, 'medium');
  assert.equal(tk.priority, null);
  assert.equal(tk.description, 'More');
  assert.deepEqual(tk.details, { ...BUG_DETAILS, environment: 'Chrome 140 on macOS', account: 'Owner' });

  // With a test: module and section come from the test, severity from the test's default.
  const withTest = await create(bug({ moduleId: undefined, areaId: undefined, testId: 'BET-A-02' }));
  assert.equal(withTest.moduleId, 'beta');
  assert.equal(withTest.areaId, 'b1');
  assert.equal(withTest.areaTitle, 'Area b');
  assert.equal(withTest.testTitle, 'Second beta test');
  assert.equal(withTest.severity, 'critical');
  assert.deepEqual(withTest.details, { ...BUG_DETAILS, environment: '', account: '' });
  // Module and section given with a matching test are fine.
  assert.equal((await create(bug({ testId: 'ALP-A-01', severity: 'low' }))).severity, 'low');
});

test('bug validation: place, required details, frequency, limits, unknown keys', async () => {
  const cases = [
    [bug({ moduleId: undefined }), 'module_required', 'moduleId'],
    [bug({ areaId: undefined }), 'area_required', 'areaId'],
    [bug({ moduleId: 'nope' }), 'unknown_module', 'moduleId'],
    [bug({ areaId: 'b1' }), 'unknown_area', 'areaId'],
    [bug({ testId: 'BET-A-01' }), 'test_mismatch', 'testId'],
    [bug({ moduleId: 'beta', areaId: undefined, testId: 'ALP-A-01' }), 'test_mismatch', 'testId'],
    [bug({ testId: 'NOPE-1' }), 'unknown_test', 'testId'],
    [bug({ title: '  ' }), 'invalid', 'title'],
    [bug({ title: 'x'.repeat(201) }), 'invalid', 'title'],
    [bug({ details: { ...BUG_DETAILS, steps: '' } }), 'invalid', 'details.steps'],
    [bug({ details: { ...BUG_DETAILS, expected: undefined } }), 'invalid', 'details.expected'],
    [bug({ details: { ...BUG_DETAILS, actual: 'x'.repeat(2001) } }), 'invalid', 'details.actual'],
    [bug({ details: { ...BUG_DETAILS, steps: 'x'.repeat(4001) } }), 'invalid', 'details.steps'],
    [bug({ details: { ...BUG_DETAILS, frequency: 'often' } }), 'invalid_frequency', 'details.frequency'],
    [bug({ details: { ...BUG_DETAILS, frequency: undefined } }), 'invalid_frequency', 'details.frequency'],
    [bug({ details: { ...BUG_DETAILS, environment: 'x'.repeat(301) } }), 'invalid', 'details.environment'],
    [bug({ details: { ...BUG_DETAILS, account: 'x'.repeat(201) } }), 'invalid', 'details.account'],
    [bug({ details: { ...BUG_DETAILS, problem: 'feature key' } }), 'unknown_detail', 'details.problem'],
    [bug({ details: { ...BUG_DETAILS, steps: 5 } }), 'invalid', 'details.steps'],
    [bug({ details: [] }), 'invalid_details', 'details'],
    [bug({ details: null }), 'invalid_details', 'details'],
    [bug({ severity: 'urgent' }), 'invalid_severity', 'severity'],
    [bug({ priority: 'must' }), 'invalid_priority', 'priority'],
    [bug({ description: 'x'.repeat(8001) }), 'invalid', 'description'],
    [bug({ kind: 'idea' }), 'invalid_kind', 'kind'],
  ];
  for (const [body, error, field] of cases) {
    const r = await R.client.post('/api/tickets', body);
    assert.equal(r.status, 400, `${error} ${field}`);
    assert.equal(r.data.error, error, `${field}: ${r.data.message}`);
    assert.equal(r.data.field, field, error);
    assert.ok(r.data.message);
  }
});

test('a feature request: whole app or module, priority, details, own numbering', async () => {
  const whole = await create(feature({ details: { ...FEAT_DETAILS, users: 'Owners', benefit: 'Saves time', acceptance: 'Button\nPDF opens', examples: 'https://example.test' } }));
  assert.equal(whole.kind, 'feature');
  assert.match(whole.key, /^FEAT-\d{4}$/);
  assert.equal(whole.moduleId, null);
  assert.equal(whole.moduleTitle, null);
  assert.equal(whole.areaId, null);
  assert.equal(whole.severity, null);
  assert.equal(whole.priority, 'should');
  assert.deepEqual(whole.details, { ...FEAT_DETAILS, users: 'Owners', benefit: 'Saves time', acceptance: 'Button\nPDF opens', examples: 'https://example.test' });
  const inModule = await create(feature({ moduleId: 'beta', priority: 'must' }));
  assert.equal(inModule.moduleTitle, 'Beta');
  assert.equal(inModule.areaId, null);
  assert.deepEqual(inModule.details, { ...FEAT_DETAILS, users: '', benefit: '', acceptance: '', examples: '' });
  const inArea = await create(feature({ moduleId: 'alpha', areaId: 'a1', priority: 'nice' }));
  assert.equal(inArea.areaTitle, 'Area one');
  // A planned module (no sections yet) can still get a feature request.
  assert.equal((await create(feature({ moduleId: 'planned-one' }))).moduleId, 'planned-one');
  assert.equal(inModule.number, whole.number + 1);
  assert.equal(inArea.number, whole.number + 2);

  const cases = [
    [feature({ priority: undefined }), 'priority_required', 'priority'],
    [feature({ priority: 'urgent' }), 'invalid_priority', 'priority'],
    [feature({ severity: 'high' }), 'invalid_severity', 'severity'],
    [feature({ testId: 'ALP-A-01' }), 'invalid_test', 'testId'],
    [feature({ areaId: 'a1' }), 'module_required', 'moduleId'],
    [feature({ moduleId: 'alpha', areaId: 'b1' }), 'unknown_area', 'areaId'],
    [feature({ moduleId: 'nope' }), 'unknown_module', 'moduleId'],
    [feature({ details: { proposal: 'x' } }), 'invalid', 'details.problem'],
    [feature({ details: { problem: 'x', proposal: ' ' } }), 'invalid', 'details.proposal'],
    [feature({ details: { ...FEAT_DETAILS, problem: 'x'.repeat(4001) } }), 'invalid', 'details.problem'],
    [feature({ details: { ...FEAT_DETAILS, users: 'x'.repeat(301) } }), 'invalid', 'details.users'],
    [feature({ details: { ...FEAT_DETAILS, benefit: 'x'.repeat(2001) } }), 'invalid', 'details.benefit'],
    [feature({ details: { ...FEAT_DETAILS, acceptance: 'x'.repeat(4001) } }), 'invalid', 'details.acceptance'],
    [feature({ details: { ...FEAT_DETAILS, examples: 'x'.repeat(1001) } }), 'invalid', 'details.examples'],
    [feature({ details: { ...FEAT_DETAILS, steps: 'bug key' } }), 'unknown_detail', 'details.steps'],
    [feature({ details: undefined }), 'invalid_details', 'details'],
    [feature({ shotIds: ['00000000-0000-0000-0000-000000000000'] }), 'invalid_shots', 'shotIds'],
  ];
  for (const [body, error, field] of cases) {
    const r = await R.client.post('/api/tickets', body);
    assert.equal(r.status, 400, `${error} ${field}`);
    assert.equal(r.data.error, error, `${field}: ${r.data.message}`);
    assert.equal(r.data.field, field, error);
  }
  // Mock-ups are uploaded after creating it.
  const up = await R.client.post(`/api/tickets/${whole.key}/shots`, { name: 'mock.png', mime: 'image/png', width: 4, height: 4, dataBase64: PNG.toString('base64') });
  assert.equal(up.status, 201);
});

test('bug and feature numbers are separate and keys resolve to the right ticket', async () => {
  const f1 = await create(feature({ title: 'Numbered feature' }));
  const f2 = await create(feature({ title: 'Next feature' }));
  assert.equal(f2.number, f1.number + 1); // features count on their own
  // Force BUG-0500 and FEAT-0500 to coexist.
  await t.pool.query(`SELECT setval('ticket_number_seq', 500, false)`);
  await t.pool.query(`SELECT setval('feature_number_seq', 500, false)`);
  const b = await create(bug({ title: 'Numbered bug' }));
  const same = await create(feature({ title: 'Same number feature' }));
  assert.equal(b.key, 'BUG-0500');
  assert.equal(same.key, 'FEAT-0500');

  const get = async (ref) => (await R.client.get(`/api/tickets/${ref}`)).data.ticket;
  assert.equal((await get(b.key)).title, 'Numbered bug');
  assert.equal((await get(String(b.number))).title, 'Numbered bug'); // bare number = bug (old links)
  assert.equal((await get(String(b.number).padStart(4, '0'))).title, 'Numbered bug');
  assert.equal((await get(b.key.toLowerCase())).title, 'Numbered bug');
  assert.equal((await get(same.key)).title, 'Same number feature');
  assert.equal((await get(same.key.toLowerCase())).title, 'Same number feature');
  for (const ref of ['FEAT-99999', 'FEATURE-1', 'BUG-', 'FEAT-1-2', 'x']) {
    assert.equal((await R.client.get(`/api/tickets/${ref}`)).status, 404, ref);
  }
  // Actions address the feature by its key; the bug with the same number is untouched.
  const c = await R.client.post(`/api/tickets/${same.key}/comments`, { note: 'on the feature' });
  assert.equal(c.status, 200);
  assert.equal((await R.client.get(`/api/tickets/${b.key}`)).data.ticket.commentCount, 0);
  assert.equal((await R.client.get(`/api/tickets/${same.key}`)).data.ticket.commentCount, 1);

  const mine = (await R.client.get('/api/my/tickets')).data.reported;
  assert.ok(mine.some((x) => x.key === b.key && x.kind === 'bug'));
  assert.ok(mine.some((x) => x.key === same.key && x.kind === 'feature'));
});

test('close reasons depend on kind; retest pass closes as fixed or done', async () => {
  for (const reason of ['done', 'wont_do', 'duplicate', 'already_exists']) {
    const f = await create(feature({ title: `close ${reason}` }));
    const r = await act(f.key, 'close', { reason });
    assert.equal(r.status, 200, reason);
    assert.equal(r.data.ticket.closeReason, reason);
  }
  for (const reason of ['fixed', 'wont_fix', 'not_a_bug']) {
    const f = await create(feature({ title: `refuse ${reason}` }));
    const r = await act(f.key, 'close', { reason });
    assert.equal(r.status, 400, reason);
    assert.equal(r.data.error, 'invalid_reason');
  }
  for (const reason of ['done', 'wont_do', 'already_exists']) {
    const b = await create(bug({ title: `refuse ${reason}` }));
    assert.equal((await act(b.key, 'close', { reason })).data.error, 'invalid_reason', reason);
  }
  assert.equal((await act((await create(bug())).key, 'close', { reason: 'duplicate' })).data.ticket.closeReason, 'duplicate');

  // Feature: verify pass closes as done and writes no result.
  const f = await create(feature({ title: 'verify me' }));
  let r = await act(f.key, 'send-retest', { assigneeId: S.id });
  assert.equal(r.data.ticket.status, 'retest');
  r = await S.client.post(`/api/tickets/${f.key}/retest`, { outcome: 'pass' });
  assert.equal(r.data.ticket.status, 'closed');
  assert.equal(r.data.ticket.closeReason, 'done');
  // Bug about a test: pass closes as fixed and passes the assignee's result.
  const b = await create(bug({ testId: 'ALP-A-03' }));
  await act(b.key, 'send-retest', { assigneeId: S.id });
  r = await S.client.post(`/api/tickets/${b.key}/retest`, { outcome: 'pass' });
  assert.equal(r.data.ticket.closeReason, 'fixed');
  assert.equal((await S.client.get('/api/my/results')).data.results['ALP-A-03'].status, 'pass');
  assert.equal((await S.client.get('/api/my/results')).data.results['ALP-A-01']?.status ?? 'notrun', 'notrun');
  // Transition errors use the feature words.
  const g = await create(feature({ title: 'already verifying' }));
  await act(g.key, 'send-retest');
  const again = await act(g.key, 'send-retest');
  assert.equal(again.status, 409);
  assert.match(again.data.message, /ready to verify cannot be sent to verify/);
});

test('legacy create shape keeps working: no kind, no details', async () => {
  const general = await R.client.post('/api/tickets', { title: 'Old general bug' });
  assert.equal(general.status, 201);
  assert.equal(general.data.ticket.kind, 'bug');
  assert.equal(general.data.ticket.moduleId, null);
  assert.equal(general.data.ticket.areaId, null);
  assert.deepEqual(general.data.ticket.details, { steps: '', expected: '', actual: '', frequency: '', environment: '', account: '' });
  const forTest = await R.client.post('/api/tickets', { testId: 'ALP-A-02', title: 'Old test bug', description: 'old style', severity: 'high' });
  assert.equal(forTest.status, 201);
  assert.equal(forTest.data.ticket.areaId, 'a1');
  assert.equal(forTest.data.ticket.severity, 'high');
  assert.equal(forTest.data.ticket.description, 'old style');
  // With kind but no details it is still the legacy shape.
  assert.equal((await R.client.post('/api/tickets', { kind: 'bug', title: 'Kind only' })).status, 201);
  // Stored details are the empty strings.
  const { rows } = await t.pool.query(`SELECT details FROM tickets WHERE id = $1`, [general.data.ticket.id]);
  assert.deepEqual(rows[0].details, { steps: '', expected: '', actual: '', frequency: '', environment: '', account: '' });
});

test('edits: details merge, unknown keys refused, place and priority change', async () => {
  const b = await create(bug());
  let r = await R.client.patch(`/api/tickets/${b.key}`, { details: { actual: 'Spinner forever', environment: 'Safari' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.ticket.details, { ...BUG_DETAILS, actual: 'Spinner forever', environment: 'Safari', account: '' });
  r = await R.client.patch(`/api/tickets/${b.key}`, { details: { problem: 'x' } });
  assert.equal(r.data.error, 'unknown_detail');
  r = await R.client.patch(`/api/tickets/${b.key}`, { details: { steps: '' } });
  assert.equal(r.data.field, 'details.steps');
  r = await R.client.patch(`/api/tickets/${b.key}`, { details: { frequency: 'never' } });
  assert.equal(r.data.error, 'invalid_frequency');
  r = await R.client.patch(`/api/tickets/${b.key}`, { priority: 'must' });
  assert.equal(r.data.error, 'invalid_priority');
  r = await R.client.patch(`/api/tickets/${b.key}`, { kind: 'feature' });
  assert.equal(r.data.error, 'invalid_kind');
  // Place is sent whole.
  r = await R.client.patch(`/api/tickets/${b.key}`, { moduleId: 'beta', areaId: 'b1', testId: 'BET-A-01' });
  assert.equal(r.status, 200);
  assert.equal(r.data.ticket.testId, 'BET-A-01');
  assert.equal(r.data.ticket.areaTitle, 'Area b');
  r = await R.client.patch(`/api/tickets/${b.key}`, { moduleId: 'beta' });
  assert.equal(r.data.error, 'area_required');
  const events = (await R.client.get(`/api/tickets/${b.key}`)).data.events.filter((e) => e.kind === 'edit').map((e) => e.note);
  assert.deepEqual(events, ['Changed details (actual, environment)', 'Changed place']);

  const f = await create(feature());
  r = await R.client.patch(`/api/tickets/${f.key}`, { priority: 'must', details: { acceptance: 'One\nTwo' }, moduleId: 'alpha', areaId: 'a1' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.ticket.priority, 'must');
  assert.equal(r.data.ticket.details.acceptance, 'One\nTwo');
  assert.equal(r.data.ticket.areaId, 'a1');
  r = await R.client.patch(`/api/tickets/${f.key}`, { priority: null });
  assert.equal(r.data.error, 'priority_required');
  r = await R.client.patch(`/api/tickets/${f.key}`, { severity: 'high' });
  assert.equal(r.data.error, 'invalid_severity');
  r = await R.client.patch(`/api/tickets/${f.key}`, { testId: 'ALP-A-01' });
  assert.equal(r.data.error, 'invalid_test');
  // Back to whole app.
  r = await R.client.patch(`/api/tickets/${f.key}`, { moduleId: null, areaId: null });
  assert.equal(r.data.ticket.moduleId, null);
  // Admin edits any time; the reporter only while open.
  await act(f.key, 'start');
  assert.equal((await R.client.patch(`/api/tickets/${f.key}`, { title: 'late' })).data.error, 'not_editable');
  assert.equal((await t.admin.patch(`/api/tickets/${f.key}`, { details: { proposal: 'Admin wording' } })).data.ticket.details.proposal, 'Admin wording');
});

test('assignment lock applies only to bugs about a test', async () => {
  const A = await t.tester('Assigned Al');
  assert.equal((await t.admin.put(`/api/admin/users/${A.id}/assignments`, { modules: ['beta'] })).status, 200);
  const locked = await A.client.post('/api/tickets', bug({ testId: 'ALP-A-01' }));
  assert.equal(locked.status, 403);
  assert.equal(locked.data.error, 'not_assigned');
  assert.equal((await A.client.post('/api/tickets', bug())).status, 201); // module-level bug in alpha
  assert.equal((await A.client.post('/api/tickets', feature({ moduleId: 'alpha' }))).status, 201);
  const own = await create(bug({ moduleId: 'beta', areaId: 'b1', testId: 'BET-A-01' }), A);
  const move = await A.client.patch(`/api/tickets/${own.key}`, { moduleId: 'alpha', areaId: 'a1', testId: 'ALP-A-01' });
  assert.equal(move.data.error, 'not_assigned');
});

test('admin list: kind filter, counts per kind, search by key; overview; CSV', async () => {
  const D = await t.tester('Dana Kinds');
  const b1 = await create(bug({ title: 'Kind bug one' }), D);
  await create(bug({ title: 'Kind bug two' }), D);
  const f1 = await create(feature({ title: 'Kind feature one', details: { ...FEAT_DETAILS, examples: 'zebra-link' } }), D);
  await act(f1.key, 'start');
  const all = await t.admin.get(`/api/admin/tickets?reporter=${D.id}`);
  assert.equal(all.data.total, 3);
  assert.deepEqual(all.data.counts, { open: 2, in_progress: 1, retest: 0, reopened: 0, closed: 0 });
  assert.equal((await t.admin.get(`/api/admin/tickets?reporter=${D.id}&kind=all`)).data.total, 3);
  const bugs = await t.admin.get(`/api/admin/tickets?reporter=${D.id}&kind=bug`);
  assert.equal(bugs.data.total, 2);
  assert.deepEqual(bugs.data.counts, { open: 2, in_progress: 0, retest: 0, reopened: 0, closed: 0 });
  assert.ok(bugs.data.tickets.every((x) => x.kind === 'bug'));
  const feats = await t.admin.get(`/api/admin/tickets?reporter=${D.id}&kind=feature`);
  assert.equal(feats.data.total, 1);
  assert.deepEqual(feats.data.counts, { open: 0, in_progress: 1, retest: 0, reopened: 0, closed: 0 });
  assert.equal((await t.admin.get(`/api/admin/tickets?reporter=${D.id}&kind=feature&status=open`)).data.total, 0);
  assert.equal((await t.admin.get('/api/admin/tickets?kind=idea')).data.error, 'invalid_kind');
  // Search: by key of either kind, and inside the details.
  assert.deepEqual((await t.admin.get(`/api/admin/tickets?q=${f1.key}`)).data.tickets.map((x) => x.key), [f1.key]);
  assert.ok((await t.admin.get(`/api/admin/tickets?q=${b1.key}`)).data.tickets.every((x) => x.kind === 'bug'));
  assert.deepEqual((await t.admin.get('/api/admin/tickets?q=zebra-link')).data.tickets.map((x) => x.key), [f1.key]);
  // Severity filters bugs only.
  assert.ok((await t.admin.get('/api/admin/tickets?severity=medium')).data.tickets.every((x) => x.kind === 'bug'));

  // Overview: bug numbers are bugs only, features have their own block.
  const o1 = (await t.admin.get('/api/admin/overview')).data.tickets;
  await create(feature({ title: 'Overview feature' }), D);
  const o2 = (await t.admin.get('/api/admin/overview')).data.tickets;
  assert.equal(o2.open, o1.open);
  assert.equal(o2.features.open, o1.features.open + 1);
  assert.deepEqual(Object.keys(o2.features).sort(), ['closedLast7Days', 'in_progress', 'open', 'reopened', 'retest']);
  const fc = await create(feature({ title: 'Overview closed' }), D);
  await act(fc.key, 'close', { reason: 'wont_do' });
  const o3 = (await t.admin.get('/api/admin/overview')).data.tickets;
  assert.equal(o3.features.closedLast7Days, o2.features.closedLast7Days + 1);
  assert.equal(o3.closedLast7Days, o2.closedLast7Days);

  // CSV has kind, module, area, priority and the details.
  const res = await fetch(`${t.base}/api/admin/tickets/export.csv`, { headers: { Cookie: t.admin.cookie } });
  const csv = Buffer.from(await res.arrayBuffer()).subarray(3).toString('utf8');
  const lines = csv.trim().split('\r\n');
  const header = parseCsvLine(lines[0]);
  assert.deepEqual(header.slice(0, 7), ['Key', 'Kind', 'Status', 'Severity', 'Priority', 'Module', 'Area']);
  const featLine = lines.find((l) => l.startsWith(`"${f1.key}",`));
  const cells = parseCsvLine(featLine);
  const col = (name) => cells[header.indexOf(name)];
  assert.equal(col('Kind'), 'feature');
  assert.equal(col('Severity'), '');
  assert.equal(col('Priority'), 'should');
  assert.equal(col('Problem or need'), FEAT_DETAILS.problem);
  assert.equal(col('Examples or links'), 'zebra-link');
  assert.equal(col('Steps to reproduce'), '');
  const bugCells = parseCsvLine(lines.find((l) => l.startsWith(`"${b1.key}",`)));
  assert.equal(bugCells[header.indexOf('Module')], 'Alpha');
  assert.equal(bugCells[header.indexOf('Area')], 'Area one');
  assert.equal(bugCells[header.indexOf('How often')], 'always');
});
