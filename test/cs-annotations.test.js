// Annotation location fields (docs/support-link-v1.md, "Annotation location fields"): cleaned on the way in
// (live events and the catch-up pull), stored with the message, returned by the ticket detail.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setupCs, startChatStub, linkEnv } from './cs.helpers.js';
import { cleanAnnotation, looksPersonal, routePattern, text } from '../server/cs/annotations.js';
import { pullChanges } from '../server/cs/outbox.js';
import { linkConfig } from '../server/cs/link.js';

const OLD = {
  id: 'a1', path: '/contacts/42', element: { tag: 'button', role: 'button', label: 'Add tag' }, note: 'Nothing happens',
  selector: '#add-tag', rect: { x: 1, y: 2, w: 3, h: 4 }, viewport: { w: 1440, h: 900 },
  screenshot_id: '66666666-6666-4666-8666-666666666666', captured_at: '2026-12-07T10:00:00.000Z',
};
const RICH = {
  ...OLD,
  location: {
    area: 'inbox.contact-sidebar.tags',
    crumbs: ['Bodhinox Connect', 'Inbox', 'Conversation', 'Contact sidebar', 'Tags', '"Add tag" button'],
    files: ['src/components/inbox/contact-sidebar/tags.tsx', 'src/app/(app)/inbox/[id]/page.tsx'],
    route: '/inbox/[id]', query: { tab: 'details', view: 'all' }, tab: 'Details', dialog: null,
  },
  locator: { testid: 'add-tag', areaPath: 'div:nth-of-type(2) > button:nth-of-type(1)', role: 'button', name: 'Add tag' },
  page: { build: 'ABCDEF1234567', theme: 'dark', locale: 'en', device: 'desktop', role: 'owner' },
  errors: [
    { type: 'network', at: '2026-12-07T09:58:00.000Z', method: 'POST', route: '/api/contacts/[id]/tags', status: 500 },
    { type: 'console', at: '2026-12-07T09:58:01.000Z', name: 'TypeError', source: 'src/components/inbox/contact-sidebar/tags.tsx:120' },
  ],
  report: { kind: 'bug', did: 'Adding a tag', expected: 'The tag shows', happened: 'Spinner forever' },
};

test('the original shape passes through unchanged; unknown keys are dropped', () => {
  assert.deepEqual(cleanAnnotation(OLD), OLD);
  assert.deepEqual(cleanAnnotation({ ...OLD, secret: 'x', html: '<b>' }), OLD);
  const r = cleanAnnotation({ ...RICH, location: { ...RICH.location, extra: 1 }, page: { ...RICH.page, ua: 'Mozilla' }, report: { ...RICH.report, email: 'x' } });
  assert.equal('extra' in r.location, false);
  assert.equal('ua' in r.page, false);
  assert.equal('email' in r.report, false);
});

test('the rich shape is kept, cleaned and normalised', () => {
  const r = cleanAnnotation(RICH);
  assert.deepEqual(r.location.crumbs, RICH.location.crumbs);
  assert.deepEqual(r.location.files, RICH.location.files);
  assert.deepEqual(r.location.query, { tab: 'details', view: 'all' });
  assert.equal(r.location.route, '/inbox/[id]');
  assert.equal(r.page.build, 'abcdef1234567');
  assert.deepEqual(r.locator, RICH.locator);
  assert.deepEqual(r.errors, RICH.errors);
  assert.deepEqual(r.report, RICH.report);
});

test('limits, patterns and enums: bad values are dropped, never the note', () => {
  const r = cleanAnnotation({
    ...OLD,
    location: {
      area: 'Inbox Tags', crumbs: ['ok', 'x'.repeat(61), 7, 'line\nbreak\u0007', ...Array(10).fill('more')],
      files: ['src/ok.ts', '../etc/passwd', 'src/../secret.ts', 'lib/x.ts', 'src/a.ts', 'src/b.ts', 'src/c.ts', 'src/d.ts', 'src/e.ts'],
      route: '/contacts/7d3f9a52-1b2c-4d5e-8f90-123456789abc/notes/12345?token=abc#x',
      query: { tab: 'x'.repeat(41), view: 'all', id: 'abc', filter: '9876', status: '7d3f9a52-1b2c-4d5e-8f90-123456789abc', mode: 'grid' },
      tab: 'y'.repeat(61), dialog: 'Edit contact',
    },
    locator: { testid: 'bad id!', areaPath: '<script>', role: 'button<', name: 'n'.repeat(81) },
    page: { build: 'not-a-sha', theme: 'blue', locale: 'english-long', device: 'watch', role: 'owner' },
    errors: [
      { type: 'network', at: 'yesterday', method: 'GET', route: '/x', status: 200 },
      { type: 'network', at: '2026-12-07T09:00:00Z', method: 'TRACE', route: '/x', status: 200 },
      { type: 'network', at: '2026-12-07T09:00:00Z', method: 'GET', route: '/x', status: 600 },
      { type: 'network', at: '2026-12-07T09:00:00Z', method: 'GET', route: '/api/broadcasts/99?page=2', status: 404, body: 'secret' },
      { type: 'console', at: '2026-12-07T09:00:00Z', name: 'Error', source: 'https://app.example.test/_next/static/app.js?v=3:1:200', message: 'customer text' },
      { type: 'log', at: '2026-12-07T09:00:00Z' },
      ...Array(12).fill({ type: 'console', at: '2026-12-07T09:01:00Z', name: 'console.error', source: null }),
    ],
    report: { kind: 'complaint', did: 'd'.repeat(501), expected: 'It saves', happened: null },
  });
  assert.equal(r.location.area, null);
  assert.deepEqual(r.location.crumbs.slice(0, 2), ['ok', 'line break']);
  assert.equal(r.location.crumbs.length, 8);
  assert.deepEqual(r.location.files, ['src/ok.ts', 'src/a.ts', 'src/b.ts', 'src/c.ts', 'src/d.ts']);
  assert.equal(r.location.route, '/contacts/[id]/notes/[id]');
  assert.deepEqual(r.location.query, { view: 'all', mode: 'grid' });
  assert.equal(r.location.tab, null);
  assert.equal(r.location.dialog, 'Edit contact');
  assert.equal(r.locator, undefined);
  assert.deepEqual(r.page, { build: null, theme: null, locale: null, device: null, role: 'owner' });
  assert.equal(r.errors.length, 10);
  assert.ok(r.errors.every((e) => !('body' in e) && !('message' in e)));
  assert.ok(r.errors.every((e) => e.type === 'console'), 'only the last ten are kept');
  const all = cleanAnnotation({ ...OLD, errors: RICH.errors.concat([
    { type: 'network', at: '2026-12-07T09:00:00Z', method: 'GET', route: '/api/broadcasts/99?page=2', status: 404 },
    { type: 'console', at: '2026-12-07T09:00:00Z', name: 'Error', source: 'https://app.example.test/_next/static/app.js?v=3:1:200' },
  ]) });
  assert.equal(all.errors[2].route, '/api/broadcasts/[id]');
  assert.equal(all.errors[3].source, '/_next/static/app.js:1:200');
  assert.deepEqual(r.report, { kind: null, did: null, expected: 'It saves', happened: null });
  // Not objects: ignored.
  assert.deepEqual(cleanAnnotation({ ...OLD, location: 'x', locator: [], page: 1, errors: 'x', report: null }), OLD);
});

test('emails and phone numbers are dropped wherever they appear', () => {
  for (const s of ['priya@customer.test', 'call +91 98765 43210', '(555) 123-4567 ext', '9876543210']) assert.equal(looksPersonal(s), true, s);
  for (const s of ['Adding a tag on 2026-12-07 at 10:30', 'Tags', 'Error 500', 'build abc1234']) assert.equal(looksPersonal(s), false, s);
  const r = cleanAnnotation({
    ...OLD,
    location: { crumbs: ['Inbox', 'priya@customer.test'], query: { filter: 'a@b.co', view: '+919876543210' }, tab: 'Tags', dialog: 'Call 98765 43210' },
    locator: { name: 'Mail priya@customer.test' },
    report: { kind: 'question', did: 'Wrote to priya@customer.test', expected: 'ok', happened: 'phone +1 (555) 123-4567 shown' },
  });
  assert.deepEqual(r.location.crumbs, ['Inbox']);
  assert.deepEqual(r.location.query, {});
  assert.equal(r.location.dialog, null);
  assert.equal(r.locator, undefined);
  assert.deepEqual(r.report, { kind: 'question', did: null, expected: 'ok', happened: null });
  assert.equal(text('  two\r\nlines  ', 20), 'two lines');
  assert.equal(routePattern('https://app.example.test/contacts/42?x=1'), '/contacts/[id]');
});

let t, stub, lead;
before(async () => {
  stub = await startChatStub();
  t = await setupCs({ stub });
  lead = await t.agent('lead', { name: 'Lena Lead' });
});
after(async () => { await t.stop(); await stub.stop(); });

test('the link stores cleaned notes and the ticket detail returns them; old notes still work', async () => {
  const tk = await t.newTicket({ annotations: [OLD, { ...RICH, id: 'a2', junk: { deep: true }, report: { ...RICH.report, did: 'mail me at priya@customer.test' } }] });
  const d = (await lead.cs.get(`/api/cs/tickets/${tk.key}`)).data;
  const annos = d.messages.find((m) => m.kind === 'customer').annotations;
  assert.deepEqual(annos[0], OLD);
  assert.equal('junk' in annos[1], false);
  assert.equal(annos[1].location.area, 'inbox.contact-sidebar.tags');
  assert.deepEqual(annos[1].location.files, RICH.location.files);
  assert.equal(annos[1].page.build, 'abcdef1234567');
  assert.equal(annos[1].errors.length, 2);
  assert.equal(annos[1].report.did, null);
  assert.equal(annos[1].report.happened, 'Spinner forever');
  assert.equal(JSON.stringify(d.messages).includes('priya@customer.test'), false);

  // message.created cleans the same way.
  const id = randomUUID();
  const r = await t.send('message.created', { message: { id, kind: 'customer', body: 'again', occurred_at: new Date().toISOString(), annotations: [{ ...RICH, page: { device: 'watch', theme: 'dark' } }] } }, { conversation_id: tk.conversationId });
  assert.equal(r.status, 200);
  const row = (await t.pool.query('SELECT annotations FROM cs_messages WHERE id = $1', [id])).rows[0];
  assert.deepEqual(row.annotations[0].page, { build: null, theme: 'dark', locale: null, device: null, role: null });
});

test('the catch-up pull cleans notes the same way', async () => {
  const tk = await t.newTicket();
  const id = randomUUID();
  stub.changes.push({ events: [t.event('message.created', { message: { id, kind: 'customer', body: 'pulled', occurred_at: new Date().toISOString(), annotations: [{ ...RICH, secret: 1, location: { ...RICH.location, files: ['/etc/passwd', 'src/ok.ts'] } }] } }, { conversation_id: tk.conversationId })], next_cursor: 'p1', has_more: false });
  const out = await pullChanges(t.pool, linkConfig(linkEnv(stub)));
  assert.equal(out.applied, 1);
  const a = (await t.pool.query('SELECT annotations FROM cs_messages WHERE id = $1', [id])).rows[0].annotations[0];
  assert.equal('secret' in a, false);
  assert.deepEqual(a.location.files, ['src/ok.ts']);
});

test('a message whose notes exceed 96,000 bytes is refused; twenty notes and bad shapes as before', async () => {
  const tk = await t.newTicket();
  const big = Array.from({ length: 20 }, (_, i) => ({ ...RICH, id: `n${i}`, note: 'n'.repeat(5000) }));
  let r = await t.send('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'x', occurred_at: new Date().toISOString(), annotations: big } }, { conversation_id: tk.conversationId });
  assert.deepEqual([r.status, r.data.error], [422, 'invalid']);
  r = await t.send('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'x', occurred_at: new Date().toISOString(), annotations: Array(21).fill(OLD) } }, { conversation_id: tk.conversationId });
  assert.deepEqual([r.status, r.data.error], [422, 'invalid']);
  r = await t.send('message.created', { message: { id: randomUUID(), kind: 'customer', body: 'x', occurred_at: new Date().toISOString(), annotations: Array(20).fill(RICH) } }, { conversation_id: tk.conversationId });
  assert.equal(r.status, 200);
});
