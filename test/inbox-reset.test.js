import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startPglite } from '../server/pglite.js';
import { createPool, migrate, MIGRATIONS } from '../server/db.js';
import { setup, PNG } from './helpers.js';

const RESET = MIGRATIONS.find((m) => m.id === 6);

test('the Inbox reset removes every Inbox result, its history and screenshots, and keeps the rest', async () => {
  const db = await startPglite();
  const pool = createPool(db.url, { max: 1 });
  try {
    await pool.query('CREATE TABLE schema_migrations (id int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    for (const m of MIGRATIONS.filter((x) => x.id < 6)) {
      await pool.query(m.sql);
      await pool.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id]);
    }
    const user = async (name) => (await pool.query(
      `INSERT INTO users (name, email, password_hash, role, status) VALUES ($1, $2, 'x', 'tester', 'approved') RETURNING id`,
      [name, `${name.toLowerCase()}@example.test`])).rows[0].id;
    const a = await user('Asha');
    const b = await user('Bala');
    const result = (u, testId, moduleId) => pool.query(
      `INSERT INTO results (user_id, test_id, module_id, status, notes, updated_at) VALUES ($1, $2, $3, 'pass', 'n', now())`, [u, testId, moduleId]);
    const history = (u, testId, moduleId) => pool.query(
      `INSERT INTO result_history (user_id, test_id, module_id, status) VALUES ($1, $2, $3, 'pass')`, [u, testId, moduleId]);
    const shot = (u, testId, ticketId = null) => pool.query(
      `INSERT INTO screenshots (user_id, test_id, name, mime, width, height, size, data, ticket_id) VALUES ($1, $2, 's.png', 'image/png', 1, 1, $3, $4, $5)`,
      [u, testId, PNG.length, PNG, ticketId]);

    await result(a, 'INB-VIEW-01', 'inbox');       // current id
    await result(a, 'INB-LIST-01', 'inbox');       // retired id
    await result(b, 'INB-VIEW-01', 'inbox');
    await result(a, 'CON-LIST-01', 'contacts');    // another module stays
    await history(a, 'INB-VIEW-01', 'inbox');
    await history(b, 'INB-LIST-01', 'inbox');
    await history(a, 'CON-LIST-01', 'contacts');
    await shot(a, 'INB-VIEW-01');
    await shot(a, 'CON-LIST-01');
    const [ticket] = (await pool.query(`INSERT INTO tickets (title, reporter_id, test_id) VALUES ('Inbox bug', $1, 'INB-VIEW-01') RETURNING id`, [a])).rows;
    await shot(a, 'INB-VIEW-01', ticket.id);         // a bug ticket's screenshot stays

    await migrate(pool);
    await migrate(pool); // runs once

    const ids = async (sql) => (await pool.query(sql)).rows.map((r) => r.test_id).sort();
    assert.deepEqual(await ids('SELECT test_id FROM results'), ['CON-LIST-01']);
    assert.deepEqual(await ids('SELECT test_id FROM result_history'), ['CON-LIST-01']);
    assert.deepEqual(await ids('SELECT test_id FROM screenshots WHERE ticket_id IS NULL'), ['CON-LIST-01']);
    assert.deepEqual(await ids('SELECT test_id FROM screenshots WHERE ticket_id IS NOT NULL'), ['INB-VIEW-01']);
    assert.equal((await pool.query('SELECT count(*)::int AS n FROM tickets')).rows[0].n, 1);
    assert.equal((await pool.query(`SELECT count(*)::int AS n FROM module_resets WHERE module_id = 'inbox'`)).rows[0].n, 1);
    const audit = (await pool.query(`SELECT detail FROM audit WHERE action = 'module_reset'`)).rows;
    assert.equal(audit.length, 1);
    assert.deepEqual(audit[0].detail, { module: 'inbox', results: 3, testers: 2, history: 2, screenshots: 1 });
    assert.ok(RESET);
  } finally {
    await pool.end();
    await db.stop();
  }
});

test('after a reset, a change made before it is ignored and a new one is saved', async () => {
  const t = await setup();
  try {
    const a = await t.tester('Ravi');
    const before = new Date(Date.now() - 60000).toISOString();
    await t.pool.query(`INSERT INTO module_resets (module_id, reset_at) VALUES ('alpha', now() - interval '30 seconds')`);

    const stale = await a.client.put('/api/my/results/ALP-A-01', { status: 'fail', notes: 'queued offline', updatedAt: before });
    assert.equal(stale.status, 200);
    assert.equal(stale.data.applied, false);
    assert.equal(stale.data.result.status, 'notrun');
    assert.equal((await t.pool.query('SELECT count(*)::int AS n FROM results')).rows[0].n, 0);

    const fresh = await a.client.put('/api/my/results/ALP-A-01', { status: 'pass' });
    assert.equal(fresh.data.applied, true);
    assert.equal(fresh.data.result.status, 'pass');

    // Other modules are not affected by the alpha reset.
    const other = await a.client.put('/api/my/results/BET-A-01', { status: 'fail', updatedAt: before });
    assert.equal(other.data.applied, true);
  } finally {
    await t.stop();
  }
});
