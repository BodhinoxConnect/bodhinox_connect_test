import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { testSeverity, SEVERITIES } from '../sop-src/build.mjs';
import { setup, FIXTURE } from './helpers.js';
import { indexContent } from '../server/content.js';
import { RateLimiter } from '../server/security.js';

const MODULES_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'sop-src', 'modules');

test('build rule: each branch, first match wins', () => {
  const base = { level: 'simple', sends: false, steps: ['Open it.'], expected: ['It opens.'] };
  assert.equal(testSeverity({ ...base, level: 'complex', title: 'Reply reaches the customer' }, 'inbox'), 'critical');
  assert.equal(testSeverity({ ...base, level: 'complex', sends: true, title: 'Reply reaches the customer' }, 'ai'), 'critical');
  // Complex with a critical word but neither sends nor a critical module: high.
  assert.equal(testSeverity({ ...base, level: 'complex', title: 'Reply reaches the customer' }, 'ai'), 'high');
  assert.equal(testSeverity({ ...base, sends: true, title: 'Something' }, 'ai'), 'high');
  assert.equal(testSeverity({ ...base, title: 'Viewer sees a read-only composer' }, 'ai'), 'high');
  assert.equal(testSeverity({ ...base, title: 'Something', expected: ['The button is masked.'] }, 'ai'), 'high');
  assert.equal(testSeverity({ ...base, title: 'Dark mode keeps the layout' }, 'ai'), 'low');
  // The low rule reads the title only.
  assert.equal(testSeverity({ ...base, title: 'Something', steps: ['Switch to dark mode.'] }, 'ai'), 'medium');
  assert.equal(testSeverity({ ...base, title: 'Save keeps the name' }, 'ai'), 'medium');
  // Word boundaries: "sender" is not "send", "payments" is not "pay".
  assert.equal(testSeverity({ ...base, level: 'complex', title: 'Sender payments list' }, 'inbox'), 'high');
});

test('build rule: an explicit JSON severity overrides the rule', () => {
  const t = { level: 'complex', sends: true, title: 'Send a payment', steps: ['Pay.'], expected: ['Paid.'] };
  assert.equal(testSeverity(t, 'payments'), 'critical');
  for (const s of SEVERITIES) assert.equal(testSeverity({ ...t, severity: s }, 'payments'), s);
});

test('build rule is deterministic over the real modules (same output twice)', () => {
  const run = () => {
    const out = {};
    for (const f of readdirSync(MODULES_DIR).filter((x) => x.endsWith('.json') && !x.startsWith('_')).sort()) {
      const m = JSON.parse(readFileSync(join(MODULES_DIR, f), 'utf8'));
      for (const a of m.areas || []) for (const t of a.tests || []) out[t.id] = testSeverity(t, m.id);
    }
    return out;
  };
  const first = run();
  assert.ok(Object.keys(first).length > 0);
  assert.ok(Object.values(first).every((s) => SEVERITIES.includes(s)));
  assert.deepEqual(run(), first);
});

test('content index exposes each test severity, medium when missing', () => {
  const c = indexContent(FIXTURE);
  assert.equal(c.tests.get('BET-A-02').severity, 'critical');
  assert.equal(c.tests.get('ALP-A-01').severity, 'medium');
});

let t;
before(async () => { t = await setup({ ticketLimiter: new RateLimiter({ max: 100000, windowMs: 60000 }) }); });
after(() => t.stop());

test('tickets default to the test severity; explicit severity wins; general tickets are medium', async () => {
  const a = await t.tester('Sev Sue');
  const fromTest = await a.client.post('/api/tickets', { testId: 'BET-A-02', title: 'Critical by default' });
  assert.equal(fromTest.status, 201);
  assert.equal(fromTest.data.ticket.severity, 'critical');
  const explicit = await a.client.post('/api/tickets', { testId: 'BET-A-02', title: 'Chosen', severity: 'low' });
  assert.equal(explicit.data.ticket.severity, 'low');
  const plain = await a.client.post('/api/tickets', { testId: 'ALP-A-01', title: 'Plain test' });
  assert.equal(plain.data.ticket.severity, 'medium');
  const general = await a.client.post('/api/tickets', { title: 'No test' });
  assert.equal(general.data.ticket.severity, 'medium');
  assert.equal((await a.client.post('/api/tickets', { testId: 'BET-A-02', title: 'x', severity: 'urgent' })).data.error, 'invalid_severity');
});

test('admin tests list carries severity and filters by it', async () => {
  const all = await t.admin.get('/api/admin/tests');
  assert.equal(all.data.tests.find((x) => x.testId === 'BET-A-02').severity, 'critical');
  assert.equal(all.data.tests.find((x) => x.testId === 'ALP-A-01').severity, 'medium');
  const crit = await t.admin.get('/api/admin/tests?severity=critical');
  assert.deepEqual(crit.data.tests.map((x) => x.testId), ['BET-A-02']);
  assert.equal((await t.admin.get('/api/admin/tests?severity=medium&module=alpha')).data.total, 3);
  const bad = await t.admin.get('/api/admin/tests?severity=urgent');
  assert.equal(bad.status, 400);
  assert.equal(bad.data.error, 'invalid_severity');
});
