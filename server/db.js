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
  {
    // Customer support (Khaga Support tickets, CS-0001) and agent MFA. Additive only: new cs_* tables
    // and nullable or defaulted columns on users and sessions. Never touches tickets, ticket_events
    // or screenshots: internal testing tickets and customer tickets stay separate. Safe to re-run.
    id: 5,
    sql: `
ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret_enc text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_enabled_at timestamptz;
ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_recovery text[] NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_last_step bigint;
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS mfa_at timestamptz;

CREATE TABLE IF NOT EXISTS cs_agents (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'agent' CHECK (role IN ('agent', 'lead', 'admin')),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 80),
  active boolean NOT NULL DEFAULT true,
  away boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS cs_queues (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (length(name) BETWEEN 1 AND 60)
);
INSERT INTO cs_queues (name) VALUES ('General'), ('Billing'), ('Technical') ON CONFLICT (name) DO NOTHING;
CREATE TABLE IF NOT EXISTS cs_agent_queues (
  user_id uuid NOT NULL REFERENCES cs_agents(user_id) ON DELETE CASCADE,
  queue_id int NOT NULL REFERENCES cs_queues(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, queue_id)
);
CREATE TABLE IF NOT EXISTS cs_workspaces (
  account_id uuid PRIMARY KEY,
  name text,
  plan text,
  sub_status text,
  locale text,
  tz text,
  chat_created_at timestamptz,
  redacted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS cs_requesters (
  user_id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  name text,
  email text,
  role text,
  redacted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cs_requesters_account_idx ON cs_requesters(account_id);
CREATE TABLE IF NOT EXISTS cs_sla_policy (
  priority text PRIMARY KEY CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  first_response_min int NOT NULL CHECK (first_response_min BETWEEN 1 AND 100000),
  next_response_min int NOT NULL CHECK (next_response_min BETWEEN 1 AND 100000)
);
INSERT INTO cs_sla_policy (priority, first_response_min, next_response_min) VALUES
  ('urgent', 60, 120), ('high', 240, 480), ('normal', 480, 1440), ('low', 1440, 2880)
  ON CONFLICT (priority) DO NOTHING;
CREATE SEQUENCE IF NOT EXISTS cs_ticket_number_seq;
CREATE TABLE IF NOT EXISTS cs_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number int NOT NULL UNIQUE DEFAULT nextval('cs_ticket_number_seq'),
  conversation_id uuid NOT NULL,
  account_id uuid NOT NULL,
  requester_id uuid,
  subject text NOT NULL DEFAULT '' CHECK (length(subject) <= 200),
  topic text NOT NULL DEFAULT 'question' CHECK (topic IN ('question', 'broken', 'billing', 'idea')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'open', 'pending', 'on_hold', 'solved', 'closed')),
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  queue_id int REFERENCES cs_queues(id) ON DELETE SET NULL,
  assignee_id uuid REFERENCES users(id) ON DELETE SET NULL,
  assigned_at timestamptz,
  tags text[] NOT NULL DEFAULT '{}',
  duplicate_of uuid REFERENCES cs_tickets(id) ON DELETE SET NULL,
  follow_up_of uuid REFERENCES cs_tickets(id) ON DELETE SET NULL,
  context jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(context) = 'object'),
  first_response_due_at timestamptz,
  first_response_at timestamptz,
  next_response_due_at timestamptz,
  last_customer_at timestamptz,
  last_agent_at timestamptz,
  solved_at timestamptz,
  solved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  closed_at timestamptz,
  csat text CHECK (csat IN ('good', 'bad')),
  csat_comment text CHECK (length(csat_comment) <= 500),
  csat_at timestamptz,
  version int NOT NULL DEFAULT 1,
  redacted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- A conversation may get follow-up tickets after one closes, but at most one ticket that is not closed.
CREATE INDEX IF NOT EXISTS cs_tickets_conversation_idx ON cs_tickets(conversation_id, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS cs_tickets_conversation_live_idx ON cs_tickets(conversation_id) WHERE status <> 'closed';
CREATE INDEX IF NOT EXISTS cs_tickets_status_idx ON cs_tickets(status, updated_at);
CREATE INDEX IF NOT EXISTS cs_tickets_assignee_idx ON cs_tickets(assignee_id, status);
CREATE INDEX IF NOT EXISTS cs_tickets_queue_idx ON cs_tickets(queue_id, status);
CREATE INDEX IF NOT EXISTS cs_tickets_account_idx ON cs_tickets(account_id);
CREATE INDEX IF NOT EXISTS cs_tickets_requester_idx ON cs_tickets(requester_id);
CREATE INDEX IF NOT EXISTS cs_tickets_tags_idx ON cs_tickets USING gin(tags);
CREATE TABLE IF NOT EXISTS cs_messages (
  id uuid PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES cs_tickets(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('customer', 'khaga', 'public', 'internal', 'system')),
  requester_id uuid,
  agent_id uuid REFERENCES users(id) ON DELETE SET NULL,
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 4000),
  annotations jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(annotations) = 'array'),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  received_at timestamptz NOT NULL DEFAULT now(),
  delivery text CHECK (delivery IN ('pending', 'delivered', 'failed')),
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('simple'::regconfig, body)) STORED
);
CREATE INDEX IF NOT EXISTS cs_messages_ticket_idx ON cs_messages(ticket_id, occurred_at);
CREATE INDEX IF NOT EXISTS cs_messages_tsv_idx ON cs_messages USING gin(tsv);
CREATE TABLE IF NOT EXISTS cs_attachments (
  id uuid PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES cs_tickets(id) ON DELETE CASCADE,
  message_id uuid REFERENCES cs_messages(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'file' CHECK (kind IN ('file', 'screenshot')),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 255),
  mime text NOT NULL CHECK (length(mime) BETWEEN 1 AND 100),
  size bigint NOT NULL CHECK (size >= 0),
  width int,
  height int,
  scan_state text NOT NULL DEFAULT 'not_scanned' CHECK (scan_state IN ('not_scanned', 'clean', 'infected'))
);
CREATE INDEX IF NOT EXISTS cs_attachments_ticket_idx ON cs_attachments(ticket_id);
CREATE TABLE IF NOT EXISTS cs_macros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 4000),
  actions jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(actions) = 'object'),
  shared boolean NOT NULL DEFAULT true,
  owner_id uuid REFERENCES users(id) ON DELETE SET NULL,
  uses int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Audit of every view and action. detail never holds message text (a reassign reason is staff-only).
CREATE TABLE IF NOT EXISTS cs_events (
  id bigserial PRIMARY KEY,
  ticket_id uuid REFERENCES cs_tickets(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('created', 'view', 'reply', 'note', 'status', 'priority', 'queue', 'tags',
    'assign', 'reassign', 'duplicate', 'follow_up', 'customer_message', 'csat', 'redacted', 'retry', 'agent')),
  from_value text,
  to_value text,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cs_events_ticket_idx ON cs_events(ticket_id, at);
CREATE INDEX IF NOT EXISTS cs_events_at_idx ON cs_events(at);
CREATE TABLE IF NOT EXISTS cs_link_receipts (
  event_id uuid PRIMARY KEY,
  kind text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cs_link_receipts_at_idx ON cs_link_receipts(received_at);
CREATE TABLE IF NOT EXISTS cs_outbox (
  event_id uuid PRIMARY KEY,
  seq_no bigserial UNIQUE,
  ticket_id uuid REFERENCES cs_tickets(id) ON DELETE SET NULL,
  account_id uuid,
  message_id uuid,
  kind text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'failed', 'cancelled')),
  attempts int NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz
);
CREATE INDEX IF NOT EXISTS cs_outbox_due_idx ON cs_outbox(status, next_attempt_at);
CREATE INDEX IF NOT EXISTS cs_outbox_ticket_idx ON cs_outbox(ticket_id, seq_no);
CREATE TABLE IF NOT EXISTS cs_link_state (
  id int PRIMARY KEY CHECK (id = 1),
  changes_cursor text,
  last_in_at timestamptz,
  last_out_at timestamptz,
  last_pull_at timestamptz
);
INSERT INTO cs_link_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
-- Per-conversation link sequence numbers, one per direction (gap detection).
CREATE TABLE IF NOT EXISTS cs_link_seq (
  conversation_id uuid PRIMARY KEY,
  in_seq bigint NOT NULL DEFAULT 0,
  out_seq bigint NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS cs_seen (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope text NOT NULL CHECK (scope IN ('unassigned', 'mine')),
  seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, scope)
);
`,
  },
  {
    // A fresh start for the Inbox module (December 2026 guide rewrite): every tester's Inbox results,
    // their status history and their result screenshots are removed, for current and retired INB-
    // ids alike. Bug tickets and their screenshots stay. module_resets records the time, and
    // PUT /api/my/results ignores any change made before it, so an old change still queued in a
    // browser cannot bring a result back. The counts go to the audit log. Runs once.
    id: 6,
    sql: `
CREATE TABLE IF NOT EXISTS module_resets (
  module_id text PRIMARY KEY,
  reset_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO audit (action, detail) VALUES ('module_reset', jsonb_build_object(
  'module', 'inbox',
  'results', (SELECT count(*) FROM results WHERE module_id = 'inbox' OR test_id LIKE 'INB-%'),
  'testers', (SELECT count(DISTINCT user_id) FROM results WHERE module_id = 'inbox' OR test_id LIKE 'INB-%'),
  'history', (SELECT count(*) FROM result_history WHERE module_id = 'inbox' OR test_id LIKE 'INB-%'),
  'screenshots', (SELECT count(*) FROM screenshots WHERE ticket_id IS NULL AND test_id LIKE 'INB-%')));
DELETE FROM screenshots WHERE ticket_id IS NULL AND test_id LIKE 'INB-%';
DELETE FROM result_history WHERE module_id = 'inbox' OR test_id LIKE 'INB-%';
DELETE FROM results WHERE module_id = 'inbox' OR test_id LIKE 'INB-%';
INSERT INTO module_resets (module_id, reset_at) VALUES ('inbox', now())
  ON CONFLICT (module_id) DO UPDATE SET reset_at = EXCLUDED.reset_at;
`,
  },
  {
    // Customer tickets carry the Quality Hub test case their bug note was filed under (support-link/v1
    // annotation test_case, set once from the first known id). Additive; redaction keeps it, as it is
    // guide content, not customer content.
    id: 7,
    sql: `
ALTER TABLE cs_tickets ADD COLUMN IF NOT EXISTS test_id text CHECK (test_id IS NULL OR length(test_id) <= 40);
CREATE INDEX IF NOT EXISTS cs_tickets_test_idx ON cs_tickets(test_id) WHERE test_id IS NOT NULL;
`,
  },
  {
    // One team and the retest loop. Retest columns on customer tickets (status and the link's status
    // values do not change), 'retest' as a timeline kind and a seen scope, the device a session's
    // two-step check was made on, and a support row (agent, no queues) for every approved Quality Hub
    // user who has none yet. Existing rows are never changed. Additive; safe to re-run.
    id: 8,
    sql: `
ALTER TABLE cs_tickets ADD COLUMN IF NOT EXISTS retest_state text CHECK (retest_state IN ('assigned', 'failed', 'passed'));
ALTER TABLE cs_tickets ADD COLUMN IF NOT EXISTS retest_assignee_id uuid REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE cs_tickets ADD COLUMN IF NOT EXISTS retest_assigned_by uuid REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE cs_tickets ADD COLUMN IF NOT EXISTS retest_assigned_at timestamptz;
ALTER TABLE cs_tickets ADD COLUMN IF NOT EXISTS retest_done_at timestamptz;
ALTER TABLE cs_tickets ADD COLUMN IF NOT EXISTS retest_note text CHECK (length(retest_note) <= 2000);
ALTER TABLE cs_tickets ADD COLUMN IF NOT EXISTS retest_result_note text CHECK (length(retest_result_note) <= 2000);
CREATE INDEX IF NOT EXISTS cs_tickets_retest_idx ON cs_tickets(retest_assignee_id) WHERE retest_state = 'assigned';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS mfa_device text;
DO $$
DECLARE c record;
BEGIN
  -- The kind and scope checks from step 5 are unnamed; drop whichever check names the column.
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    WHERE con.conrelid = 'cs_events'::regclass AND con.contype = 'c' AND pg_get_constraintdef(con.oid) LIKE '%kind%'
  LOOP
    EXECUTE format('ALTER TABLE cs_events DROP CONSTRAINT %I', c.conname);
  END LOOP;
  FOR c IN
    SELECT con.conname FROM pg_constraint con
    WHERE con.conrelid = 'cs_seen'::regclass AND con.contype = 'c' AND pg_get_constraintdef(con.oid) LIKE '%scope%'
  LOOP
    EXECUTE format('ALTER TABLE cs_seen DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE cs_events ADD CONSTRAINT cs_events_kind_check CHECK (kind IN ('created', 'view', 'reply', 'note', 'status', 'priority',
  'queue', 'tags', 'assign', 'reassign', 'duplicate', 'follow_up', 'customer_message', 'csat', 'redacted', 'retry', 'agent', 'retest'));
ALTER TABLE cs_seen ADD CONSTRAINT cs_seen_scope_check CHECK (scope IN ('unassigned', 'mine', 'retest'));
INSERT INTO cs_agents (user_id, role, display_name)
  SELECT id, 'agent', left(btrim(name), 80) FROM users WHERE status = 'approved' AND length(btrim(name)) > 0
  ON CONFLICT (user_id) DO NOTHING;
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
