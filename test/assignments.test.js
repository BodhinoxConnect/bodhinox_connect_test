import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, PNG } from './helpers.js';
import { RateLimiter } from '../server/security.js';

let t;
let L, F; // L: tester assigned to alpha only; F: tester with no assignments
before(async () => {
  t = await setup({ ticketLimiter: new RateLimiter({ max: 100000, windowMs: 60000 }) });
  L = await t.tester('Locked Lee');
  F = await t.tester('Free Fay');
});
after(() => t.stop());

const shot = () => ({ name: 's.png', mime: 'image/png', width: 1, height: 1, dataBase64: PNG.toString('base64') });
const MESSAGE = "This module isn't assigned to you. Ask an admin to assign it.";
function refused(r) {
  assert.equal(r.status, 403, JSON.stringify(r.data));
  assert.equal(r.data.error, 'not_assigned');
  assert.equal(r.data.message, MESSAGE);
}

test('a tester with assignments writes only in assigned modules', async () => {
  // Before any assignment the tester may test everything.
  const betaShot = await L.client.post('/api/my/results/BET-A-01/shots', shot());
  assert.equal(betaShot.status, 201);
  assert.equal((await L.client.put('/api/my/results/BET-A-01', { status: 'fail', notes: 'before lock' })).status, 200);

  assert.equal((await t.admin.put(`/api/admin/users/${L.id}/assignments`, { modules: ['alpha'] })).status, 200);
  const me = await L.client.get('/api/me');
  assert.deepEqual(me.data.assignments, ['alpha']);
  assert.deepEqual((await L.client.get('/api/my/results')).data.assignments, ['alpha']);

  // Assigned module: allowed.
  assert.equal((await L.client.put('/api/my/results/ALP-A-01', { status: 'pass' })).status, 200);
  const alphaShot = await L.client.post('/api/my/results/ALP-A-01/shots', shot());
  assert.equal(alphaShot.status, 201);

  // Other module: refused, nothing changed.
  refused(await L.client.put('/api/my/results/BET-A-01', { status: 'pass' }));
  refused(await L.client.put('/api/my/results/BET-A-02', { status: 'blocked' }));
  refused(await L.client.post('/api/my/results/BET-A-01/shots', shot()));
  refused(await L.client.del(`/api/my/shots/${betaShot.data.shot.id}`));
  const mine = (await L.client.get('/api/my/results')).data.results;
  assert.equal(mine['BET-A-01'].status, 'fail');
  assert.equal(mine['BET-A-01'].shots.length, 1);
  assert.equal(mine['BET-A-02'], undefined);
  assert.equal((await L.client.del(`/api/my/shots/${alphaShot.data.shot.id}`)).status, 204);

  // Unknown tests and other people's shots still answer as before (400 / 404), not 403.
  assert.equal((await L.client.put('/api/my/results/NOPE-X-01', { status: 'pass' })).status, 400);
  assert.equal((await F.client.del(`/api/my/shots/${betaShot.data.shot.id}`)).status, 404);

  // Reading is never restricted.
  assert.equal((await L.client.get('/api/tests/BET-A-01/team')).status, 200);
  assert.equal((await L.client.get('/api/tests/BET-A-01/tickets')).status, 200);

  // Clearing the assignments unlocks everything again.
  await t.admin.put(`/api/admin/users/${L.id}/assignments`, { modules: [] });
  assert.equal((await L.client.put('/api/my/results/BET-A-01', { status: 'pass' })).status, 200);
  await t.admin.put(`/api/admin/users/${L.id}/assignments`, { modules: ['alpha'] });
});

test('a tester without assignments writes anywhere', async () => {
  assert.deepEqual((await F.client.get('/api/me')).data.assignments, []);
  for (const id of ['ALP-A-02', 'BET-A-02']) {
    assert.equal((await F.client.put(`/api/my/results/${id}`, { status: 'pass' })).status, 200);
    const s = await F.client.post(`/api/my/results/${id}/shots`, shot());
    assert.equal(s.status, 201);
    assert.equal((await F.client.del(`/api/my/shots/${s.data.shot.id}`)).status, 204);
  }
  assert.equal((await F.client.post('/api/tickets', { testId: 'BET-A-01', title: 'Free ticket' })).status, 201);
});

test('admins are never restricted, even with assignments', async () => {
  const adminId = (await t.admin.get('/api/me')).data.user.id;
  assert.equal((await t.admin.put(`/api/admin/users/${adminId}/assignments`, { modules: ['alpha'] })).status, 200);
  assert.deepEqual((await t.admin.get('/api/me')).data.assignments, ['alpha']);
  assert.equal((await t.admin.put('/api/my/results/BET-A-01', { status: 'pass' })).status, 200);
  const s = await t.admin.post('/api/my/results/BET-A-01/shots', shot());
  assert.equal(s.status, 201);
  assert.equal((await t.admin.del(`/api/my/shots/${s.data.shot.id}`)).status, 204);
  assert.equal((await t.admin.post('/api/tickets', { testId: 'BET-A-01', title: 'Admin ticket' })).status, 201);
});

test('tickets: test tickets only in assigned modules; general tickets always', async () => {
  refused(await L.client.post('/api/tickets', { testId: 'BET-A-01', title: 'Not mine' }));
  assert.equal((await t.pool.query(`SELECT count(*)::int AS n FROM tickets WHERE title = 'Not mine'`)).rows[0].n, 0);
  assert.equal((await L.client.post('/api/tickets', { testId: 'ALP-A-01', title: 'Mine' })).status, 201);
  const general = await L.client.post('/api/tickets', { title: 'General one' });
  assert.equal(general.status, 201);
  assert.equal(general.data.ticket.testId, null);
});

test('retest and comments are not restricted; a retest pass still passes the result', async () => {
  const created = await F.client.post('/api/tickets', { testId: 'BET-A-02', title: 'Beta bug' });
  assert.equal(created.status, 201);
  const n = created.data.ticket.number;
  const sent = await t.admin.post(`/api/admin/tickets/${n}/send-retest`, { assigneeId: L.id });
  assert.equal(sent.status, 200);
  assert.equal((await L.client.post(`/api/tickets/${n}/comments`, { note: 'Looking now' })).status, 200);
  const r = await L.client.post(`/api/tickets/${n}/retest`, { outcome: 'pass' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.ticket.status, 'closed');
  assert.equal((await L.client.get('/api/my/results')).data.results['BET-A-02'].status, 'pass');
  // The lock still applies to normal writes afterwards.
  refused(await L.client.put('/api/my/results/BET-A-02', { status: 'fail' }));
});
