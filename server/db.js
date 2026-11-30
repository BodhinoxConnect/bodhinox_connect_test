// Postgres pool, idempotent migrations and a transaction helper.
import pg from 'pg';

export function createPool(connectionString, { max } = {}) {
  const pool = new pg.Pool({
    connectionString,
    max: max ?? (Number(process.env.PG_POOL_MAX) || 10),
    idleTimeoutMillis: 30000,
  });
  // An idle client error (for example the database restarting) must not crash the process.
  pool.on('error', (err) => console.error(`db: idle client error: ${err.code || ''} ${err.message}`));
  return pool;
}

export async function withTx(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Each step runs once, in order, inside its own transaction. Never edit a step that has shipped;
// add a new one instead.
const MIGRATIONS = [
  {
    id: 1,
    sql: `
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'tester' CHECK (role IN ('tester', 'admin')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'disabled')),
  must_change_password boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  last_login_at timestamptz,
  last_active_at timestamptz
);
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
CREATE TABLE IF NOT EXISTS results (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  test_id text NOT NULL,
  module_id text NOT NULL,
  status text NOT NULL CHECK (status IN ('notrun', 'pass', 'fail', 'blocked')),
  notes text NOT NULL DEFAULT '' CHECK (length(notes) <= 8000),
  ticket text NOT NULL DEFAULT '' CHECK (length(ticket) <= 300),
  updated_at timestamptz NOT NULL,
  stamp_at timestamptz,
  PRIMARY KEY (user_id, test_id)
);
CREATE INDEX IF NOT EXISTS results_module_idx ON results(module_id);
CREATE INDEX IF NOT EXISTS results_status_idx ON results(status);
CREATE INDEX IF NOT EXISTS results_test_idx ON results(test_id);
CREATE TABLE IF NOT EXISTS result_history (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  test_id text NOT NULL,
  module_id text NOT NULL,
  status text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS result_history_at_idx ON result_history(at);
CREATE INDEX IF NOT EXISTS result_history_user_idx ON result_history(user_id, at);
CREATE TABLE IF NOT EXISTS screenshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  test_id text NOT NULL,
  name text NOT NULL,
  mime text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  width int NOT NULL,
  height int NOT NULL,
  size int NOT NULL,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS screenshots_user_test_idx ON screenshots(user_id, test_id);
CREATE TABLE IF NOT EXISTS assignments (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module_id text NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  assigned_by uuid REFERENCES users(id) ON DELETE SET NULL,
  PRIMARY KEY (user_id, module_id)
);
CREATE TABLE IF NOT EXISTS audit (
  id bigserial PRIMARY KEY,
  actor_id uuid,
  action text NOT NULL,
  target_user_id uuid,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_at_idx ON audit(at);
`,
  },
];

export async function migrate(pool) {
  const client = await pool.connect();
  try {
    // One migrator at a time when several instances start together.
    await client.query('SELECT pg_advisory_lock(727001)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (id int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const { rows } = await client.query('SELECT id FROM schema_migrations');
    const done = new Set(rows.map((r) => r.id));
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue;
      await client.query('BEGIN');
      try {
        await client.query(m.sql);
        await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock(727001)').catch(() => {});
    client.release();
  }
}
