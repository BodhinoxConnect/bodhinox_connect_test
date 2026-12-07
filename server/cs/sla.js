// SLA timers in calendar time (R1). A ticket is measured while it is new or open: first response until
// an agent's first public reply, then next response after each customer message. Pending and on hold
// pause the clock (the ticket waits on the customer or on us by choice).

export const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

// The due time that counts now, or NULL when the clock is paused or met.
export const SLA_DUE_SQL = (t = 't') => `(CASE WHEN ${t}.status IN ('new', 'open')
  THEN CASE WHEN ${t}.first_response_at IS NULL THEN ${t}.first_response_due_at ELSE ${t}.next_response_due_at END END)`;
export const BREACHING_SQL = (t = 't') => `(${SLA_DUE_SQL(t)} < now())`;

// Sets the first-response due time from the ticket's creation and priority.
export async function startClock(db, ticketId) {
  await db.query(
    `UPDATE cs_tickets t SET first_response_due_at = t.created_at + make_interval(mins => p.first_response_min)
     FROM cs_sla_policy p WHERE p.priority = t.priority AND t.id = $1`, [ticketId]);
}

// A customer message after the first response starts the next-response clock (if it is not running).
export async function customerMessaged(db, ticketId, at) {
  await db.query(
    `UPDATE cs_tickets t SET next_response_due_at = $2::timestamptz + make_interval(mins => p.next_response_min)
     FROM cs_sla_policy p WHERE p.priority = t.priority AND t.id = $1
       AND t.first_response_at IS NOT NULL AND t.next_response_due_at IS NULL`, [ticketId, at]);
}

// A public reply meets the running clock.
export async function agentReplied(db, ticketId) {
  await db.query(
    `UPDATE cs_tickets SET first_response_at = coalesce(first_response_at, now()), next_response_due_at = NULL, last_agent_at = now()
     WHERE id = $1`, [ticketId]);
}

// A priority change moves the due times to the new policy, keeping their start points.
export async function priorityChanged(db, ticketId) {
  await db.query(
    `UPDATE cs_tickets t SET
       first_response_due_at = t.created_at + make_interval(mins => p.first_response_min),
       next_response_due_at = CASE WHEN t.next_response_due_at IS NULL THEN NULL
                                   ELSE coalesce(t.last_customer_at, now()) + make_interval(mins => p.next_response_min) END
     FROM cs_sla_policy p WHERE p.priority = t.priority AND t.id = $1`, [ticketId]);
}
