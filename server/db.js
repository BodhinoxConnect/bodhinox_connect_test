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
  {
    // Bug tickets. Additive only: a new sequence, new tables and one new nullable column.
    id: 2,
    sql: `
CREATE SEQUENCE IF NOT EXISTS ticket_number_seq;
CREATE TABLE IF NOT EXISTS tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number int NOT NULL UNIQUE DEFAULT nextval('ticket_number_seq'),
  test_id text,
  module_id text,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 8000),
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'retest', 'reopened', 'closed')),
  close_reason text CHECK (close_reason IN ('fixed', 'wont_fix', 'duplicate', 'not_a_bug')),
  reporter_id uuid REFERENCES users(id) ON DELETE SET NULL,
  assignee_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  closed_by uuid REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS tickets_status_idx ON tickets(status);
CREATE INDEX IF NOT EXISTS tickets_module_idx ON tickets(module_id);
CREATE INDEX IF NOT EXISTS tickets_reporter_idx ON tickets(reporter_id);
CREATE INDEX IF NOT EXISTS tickets_assignee_idx ON tickets(assignee_id);
CREATE INDEX IF NOT EXISTS tickets_test_idx ON tickets(test_id);
CREATE TABLE IF NOT EXISTS ticket_events (
  id bigserial PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('created', 'status', 'comment', 'assign', 'edit', 'screenshot')),
  from_status text,
  to_status text,
  note text CHECK (length(note) <= 4000),
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ticket_events_ticket_idx ON ticket_events(ticket_id, at);
ALTER TABLE screenshots ADD COLUMN IF NOT EXISTS ticket_id uuid REFERENCES tickets(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS screenshots_ticket_idx ON screenshots(ticket_id);
`,
  },
  {
    // Feature requests and structured bug reports. Every existing ticket becomes a bug with its
    // number unchanged. Numbers are unique per kind: the new (kind, number) index is created before
    // the old unique constraint on number is dropped, all in this step's transaction. Safe to re-run.
    id: 3,
    sql: `
CREATE SEQUENCE IF NOT EXISTS feature_number_seq;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'bug';
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS area_id text;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS priority text;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS details jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_kind_check;
ALTER TABLE tickets ADD CONSTRAINT tickets_kind_check CHECK (kind IN ('bug', 'feature'));
ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_priority_check;
ALTER TABLE tickets ADD CONSTRAINT tickets_priority_check CHECK (priority IN ('must', 'should', 'nice'));
ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_details_check;
ALTER TABLE tickets ADD CONSTRAINT tickets_details_check CHECK (jsonb_typeof(details) = 'object');
CREATE UNIQUE INDEX IF NOT EXISTS tickets_kind_number_idx ON tickets(kind, number);
DO $$
DECLARE c record;
BEGIN
  -- The old single-column unique constraint on number (Postgres names it tickets_number_key).
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attname = 'number'
    WHERE con.conrelid = 'tickets'::regclass AND con.contype = 'u' AND con.conkey = ARRAY[a.attnum]
  LOOP
    EXECUTE format('ALTER TABLE tickets DROP CONSTRAINT %I', c.conname);
  END LOOP;
  -- The old close-reason check allowed bug reasons only; the kind-aware one is added below.
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    WHERE con.conrelid = 'tickets'::regclass AND con.contype = 'c' AND con.conname <> 'tickets_close_reason_kind_check'
      AND pg_get_constraintdef(con.oid) LIKE '%close_reason%'
  LOOP
    EXECUTE format('ALTER TABLE tickets DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_close_reason_kind_check;
ALTER TABLE tickets ADD CONSTRAINT tickets_close_reason_kind_check CHECK (
  close_reason IS NULL
  OR (kind = 'bug' AND close_reason IN ('fixed', 'wont_fix', 'duplicate', 'not_a_bug'))
  OR (kind = 'feature' AND close_reason IN ('done', 'wont_do', 'duplicate', 'already_exists')));
CREATE INDEX IF NOT EXISTS tickets_kind_status_idx ON tickets(kind, status);
`,
  },
  {
    // A fifth result status, pending, and who last changed a tester's note when it was an admin.
    // The status check from step 1 is unnamed (Postgres calls it results_status_check); every check
    // on results that mentions status is dropped so the step works whatever its name. Safe to re-run.
    id: 4,
    sql: `
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    WHERE con.conrelid = 'results'::regclass AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) LIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE results DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE results DROP CONSTRAINT IF EXISTS results_status_check;
ALTER TABLE results ADD CONSTRAINT results_status_check CHECK (status IN ('notrun', 'pass', 'fail', 'blocked', 'pending'));
ALTER TABLE results ADD COLUMN IF NOT EXISTS note_edited_at timestamptz;
ALTER TABLE results ADD COLUMN IF NOT EXISTS note_edited_by uuid REFERENCES users(id) ON DELETE SET NULL;
`,
  },
];
export { MIGRATIONS };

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
