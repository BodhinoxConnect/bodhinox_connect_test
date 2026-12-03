import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, PNG, ROOT_EMAIL } from './helpers.js';

let t;
before(async () => { t = await setup(); });
after(() => t.stop());

let A, B;

test('overview numbers for a small fixture', async () => {
  A = await t.tester('Anil');
  B = await t.tester('Bea');
  await A.client.put('/api/my/results/ALP-A-01', { status: 'pass' });
  await A.client.put('/api/my/results/ALP-A-02', { status: 'fail', notes: 'Fails on save' });
  await A.client.put('/api/my/results/BET-A-01', { status: 'blocked' });
  await B.client.put('/api/my/results/ALP-A-01', { status: 'pass' });
  await B.client.put('/api/my/results/ALP-A-03', { status: 'notrun', notes: 'looking' });
  const pending = t.client();
  await pending.post('/api/auth/register', { name: 'Waiting', email: 'wait@example.test', password: 'long-enough-1' });

  // Old or unknown browser time-zone names must never break the page.
  for (const tz of ['Asia/Calcutta', 'Not/AZone', '../../etc']) {
    const r = await t.admin.get(`/api/admin/overview?tz=${encodeURIComponent(tz)}`);
    assert.equal(r.status, 200, `tz ${tz}`);
  }
  const o = await t.admin.get('/api/admin/overview');
  assert.equal(o.status, 200);
  const d = o.data;
  assert.deepEqual(d.users, { pending: 1, approved: 3, rejected: 0, disabled: 0 });
  assert.deepEqual(d.totals, { pass: 2, fail: 1, blocked: 1, pending: 0, notrun: 2, testsTotal: 5 });
  assert.deepEqual(d.coverage, { testsRunByAnyone: 3, testsPassedByAnyone: 1 });
  assert.deepEqual(d.unique, { passed: 1, failed: 1, blocked: 1, pending: 0, notrun: 2, completed: 3, testsTotal: 5 });
  assert.deepEqual(d.byModule, [
    { moduleId: 'alpha', title: 'Alpha', tests: 3, pass: 2, fail: 1, blocked: 0, pending: 0, testers: 2,
      unique: { passed: 1, failed: 1, blocked: 0, pending: 0, notrun: 1, completed: 2 } },
    { moduleId: 'beta', title: 'Beta', tests: 2, pass: 0, fail: 0, blocked: 1, pending: 0, testers: 1,
      unique: { passed: 0, failed: 0, blocked: 1, pending: 0, notrun: 1, completed: 1 } },
  ]);
  const ua = d.byUser.find((u) => u.id === A.id);
  assert.equal(ua.pass, 1); assert.equal(ua.fail, 1); assert.equal(ua.blocked, 1); assert.equal(ua.done, 3);
  assert.equal(d.byUser.find((u) => u.id === B.id).done, 1);
  assert.equal(d.activity.length, 4);
  assert.equal(d.activity[0].userName, 'Bea');
  assert.equal(d.daily.length, 14);
  assert.equal(d.daily[13].results, 4);
  assert.equal(d.daily[13].date, new Date().toISOString().slice(0, 10));

  const users = await t.admin.get('/api/admin/users');
  assert.equal(users.data.users.length, 4);
  assert.ok(users.data.users.every((u) => 'createdAt' in u && 'lastLoginAt' in u && !('password_hash' in u) && !('passwordHash' in u)));
});

test('assignments, per-user results, tests, failures and activity', async () => {
  const bad = await t.admin.put(`/api/admin/users/${A.id}/assignments`, { modules: ['alpha', 'nope'] });
  assert.equal(bad.status, 400);
  const asg = await t.admin.put(`/api/admin/users/${A.id}/assignments`, { modules: ['beta', 'alpha', 'alpha'] });
  assert.deepEqual(asg.data.assignments, ['alpha', 'beta']);
  assert.deepEqual((await A.client.get('/api/my/results')).data.assignments, ['alpha', 'beta']);
  // While alpha is still assigned (writes outside assigned modules are refused).
  await A.client.post('/api/my/results/ALP-A-02/shots', { name: 's.png', mime: 'image/png', width: 1, height: 1, dataBase64: PNG.toString('base64') });
  await t.admin.put(`/api/admin/users/${A.id}/assignments`, { modules: ['beta'] });
  assert.deepEqual((await A.client.get('/api/my/results')).data.assignments, ['beta']);

  const ur = await t.admin.get(`/api/admin/users/${A.id}/results`);
  assert.equal(ur.data.results['ALP-A-02'].notes, 'Fails on save');
  assert.equal(ur.data.results['ALP-A-02'].shots.length, 1);
  assert.equal(ur.data.history.length, 3);

  const tests = await t.admin.get('/api/admin/tests?module=alpha');
  assert.equal(tests.data.total, 3);
  const a1 = tests.data.tests.find((x) => x.testId === 'ALP-A-01');
  assert.deepEqual(a1.statusCounts, { pass: 2, fail: 0, blocked: 0, pending: 0, notrun: 0 });
  assert.equal(a1.byUser.length, 2);
  const a2 = tests.data.tests.find((x) => x.testId === 'ALP-A-02');
  assert.equal(a2.byUser[0].hasNotes, true);
  assert.equal(a2.byUser[0].shots, 1);
  assert.equal((await t.admin.get('/api/admin/tests?status=fail')).data.total, 1);
  assert.equal((await t.admin.get('/api/admin/tests?status=notrun')).data.total, 2);
  assert.equal((await t.admin.get('/api/admin/tests?q=beta')).data.total, 2);

  const f = await t.admin.get('/api/admin/failures');
  assert.equal(f.data.failures.length, 2);
  const fail = f.data.failures.find((x) => x.status === 'fail');
  assert.equal(fail.notes, 'Fails on save');
  assert.equal(fail.shots.length, 1);
  assert.equal(fail.title, 'Second alpha test');
  assert.equal((await t.admin.get('/api/admin/failures?module=beta')).data.failures.length, 1);
  assert.equal((await t.admin.get(`/api/admin/failures?user=${B.id}`)).data.failures.length, 0);

  const act = await t.admin.get('/api/admin/activity?limit=2');
  assert.equal(act.data.activity.length, 2);
  assert.equal((await t.admin.get(`/api/admin/activity?user=${A.id}`)).data.activity.length, 3);
});

test('CSV export has a BOM and guards against formulas', async () => {
  await B.client.put('/api/my/results/BET-A-02', { status: 'fail', notes: '=HYPERLINK("http://x","y")', ticket: '+1' });
  const res = await fetch(`${t.base}/api/admin/export.csv?scope=failures`, { headers: { Cookie: t.admin.cookie } });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/csv/);
  assert.match(res.headers.get('content-disposition'), /attachment/);
  const bytes = Buffer.from(await res.arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  const text = bytes.subarray(3).toString('utf8');
  const lines = text.trim().split('\r\n');
  assert.equal(lines[0], '"Module","Area","Test id","Title","Tester","Email","Status","Updated","Ticket","Notes","Screenshots"');
  assert.equal(lines.length, 4); // header + 3 fail/blocked rows
  assert.ok(text.includes(`"'=HYPERLINK(""http://x"",""y"")"`));
  assert.ok(text.includes(`"'+1"`));
  const all = await t.admin.get('/api/admin/export.csv?scope=all');
  assert.equal(all.data.replace(/^﻿/, '').trim().split('\r\n').length, 1 + 6);
  assert.equal((await t.admin.get('/api/admin/export.csv?scope=x')).status, 400);
});

test('the last approved admin is never removed, even by concurrent requests', async () => {
  const rootId = (await t.pool.query('SELECT id FROM users WHERE email = $1', [ROOT_EMAIL])).rows[0].id;
  const C = await t.tester('Cara');
  assert.equal((await t.admin.post(`/api/admin/users/${C.id}/role`, { role: 'admin' })).status, 200);
  // Root and Cara demote each other at the same moment: exactly one may win.
  const [r1, r2] = await Promise.all([
    t.admin.post(`/api/admin/users/${C.id}/role`, { role: 'tester' }),
    C.client.post(`/api/admin/users/${rootId}/role`, { role: 'tester' }),
  ]);
  const statuses = [r1.status, r2.status].sort();
  assert.equal(statuses[0], 200);
  assert.notEqual(statuses[1], 200);
  assert.ok(['last_admin', 'forbidden'].includes((r1.status === 200 ? r2 : r1).data.error));
  const { rows } = await t.pool.query(`SELECT count(*)::int AS n FROM users WHERE role = 'admin' AND status = 'approved'`);
  assert.equal(rows[0].n, 1);
});

test('reject and enable only from the right state; unknown users 404', async () => {
  assert.equal((await t.admin.post(`/api/admin/users/${A.id}/reject`)).data.error, 'invalid_state');
  assert.equal((await t.admin.post(`/api/admin/users/${A.id}/enable`)).data.error, 'invalid_state');
  assert.equal((await t.admin.post('/api/admin/users/00000000-0000-0000-0000-000000000000/approve')).status, 404);
  assert.equal((await t.admin.post('/api/admin/users/not-a-uuid/approve')).status, 404);
});

test('deleting a user removes their results, history, shots, sessions and assignments', async () => {
  const id = A.id;
  const del = await t.admin.del(`/api/admin/users/${id}`);
  assert.equal(del.status, 204);
  for (const table of ['results', 'result_history', 'screenshots', 'sessions', 'assignments']) {
    const { rows } = await t.pool.query(`SELECT count(*)::int AS n FROM ${table} WHERE user_id = $1`, [id]);
    assert.equal(rows[0].n, 0, table);
  }
  assert.equal((await A.client.get('/api/me')).status, 401);
  const audit = await t.pool.query(`SELECT detail FROM audit WHERE action = 'delete_user' AND target_user_id = $1`, [id]);
  assert.equal(audit.rows[0].detail.email, A.email);
  assert.equal((await t.admin.del(`/api/admin/users/${id}`)).status, 404);
});
