// Customer-ticket building blocks shared by the agent API (routes.js) and the link (link.js):
// keys, the audit timeline, the transactional outbox and ticket status changes.
import { randomUUID } from 'node:crypto';

export const CS_STATUSES = ['new', 'open', 'pending', 'on_hold', 'solved', 'closed'];
export const OPEN_STATUSES = ['new', 'open', 'pending', 'on_hold'];
export const TOPICS = ['question', 'broken', 'billing', 'idea'];
export const QUEUE_BY_TOPIC = { question: 'General', broken: 'Technical', billing: 'Billing', idea: 'General' };
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const AUTO_CLOSE_DAYS = 4;

export const ticketKey = (n) => `CS-${String(n).padStart(4, '0')}`;
// "CS-0042", "cs-42" or "42".
export function parseKey(param) {
  const m = /^(?:CS-)?(\d{1,9})$/i.exec(String(param));
  return m ? Number(m[1]) : null;
}
export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';

// One timeline row. detail must never hold message text: lengths, ids and codes only.
export async function addEvent(db, ticketId, actorId, kind, { from = null, to = null, detail = {} } = {}) {
  await db.query(
    'INSERT INTO cs_events (ticket_id, actor_id, kind, from_value, to_value, detail) VALUES ($1, $2, $3, $4, $5, $6)',
    [ticketId, actorId, kind, from, to, JSON.stringify(detail)]);
}

// Who did it, as chat sees it: an opaque ref, the first name shown to the customer and, for chat's
// audit only, the email.
export const staffRef = (agent, { email = true } = {}) => ({
  agent_ref: agent.user_id,
  display_name: firstName(agent.display_name),
  ...(email ? { email: agent.email ?? null } : {}),
});

// Writes an outbound link event in the caller's transaction, so it commits with the change it
// describes. `ticket` is a cs_tickets row (or null for ping). Returns the envelope.
export async function enqueue(db, kind, ticket, data, { messageId = null } = {}) {
  const eventId = randomUUID();
  let seq = null;
  if (ticket) {
    const { rows } = await db.query(
      `INSERT INTO cs_link_seq (conversation_id, out_seq) VALUES ($1, 1)
       ON CONFLICT (conversation_id) DO UPDATE SET out_seq = cs_link_seq.out_seq + 1 RETURNING out_seq`, [ticket.conversation_id]);
    seq = Number(rows[0].out_seq);
  }
  const envelope = {
    event_id: eventId,
    kind,
    occurred_at: new Date().toISOString(),
    account_id: ticket ? ticket.account_id : null,
    conversation_id: ticket ? ticket.conversation_id : null,
    seq,
    data: ticket ? { ticket_key: ticketKey(ticket.number), ...data } : data,
  };
  await db.query(
    `INSERT INTO cs_outbox (event_id, ticket_id, account_id, message_id, kind, payload) VALUES ($1, $2, $3, $4, $5, $6)`,
    [eventId, ticket ? ticket.id : null, envelope.account_id, messageId, kind, JSON.stringify(envelope)]);
  return envelope;
}

// Moves a ticket to `to` and records it: timeline row, version bump and the customer-facing events
// (ticket.status, plus csat.requested when solved). `actor` is a cs_agents row joined with users
// (or null for the customer or the system). Returns the updated row.
export async function setStatus(db, t, actor, to, { notify = true, detail = {} } = {}) {
  if (t.status === to) return t;
  const { rows } = await db.query(
    `UPDATE cs_tickets SET status = $2, version = version + 1, updated_at = now(),
       solved_at = CASE WHEN $2 = 'solved' THEN now() WHEN $2 = 'closed' THEN solved_at ELSE NULL END,
       solved_by = CASE WHEN $2 = 'solved' THEN $3::uuid WHEN $2 = 'closed' THEN solved_by ELSE NULL END,
       closed_at = CASE WHEN $2 = 'closed' THEN now() ELSE NULL END
     WHERE id = $1 RETURNING *`, [t.id, to, actor ? actor.user_id : null]);
  await addEvent(db, t.id, actor ? actor.user_id : null, 'status', { from: t.status, to, detail });
  let row = rows[0];
  // Solving without a retest (by an agent, or the customer marking it resolved) clears an open retest.
  if (to === 'solved' && (row.retest_state === 'assigned' || row.retest_state === 'failed')) {
    const cleared = await db.query(
      'UPDATE cs_tickets SET retest_state = NULL, retest_assignee_id = NULL WHERE id = $1 RETURNING *', [t.id]);
    await addEvent(db, t.id, actor ? actor.user_id : null, 'retest', { from: row.retest_state, to: 'cancelled' });
    row = cleared.rows[0];
  }
  if (notify) {
    await enqueue(db, 'ticket.status', row, { status: to, ...(actor ? staffRef(actor) : { agent_ref: null }) });
    if (to === 'solved') await enqueue(db, 'csat.requested', row, {});
  }
  return row;
}

// Solved tickets close on their own after AUTO_CLOSE_DAYS. Returns how many closed.
export async function autoClose(pool) {
  const client = await pool.connect();
  let n = 0;
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT * FROM cs_tickets WHERE status = 'solved' AND solved_at < now() - make_interval(days => $1)
       ORDER BY solved_at LIMIT 200 FOR UPDATE SKIP LOCKED`, [AUTO_CLOSE_DAYS]);
    for (const t of rows) { await setStatus(client, t, null, 'closed', { detail: { auto: true } }); n++; }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
  return n;
}
