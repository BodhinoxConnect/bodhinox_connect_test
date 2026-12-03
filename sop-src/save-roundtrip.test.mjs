// Tests the pure save/merge functions of the built page without a browser.
// Run: node docs/product-guide/sop-src/save-roundtrip.test.mjs   (after build.mjs)
// The functions are extracted from the built HTML (the PURE:BEGIN/PURE:END section of the
// main script), so this tests exactly what ships; nothing is duplicated here.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const HERE = dirname(fileURLToPath(import.meta.url));
// SOP_BUILT points the test at a build written elsewhere (build.mjs with SOP_OUT).
const BUILT = process.env.SOP_BUILT ? resolve(process.env.SOP_BUILT) : resolve(HERE, '..', 'bodhinox-support-sop.html');
const html = readFileSync(BUILT, 'utf8');

const begin = html.indexOf('/* ===== PURE:BEGIN');
const end = html.indexOf('/* ===== PURE:END');
assert.ok(begin > 0 && end > begin, 'PURE section markers found in the built page');
const Pure = new Function(html.slice(begin, end) + '\nreturn Pure;')();

const DATA_OPEN = '<script type="application/json" id="sop-data">';
const CONTENT_OPEN = '<script type="application/json" id="sop-content">';
const count = (s, n) => s.split(n).length - 1;
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok   ${name}`); }
  catch (e) { console.error(`FAIL ${name}\n${e.stack}`); process.exitCode = 1; }
}

const tricky = {
  v: 1,
  docId: 'bodhinox-support-sop',
  savedAt: '2026-11-30T08:35:00.000Z',
  tester: 'Asha </script><script>alert(1)</script>',
  updatedAt: '2026-11-30T08:35:00.000Z',
  results: {
    'SMP-LIST-01': {
      status: 'fail',
      notes: 'Closing tag </script> and comment <!-- here --> and <script> and separators [' + LS + '|' + PS + '] emoji \u{1F600}\u{1F44D} and quotes " \' and backslash \\ and \\u003c literal',
      ticket: 'BUG-1 & <b>bold</b>',
      shots: [{ id: 's1', name: 'a.png', dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', bytes: 70, w: 1, h: 1, addedAt: '2026-11-30T08:30:00.000Z' }],
      stamp: { status: 'fail', tester: 'Asha', at: '2026-11-30T08:31:00.000Z' },
      updatedAt: '2026-11-30T08:35:00.000Z'
    }
  }
};

test('built page has exactly one sop-data and one sop-content block', () => {
  assert.equal(count(html, DATA_OPEN), 1);
  assert.equal(count(html, CONTENT_OPEN), 1);
  assert.equal(count(html, '/*__SOP_CONTENT__*/'), 0, 'placeholder was replaced');
});

test('embed then extract returns identical data, with nothing that can close the script', () => {
  const out = Pure.embedData(html, tricky);
  const blockText = Pure.readBlockText(out, 'sop-data');
  assert.ok(!blockText.includes('<'), 'no "<" inside the data block');
  assert.ok(!blockText.includes(LS) && !blockText.includes(PS), 'no raw U+2028/U+2029');
  assert.deepEqual(Pure.readDataBlock(out), tricky);
  assert.equal(count(out, DATA_OPEN), 1);
  assert.equal(count(out, CONTENT_OPEN), 1);
  assert.equal(count(out, '</' + 'script>'), count(html, '</' + 'script>'), 'same number of closing tags');
});

test('saving a saved copy again grows only by the data difference and keeps one block of each', () => {
  const first = Pure.embedData(html, tricky);
  const second = { ...tricky, savedAt: '2026-12-01T10:00:00.000Z', results: { ...tricky.results, 'SMP-LIST-02': { status: 'pass', notes: 'ok', ticket: '', shots: [], stamp: null, updatedAt: '2026-12-01T09:00:00.000Z' } } };
  const twice = Pure.embedData(first, second);
  const diff = Pure.jsonForScript(second).length - Pure.jsonForScript(tricky).length;
  assert.equal(twice.length - first.length, diff);
  assert.equal(count(twice, DATA_OPEN), 1);
  assert.equal(count(twice, CONTENT_OPEN), 1);
  assert.deepEqual(Pure.readDataBlock(twice), second);
  assert.equal(Pure.embedData(first, tricky), first, 'same data embeds to an identical file');
  const original = Pure.embedData(twice, Pure.readDataBlock(html));
  assert.equal(original, html, 'embedding the original data restores the original file byte for byte');
});

test('normalizeData keeps valid data and drops unsafe screenshot URLs', () => {
  const n = Pure.normalizeData(tricky, 'bodhinox-support-sop');
  assert.equal(n.results['SMP-LIST-01'].notes, tricky.results['SMP-LIST-01'].notes);
  assert.equal(n.results['SMP-LIST-01'].shots.length, 1);
  const bad = Pure.normalizeData({ results: { 'X-1': { status: 'nope', shots: [{ dataUrl: 'javascript:alert(1)' }, { dataUrl: 'data:text/html;base64,PGI+' }] } } }, 'd');
  assert.equal(bad.results['X-1'].status, 'notrun');
  assert.equal(bad.results['X-1'].shots.length, 0);
  assert.equal(Pure.normalizeData('nope', 'd'), null);
  assert.equal(Pure.normalizeData([1, 2], 'd'), null);
});

test('merge: newer wins per id, one-sided entries kept, unknown ids preserved', () => {
  const r = (status, at, notes = '') => ({ status, notes, ticket: '', shots: [], stamp: null, updatedAt: at });
  const file = {
    v: 1, docId: 'd', savedAt: '2026-11-30T10:00:00.000Z', tester: 'Asha', updatedAt: '2026-11-30T10:00:00.000Z',
    results: {
      'A-1': r('pass', '2026-11-30T09:00:00.000Z'),
      'A-2': r('fail', '2026-11-30T12:00:00.000Z'),
      'A-3': r('blocked', '2026-11-30T09:00:00.000Z'),
      'GONE-1': r('fail', '2026-11-01T09:00:00.000Z', 'from an old module')
    }
  };
  const browser = {
    v: 1, docId: 'd', savedAt: null, tester: 'Ravi', updatedAt: '2026-11-30T13:00:00.000Z',
    results: {
      'A-1': r('fail', '2026-11-30T11:00:00.000Z', 'newer in browser'),
      'A-2': r('pass', '2026-11-30T11:00:00.000Z', 'older in browser'),
      'A-3': r('pass', '2026-11-30T09:00:00.000Z', 'same time'),
      'B-1': r('pass', '2026-11-30T08:00:00.000Z', 'only in browser'),
      'UNKNOWN-9': r('pass', '2026-11-30T08:00:00.000Z', 'not in any module')
    }
  };
  const { data, stats } = Pure.mergeData(file, browser);
  assert.equal(data.results['A-1'].notes, 'newer in browser');
  assert.equal(data.results['A-2'].status, 'fail', 'file is newer for A-2');
  assert.equal(data.results['A-3'].status, 'blocked', 'tie keeps the file side');
  assert.equal(data.results['B-1'].notes, 'only in browser');
  assert.equal(data.results['GONE-1'].notes, 'from an old module');
  assert.equal(data.results['UNKNOWN-9'].notes, 'not in any module');
  assert.deepEqual(stats.incomingNewer, ['A-1']);
  assert.deepEqual(stats.baseNewer, ['A-2']);
  assert.deepEqual(stats.same, ['A-3']);
  assert.deepEqual(stats.onlyBase, ['GONE-1']);
  assert.deepEqual(stats.onlyIncoming.sort(), ['B-1', 'UNKNOWN-9']);
  assert.equal(data.tester, 'Ravi', 'tester from the side changed most recently');
  assert.equal(data.updatedAt, '2026-11-30T13:00:00.000Z');
  assert.equal(Pure.mergeData(file, browser, { keepBaseTester: true }).data.tester, 'Asha', 'import keeps the current tester');
  const older = { ...browser, updatedAt: '2026-11-29T00:00:00.000Z' };
  assert.equal(Pure.mergeData(file, older).data.tester, 'Asha');
});

test('merge: a browser entry saved without screenshots borrows them from the file', () => {
  const shot = tricky.results['SMP-LIST-01'].shots[0];
  const file = { v: 1, docId: 'd', savedAt: null, tester: '', updatedAt: null, results: { 'A-1': { status: 'pass', notes: 'x', ticket: '', shots: [shot], stamp: null, updatedAt: '2026-11-30T09:00:00.000Z' } } };
  const local = { v: 1, docId: 'd', savedAt: null, tester: '', updatedAt: null, results: { 'A-1': { status: 'fail', notes: 'y', ticket: '', shots: [], shotsOmitted: true, stamp: null, updatedAt: '2026-11-30T10:00:00.000Z' } } };
  const { data } = Pure.mergeData(file, local);
  assert.equal(data.results['A-1'].status, 'fail');
  assert.equal(data.results['A-1'].shots.length, 1);
  assert.equal('shotsOmitted' in data.results['A-1'], false);
});

test('CSV quoting, BOM and formula guard', () => {
  const csv = Pure.buildCsv([['a', 'b,c', 'say "hi"', 'line1\nline2', '=SUM(1)', 42]]);
  assert.equal(csv, '﻿a,"b,c","say ""hi""","line1\nline2",\'=SUM(1),42\r\n');
});

test('inline markup tokenizer keeps text as text and only allows in-page links', () => {
  const t = Pure.tokenizeInline('Use **More** and `code` see [here](#inbox/list) and [bad](javascript:x) <img onerror=x>');
  assert.deepEqual(t.map((x) => x.t), ['text', 'b', 'text', 'code', 'text', 'link', 'text']);
  assert.equal(t[5].href, '#inbox/list');
  assert.ok(t[6].v.includes('[bad](javascript:x) <img onerror=x>'), 'non-anchor link and HTML stay plain text');
});

test('product links open only for https://app.bodhinoxconnect.in/; other URLs stay text', () => {
  const t = Pure.tokenizeInline('Open [Inbox](https://app.bodhinoxconnect.in/inbox?filter=unread) or [x](https://evil.example/) or [y](https://app.bodhinoxconnect.in.evil.com/) or [z](http://app.bodhinoxconnect.in/a)');
  const links = t.filter((x) => x.t === 'link');
  assert.equal(links.length, 1);
  assert.deepEqual(links[0], { t: 'link', v: 'Inbox', href: 'https://app.bodhinoxconnect.in/inbox?filter=unread', ext: true });
  assert.ok(t[t.length - 1].v.includes('[x](https://evil.example/)') && t[t.length - 1].v.includes('[z](http://app.bodhinoxconnect.in/a)'));
  assert.equal(Pure.tokenizeInline('[q](https://app.bodhinoxconnect.in/a"onmouseover=x)').filter((x) => x.t === 'link').length, 0, 'quotes never reach an href');
  assert.equal(Pure.tokenizeInline('[here](#inbox/list)')[0].ext, undefined, 'in-page links are not external');
});

test('both step shapes: do text, pre text, search text, pictures used and marker numbers', () => {
  const rich = {
    id: 'INB-X-01', title: 'Unread', goal: 'Checks the **Unread** view.', ifNot: 'Report it.',
    terms: [{ term: 'Badge', meaning: 'The small number.' }],
    pre: ['Signed in.', { text: 'A test phone.', how: 'Ask the lead.' }],
    steps: ['Open Inbox.', { do: 'Open **More views**.', see: 'A menu.', shot: 'list', marks: [1, 2], tip: 'Top left.' }, { do: 'Pick one.', shot: 'menu' }, { do: 'Again.', shot: 'list' }],
    expected: ['Done.'], data: 'Any chat.',
  };
  assert.equal(Pure.stepDo('Plain step.'), 'Plain step.');
  assert.equal(Pure.stepDo(rich.steps[1]), 'Open **More views**.');
  assert.equal(Pure.stepDo(null), '');
  assert.equal(Pure.preText(rich.pre[1]), 'A test phone.');
  assert.deepEqual(Pure.testShotIds(rich), ['list', 'menu']);
  assert.equal(Pure.isRichTest(rich), true);
  assert.equal(Pure.isRichTest({ pre: ['a'], steps: ['b'], expected: ['c'] }), false);
  const hay = Pure.testText(rich);
  for (const w of ['Checks the Unread view.', 'Open More views.', 'A menu.', 'Top left.', 'Ask the lead.', 'Report it.', 'The small number.', 'Any chat.']) assert.ok(hay.includes(w), w);
  assert.ok(!hay.includes('[object Object]'));
  assert.equal(Pure.circled(1) + Pure.circled(20) + Pure.circled(21), '①⑳(21)');
});

test('file name uses tester slug and local date', () => {
  assert.equal(Pure.fileName('Asha Rao', new Date(2026, 10, 30)), 'bodhinox-support-sop-asha-rao-2026-11-30.html');
  assert.equal(Pure.fileName('', new Date(2026, 0, 2)), 'bodhinox-support-sop-tester-2026-01-02.html');
});

test('sidebar groups: every listed module maps to its group, unknown ones to More', () => {
  assert.deepEqual(Pure.GROUPS, ['Start', 'Grow', 'Sell', 'Insights', 'Settings', 'More']);
  const expect = {
    'getting-started': 'Start', 'team-roles': 'Start', 'whatsapp-setup': 'Start', inbox: 'Start', contacts: 'Start',
    automation: 'Grow', templates: 'Grow', campaigns: 'Grow', ai: 'Grow', forms: 'Grow', instagram: 'Grow',
    appointments: 'Sell', sales: 'Sell', store: 'Sell', payments: 'Sell', analytics: 'Insights', settings: 'Settings'
  };
  for (const [id, g] of Object.entries(expect)) assert.equal(Pure.groupFor(id), g, id);
  assert.equal(Pure.groupFor('sample'), 'More');
  assert.equal(Pure.groupFor('toString'), 'More', 'no prototype lookups');
});

test('server results map to the page shape; bad ids, statuses and shot ids are dropped', () => {
  const out = Pure.fromServerResults({
    'INB-LIST-01': { status: 'fail', notes: 'n', ticket: 't', updatedAt: '2026-11-30T10:00:00.000Z', stamp: { status: 'fail', at: '2026-11-30T10:00:00.000Z', tester: 'Asha' }, shots: [{ id: 'abc-1', name: 'a.png', size: 1200, width: 10, height: 20 }, { id: '../x', name: 'bad' }] },
    'INB-LIST-02': { status: 'weird', stamp: { status: 'nope', at: 'x' } },
    '<bad id>': { status: 'pass' }
  });
  assert.deepEqual(Object.keys(out), ['INB-LIST-01', 'INB-LIST-02']);
  assert.deepEqual(out['INB-LIST-01'].shots, [{ id: 'abc-1', name: 'a.png', url: '/api/shots/abc-1', bytes: 1200, w: 10, h: 20 }]);
  assert.equal(out['INB-LIST-01'].stamp.tester, 'Asha');
  assert.equal(out['INB-LIST-02'].status, 'notrun');
  assert.equal(out['INB-LIST-02'].stamp, null);
  assert.deepEqual(Pure.fromServerResults([1]), {});
  assert.deepEqual(Pure.serverBody({ status: 'pass', notes: 'x', ticket: '', shots: [1], stamp: {}, updatedAt: 'T' }), { status: 'pass', notes: 'x', ticket: '', updatedAt: 'T' });
});

test('outbox: newer queued writes win, older lose, pending shots show, deletes hide, other users ignored', () => {
  const server = {
    'A-1': { status: 'pass', notes: 'server', ticket: '', shots: [{ id: 's1', url: '/api/shots/s1' }, { id: 's2', url: '/api/shots/s2' }], stamp: null, updatedAt: '2026-11-30T10:00:00.000Z' },
    'A-2': { status: 'fail', notes: 'server newer', ticket: '', shots: [], stamp: null, updatedAt: '2026-11-30T12:00:00.000Z' }
  };
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const entries = [
    { user: 'u1', seq: 2, kind: 'put', testId: 'A-1', body: { status: 'blocked', notes: 'queued', ticket: 'T-1', updatedAt: '2026-11-30T11:00:00.000Z' }, stamp: { status: 'blocked', tester: 'Asha', at: '2026-11-30T11:00:00.000Z' } },
    { user: 'u1', seq: 3, kind: 'put', testId: 'A-2', body: { status: 'pass', notes: 'queued older', ticket: '', updatedAt: '2026-11-30T11:00:00.000Z' } },
    { user: 'u1', seq: 4, kind: 'del', testId: 'A-1', shotId: 's2' },
    { user: 'u1', seq: 5, kind: 'shot', testId: 'B-1', localId: 'L1', body: { name: 'p.png', mime: 'image/png', width: 1, height: 1, dataBase64: png } },
    { user: 'u1', seq: 6, kind: 'shot', testId: 'B-1', localId: 'L2', body: { name: 'x', mime: 'text/html', dataBase64: 'PGI+' } },
    { user: 'u2', seq: 1, kind: 'put', testId: 'A-1', body: { status: 'fail', notes: 'someone else', ticket: '', updatedAt: '2026-12-30T00:00:00.000Z' } }
  ];
  const { results, applied } = Pure.applyOutbox(server, entries, 'u1');
  assert.equal(results['A-1'].status, 'blocked');
  assert.equal(results['A-1'].notes, 'queued');
  assert.equal(results['A-1'].stamp.tester, 'Asha');
  assert.deepEqual(results['A-1'].shots.map((s) => s.id), ['s1']);
  assert.equal(results['A-2'].notes, 'server newer', 'an older queued write does not hide a newer server row');
  assert.equal(results['B-1'].shots.length, 1, 'non-image data URL is not shown');
  assert.equal(results['B-1'].shots[0].pending, true);
  assert.ok(results['B-1'].shots[0].dataUrl.startsWith('data:image/png;base64,'));
  assert.deepEqual(applied.sort(), ['A-1', 'B-1']);
  assert.equal(server['A-1'].shots.length, 2, 'the input is not changed');
});

test('save line text is truthful', () => {
  assert.equal(Pure.saveLabel({ waiting: 0 }), 'Saved');
  assert.equal(Pure.saveLabel({ waiting: 1 }), 'Saving…');
  assert.equal(Pure.saveLabel({ waiting: 0, busy: true }), 'Saving…');
  assert.equal(Pure.saveLabel({ waiting: 1, offline: true }), 'Offline — 1 change waiting');
  assert.equal(Pure.saveLabel({ waiting: 3, offline: true, failing: true }), 'Offline — 3 changes waiting');
  assert.equal(Pure.saveLabel({ waiting: 2, failing: true }), 'Couldn’t save — retrying');
  assert.equal(Pure.saveLabel({ waiting: 0, offline: true }), 'Saved', 'offline with nothing waiting is still saved');
});

test('initials and word matching', () => {
  assert.equal(Pure.initials('Asha Rao'), 'AR');
  assert.equal(Pure.initials('  ravi  '), 'R');
  assert.equal(Pure.initials(''), '?');
  assert.equal(Pure.matchWords('unread badge in inbox', ['badge', 'inbox']), true);
  assert.equal(Pure.matchWords('unread badge', ['badge', 'store']), false);
});

test('ticket keys and status labels', () => {
  assert.equal(Pure.ticketKey(7), 'BUG-0007');
  assert.equal(Pure.ticketKey(9999), 'BUG-9999');
  assert.equal(Pure.ticketKey(12345), 'BUG-12345', 'grows past four digits');
  assert.equal(Pure.ticketKey(0), '');
  assert.equal(Pure.ticketKey(1.5), '');
  assert.equal(Pure.ticketKey('x'), '');
  assert.equal(Pure.ticketStatusLabel('retest'), 'Ready for retest');
  assert.equal(Pure.ticketStatusLabel('in_progress'), 'In progress');
  assert.equal(Pure.ticketStatusLabel('closed', 'wont_fix'), 'Closed · Won’t fix');
  assert.equal(Pure.ticketStatusLabel('closed', 'toString'), 'Closed', 'no prototype lookups');
  assert.equal(Pure.ticketStatusLabel('open', 'fixed'), 'Open', 'a reason only shows on closed');
  assert.equal(Pure.ticketStatusLabel('constructor'), 'Open');
});

test('server tickets map to a safe shape; bad numbers are dropped and the key is computed', () => {
  const t = Pure.fromServerTicket({
    id: 'u1', number: 7, key: '<img src=x>', testId: 'INB-LIST-01', moduleId: 'inbox', testTitle: 'Open a chat',
    title: 'T'.repeat(300), description: 'd', severity: 'urgent', status: 'closed', closeReason: 'duplicate',
    reporter: { id: 'r1', name: 'Asha' }, assignee: null, closedBy: { id: 5, name: 'Admin' },
    createdAt: '2026-11-30T10:00:00.000Z', updatedAt: 'nope', closedAt: '2026-11-30T11:00:00.000Z', shotCount: 2, commentCount: -1
  });
  assert.equal(t.key, 'BUG-0007');
  assert.equal(t.title.length, 200);
  assert.equal(t.severity, 'medium', 'unknown severity falls back to medium');
  assert.equal(t.closeReason, 'duplicate');
  assert.deepEqual(t.reporter, { id: 'r1', name: 'Asha' });
  assert.deepEqual(t.closedBy, { id: '5', name: 'Admin' });
  assert.equal(t.assignee, null);
  assert.equal(t.updatedAt, null);
  assert.equal(t.commentCount, 0);
  assert.equal(Pure.fromServerTicket({ number: 3, status: 'open', closeReason: 'fixed', testId: '../x' }).closeReason, null);
  assert.equal(Pure.fromServerTicket({ number: 3, testId: '../x' }).testId, null);
  assert.equal(Pure.fromServerTicket({ number: 3, status: 'weird' }).status, 'open');
  assert.equal(Pure.fromServerTicket({ number: 3, canOpen: true }).canOpen, true);
  assert.equal(Pure.fromServerTicket({ number: 3, canOpen: 'yes' }).canOpen, false, 'only a real true opens');
  assert.equal(Pure.fromServerTicket({ number: -1 }), null);
  assert.equal(Pure.fromServerTicket([1]), null);
  assert.deepEqual(Pure.fromServerTickets([{ number: 1 }, null, { number: 'x' }, { number: 2 }]).map((x) => x.key), ['BUG-0001', 'BUG-0002']);
  assert.deepEqual(Pure.fromServerTickets('nope'), []);
});

test('ticket events sort oldest first and ticket screenshots get safe URLs', () => {
  const ev = Pure.fromServerEvents([
    { id: 2, kind: 'comment', note: 'later', actor: { id: 'a', name: 'Asha' }, at: '2026-11-30T12:00:00.000Z' },
    { id: 1, kind: 'created', toStatus: 'open', actor: null, at: '2026-11-30T10:00:00.000Z' },
    { id: 3, kind: 'hack', fromStatus: 'x', toStatus: 'retest', at: '2026-11-30T13:00:00.000Z' },
    'junk'
  ]);
  assert.deepEqual(ev.map((e) => e.id), ['1', '2', '3']);
  assert.equal(ev[0].actor, null);
  assert.equal(ev[2].kind, 'other');
  assert.equal(ev[2].fromStatus, null);
  assert.equal(ev[2].toStatus, 'retest');
  assert.deepEqual(Pure.fromServerShots([{ id: 'abc-1', name: 'a.png', size: 10, width: 2, height: 3 }, { id: '../x' }]),
    [{ id: 'abc-1', name: 'a.png', url: '/api/shots/abc-1', bytes: 10, w: 2, h: 3 }]);
});

test('bug pre-fill from a test: title from notes, numbered steps, expected lines, notes as the actual result', () => {
  const d = Pure.bugPrefill('Open a chat', '  Spinner never stops\nsecond line ', ['Open Inbox', 'Tap a chat'], ['Messages load', 'No spinner']);
  assert.equal(d.title, 'Open a chat: Spinner never stops');
  assert.equal(d.steps, '1. Open Inbox\n2. Tap a chat');
  assert.equal(d.expected, 'Messages load\nNo spinner');
  assert.equal(d.actual, 'Spinner never stops\nsecond line');
  const e = Pure.bugPrefill('Open a chat', '', [], []);
  assert.equal(e.title, 'Open a chat: fails');
  assert.deepEqual([e.steps, e.expected, e.actual], ['', '', '']);
  assert.equal(Pure.bugPrefill('x'.repeat(250), '', [], []).title.length, 200);
  assert.equal(Pure.bugPrefill('t', 'n'.repeat(3000), [], []).actual.length, 2000, 'actual is capped at its limit');
});

test('ticket keys per kind and key parsing (old bare numbers are bugs)', () => {
  assert.equal(Pure.ticketKey(3, 'feature'), 'FEAT-0003');
  assert.equal(Pure.ticketKey(3, 'bug'), 'BUG-0003');
  assert.deepEqual(Pure.parseTicketKey('BUG-0007'), { kind: 'bug', number: 7 });
  assert.deepEqual(Pure.parseTicketKey('feat-3'), { kind: 'feature', number: 3 });
  assert.deepEqual(Pure.parseTicketKey('12'), { kind: 'bug', number: 12 });
  assert.deepEqual(Pure.parseTicketKey(' FEAT-12345 '), { kind: 'feature', number: 12345 });
  for (const bad of ['', 'BUG-', 'BUG-0', 'TASK-1', '1.5', '-1', null, undefined, 'BUG-1/../x']) assert.equal(Pure.parseTicketKey(bad), null, String(bad));
});

test('feature labels, close reasons per kind, and the good reason', () => {
  assert.equal(Pure.ticketStatusLabel('open', null, 'feature'), 'Submitted');
  assert.equal(Pure.ticketStatusLabel('retest', null, 'feature'), 'Ready to verify');
  assert.equal(Pure.ticketStatusLabel('open', null, 'bug'), 'Open');
  assert.equal(Pure.ticketStatusLabel('closed', 'done', 'feature'), 'Closed · Done');
  assert.equal(Pure.ticketStatusLabel('closed', 'already_exists', 'feature'), 'Closed · Already exists');
  assert.equal(Pure.ticketStatusLabel('closed', 'fixed', 'feature'), 'Closed', 'a bug reason does not show on a feature');
  assert.equal(Pure.ticketStatusLabel('closed', 'done'), 'Closed', 'a feature reason does not show on a bug');
  assert.equal(Pure.goodReason('feature'), 'done');
  assert.equal(Pure.goodReason('bug'), 'fixed');
});

test('server feature tickets: kind, key, priority, only known details; tests only on bugs', () => {
  const f = Pure.fromServerTicket({ number: 3, kind: 'feature', status: 'closed', closeReason: 'done', priority: 'must', severity: null, testId: 'INB-LIST-01',
    moduleId: 'inbox', areaId: 'list', moduleTitle: 'Inbox', areaTitle: 'Chat list',
    details: { problem: 'p', proposal: 'q', users: 7, evil: '<x>', acceptance: 'a\nb' } });
  assert.equal(f.key, 'FEAT-0003');
  assert.equal(f.kind, 'feature');
  assert.equal(f.priority, 'must');
  assert.equal(f.closeReason, 'done');
  assert.equal(f.testId, null, 'features never link a test');
  assert.deepEqual(f.details, { problem: 'p', proposal: 'q', users: '', benefit: '', acceptance: 'a\nb', examples: '' });
  assert.equal(f.areaTitle, 'Chat list');
  const b = Pure.fromServerTicket({ number: 4, details: { frequency: 'weekly', steps: 's' } });
  assert.equal(b.kind, 'bug', 'no kind means an old bug');
  assert.equal(b.details.frequency, '', 'unknown frequency dropped');
  assert.equal(b.priority, null);
  assert.equal(Pure.hasDetails(b), true);
  assert.equal(Pure.hasDetails(Pure.fromServerTicket({ number: 5, details: {} })), false);
  assert.equal(Pure.fromServerTicket({ number: 6, kind: 'feature', status: 'closed', closeReason: 'fixed' }).closeReason, null);
});

test('feedback validation: required fields, where rules, priority and frequency, limits on trimmed text', () => {
  const bug = { moduleId: 'inbox', areaId: 'list', title: 'T', severity: 'high', details: { steps: '1. a', expected: 'e', actual: 'a', frequency: 'always' }, description: '' };
  assert.deepEqual(Pure.feedbackErrors('bug', bug), {});
  assert.deepEqual(Object.keys(Pure.feedbackErrors('bug', { details: {} })).sort(), ['actual', 'expected', 'frequency', 'moduleId', 'steps', 'title']);
  assert.ok(Pure.feedbackErrors('bug', { ...bug, areaId: null }).areaId);
  assert.deepEqual(Pure.feedbackErrors('bug', { ...bug, moduleId: null, areaId: null, testId: 'INB-LIST-01' }), {}, 'a test is enough');
  assert.ok(Pure.feedbackErrors('bug', { ...bug, title: '   ' }).title, 'spaces only is empty');
  assert.ok(Pure.feedbackErrors('bug', { ...bug, details: { ...bug.details, expected: 'x'.repeat(2001) } }).expected);
  assert.deepEqual(Pure.feedbackErrors('bug', { ...bug, details: { ...bug.details, expected: ' ' + 'x'.repeat(2000) + ' ' } }), {}, 'counted trimmed');
  assert.ok(Pure.feedbackErrors('bug', { ...bug, details: { ...bug.details, frequency: 'weekly' } }).frequency);
  assert.ok(Pure.feedbackErrors('bug', { ...bug, details: { ...bug.details, environment: 'x'.repeat(301) } }).environment);
  const feat = { moduleId: null, areaId: null, title: 'Idea', priority: 'nice', details: { problem: 'p', proposal: 'q' } };
  assert.deepEqual(Pure.feedbackErrors('feature', feat), {}, 'whole app is fine');
  assert.ok(Pure.feedbackErrors('feature', { ...feat, priority: '' }).priority);
  assert.ok(Pure.feedbackErrors('feature', { ...feat, details: { problem: 'p' } }).proposal);
  assert.ok(Pure.feedbackErrors('feature', { ...feat, details: { ...feat.details, examples: 'x'.repeat(1001) } }).examples);
  assert.ok(Pure.feedbackErrors('feature', { ...feat, description: 'x'.repeat(8001) }).description);
});

test('feedback body: trimmed, empty optional details left out, no severity on features, no test on features', () => {
  const b = Pure.feedbackBody('bug', { moduleId: 'inbox', areaId: 'list', testId: 'INB-LIST-01', title: ' T ', severity: 'urgent',
    details: { steps: ' s ', expected: 'e', actual: 'a', frequency: 'once', environment: ' ', account: 'Owner' }, description: '  ' }, ['abc']);
  assert.deepEqual(b, { kind: 'bug', title: 'T', details: { steps: 's', expected: 'e', actual: 'a', frequency: 'once', account: 'Owner' },
    moduleId: 'inbox', areaId: 'list', testId: 'INB-LIST-01', severity: 'medium', shotIds: ['abc'] });
  const f = Pure.feedbackBody('feature', { moduleId: null, areaId: null, testId: 'X-1', title: 'Idea', priority: 'must', severity: 'high',
    details: { problem: 'p', proposal: 'q', users: '', benefit: 'b' }, description: 'more' });
  assert.deepEqual(f, { kind: 'feature', title: 'Idea', details: { problem: 'p', proposal: 'q', benefit: 'b' }, priority: 'must', description: 'more' });
});

test('environment text from the user agent', () => {
  const chromeWin = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  assert.equal(Pure.environmentFrom(chromeWin, 1536, 864), 'Chrome 131 · Windows · 1536×864 window');
  assert.equal(Pure.environmentFrom(chromeWin + ' Edg/131.0.0.0', 0, 0), 'Edge 131 · Windows');
  assert.equal(Pure.environmentFrom('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1', 390, 844), 'Safari 17 · iPhone · 390×844 window');
  assert.equal(Pure.environmentFrom('Mozilla/5.0 (Macintosh; Intel Mac OS X 14.5; rv:128.0) Gecko/20100101 Firefox/128.0'), 'Firefox 128 · macOS');
  assert.equal(Pure.environmentFrom(''), 'Browser');
});

test('steps: Enter continues the numbering, Enter on an empty number ends the list, mid-text is left alone', () => {
  assert.deepEqual(Pure.continueSteps('1. Open Inbox', 13), { text: '1. Open Inbox\n2. ', caret: 17 });
  assert.deepEqual(Pure.continueSteps('1. a\n2. ', 8), { text: '1. a\n', caret: 5 });
  assert.equal(Pure.continueSteps('Open Inbox', 10), null, 'no number, normal Enter');
  assert.equal(Pure.continueSteps('1. Open Inbox', 5), null, 'caret mid-line');
  assert.deepEqual(Pure.continueSteps('9) x', 4), { text: '9) x\n10. ', caret: 9 });
});

test('character counter shows from 80% of the limit and flags over-limit', () => {
  assert.equal(Pure.counter(159, 200), null);
  assert.deepEqual(Pure.counter(160, 200), { text: '160 / 200', over: false });
  assert.deepEqual(Pure.counter(4001, 4000), { text: '4,001 / 4,000', over: true });
  assert.equal(Pure.counter(10, 0), null);
});

test('drafts: only the same kind, only known string fields', () => {
  const text = JSON.stringify({ kind: 'bug', savedAt: '2026-11-30T10:00:00.000Z', sevTouched: true, values: { title: 'T', steps: 's', problem: 'not a bug field', moduleId: 7, evil: 'x' } });
  const d = Pure.parseDraft('bug', text);
  assert.deepEqual(d.values, { title: 'T', steps: 's' });
  assert.equal(d.sevTouched, true);
  assert.equal(Pure.parseDraft('feature', text), null, 'a bug draft never fills the feature form');
  assert.equal(Pure.parseDraft('bug', 'nope'), null);
  assert.equal(Pure.parseDraft('bug', '[1]'), null);
});

test('result change confirmation: first result applies, later changes and clears ask', () => {
  assert.equal(Pure.changePrompt('GS-SIGNUP-01', 'notrun', 'pass'), null);
  assert.equal(Pure.changePrompt('GS-SIGNUP-01', 'pass', 'pass'), null);
  assert.deepEqual(Pure.changePrompt('GS-SIGNUP-01', 'pass', 'fail'),
    { title: 'Change result?', body: 'GS-SIGNUP-01 is marked Pass. Change it to Fail?', confirm: 'Change to Fail', destructive: true });
  assert.equal(Pure.changePrompt('GS-SIGNUP-01', 'fail', 'blocked').destructive, false);
  assert.equal(Pure.changePrompt('GS-SIGNUP-01', 'blocked', 'pass').confirm, 'Change to Pass');
  assert.deepEqual(Pure.changePrompt('GS-SIGNUP-01', 'pass', 'notrun'),
    { title: 'Change result?', body: 'Clear the Pass result for GS-SIGNUP-01?', confirm: 'Clear result', destructive: true });
  assert.equal(Pure.changePrompt('X', 'weird', 'pass'), null);
});

test('ticket permissions follow the spec: reporter edits while open, assignee retests in retest', () => {
  const me = { id: 'u1', role: 'tester' };
  const base = { reporter: { id: 'u1', name: 'Me' }, assignee: null, status: 'open' };
  assert.deepEqual(Pure.ticketPerms(base, me), { edit: true, comment: true, addShot: true, retest: false });
  assert.equal(Pure.ticketPerms({ ...base, status: 'in_progress' }, me).edit, false);
  assert.equal(Pure.ticketPerms({ ...base, status: 'closed' }, me).addShot, false);
  const assigned = { reporter: { id: 'u2', name: 'Other' }, assignee: { id: 'u1', name: 'Me' }, status: 'retest' };
  assert.deepEqual(Pure.ticketPerms(assigned, me), { edit: false, comment: true, addShot: true, retest: true });
  assert.equal(Pure.ticketPerms({ ...assigned, status: 'reopened' }, me).retest, false);
  const other = { reporter: null, assignee: { id: 'u9', name: 'X' }, status: 'retest' };
  assert.deepEqual(Pure.ticketPerms(other, me), { edit: false, comment: false, addShot: false, retest: false });
  assert.deepEqual(Pure.ticketPerms(other, { id: 'a', role: 'admin' }), { edit: true, comment: true, addShot: true, retest: false });
  const list = [assigned, { ...assigned, status: 'closed' }, { ...assigned, assignee: { id: 'u2' } }, null];
  assert.equal(Pure.retestCount(list, 'u1'), 1);
});

test('test severity: known values kept, anything missing or unknown is medium', () => {
  assert.equal(Pure.severityOf({ severity: 'critical' }), 'critical');
  assert.equal(Pure.severityOf({ severity: 'low' }), 'low');
  assert.equal(Pure.severityOf({}), 'medium', 'content built before severity existed still works');
  assert.equal(Pure.severityOf({ severity: 'urgent' }), 'medium');
  assert.equal(Pure.severityOf({ severity: 'toString' }), 'medium');
  assert.equal(Pure.severityOf(null), 'medium');
});

test('assignment lock: only testers with assignments, only outside them; admins never', () => {
  assert.equal(Pure.isLocked('inbox', [], 'tester'), false, 'no assignments: test everything');
  assert.equal(Pure.isLocked('inbox', ['inbox'], 'tester'), false);
  assert.equal(Pure.isLocked('store', ['inbox'], 'tester'), true);
  assert.equal(Pure.isLocked('store', ['retired-module'], 'tester'), true, 'an assignment to a module not in this guide still locks the rest');
  assert.equal(Pure.isLocked('store', ['inbox'], 'admin'), false);
  assert.equal(Pure.isLocked('store', null, 'tester'), false);
});

test('folded sidebar groups: only known groups with true survive a bad or hostile value', () => {
  assert.deepEqual(Pure.parseFolds('{"Grow":true,"Sell":false,"Nope":true,"__proto__":true}'), { Grow: true });
  assert.deepEqual(Pure.parseFolds('not json'), {});
  assert.deepEqual(Pure.parseFolds('[1]'), {});
  assert.deepEqual(Pure.parseFolds(null), {});
  assert.deepEqual(Pure.parseFolds('{"Start":"yes"}'), {});
});

test('pending: a fifth result that is shared but never counts as run', () => {
  assert.deepEqual(Pure.STATUSES, ['notrun', 'pass', 'fail', 'blocked', 'pending']);
  assert.equal(Pure.normalizeResult({ status: 'pending' }).status, 'pending');
  assert.equal(Pure.fromServerResult({ status: 'pending', stamp: { status: 'pending', at: '2026-12-03T10:00:00.000Z' } }).stamp.status, 'pending');
  assert.equal(Pure.runCount({ pass: 3, fail: 2, blocked: 1, pending: 4, notrun: 5, total: 15 }), 6);
  assert.equal(Pure.isDecided('pending'), false);
  assert.equal(Pure.isShared('pending'), true);
  assert.equal(Pure.isShared('pass'), false);
  assert.equal(Pure.changePrompt('A-1', 'pending', 'pass').confirm, 'Change to Pass');
  assert.equal(Pure.changePrompt('A-1', 'pass', 'pending').body, 'A-1 is marked Pass. Change it to Pending?');
});

test('team rows: newest first, not run dropped, notes only for shared statuses', () => {
  const rows = Pure.fromServerTeam([
    { userId: 'u1', name: 'Asha', status: 'pass', at: '2026-12-03T09:00:00.000Z', notes: 'private', shots: [{ id: 's1' }] },
    { userId: 'u2', name: 'Ben', status: 'pending', at: '2026-12-03T11:00:00.000Z', notes: '<b>doubt</b>', noteEditedAt: '2026-12-03T12:00:00.000Z', noteEditedBy: 'Admin', shots: [{ id: 's2', size: 10, width: 4, height: 3 }, { id: '../x' }] },
    { userId: 'u3', name: 'Cy', status: 'notrun', at: '2026-12-03T12:00:00.000Z' },
    { userId: 'u4', name: 'Di', status: 'weird' },
    null
  ]);
  assert.deepEqual(rows.map((r) => r.name), ['Ben', 'Asha']);
  assert.equal(rows[0].notes, '<b>doubt</b>', 'kept as text; the page never renders it as HTML');
  assert.equal(rows[0].noteEditedBy, 'Admin');
  assert.deepEqual(rows[0].shots.map((s) => s.id), ['s2']);
  assert.equal(rows[1].notes, '');
  assert.equal(rows[1].shots.length, 0);
  assert.equal(Pure.hasSharedNote(rows[0]), true);
  assert.equal(Pure.hasSharedNote(rows[1]), false);
  assert.equal(Pure.hasSharedNote({ status: 'fail', notes: '  ', shots: [] }), false);
  assert.deepEqual(Pure.fromNotesSummary({ counts: { 'A-1': 2, 'B-1': 0, '<x>': 3, 'C-1': 1.5 } }), { 'A-1': 2 });
  assert.deepEqual(Pure.fromNotesSummary(null), {});
});

test('my tickets filters combine; kind counts ignore only the kind', () => {
  const day = (iso) => Pure.dayKey(iso);
  const items = [
    { kind: 'bug', status: 'open', mid: 'inbox', at: '2026-12-03T10:00:00.000Z' },
    { kind: 'feature', status: 'closed', mid: 'inbox', at: '2026-12-01T10:00:00.000Z' },
    { kind: 'fail', mid: 'inbox', at: '2026-12-03T11:00:00.000Z' },
    { kind: 'pending', mid: 'contacts', at: '2026-12-03T12:00:00.000Z' }
  ];
  const f = { mid: 'inbox', day: day('2026-12-03T10:00:00.000Z'), kind: 'fail', st: 'all' };
  assert.equal(Pure.myFilter(items, f).length, 1);
  assert.deepEqual(Pure.myKindCounts(items, f), { all: 2, bug: 1, feature: 0, fail: 1, blocked: 0, pending: 0 });
  assert.equal(Pure.myFilter(items, { mid: 'all', day: '', kind: 'all', st: 'closed' }).length, 3, 'ticket status leaves results alone');
  assert.equal(Pure.dateFilterDay('any', ''), '');
  assert.equal(Pure.dateFilterDay('pick', 'bad'), '');
  assert.equal(Pure.dateFilterDay('pick', '2026-12-01'), '2026-12-01');
  const now = new Date(2026, 11, 3, 0, 30);
  assert.equal(Pure.dateFilterDay('today', '', now), '2026-12-03');
  assert.equal(Pure.dateFilterDay('yesterday', '', now), '2026-12-02');
  assert.equal(Pure.firstLine('\n  first line  \nsecond'), 'first line');
  assert.equal(Pure.firstLine('x'.repeat(200), 10), 'xxxxxxxxx…');
});

test('built content carries a valid severity on every test', () => {
  const content = JSON.parse(Pure.readBlockText(html, 'sop-content'));
  let n = 0;
  for (const m of content.modules) for (const a of m.areas || []) for (const t of a.tests || []) {
    n++;
    assert.ok(['critical', 'high', 'medium', 'low'].includes(t.severity), t.id);
  }
  assert.ok(n > 0, 'has tests');
});

console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`);
