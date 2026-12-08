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

    assert.deepEqual((await pool.query('SELECT id FROM schema_migrations ORDER BY id')).rows.map((r) => r.id), [1, 2, 3, 4, 5, 6, 7, 8]);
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

test('the feedback migration keeps every existing ticket as a bug with its number, and is safe to re-run', async () => {
  const db = await startPglite();
  const pool = createPool(db.url, { max: 1 });
  try {
    // A live database before feedback: steps 1 and 2, with bug tickets in several states.
    await pool.query('CREATE TABLE schema_migrations (id int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    await pool.query(MIGRATIONS[0].sql);
    await pool.query(MIGRATIONS[1].sql);
    await pool.query('INSERT INTO schema_migrations (id) VALUES (1), (2)');
    const [{ id: uid }] = (await pool.query(
      `INSERT INTO users (name, email, password_hash, role, status) VALUES ('Old', 'old@example.test', 'x', 'tester', 'approved') RETURNING id`)).rows;
    for (let i = 1; i <= 5; i++) await pool.query(`INSERT INTO tickets (title, test_id, module_id, description, reporter_id) VALUES ($1, 'ALP-A-01', 'alpha', 'old text', $2)`, [`Old ${i}`, uid]);
    await pool.query(`DELETE FROM tickets WHERE number = 2`); // a gap must stay a gap
    await pool.query(`UPDATE tickets SET status = 'closed', close_reason = 'wont_fix', closed_at = now() WHERE number = 3`);
    const [{ id: tid }] = (await pool.query('SELECT id FROM tickets WHERE number = 4')).rows;
    await pool.query(`INSERT INTO ticket_events (ticket_id, actor_id, kind, note) VALUES ($1, $2, 'comment', 'kept comment')`, [tid, uid]);
    await pool.query(`INSERT INTO screenshots (user_id, test_id, ticket_id, name, mime, width, height, size, data) VALUES ($1, 'ALP-A-01', $2, 's.png', 'image/png', 1, 1, $3, $4)`, [uid, tid, PNG.length, PNG]);
    const before = (await pool.query('SELECT id, number, title, description, status, close_reason, created_at FROM tickets ORDER BY number')).rows;

    await migrate(pool);
    await migrate(pool);
    await pool.query(MIGRATIONS[2].sql); // the step itself is idempotent
    await pool.query(MIGRATIONS[2].sql);

    assert.deepEqual((await pool.query('SELECT id FROM schema_migrations ORDER BY id')).rows.map((r) => r.id), [1, 2, 3, 4, 5, 6, 7, 8]);
    const after = (await pool.query('SELECT id, number, title, description, status, close_reason, created_at, kind, area_id, priority, details FROM tickets ORDER BY number')).rows;
    assert.deepEqual(after.map(({ kind, area_id, priority, details, ...rest }) => rest), before);
    assert.ok(after.every((r) => r.kind === 'bug' && r.area_id === null && r.priority === null && JSON.stringify(r.details) === '{}'));
    assert.deepEqual(after.map((r) => r.number), [1, 3, 4, 5]);
    assert.equal((await pool.query(`SELECT count(*)::int AS n FROM ticket_events WHERE note = 'kept comment'`)).rows[0].n, 1);
    assert.equal((await pool.query('SELECT count(*)::int AS n FROM screenshots WHERE ticket_id = $1', [tid])).rows[0].n, 1);

    // The old unique constraint is gone; (kind, number) is unique instead.
    const cons = (await pool.query(`SELECT conname FROM pg_constraint WHERE conrelid = 'tickets'::regclass AND contype = 'u'`)).rows;
    assert.deepEqual(cons, []);
    await pool.query(`INSERT INTO tickets (number, kind, title) VALUES (1, 'feature', 'feature one')`);
    await assert.rejects(pool.query(`INSERT INTO tickets (number, kind, title) VALUES (1, 'bug', 'dup bug')`));
    await assert.rejects(pool.query(`INSERT INTO tickets (number, kind, title) VALUES (1, 'feature', 'dup feature')`));
    // Bug numbering continues where it was.
    assert.equal((await pool.query(`INSERT INTO tickets (title) VALUES ('next bug') RETURNING number`)).rows[0].number, 6);
    // Constraints: kind, priority, details shape and kind-specific close reasons. PGlite's socket can
    // drop the connection after some check violations, so each one is followed by a throwaway ping.
    const violates = async (sql) => {
      await assert.rejects(pool.query(sql), (e) => e.code === '23514', sql);
      await pool.query('SELECT 1').catch(() => {});
    };
    await violates(`INSERT INTO tickets (kind, title) VALUES ('idea', 'x')`);
    await violates(`INSERT INTO tickets (title, priority) VALUES ('x', 'urgent')`);
    await violates(`INSERT INTO tickets (title, details) VALUES ('x', '[]')`);
    await violates(`INSERT INTO tickets (kind, title, close_reason) VALUES ('bug', 'x', 'done')`);
    await violates(`INSERT INTO tickets (number, kind, title, close_reason) VALUES (90, 'feature', 'x', 'not_a_bug')`);
    await violates(`UPDATE tickets SET close_reason = 'done' WHERE number = 3 AND kind = 'bug'`);
    await pool.query(`INSERT INTO tickets (number, kind, title, close_reason) VALUES (91, 'feature', 'x', 'already_exists')`);
    await pool.query(`UPDATE tickets SET close_reason = 'duplicate' WHERE number = 3 AND kind = 'bug'`);
  } finally {
    await pool.end();
    await db.stop();
  }
});

test('the pending-status migration keeps results, allows pending and is safe to re-run', async () => {
  const db = await startPglite();
  const pool = createPool(db.url, { max: 1 });
  try {
    // A live database with steps 1 to 3 and results in every old status.
    await pool.query('CREATE TABLE schema_migrations (id int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    for (const m of MIGRATIONS.slice(0, 3)) await pool.query(m.sql);
    await pool.query('INSERT INTO schema_migrations (id) VALUES (1), (2), (3)');
    const [{ id }] = (await pool.query(
      `INSERT INTO users (name, email, password_hash, role, status) VALUES ('Old', 'old@example.test', 'x', 'tester', 'approved') RETURNING id`)).rows;
    const old = ['notrun', 'pass', 'fail', 'blocked'];
    for (const [i, s] of old.entries()) {
      await pool.query(`INSERT INTO results (user_id, test_id, module_id, status, notes, updated_at) VALUES ($1, $2, 'alpha', $3, $4, now())`, [id, `ALP-A-0${i + 1}`, s, `note ${s}`]);
    }
    const violates = async (sql, params) => {
      await assert.rejects(pool.query(sql, params), (e) => e.code === '23514', sql);
      await pool.query('SELECT 1').catch(() => {});
    };
    await violates(`UPDATE results SET status = 'pending' WHERE user_id = $1 AND test_id = 'ALP-A-01'`, [id]);

    await migrate(pool);
    await migrate(pool);
    await pool.query(MIGRATIONS[3].sql); // the step itself is idempotent
    await pool.query(MIGRATIONS[3].sql);

    assert.deepEqual((await pool.query('SELECT id FROM schema_migrations ORDER BY id')).rows.map((r) => r.id), [1, 2, 3, 4, 5, 6, 7, 8]);
    const rows = (await pool.query('SELECT status, notes, note_edited_at, note_edited_by FROM results ORDER BY test_id')).rows;
    assert.deepEqual(rows, old.map((s) => ({ status: s, notes: `note ${s}`, note_edited_at: null, note_edited_by: null })));
    await pool.query(`UPDATE results SET status = 'pending' WHERE user_id = $1 AND test_id = 'ALP-A-01'`, [id]);
    await violates(`UPDATE results SET status = 'maybe' WHERE user_id = $1 AND test_id = 'ALP-A-02'`, [id]);
    const checks = (await pool.query(`SELECT conname FROM pg_constraint WHERE conrelid = 'results'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%status%'`)).rows;
    assert.deepEqual(checks.map((c) => c.conname), ['results_status_check']);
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

test('migration 7 adds cs_tickets.test_id to a live database, keeps tickets and is safe to re-run', async () => {
  const db = await startPglite();
  const pool = createPool(db.url, { max: 1 });
  try {
    await pool.query('CREATE TABLE schema_migrations (id int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    for (const m of MIGRATIONS.filter((x) => x.id < 7)) {
      await pool.query(m.sql);
      await pool.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id]);
    }
    await pool.query(`INSERT INTO cs_tickets (conversation_id, account_id, subject) VALUES (gen_random_uuid(), gen_random_uuid(), 'kept')`);
    await migrate(pool);
    await migrate(pool);
    const step = MIGRATIONS.find((m) => m.id === 7);
    await pool.query(step.sql); // the step itself is idempotent
    assert.deepEqual((await pool.query('SELECT subject, test_id FROM cs_tickets')).rows, [{ subject: 'kept', test_id: null }]);
    await pool.query(`UPDATE cs_tickets SET test_id = 'CON-PPL-01'`);
    await assert.rejects(pool.query(`UPDATE cs_tickets SET test_id = $1`, ['X'.repeat(41)]), (e) => e.code === '23514');
    await pool.query('SELECT 1').catch(() => {}); // the test socket drops the connection after an error
    const idx = (await pool.query(`SELECT indexname FROM pg_indexes WHERE tablename = 'cs_tickets' AND indexname = 'cs_tickets_test_idx'`)).rows;
    assert.equal(idx.length, 1);
  } finally {
    await pool.end();
    await db.stop();
  }
});
