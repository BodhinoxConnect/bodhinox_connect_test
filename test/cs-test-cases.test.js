// Quality Hub test cases on customer tickets (PR S1): the signed lookup POST /link/v1/test-cases, the
// annotation's server-stamped test_case, cs_tickets.test_id, the ticket detail's testCases briefs, the
// list filter, the Copy for Claude brief, the chip and card, and the shared vectors.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { setupCs, linkEnv, captureLogs, SECRET_IN, ACCOUNT, signatureHeader } from './cs.helpers.js';
import { verifySignature, kidOf, parseTestCaseRequest } from '../server/cs/link.js';
import { cleanAnnotation } from '../server/cs/annotations.js';
import { indexContent, testCaseBrief, testCaseLookup, TEST_CASE_ID, BRIEF_MAX_STEPS, BRIEF_MAX_LINE } from '../server/content.js';
import { RateLimiter } from '../server/security.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VECTORS = JSON.parse(readFileSync(join(ROOT, 'docs', 'test-vectors.json'), 'utf8'));
const CS_DIR = join(ROOT, 'sop-src', 'cs');
const L = new Function(`${readFileSync(join(CS_DIR, 'logic.js'), 'utf8')}\nreturn CSL;`)();
const UI = new Function('CSL', 'CSAPI', `${readFileSync(join(CS_DIR, 'ui.js'), 'utf8')}\nreturn CSUI;`)(L, {});

// The guide's real modules (sop-src/modules), as the build reads them.
const GUIDE = {
  modules: readdirSync(join(ROOT, 'sop-src', 'modules')).filter((f) => /^\d\d-.+\.json$/.test(f) && !f.startsWith('00-')).sort()
    .map((f) => JSON.parse(readFileSync(join(ROOT, 'sop-src', 'modules', f), 'utf8'))),
};

const LONG = 'x'.repeat(BRIEF_MAX_LINE + 100);
const CONTENT = {
  product: 'Test',
  modules: [
    { id: 'contacts', title: 'Contacts', areas: [{ id: 'people', title: 'People', tests: [
      { id: 'CON-PPL-01', title: 'Table loads with columns, count and pager', severity: 'high', goal: 'Check the People table.',
        pre: [{ text: 'Signed in as an agent.', how: 'Look bottom-left.' }, 'More than 25 contacts.'],
        steps: [{ do: 'Open Contacts.', see: 'The People tab.' }, { do: 'Click **Next**.', see: 'Rows `26-50`.' }],
        expected: ['Six columns show.', 'The pager moves.'] },
      { id: 'CON-PPL-02', title: 'A long one', goal: LONG,
        steps: Array.from({ length: 25 }, (_, i) => ({ do: `Step ${i + 1}`, see: i === 0 ? LONG : 'ok' })), expected: ['Done.'] },
    ] }] },
    { id: 'inbox', title: 'Inbox', areas: [{ id: 'list', title: 'List', tests: [{ id: 'INB-LIST-01', title: 'Unread view' }] }] },
  ],
};

let t;
before(async () => { t = await setupCs({ content: CONTENT }); });
after(() => t.stop());

const lookup = (body, opts) => t.signed('/link/v1/test-cases', body, opts);
const stamped = (id, extra = {}) => ({ id: randomUUID(), path: '/contacts', note: 'Broken pager', report: { kind: 'bug' }, test_case: { id, title: 'Chat copy', module: { id: 'contacts', title: 'Contacts' }, ...extra } });

// ---------- shared vectors ----------
test('vectors: the test case id pattern, the 17 module ids and every guide id', () => {
  assert.equal(VECTORS.test_case_ids.pattern, TEST_CASE_ID.source);
  for (const id of VECTORS.test_case_ids.valid) assert.ok(TEST_CASE_ID.test(id), id);
  for (const id of VECTORS.test_case_ids.invalid) assert.ok(!TEST_CASE_ID.test(id), JSON.stringify(id));
  const guide = indexContent(GUIDE);
  assert.deepEqual(VECTORS.quality_hub_modules, guide.modules.filter((m) => m.tests > 0).map((m) => m.id));
  assert.equal(VECTORS.quality_hub_modules.length, 17);
  const bad = guide.testIds.filter((id) => !TEST_CASE_ID.test(id));
  assert.deepEqual(bad, [], 'every guide test id matches the pattern');
  assert.ok(guide.testIds.length >= 1000);
});

test('vectors: the lookup request is signed like an event and the answer matches the guide', () => {
  const v = VECTORS.test_case_lookup;
  const keys = new Map([[kidOf(VECTORS.secret), VECTORS.secret]]);
  assert.equal(signatureHeader(v.raw_body, VECTORS.secret, VECTORS.now), v.signature);
  assert.ok(verifySignature(v.signature, v.raw_body, keys, VECTORS.now).ok);
  const guide = indexContent(GUIDE);
  assert.deepEqual(testCaseLookup(guide, parseTestCaseRequest(JSON.parse(v.raw_body))), v.found);
  assert.deepEqual(testCaseLookup(guide, parseTestCaseRequest(JSON.parse(v.unknown_raw_body))), v.unknown);
  for (const raw of v.invalid_bodies) assert.throws(() => parseTestCaseRequest(JSON.parse(raw)), (e) => e.code === 'invalid', raw);
});

// ---------- POST /link/v1/test-cases ----------
test('lookup: a known id returns id, module, area and title only, not cached', async () => {
  const res = await fetch(`${t.base}/link/v1/test-cases`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Khaga-Link-Signature': signatureHeader('{"id":"CON-PPL-01"}', SECRET_IN, Math.floor(Date.now() / 1000)) },
    body: '{"id":"CON-PPL-01"}',
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const data = await res.json();
  assert.deepEqual(data, {
    found: true,
    test_case: { id: 'CON-PPL-01', module: { id: 'contacts', title: 'Contacts' }, area: { id: 'people', title: 'People' }, title: 'Table loads with columns, count and pager' },
  });
  assert.doesNotMatch(JSON.stringify(data), /Check the People table|Six columns|Open Contacts|severity|high/);
});

test('lookup: an unknown id is 200 { found: false }; a bad body or id shape is 422 invalid', async () => {
  assert.deepEqual(await lookup({ id: 'ZZ-NONE-99' }), { status: 200, data: { found: false } });
  for (const body of ['{}', '[]', 'null', '"CON-PPL-01"', 'not json', '{"id":42}', '{"id":"con-ppl-01"}', '{"id":"CON-PPL-1"}',
    '{"id":"CON-PPL-01","module":"contacts"}', '{"ids":["CON-PPL-01"]}', '{"id":"CON-PPL-01 "}']) {
    const r = await lookup(body);
    assert.deepEqual([r.status, r.data.error], [422, 'invalid'], body);
  }
});

test('lookup: unsigned, badly signed, wrong key, stale and replayed-late requests are 401; GET is 405', async () => {
  const raw = '{"id":"CON-PPL-01"}';
  const now = Math.floor(Date.now() / 1000);
  const unsigned = await fetch(`${t.base}/link/v1/test-cases`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw });
  assert.equal(unsigned.status, 401);
  assert.deepEqual(await unsigned.json(), { error: 'bad_signature' });
  let r = await lookup(raw, { header: signatureHeader(raw, SECRET_IN, now).replace(/v1=(.)/, (m, c) => `v1=${c === '0' ? '1' : '0'}`) });
  assert.deepEqual([r.status, r.data.error], [401, 'bad_signature']);
  r = await lookup(raw, { secret: 'an-unknown-secret-000000000000000000000000' });
  assert.deepEqual([r.status, r.data.error], [401, 'bad_signature']);
  // The signature covers the exact body: a captured header on another id is refused.
  r = await lookup('{"id":"CON-PPL-02"}', { header: signatureHeader(raw, SECRET_IN, now) });
  assert.deepEqual([r.status, r.data.error], [401, 'bad_signature']);
  // A captured request replayed after the ±300 s window, or a clock far ahead, is stale.
  for (const at of [now - 301, now + 301]) {
    r = await lookup(raw, { at });
    assert.deepEqual([r.status, r.data.error], [401, 'stale'], String(at));
  }
  assert.equal((await fetch(`${t.base}/link/v1/test-cases`)).status, 405);
  assert.equal((await fetch(`${t.base}/link/v1/test-cases/CON-PPL-01`, { method: 'POST' })).status, 404);
});

test('lookup: the kill switch answers 503 link_disabled', async () => {
  const off = await setupCs({ env: linkEnv(null, { LINK_ENABLED: 'false' }), content: CONTENT });
  try {
    const r = await off.signed('/link/v1/test-cases', { id: 'CON-PPL-01' });
    assert.deepEqual([r.status, r.data.error], [503, 'link_disabled']);
  } finally {
    await off.stop();
  }
});

test('lookup: one limiter for the route answers 429 rate_limited; unsigned calls do not use it up', async () => {
  const limited = await setupCs({ content: CONTENT, linkLimiter: new RateLimiter({ max: 3, windowMs: 60000 }) });
  try {
    for (let i = 0; i < 5; i++) {
      await fetch(`${limited.base}/link/v1/test-cases`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"id":"CON-PPL-01"}' });
    }
    for (let i = 0; i < 3; i++) assert.equal((await limited.signed('/link/v1/test-cases', { id: 'CON-PPL-01' })).status, 200);
    const r = await limited.signed('/link/v1/test-cases', { id: 'INB-LIST-01' });
    assert.deepEqual([r.status, r.data.error], [429, 'rate_limited']);
    // Events share the link but not this limiter.
    assert.equal((await limited.send('ping', {})).status, 200);
  } finally {
    await limited.stop();
  }
});

test('lookup: logs carry the route and code only', async () => {
  const logs = await captureLogs(async () => {
    await lookup({ id: 'CON-PPL-01', note: 'PRIVATE-NOTE-TEXT' });
    await lookup({ id: 'CON-PPL-01' }, { at: 1 });
  });
  assert.match(logs, /link: refused test-cases invalid/);
  assert.match(logs, /link: refused test-cases stale/);
  assert.ok(!logs.includes('PRIVATE-NOTE-TEXT'));
  assert.ok(!logs.includes('CON-PPL-01'));
});

// ---------- annotation test_case and cs_tickets.test_id ----------
test('cleanAnnotation keeps test_case { id } only, and drops a bad one', () => {
  assert.deepEqual(cleanAnnotation(stamped('CON-PPL-01')).test_case, { id: 'CON-PPL-01' });
  for (const bad of [{ id: 'con-ppl-01' }, { id: 'CON-PPL-01 ' }, { id: 42 }, 'CON-PPL-01', ['CON-PPL-01'], null, { title: 'x' }]) {
    const a = cleanAnnotation({ id: 'n1', note: 'kept', test_case: bad });
    assert.equal(a.test_case, undefined, JSON.stringify(bad));
    assert.equal(a.note, 'kept', 'the note stays');
  }
  // Camel-case or other spellings are unknown keys.
  assert.equal(cleanAnnotation({ id: 'n1', testCase: { id: 'CON-PPL-01' }, test_case_id: 'CON-PPL-01' }).testCase, undefined);
});

test('ticket.created with a stamped bug note sets test_id; the note keeps only the id', async () => {
  const tk = await t.newTicket({ topic: 'broken', annotations: [{ id: randomUUID(), path: '/contacts', note: 'plain' }, stamped('CON-PPL-01')] });
  const row = await t.ticketRow(tk.key);
  assert.equal(row.test_id, 'CON-PPL-01');
  const [m] = (await t.pool.query('SELECT annotations FROM cs_messages WHERE id = $1', [tk.messageId])).rows;
  assert.deepEqual(m.annotations[1].test_case, { id: 'CON-PPL-01' });
  assert.equal(m.annotations[0].test_case, undefined);
});

test('an unknown id leaves test_id empty and the event is still accepted; a later note sets it once', async () => {
  const tk = await t.newTicket({ annotations: [stamped('ZZ-NONE-99')] });
  assert.equal((await t.ticketRow(tk.key)).test_id, null);
  const [m] = (await t.pool.query('SELECT annotations FROM cs_messages WHERE id = $1', [tk.messageId])).rows;
  assert.deepEqual(m.annotations[0].test_case, { id: 'ZZ-NONE-99' }, 'kept on the note, flagged as unknown in the detail');
  const say = (annotations) => t.send('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'more', occurred_at: new Date().toISOString(), annotations } }, { conversation_id: tk.conversationId });
  assert.equal((await say([stamped('INB-LIST-01')])).status, 200);
  assert.equal((await t.ticketRow(tk.key)).test_id, 'INB-LIST-01');
  assert.equal((await say([stamped('CON-PPL-01')])).status, 200);
  assert.equal((await t.ticketRow(tk.key)).test_id, 'INB-LIST-01', 'never replaced');
  // A bad test_case never refuses the event.
  assert.equal((await say([{ id: 'n', test_case: { id: '<script>' } }])).status, 200);
});

test('the catch-up pull sets test_id the same way', async () => {
  const { startChatStub } = await import('./cs.helpers.js');
  const { pullChanges } = await import('../server/cs/outbox.js');
  const { linkConfig } = await import('../server/cs/link.js');
  const { indexContent: idx } = await import('../server/content.js');
  const stub = await startChatStub();
  try {
    const conversationId = randomUUID();
    stub.changes.push({ events: [t.event('ticket.created', {
      requester: { user_id: randomUUID(), name: 'Ravi', email: 'ravi@customer.test', role: 'admin' },
      ticket: { topic: 'broken', subject: 'Pager' },
      messages: [{ id: randomUUID(), kind: 'customer', body: 'x', occurred_at: new Date().toISOString(), annotations: [stamped('CON-PPL-02')] }],
    }, { conversation_id: conversationId })], next_cursor: 'c1', has_more: false });
    const out = await pullChanges(t.pool, linkConfig(linkEnv(stub)), { content: idx(CONTENT) });
    assert.equal(out.applied, 1);
    const row = (await t.pool.query('SELECT test_id FROM cs_tickets WHERE conversation_id = $1', [conversationId])).rows[0];
    assert.equal(row.test_id, 'CON-PPL-02');
  } finally {
    await stub.stop();
  }
});

test('staff cannot set a test case: replies take no annotations and edits ignore testId', async () => {
  const tk = await t.newTicket({ topic: 'broken' });
  const lead = await t.agent('lead');
  let tr = (await lead.cs.get(`/api/cs/tickets/${tk.key}`)).data.ticket;
  const r = await lead.cs.post(`/api/cs/tickets/${tk.key}/reply`, { body: 'Looking', version: tr.version, annotations: [stamped('CON-PPL-01')], testId: 'CON-PPL-01' });
  assert.equal(r.status, 201);
  tr = r.data.ticket;
  await lead.cs.patch(`/api/cs/tickets/${tk.key}`, { tags: ['x'], testId: 'CON-PPL-01', test_id: 'CON-PPL-01', version: tr.version });
  const row = await t.ticketRow(tk.key);
  assert.equal(row.test_id, null);
  const ann = (await t.pool.query(`SELECT annotations FROM cs_messages WHERE ticket_id = $1 AND kind = 'public'`, [row.id])).rows[0].annotations;
  assert.deepEqual(ann, []);
});

test('redaction keeps test_id (guide content, not customer content)', async () => {
  const acct = '77777777-1111-4222-8333-444444444444';
  const tk = await t.newTicket({ account: acct, annotations: [stamped('CON-PPL-01')] });
  assert.equal((await t.send('workspace.deleted', {}, { account_id: acct })).status, 200);
  const row = await t.ticketRow(tk.key);
  assert.ok(row.redacted_at);
  assert.equal(row.test_id, 'CON-PPL-01');
});

// ---------- ticket detail, list filter ----------
test('ticket detail: testId and the briefs of every test case on the ticket, unknown ones flagged', async () => {
  const tk = await t.newTicket({ topic: 'broken', annotations: [stamped('CON-PPL-02'), stamped('ZZ-NONE-99'), stamped('CON-PPL-02')] });
  const lead = await t.agent('lead');
  const d = (await lead.cs.get(`/api/cs/tickets/${tk.key}`)).data;
  assert.equal(d.ticket.testId, 'CON-PPL-02');
  assert.deepEqual(Object.keys(d.testCases), ['CON-PPL-02', 'ZZ-NONE-99']);
  assert.deepEqual(d.testCases['ZZ-NONE-99'], { id: 'ZZ-NONE-99', unknown: true });
  const b = d.testCases['CON-PPL-02'];
  assert.deepEqual(Object.keys(b).sort(), ['areaTitle', 'expected', 'goal', 'id', 'moduleId', 'moduleTitle', 'pre', 'severity', 'steps', 'title']);
  assert.equal(b.steps.length, BRIEF_MAX_STEPS);
  assert.equal(b.goal.length, BRIEF_MAX_LINE);
  assert.ok(b.goal.endsWith('…'));
  assert.equal(b.steps[0].see.length, BRIEF_MAX_LINE);
  // The list shape carries testId too.
  const list = (await lead.cs.get(`/api/cs/tickets?view=all&q=${tk.key}`)).data.tickets;
  assert.equal(list[0].testId, 'CON-PPL-02');
});

test('list filter test=<id>; a bad id is 400 invalid_test', async () => {
  const a = await t.newTicket({ annotations: [stamped('INB-LIST-01')] });
  await t.newTicket({ annotations: [stamped('CON-PPL-01')] });
  const lead = await t.agent('lead');
  const keys = (await lead.cs.get('/api/cs/tickets?view=all&test=INB-LIST-01')).data.tickets.map((x) => x.key);
  assert.ok(keys.includes(a.key));
  assert.ok(keys.every((k) => k !== undefined));
  const rows = (await t.pool.query(`SELECT number FROM cs_tickets WHERE test_id = 'INB-LIST-01'`)).rows.length;
  assert.equal(keys.length, rows);
  const r = await lead.cs.get('/api/cs/tickets?view=all&test=inb-list-01');
  assert.deepEqual([r.status, r.data.error], [400, 'invalid_test']);
});

test('testCaseBrief clips to 20 steps and 400 characters a line, and is null for an unknown id', () => {
  const c = indexContent(CONTENT);
  const b = testCaseBrief(c, 'CON-PPL-01');
  assert.deepEqual(b, {
    id: 'CON-PPL-01', moduleId: 'contacts', moduleTitle: 'Contacts', areaTitle: 'People', title: 'Table loads with columns, count and pager', severity: 'high',
    goal: 'Check the People table.', pre: ['Signed in as an agent.', 'More than 25 contacts.'],
    steps: [{ do: 'Open Contacts.', see: 'The People tab.' }, { do: 'Click **Next**.', see: 'Rows `26-50`.' }], expected: ['Six columns show.', 'The pager moves.'],
  });
  assert.equal(testCaseBrief(c, 'CON-PPL-02').steps.length, 20);
  assert.equal(testCaseBrief(c, 'ZZ-NONE-99'), null);
  assert.equal(testCaseBrief(c, 7), null);
});

// ---------- Copy for Claude, chip and card ----------
const BRIEF = testCaseBrief(indexContent(CONTENT), 'CON-PPL-01');
const detail = (over = {}) => ({
  ticket: { key: 'CS-0042', subject: 'Pager broken', topic: 'broken', priority: 'normal', status: 'open', testId: 'CON-PPL-01' },
  requester: { name: 'Priya Shah', email: 'priya@customer.test', role: 'owner' },
  workspace: { name: 'Acme Foods', plan: 'growth' },
  messages: [
    { id: 'm1', kind: 'customer', body: 'It is stuck', occurredAt: '2026-12-08T10:00:00.000Z', attachments: [],
      annotations: [{ id: 'a1', path: '/contacts', note: 'Pager', report: { kind: 'bug', happened: 'Nothing' }, test_case: { id: 'CON-PPL-01' } }] },
    { id: 'm2', kind: 'internal', body: 'SECRET internal note', occurredAt: '2026-12-08T10:01:00.000Z', annotations: [{ id: 'a9', test_case: { id: 'ZZ-HIDDEN-01' } }] },
  ],
  testCases: { 'CON-PPL-01': BRIEF },
  ...over,
});
const COMPARE = 'Compare the bug above with this test case before fixing: say whether the app breaks the expected result, or the test case is out of date.';

test('Copy for Claude: a note with a test case gets the test case brief under it', () => {
  const md = L.buildBrief(detail());
  const block = [
    '## Test case CON-PPL-01: Table loads with columns, count and pager',
    'Module: Contacts › People · Severity: high',
    'Goal: Check the People table.',
    'Before you start: Signed in as an agent.; More than 25 contacts.',
    'Steps:',
    '1. Open Contacts. → The People tab.',
    "2. Click **Next**. → Rows '26-50'.",
    'Expected:',
    '- Six columns show.',
    '- The pager moves.',
    COMPARE,
  ].join('\n');
  assert.ok(md.includes(block), md);
  assert.ok(md.indexOf('## Note 1') < md.indexOf('## Test case CON-PPL-01'));
  assert.ok(md.indexOf('## Test case CON-PPL-01') < md.indexOf('## Customer messages'));
  assert.equal((md.match(/## Test case /g) || []).length, 1, 'once, not again at ticket level');
  // The single-note copy has it too.
  assert.ok(L.buildBrief(detail(), { note: 1 }).includes(block));
});

test('Copy for Claude: ticket level when only the ticket has one; unknown ids give one line', () => {
  const d = detail();
  delete d.messages[0].annotations[0].test_case;
  const md = L.buildBrief(d);
  assert.equal((md.match(/## Test case CON-PPL-01/g) || []).length, 1);
  assert.ok(md.indexOf('## Note 1') < md.indexOf('## Test case'));
  assert.ok(md.includes(COMPARE));

  const u = detail({ testCases: { 'ZZ-NONE-99': { id: 'ZZ-NONE-99', unknown: true } } });
  u.ticket.testId = null;
  u.messages[0].annotations[0].test_case = { id: 'ZZ-NONE-99' };
  const um = L.buildBrief(u);
  assert.ok(um.includes('\nTest case ZZ-NONE-99: not found in the Quality Hub\n'));
  assert.ok(!um.includes('## Test case'));
  assert.ok(!um.includes(COMPARE));
  // A brief missing from the answer is treated as unknown; a bad id is ignored.
  const m = detail({ testCases: {} });
  assert.ok(L.buildBrief(m).includes('Test case CON-PPL-01: not found in the Quality Hub'));
  const bad = detail();
  bad.ticket.testId = '<b>x</b>';
  bad.messages[0].annotations[0].test_case = { id: 'not-an-id' };
  assert.ok(!L.buildBrief(bad).includes('Test case'));
});

test('Copy for Claude with a test case still has no requester name or email and no internal notes', () => {
  const md = L.buildBrief(detail());
  for (const leak of ['Priya', 'priya@customer.test', 'SECRET internal', 'ZZ-HIDDEN-01']) assert.ok(!md.includes(leak), leak);
});

test('the chip links to the test in the guide; the card shows title, module › section, goal and expected', () => {
  const chip = UI.testCaseChip('CON-PPL-01');
  assert.match(chip, /^<a class="chip cs-tc-chip" href="\/#CON-PPL-01" target="_blank" rel="noopener"/);
  assert.ok(chip.includes('>Test case CON-PPL-01</a>'));
  const card = UI.testCaseCard(detail());
  for (const s of ['<h2>Test case</h2>', 'Table loads with columns, count and pager', 'Contacts › People', 'Check the People table.', '<li>Six columns show.</li>', 'href="/#CON-PPL-01"', 'Open test case']) {
    assert.ok(card.includes(s), s);
  }
  // From a note when the ticket has none; unknown; none at all.
  const n = detail(); n.ticket.testId = null;
  assert.ok(UI.testCaseCard(n).includes('Contacts › People'));
  const u = detail({ testCases: {} });
  assert.ok(UI.testCaseCard(u).includes('is not in the Quality Hub.'));
  const none = detail(); none.ticket.testId = null; delete none.messages[0].annotations[0].test_case;
  assert.equal(UI.testCaseCard(none), '');
  // Guide text is escaped.
  const x = detail({ testCases: { 'CON-PPL-01': { ...BRIEF, title: '<img src=x onerror=alert(1)>' } } });
  assert.ok(!UI.testCaseCard(x).includes('<img'));
  assert.equal(L.annotationsOf(detail().messages[0])[0].testCase, 'CON-PPL-01');
  assert.equal(ACCOUNT.length, 36);
});
