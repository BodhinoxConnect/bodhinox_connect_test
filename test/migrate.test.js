import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startPglite } from '../server/pglite.js';
import { createPool, migrate, MIGRATIONS } from '../server/db.js';
import { setup, PNG } from './helpers.js';

test('the ticket migration runs on a live database and keeps existing data', async () => {
  const db = await startPglite();
  const pool = createPool(db.url, { max: 1 });
  try {
    // A database as it was before tickets: only the first step applied, with real rows in it.
    await pool.query('CREATE TABLE schema_migrations (id int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    await pool.query(MIGRATIONS[0].sql);
    await pool.query('INSERT INTO schema_migrations (id) VALUES (1)');
    const [{ id }] = (await pool.query(
      `INSERT INTO users (name, email, password_hash, role, status) VALUES ('Old', 'old@example.test', 'x', 'tester', 'approved') RETURNING id`)).rows;
    await pool.query(`INSERT INTO results (user_id, test_id, module_id, status, notes, updated_at) VALUES ($1, 'ALP-A-01', 'alpha', 'fail', 'kept', now())`, [id]);
    await pool.query(`INSERT INTO result_history (user_id, test_id, module_id, status) VALUES ($1, 'ALP-A-01', 'alpha', 'fail')`, [id]);
    await pool.query(`INSERT INTO screenshots (user_id, test_id, name, mime, width, height, size, data) VALUES ($1, 'ALP-A-01', 's.png', 'image/png', 1, 1, $2, $3)`, [id, PNG.length, PNG]);

    await migrate(pool);
    await migrate(pool);
    // The step itself is safe to run again even without the bookkeeping row.
    await pool.query(MIGRATIONS[1].sql);

    assert.deepEqual((await pool.query('SELECT id FROM schema_migrations ORDER BY id')).rows.map((r) => r.id), [1, 2]);
    assert.equal((await pool.query('SELECT count(*)::int AS n FROM users')).rows[0].n, 1);
    const r = (await pool.query('SELECT status, notes FROM results WHERE user_id = $1', [id])).rows[0];
    assert.deepEqual(r, { status: 'fail', notes: 'kept' });
    assert.equal((await pool.query('SELECT count(*)::int AS n FROM result_history')).rows[0].n, 1);
    const s = (await pool.query('SELECT ticket_id, data FROM screenshots')).rows[0];
    assert.equal(s.ticket_id, null);
    assert.ok(Buffer.compare(s.data, PNG) === 0);

    const [t1] = (await pool.query(`INSERT INTO tickets (title, reporter_id) VALUES ('first', $1) RETURNING number`, [id])).rows;
    const [t2] = (await pool.query(`INSERT INTO tickets (title) VALUES ('second') RETURNING number`)).rows;
    assert.equal(t1.number, 1);
    assert.equal(t2.number, 2);
    await assert.rejects(pool.query(`INSERT INTO tickets (title, severity) VALUES ('bad', 'urgent')`));
    await assert.rejects(pool.query(`INSERT INTO tickets (title) VALUES ('')`));
  } finally {
    await pool.end();
    await db.stop();
  }
});

test('ticket writes are limited to 60 a minute per user', async () => {
  const t = await setup();
  try {
    const a = await t.tester('Spammer');
    const b = await t.tester('Calm');
    const tk = (await a.client.post('/api/tickets', { title: 'Noisy' })).data.ticket;
    for (let i = 1; i < 60; i++) assert.equal((await a.client.post(`/api/tickets/${tk.number}/comments`, { note: `n${i}` })).status, 200, `write ${i}`);
    const limited = await a.client.post(`/api/tickets/${tk.number}/comments`, { note: 'one more' });
    assert.equal(limited.status, 429);
    assert.equal(limited.data.error, 'rate_limited');
    assert.ok(limited.data.retryAfter >= 1);
    // Reads still work, and other users are not affected.
    assert.equal((await a.client.get(`/api/tickets/${tk.number}`)).status, 200);
    assert.equal((await b.client.post('/api/tickets', { title: 'Mine' })).status, 201);
  } finally {
    await t.stop();
  }
});
