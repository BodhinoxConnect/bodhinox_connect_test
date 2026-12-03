// Pending results, shared notes and screenshots, admin note edits and unique module counts.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, PNG } from './helpers.js';

let t, A, B;
before(async () => {
  t = await setup();
  A = await t.tester('Asha');
  B = await t.tester('Bilal');
});
after(() => t.stop());

const shot = () => ({ name: 's.png', mime: 'image/png', width: 1, height: 1, dataBase64: PNG.toString('base64') });

test('pending is accepted and does not count as run, done or coverage', async () => {
  const r = await A.client.put('/api/my/results/ALP-A-01', { status: 'pending', notes: 'Is this the right screen?' });
  assert.equal(r.status, 200);
  assert.equal(r.data.result.status, 'pending');
  assert.equal(r.data.result.stamp.status, 'pending');
  assert.match((await A.client.put('/api/my/results/ALP-A-01', { status: 'maybe' })).data.message, /pending/);

  const o = (await t.admin.get('/api/admin/overview')).data;
  assert.equal(o.totals.pending, 1);
  assert.equal(o.coverage.testsRunByAnyone, 0);
  assert.equal(o.totals.notrun, 5);
  const ua = o.byUser.find((u) => u.id === A.id);
  assert.equal(ua.pending, 1);
  assert.equal(ua.done, 0);
  const alpha = o.byModule.find((m) => m.moduleId === 'alpha');
  assert.equal(alpha.pending, 1);
  assert.equal(alpha.testers, 0);
  assert.equal(alpha.unique.pending, 1);
  assert.equal(alpha.unique.completed, 0);

  assert.equal((await t.admin.get('/api/admin/tests?status=pending')).data.total, 1);
  assert.equal((await t.admin.get('/api/admin/tests?status=notrun')).data.total, 4);
  const a1 = (await t.admin.get('/api/admin/tests?module=alpha')).data.tests.find((x) => x.testId === 'ALP-A-01');
  assert.equal(a1.statusCounts.pending, 1);
  assert.equal((await t.admin.get(`/api/admin/users/${A.id}/results`)).data.results['ALP-A-01'].status, 'pending');
  assert.equal((await t.admin.get('/api/admin/activity?status=pending')).data.activity.length, 1);
});

test('unique module counts use the team status precedence and add up to the test count', async () => {
  await A.client.put('/api/my/results/ALP-A-02', { status: 'pass', notes: 'fine for me' });
  await B.client.put('/api/my/results/ALP-A-02', { status: 'fail', notes: 'Save button broken' });
  await B.client.put('/api/my/results/ALP-A-03', { status: 'pass' });
  await B.client.put('/api/my/results/ALP-A-01', { status: 'pass' }); // pending beats pass
  await B.client.put('/api/my/results/BET-A-01', { status: 'blocked', notes: '   ' });

  const o = (await t.admin.get('/api/admin/overview')).data;
  const alpha = o.byModule.find((m) => m.moduleId === 'alpha');
  assert.deepEqual(alpha.unique, { passed: 1, failed: 1, blocked: 0, pending: 1, notrun: 0, completed: 2 });
  const beta = o.byModule.find((m) => m.moduleId === 'beta');
  assert.deepEqual(beta.unique, { passed: 0, failed: 0, blocked: 1, pending: 0, notrun: 1, completed: 1 });
  for (const m of o.byModule) {
    const u = m.unique;
    assert.equal(u.passed + u.failed + u.blocked + u.pending + u.notrun, m.tests, m.moduleId);
  }
  assert.deepEqual(o.unique, { passed: 1, failed: 1, blocked: 1, pending: 1, notrun: 1, completed: 3, testsTotal: 5 });
  assert.equal(o.coverage.testsRunByAnyone, 4);
  assert.equal(alpha.testers, 2);
});

test('team view shares fail, blocked and pending notes with every tester, newest first', async () => {
  const team = await B.client.get('/api/tests/ALP-A-01/team');
  assert.equal(team.status, 200);
  assert.deepEqual(team.data.map((r) => [r.name, r.status, r.mine]), [['Bilal', 'pass', true], ['Asha', 'pending', false]]);
  const asha = team.data[1];
  assert.equal(asha.notes, 'Is this the right screen?');
  assert.equal(asha.userId, A.id);
  assert.equal(asha.noteEditedAt, null);
  assert.equal(asha.noteEditedBy, null);
  assert.deepEqual(asha.shots, []);
  assert.ok(asha.at);

  // A pass note stays private.
  const a2 = (await B.client.get('/api/tests/ALP-A-02/team')).data;
  assert.equal(a2.find((r) => r.name === 'Asha').notes, '');
  assert.equal(a2.find((r) => r.name === 'Bilal').notes, 'Save button broken');
  assert.equal((await t.client().get('/api/tests/ALP-A-01/team')).status, 401);
});

test('notes summary counts shared, non-empty notes per test', async () => {
  const r = await A.client.get('/api/tests/notes-summary');
  assert.equal(r.status, 200);
  // ALP-A-01: Asha's pending note. ALP-A-02: Bilal's fail note (Asha's pass note is private).
  // BET-A-01: Bilal's blocked result has only spaces.
  assert.deepEqual(r.data, { counts: { 'ALP-A-01': 1, 'ALP-A-02': 1 } });
  assert.equal((await t.client().get('/api/tests/notes-summary')).status, 401);
});

test('screenshots of shared results are visible to other testers; others stay 404', async () => {
  const pendingShot = (await A.client.post('/api/my/results/ALP-A-01/shots', shot())).data.shot;
  const passShot = (await A.client.post('/api/my/results/ALP-A-02/shots', shot())).data.shot;
  assert.equal((await B.client.get(`/api/shots/${pendingShot.id}`)).status, 200);
  assert.equal((await B.client.get(`/api/shots/${passShot.id}`)).status, 404);
  const team = (await B.client.get('/api/tests/ALP-A-01/team')).data;
  assert.deepEqual(team.find((r) => r.name === 'Asha').shots, [pendingShot]);
  assert.deepEqual((await B.client.get('/api/tests/ALP-A-02/team')).data.find((r) => r.name === 'Asha').shots, []);

  // Once the result is passed, the screenshot is private again.
  await A.client.put('/api/my/results/ALP-A-01', { status: 'pass', notes: 'Is this the right screen?' });
  assert.equal((await B.client.get(`/api/shots/${pendingShot.id}`)).status, 404);
  assert.equal((await A.client.get(`/api/shots/${pendingShot.id}`)).status, 200);
  await A.client.put('/api/my/results/ALP-A-01', { status: 'pending', notes: 'Is this the right screen?' });
});

test('admins edit and delete a tester note without touching the result; testers cannot', async () => {
  const path = `/api/admin/results/${B.id}/ALP-A-02/note`;
  const before = (await t.pool.query('SELECT status, updated_at, stamp_at FROM results WHERE user_id = $1 AND test_id = $2', [B.id, 'ALP-A-02'])).rows[0];

  assert.equal((await B.client.patch(path, { notes: 'mine now' })).status, 403);
  assert.equal((await A.client.del(path)).status, 403);
  const noHeader = await t.admin.patch(path, { notes: 'x' }, { csrf: false });
  assert.equal(noHeader.status, 403);
  assert.equal(noHeader.data.error, 'forbidden_origin');
  assert.equal((await t.admin.patch(path, {})).status, 400);
  assert.equal((await t.admin.patch(path, { notes: 'x'.repeat(8001) })).status, 400);
  assert.equal((await t.admin.patch('/api/admin/results/00000000-0000-0000-0000-000000000000/ALP-A-02/note', { notes: 'x' })).status, 404);
  assert.equal((await t.admin.patch('/api/admin/results/not-a-uuid/ALP-A-02/note', { notes: 'x' })).status, 404);
  assert.equal((await t.admin.patch(`/api/admin/results/${B.id}/NOPE-X-01/note`, { notes: 'x' })).status, 404);
  assert.equal((await t.admin.patch(`/api/admin/results/${B.id}/BET-A-02/note`, { notes: 'x' })).status, 404); // no row

  const adminName = (await t.admin.get('/api/me')).data.user.name;
  const edit = await t.admin.patch(path, { notes: 'Save button broken (steps tidied)' });
  assert.equal(edit.status, 200);
  assert.equal(edit.data.userId, B.id);
  assert.equal(edit.data.status, 'fail');
  assert.equal(edit.data.notes, 'Save button broken (steps tidied)');
  assert.equal(edit.data.noteEditedBy, adminName);
  assert.ok(edit.data.noteEditedAt);
  assert.equal(edit.data.mine, false);

  const after = (await t.pool.query('SELECT status, updated_at, stamp_at FROM results WHERE user_id = $1 AND test_id = $2', [B.id, 'ALP-A-02'])).rows[0];
  assert.deepEqual(after, before);
  const seen = (await A.client.get('/api/tests/ALP-A-02/team')).data.find((r) => r.name === 'Bilal');
  assert.equal(seen.notes, 'Save button broken (steps tidied)');
  assert.equal(seen.noteEditedBy, adminName);
  const f = (await t.admin.get('/api/admin/failures?status=fail')).data.failures.find((x) => x.userId === B.id);
  assert.equal(f.noteEditedBy, adminName);
  assert.ok(f.noteEditedAt);

  const del = await t.admin.del(path);
  assert.equal(del.status, 200);
  assert.equal(del.data.notes, '');
  assert.equal(del.data.status, 'fail');
  const audit = (await t.pool.query(`SELECT action, target_user_id, detail FROM audit WHERE action IN ('note_edit', 'note_delete') ORDER BY id`)).rows;
  assert.deepEqual(audit, [
    { action: 'note_edit', target_user_id: B.id, detail: { testId: 'ALP-A-02' } },
    { action: 'note_delete', target_user_id: B.id, detail: { testId: 'ALP-A-02' } },
  ]);

  // The owner writing their note again clears the edited mark.
  await B.client.put('/api/my/results/ALP-A-02', { status: 'fail', notes: 'Rewritten by me' });
  const row = (await A.client.get('/api/tests/ALP-A-02/team')).data.find((r) => r.name === 'Bilal');
  assert.equal(row.notes, 'Rewritten by me');
  assert.equal(row.noteEditedAt, null);
  assert.equal(row.noteEditedBy, null);
});

test('failures list and CSV include pending; status filter', async () => {
  const all = (await t.admin.get('/api/admin/failures')).data.failures;
  assert.deepEqual(all.map((x) => x.status).sort(), ['blocked', 'fail', 'pending']);
  assert.deepEqual((await t.admin.get('/api/admin/failures?status=pending')).data.failures.map((x) => x.testId), ['ALP-A-01']);
  assert.equal((await t.admin.get('/api/admin/failures?status=all')).data.failures.length, 3);
  assert.equal((await t.admin.get('/api/admin/failures?status=pass')).status, 400);
  const csv = await t.admin.get('/api/admin/export.csv?scope=failures');
  assert.equal(csv.data.replace(/^﻿/, '').trim().split('\r\n').length, 1 + 3);
  assert.ok(csv.data.includes('"pending"'));
});
