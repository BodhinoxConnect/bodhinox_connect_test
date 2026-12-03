import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, PNG } from './helpers.js';

let t;
before(async () => { t = await setup(); });
after(() => t.stop());

test('tester writes own result; newer wins; history on status change', async () => {
  const a = await t.tester('Ravi');
  const t1 = new Date(Date.now() - 60000).toISOString();
  const r1 = await a.client.put('/api/my/results/ALP-A-01', { status: 'fail', notes: 'Broken button', ticket: 'BX-1', updatedAt: t1 });
  assert.equal(r1.status, 200);
  assert.equal(r1.data.applied, true);
  assert.equal(r1.data.result.status, 'fail');
  assert.equal(r1.data.result.notes, 'Broken button');
  assert.deepEqual(r1.data.result.stamp, { status: 'fail', at: t1, tester: 'Ravi' });

  // Older write is ignored and the stored row is returned.
  const old = new Date(Date.now() - 120000).toISOString();
  const r2 = await a.client.put('/api/my/results/ALP-A-01', { status: 'pass', notes: 'stale', updatedAt: old });
  assert.equal(r2.data.applied, false);
  assert.equal(r2.data.result.status, 'fail');
  assert.equal(r2.data.result.notes, 'Broken button');

  // Same status, new notes: no history row; stamp kept.
  const t2 = new Date(Date.now() - 30000).toISOString();
  const r3 = await a.client.put('/api/my/results/ALP-A-01', { status: 'fail', notes: 'Broken button, again', ticket: 'BX-1', updatedAt: t2 });
  assert.equal(r3.data.applied, true);
  assert.equal(r3.data.result.stamp.at, t1);

  const r4 = await a.client.put('/api/my/results/ALP-A-01', { status: 'pass', notes: '', ticket: '' });
  assert.equal(r4.data.result.status, 'pass');
  const hist = await t.pool.query('SELECT status FROM result_history WHERE user_id = $1 ORDER BY id', [a.id]);
  assert.deepEqual(hist.rows.map((r) => r.status), ['fail', 'pass']);

  // A future client clock is clamped to now, so it cannot lock the row.
  const future = new Date(Date.now() + 86400000).toISOString();
  const r5 = await a.client.put('/api/my/results/ALP-A-02', { status: 'blocked', updatedAt: future });
  assert.ok(new Date(r5.data.result.updatedAt) <= new Date());

  const mine = await a.client.get('/api/my/results');
  assert.equal(mine.data.results['ALP-A-01'].status, 'pass');
  assert.equal(mine.data.results['ALP-A-02'].status, 'blocked');
  assert.deepEqual(mine.data.assignments, []);
});

test('testers only see their own results; team view shares fail notes but not pass notes', async () => {
  const a = await t.tester('Mina');
  const b = await t.tester('Joel');
  await a.client.put('/api/my/results/BET-A-01', { status: 'fail', notes: 'shared fail note' });
  await a.client.put('/api/my/results/BET-A-02', { status: 'pass', notes: 'private pass note' });
  const bm = await b.client.get('/api/my/results');
  assert.equal(bm.data.results['BET-A-01'], undefined);
  const team = await b.client.get('/api/tests/BET-A-01/team');
  assert.equal(team.status, 200);
  const row = team.data.find((x) => x.name === 'Mina');
  assert.equal(row.status, 'fail');
  assert.equal(row.notes, 'shared fail note');
  assert.equal(row.mine, false);
  const pass = await b.client.get('/api/tests/BET-A-02/team');
  assert.ok(pass.data.some((x) => x.name === 'Mina' && x.status === 'pass' && x.notes === ''));
  assert.ok(!JSON.stringify(pass.data).includes('private pass note'));
  // The caller's own row is included and marked.
  const own = await a.client.get('/api/tests/BET-A-01/team');
  assert.ok(own.data.some((x) => x.name === 'Mina' && x.mine === true));
});

test('invalid result writes are refused', async () => {
  const a = await t.tester();
  const unknown = await a.client.put('/api/my/results/NOPE-X-01', { status: 'pass' });
  assert.equal(unknown.status, 400);
  assert.equal(unknown.data.error, 'unknown_test');
  assert.equal((await a.client.put('/api/my/results/ALP-A-01', { status: 'maybe' })).status, 400);
  assert.equal((await a.client.put('/api/my/results/ALP-A-01', { status: 'pass', notes: 'x'.repeat(8001) })).status, 400);
  assert.equal((await a.client.put('/api/my/results/ALP-A-01', { status: 'pass', ticket: 'x'.repeat(301) })).status, 400);
  assert.equal((await a.client.put('/api/my/results/ALP-A-01', { status: 'pass', updatedAt: 'yesterday' })).status, 400);
  assert.equal((await t.client().put('/api/my/results/ALP-A-01', { status: 'pass' })).status, 401);
  const big = await a.client.put('/api/my/results/ALP-A-01', { status: 'pass', notes: 'x'.repeat(3 * 1024 * 1024) });
  assert.equal(big.status, 413);
});

test('screenshots: type and size limits, count limit, owner or admin only', async () => {
  const a = await t.tester('Shooter');
  const b = await t.tester('Other');
  const shot = (over = {}) => ({ name: 'screen.png', mime: 'image/png', width: 10, height: 10, dataBase64: PNG.toString('base64'), ...over });

  const ok = await a.client.post('/api/my/results/ALP-A-03/shots', shot());
  assert.equal(ok.status, 201);
  const id = ok.data.shot.id;
  assert.equal(ok.data.shot.size, PNG.length);

  assert.equal((await a.client.post('/api/my/results/ALP-A-03/shots', shot({ mime: 'image/gif' }))).status, 415);
  assert.equal((await a.client.post('/api/my/results/ALP-A-03/shots', shot({ mime: 'image/jpeg' }))).status, 415); // bytes are PNG
  assert.equal((await a.client.post('/api/my/results/ALP-A-03/shots', shot({ dataBase64: 'not base64!' }))).status, 400);
  assert.equal((await a.client.post('/api/my/results/NOPE-X-01/shots', shot())).data.error, 'unknown_test');
  const tooBig = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]);
  const big = await a.client.post('/api/my/results/ALP-A-03/shots', shot({ dataBase64: tooBig.toString('base64') }));
  assert.equal(big.status, 413);
  assert.equal(big.data.error, 'too_large');

  for (let i = 1; i < 12; i++) assert.equal((await a.client.post('/api/my/results/ALP-A-03/shots', shot())).status, 201);
  const thirteenth = await a.client.post('/api/my/results/ALP-A-03/shots', shot());
  assert.equal(thirteenth.status, 409);
  assert.equal(thirteenth.data.error, 'too_many');

  const mine = await a.client.get('/api/my/results');
  assert.equal(mine.data.results['ALP-A-03'].shots.length, 12);
  assert.equal(mine.data.results['ALP-A-03'].status, 'notrun');

  const own = await a.client.get(`/api/shots/${id}`);
  assert.equal(own.status, 200);
  assert.equal(own.headers.get('content-type'), 'image/png');
  assert.equal(own.headers.get('cache-control'), 'private, max-age=3600');
  assert.ok(Buffer.compare(own.data, PNG) === 0);
  assert.equal((await t.admin.get(`/api/shots/${id}`)).status, 200);
  assert.equal((await b.client.get(`/api/shots/${id}`)).status, 404);
  assert.equal((await t.client().get(`/api/shots/${id}`)).status, 401);

  assert.equal((await b.client.del(`/api/my/shots/${id}`)).status, 404);
  assert.equal((await a.client.del(`/api/my/shots/${id}`)).status, 204);
  assert.equal((await a.client.get(`/api/shots/${id}`)).status, 404);
});
