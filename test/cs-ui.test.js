// The customer-tickets UI: the /support page is served (with ticket deep links), non-agents get no
// ticket data, and the page's pure helpers (sop-src/cs/logic.js, qr.js) behave. The helpers are
// browser scripts that define one global each, so they are evaluated here as function bodies.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupCs } from './cs.helpers.js';

const CS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'sop-src', 'cs');
const load = (file, name) => new Function(`${readFileSync(join(CS_DIR, file), 'utf8')}\nreturn ${name};`)();
const L = load('logic.js', 'CSL');
const Q = load('qr.js', 'CSQR');

const SUPPORT_MARK = '<!doctype html><title>support page</title>';
let t;
before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sop-public-'));
  writeFileSync(join(dir, 'index.html'), '<!doctype html><title>guide</title>');
  writeFileSync(join(dir, 'admin.html'), '<!doctype html><title>admin</title>');
  writeFileSync(join(dir, 'support.html'), SUPPORT_MARK);
  writeFileSync(join(dir, 'content.json'), '{"modules":[]}');
  t = await setupCs({ publicDir: dir });
});
after(() => t.stop());

test('/support and /support/tickets/<key> serve the team page; other paths under it do not', async () => {
  for (const path of ['/support', '/support/tickets/CS-0042', '/support/tickets/cs-7']) {
    const r = await fetch(t.base + path);
    assert.equal(r.status, 200, path);
    assert.match(r.headers.get('content-type'), /text\/html/);
    assert.equal(await r.text(), SUPPORT_MARK);
  }
  for (const path of ['/support/', '/support/tickets', '/support/tickets/CS-1/x', '/support/tickets/%2e%2e', '/support/tickets/' + 'A'.repeat(21), '/support.html']) {
    assert.equal((await fetch(t.base + path)).status, 404, path);
  }
  assert.equal((await fetch(t.base + '/support', { method: 'POST' })).status, 404);
});

test('a signed-in tester who is not on the support team gets no customer-ticket data', async () => {
  const key = (await t.newTicket()).key;
  const who = await t.outsider('Not support');
  for (const path of ['/api/cs/me', '/api/cs/tickets?view=all', `/api/cs/tickets/${key}`, '/api/cs/badges', '/api/cs/agents', '/api/cs/stats', '/api/cs/link/health']) {
    const r = await who.client.get(path);
    assert.equal(r.status, 404, path);
    assert.doesNotMatch(JSON.stringify(r.data), /Priya|customer\.test|broadcast/i, path);
  }
  // Signed out: asked to sign in, nothing else.
  assert.equal((await t.client().get('/api/cs/tickets?view=all')).status, 401);
  // The page itself is only a shell; the data needs the support role (an agent sees the ticket).
  const agent = await t.agent('agent');
  const me = await agent.cs.get('/api/cs/me');
  assert.equal(me.status, 200);
  assert.equal((await agent.cs.get(`/api/cs/tickets?view=all&q=${key}`)).data.tickets[0].key, key);
});

test('views per role, list queries and the by_member guard', () => {
  assert.deepEqual(L.viewsFor('admin', 'admin').map((v) => v[0]), ['unassigned', 'all_open', 'breaching', 'pending', 'retest', 'solved', 'by_member', 'all']);
  assert.deepEqual(L.viewsFor('team', 'agent').map((v) => v[0]), ['mine', 'retest', 'unassigned', 'solved_by_me']);
  assert.deepEqual(L.viewsFor('team', 'lead').map((v) => v[0]), ['mine', 'retest', 'unassigned', 'solved_by_me', 'all_open', 'breaching']);
  assert.equal(L.defaultView('team'), 'mine');
  assert.equal(L.defaultView('admin'), 'unassigned');
  assert.equal(L.listQuery({ view: 'all', q: '  stuck & sending ', status: '', priority: 'urgent', member: 'x' }), '?view=all&priority=urgent&q=stuck%20%26%20sending');
  assert.equal(L.listQuery({ view: 'by_member', member: 'u1', cursor: 'c2' }), '?view=by_member&member=u1&cursor=c2');
  assert.equal(L.listReady({ view: 'by_member' }), false);
  assert.equal(L.listReady({ view: 'by_member', member: 'u1' }), true);
});

test('SLA chip: due, soon, breached, paused and none', () => {
  const now = Date.parse('2026-12-07T10:00:00Z');
  const at = (min) => new Date(now + min * 60000).toISOString();
  assert.deepEqual(L.slaChip({ status: 'open', sla: { dueAt: at(200) } }, now), { text: 'Due in 3h 20m', tone: 'ok' });
  assert.equal(L.slaChip({ status: 'new', sla: { dueAt: at(10) } }, now).tone, 'soon');
  assert.deepEqual(L.slaChip({ status: 'open', sla: { dueAt: at(-61) } }, now), { text: 'Breached 1h 1m', tone: 'breach' });
  assert.deepEqual(L.slaChip({ status: 'pending', sla: { dueAt: at(-61) } }, now), { text: 'Paused', tone: 'paused' });
  assert.equal(L.slaChip({ status: 'solved', sla: { dueAt: at(5) } }, now).text, '');
  assert.equal(L.slaChip({ status: 'open', sla: null }, now).text, '');
  assert.equal(L.fmtDuration(30 * 1000), '<1m');
  assert.equal(L.fmtDuration(26 * 3600 * 1000), '1d 2h');
  assert.equal(L.fmtMinutes(90), '1h 30m');
});

test('routes for the admin module and the team page', () => {
  assert.deepEqual(L.routeOf('admin', '/admin', '#cs/CS-42'), { page: 'ticket', key: 'CS-0042' });
  assert.deepEqual(L.routeOf('admin', '/admin', '#cs/link'), { page: 'link' });
  assert.deepEqual(L.routeOf('admin', '/admin', '#cs/../x'), { page: 'list' });
  assert.deepEqual(L.routeOf('team', '/support/tickets/cs-0042', ''), { page: 'ticket', key: 'CS-0042' });
  assert.deepEqual(L.routeOf('team', '/support', '#ticket/7'), { page: 'ticket', key: 'CS-0007' });
  assert.deepEqual(L.routeOf('team', '/support/tickets/<script>', ''), { page: 'list' });
  assert.deepEqual(L.routeOf('team', '/support', '#settings'), { page: 'settings' });
  assert.equal(L.normKey('CS-x'), null);
});

test('assign picker: open load first, away last, the current owner left out', () => {
  const rows = L.pickerRows([
    { userId: 'a', displayName: 'Asha', role: 'agent', open: 3, breaching: 1 },
    { userId: 'm', displayName: 'Meera', role: 'agent', open: 0, away: true },
    { userId: 'r', displayName: 'Ravi', role: 'lead', load: { open: 1, breaching: 0 } },
    { userId: 'o', displayName: 'Owner', role: 'agent', open: 0 },
  ], { exclude: 'o' });
  assert.deepEqual(rows.map((r) => r.id), ['r', 'a', 'm']);
  assert.equal(rows[1].meta, '3 open · 1 breaching');
  assert.equal(rows[2].meta, '0 open · Away');
});

test('who may take, assign and reassign', () => {
  const agent = { userId: 'u1', role: 'agent' };
  const lead = { userId: 'u2', role: 'lead' };
  assert.equal(L.canTake(agent, { status: 'new', assignee: null }), true);
  assert.equal(L.canTake(agent, { status: 'open', assignee: { id: 'u9' } }), false);
  assert.equal(L.canReassign(agent, { status: 'open', assignee: { id: 'u1' } }), true);
  assert.equal(L.canReassign(agent, { status: 'open', assignee: { id: 'u9' } }), false);
  assert.equal(L.canReassign(lead, { status: 'open', assignee: { id: 'u9' } }), true);
  assert.equal(L.canReassign(lead, { status: 'closed', assignee: { id: 'u9' } }), false);
  assert.equal(L.canAssign(agent), false);
  assert.equal(L.canAssign({ role: 'admin' }), true);
  assert.match(L.conflictText({ extra: { updatedBy: 'Ravi Kumar' } }), /updated by Ravi Kumar\. Reload/);
});

test('annotations are normalised: element chip, path without query, bad entries dropped', () => {
  const a = L.annotationsOf({ annotations: [
    { id: 'n1', path: '/broadcasts/42?token=secret#frag', element: { tag: 'BUTTON', role: 'button', label: 'Send now' }, note: 'Clicked twice', screenshot_id: 'f1' },
    { id: 'n2', element: { tag: '<img onerror=x>', role: 'link"x' } },
    null, 'text',
  ] });
  assert.equal(a.length, 2);
  assert.equal(a[0].path, '/broadcasts/42');
  assert.equal(a[0].chip, '<button/>');
  assert.equal(a[0].screenshotId, 'f1');
  assert.equal(a[1].chip, '<imgonerrorx role="linkx"/>');
  assert.equal(L.elementChip({ tag: 'div', role: 'dialog' }), '<div role="dialog"/>');
  assert.deepEqual(L.annotationsOf({}), []);
});

test('timeline text, tags, recovery codes, Retry mapping and tab titles', () => {
  assert.equal(L.eventText({ kind: 'reassign', actor: { name: 'Ravi' }, fromName: 'Asha', toName: 'Meera', to: 'm', detail: { reason: 'Asha is away' } }),
    'Ravi reassigned it from Asha to Meera · Reason: Asha is away');
  assert.equal(L.eventText({ kind: 'assign', actor: null, to: 'x' }), 'System assigned it to a former member');
  assert.equal(L.eventText({ kind: 'status', actor: null, from: 'pending', to: 'solved', detail: { auto: true } }), 'Auto-close changed status Pending → Solved');
  assert.deepEqual(L.parseTags('Billing, refund ,billing,, bad!tag'), { tags: ['billing', 'refund'], bad: ['bad!tag'] });
  assert.equal(L.groupKey('ABCDEFGHIJ'), 'ABCD EFGH IJ');
  assert.equal(L.codeOk('123 456'), true);
  assert.equal(L.codeOk('12345'), false);
  assert.match(L.recoveryText(['a-b-c', 'd-e-f'], 'Asha'), /for Asha\n[\s\S]*a-b-c\nd-e-f\n$/);
  const und = [{ eventId: 'e1', kind: 'staff.message.created' }, { eventId: 'e2', kind: 'ticket.status' }];
  assert.equal(L.undeliveredFor({ id: 'm1' }, und), null, 'no guessing: an entry without a messageId belongs to no reply');
  assert.equal(L.undeliveredFor({ id: 'm1' }, [{ eventId: 'e3', kind: 'staff.message.created', messageId: 'm2' }]), null);
  assert.equal(L.undeliveredFor({ id: 'm2' }, [{ eventId: 'e3', kind: 'staff.message.created', messageId: 'm2' }]).eventId, 'e3');
  assert.equal(L.tabTitle(3, 'Customer tickets'), '(3) Customer tickets');
  assert.equal(L.tabTitle(150, 'X'), '(99+) X');
  assert.equal(L.tabTitle(0, 'X'), 'X');
  assert.equal(L.badgeCount({ unassigned: 4, unassignedNew: 1, assignedToYouNew: 2 }, 'admin'), 4);
  assert.equal(L.badgeCount({ unassigned: 4, unassignedNew: 1, assignedToYouNew: 2 }, 'team'), 3);
});

test('the QR encoder draws a well-formed symbol and grows with the text', () => {
  const finderAt = (m, r0, c0) => {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const ring = r === 0 || r === 6 || c === 0 || c === 6;
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      if (m[r0 + r][c0 + c] !== (ring || core)) return false;
    }
    return true;
  };
  const small = Q.matrix('hello');
  assert.equal(small.length, 21);
  const url = 'otpauth://totp/Bodhinox%20Support:asha%40example.test?secret=3XIT2U4OKGRRVT34V4Y5DPT2QJNSF4V2&issuer=Bodhinox%20Support&digits=6&period=30';
  const m = Q.matrix(url);
  const n = m.length;
  assert.equal((n - 17) % 4, 0);
  assert.ok(n > 21);
  assert.ok(m.every((row) => row.length === n));
  assert.ok(finderAt(m, 0, 0) && finderAt(m, 0, n - 7) && finderAt(m, n - 7, 0));
  for (let i = 8; i < n - 8; i++) { assert.equal(m[6][i], i % 2 === 0); assert.equal(m[i][6], i % 2 === 0); }
  assert.equal(m[n - 8][8], true); // the dark module
  assert.deepEqual(Q.matrix(url), m); // the same text draws the same symbol
  const svg = Q.svg(url, 'Scan <me>');
  assert.match(svg, /^<svg[^>]*role="img"[^>]*aria-label="Scan &lt;me&gt;"/);
  assert.doesNotMatch(svg, /secret=/);
});

// ---------- Annotation location and "Copy for Claude" ----------
const RICH_NOTE = {
  id: 'a2', path: '/inbox/123', element: { tag: 'button', role: 'button', label: 'Add tag' }, note: 'Nothing happens', selector: '#add-tag',
  screenshot_id: 'f1', captured_at: '2026-12-07T10:00:00.000Z',
  location: {
    area: 'inbox.contact-sidebar.tags', crumbs: ['Bodhinox Connect', 'Inbox', 'Contact sidebar', 'Tags'],
    files: ['src/components/inbox/tags.tsx', 'src/app/(app)/inbox/[id]/page.tsx'], route: '/inbox/[id]', query: { tab: 'details' }, tab: 'Details', dialog: 'Add tag',
  },
  locator: { testid: 'add-tag', areaPath: 'div:nth-of-type(2) > button:nth-of-type(1)', role: 'button', name: 'Add tag' },
  page: { build: 'abcdef1', theme: 'dark', locale: 'en', device: 'desktop', role: 'owner' },
  errors: [
    { type: 'network', at: '2026-12-07T09:58:00.000Z', method: 'POST', route: '/api/contacts/[id]/tags', status: 500 },
    { type: 'console', at: '2026-12-07T09:58:01.000Z', name: 'TypeError', source: 'src/components/inbox/tags.tsx:120' },
  ],
  report: { kind: 'bug', did: 'Adding a tag', expected: 'The tag shows', happened: 'Spinner forever' },
};
const ticketData = () => ({
  ticket: { key: 'CS-0042', subject: 'Tags do not save', topic: 'broken', priority: 'high', status: 'open' },
  context: { path: '/inbox/123', build: 'ffff000' },
  requester: { name: 'Priya Shah', email: 'priya@customer.test', role: 'admin' },
  workspace: { name: 'Acme Foods', plan: 'growth' },
  messages: [
    { id: 'm1', kind: 'khaga', body: 'Have you tried reloading?', occurredAt: '2026-12-07T09:59:00.000Z', attachments: [] },
    { id: 'm2', kind: 'customer', body: 'Yes.\nStill broken.', occurredAt: '2026-12-07T10:00:00.000Z', annotations: [RICH_NOTE, { id: 'a3', path: '/settings?x=1', element: { tag: 'a' }, note: 'Old style note' }],
      attachments: [{ id: 'f1', kind: 'screenshot', name: 's.webp', mime: 'image/webp', size: 10 }] },
    { id: 'm3', kind: 'internal', body: 'SECRET internal: looks like the tags API', occurredAt: '2026-12-07T10:05:00.000Z', annotations: [RICH_NOTE], attachments: [] },
    { id: 'm4', kind: 'public', body: 'We are looking into it.', occurredAt: '2026-12-07T10:06:00.000Z', attachments: [] },
    { id: 'm5', kind: 'system', body: 'Status changed', occurredAt: '2026-12-07T10:07:00.000Z' },
  ],
  attachments: [],
});

test('annotation location fields are normalised; old notes get empty ones', () => {
  const [a, b] = L.annotationsOf({ annotations: [RICH_NOTE, { id: 'x', location: 'bad', errors: [null, 5, { type: 'log' }] }] });
  assert.equal(L.crumbsText(a.loc), 'Bodhinox Connect › Inbox › Contact sidebar › Tags');
  assert.equal(L.queryText(a.loc), '?tab=details');
  assert.deepEqual(a.loc.files, RICH_NOTE.location.files);
  assert.equal(L.errorText(a.loc.errors[0]), 'POST /api/contacts/[id]/tags → 500');
  assert.equal(L.errorText(a.loc.errors[1]), 'TypeError @ src/components/inbox/tags.tsx:120');
  assert.equal(L.pageText(a.loc.page), 'desktop/dark/en');
  assert.equal(L.hasLocation(a), true);
  assert.equal(L.hasLocation(b), false);
  assert.deepEqual(b.loc.crumbs, []);
  assert.deepEqual(b.loc.errors, []);
  assert.equal(L.errorText({ type: 'network' }), 'GET / → ?');
  assert.equal(b.loc.report.kind, '');
  assert.equal(L.REPORT_KIND.bug, 'Bug');
});

test('notesOf numbers notes in thread order and skips internal and system messages', () => {
  const n = L.notesOf(ticketData().messages);
  assert.deepEqual(n.map((x) => [x.n, x.a.id]), [[1, 'a2'], [2, 'a3']]);
});

test('Copy for Claude: the brief follows the shared format', () => {
  const md = L.buildBrief(ticketData(), { origin: 'https://support.example.test' });
  const lines = md.split('\n');
  assert.equal(lines[0], '# CS-0042 · Tags do not save   (bug · High · Open)');
  assert.equal(lines[1], 'Workspace: Acme Foods (growth) · Requester role: owner · Build: abcdef1 · desktop/dark/en');
  assert.ok(md.includes('## Note 1: Bodhinox Connect › Inbox › Contact sidebar › Tags\n'));
  assert.ok(md.includes('- Area: `inbox.contact-sidebar.tags` · Files: `src/components/inbox/tags.tsx`, `src/app/(app)/inbox/[id]/page.tsx`\n'));
  assert.ok(md.includes('- Route: `/inbox/[id]` ?tab=details · Tab: Details · Dialog: Add tag\n'));
  assert.ok(md.includes('- Element: button "Add tag" · testid `add-tag` · path `div:nth-of-type(2) > button:nth-of-type(1)` (fallback selector `#add-tag`)\n'));
  assert.ok(md.includes('- Did: Adding a tag / Expected: The tag shows / Happened: Spinner forever\n'));
  assert.ok(md.includes('- Errors (last 5 min): `POST /api/contacts/[id]/tags → 500` at 09:58:00 UTC; `TypeError` at `src/components/inbox/tags.tsx:120`\n'));
  assert.ok(md.includes('- Screenshot: https://support.example.test/api/cs/attachments/f1\n'));
  assert.ok(md.includes('## Note 2: Old style note') || md.includes('## Note 2: /settings'));
  assert.ok(md.includes('- Route: `/settings`'), 'an old note falls back to its page path, without the query');
  const thread = md.slice(md.indexOf('## Customer messages'));
  assert.deepEqual(thread.split('\n').filter((l) => l.startsWith('- **')).map((l) => l.slice(0, 14)), ['- **Khaga** 20', '- **Customer**', '- **Support** ']);
  assert.ok(thread.includes('Yes.\n  Still broken.'));
});

test('Copy for Claude: internal notes, requester name and email never appear', () => {
  const md = L.buildBrief(ticketData(), { origin: '' });
  assert.equal(md.includes('SECRET internal'), false);
  assert.equal(md.includes('Priya'), false);
  assert.equal(md.includes('priya@customer.test'), false);
  assert.equal((md.match(/## Note /g) || []).length, 2, 'the internal message\'s annotations are not notes');
});

test('Copy for Claude: one note only, and missing fields handled', () => {
  const one = L.buildBrief(ticketData(), { note: 2 });
  assert.equal((one.match(/## Note /g) || []).length, 1);
  assert.ok(one.includes('## Note 2: '));
  const bare = L.buildBrief({ ticket: { key: 'CS-0001', topic: 'idea', priority: 'normal', status: 'new' }, messages: [] });
  assert.equal(bare.split('\n')[0], '# CS-0001 · (no subject)   (idea · Normal · New)');
  assert.equal(bare.split('\n')[1], 'Workspace: unknown · Requester role: unknown · Build: unknown');
  assert.ok(bare.includes('## Customer messages\n(none)'));
  assert.doesNotThrow(() => L.buildBrief(null));
  // Backticks in values cannot break out of code spans.
  const tick = ticketData(); tick.messages[1].annotations = [{ ...RICH_NOTE, location: { ...RICH_NOTE.location, area: 'a`b' } }];
  assert.ok(L.buildBrief(tick).includes("Area: `a'b`"));
});
