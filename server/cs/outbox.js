// Delivery of cs_outbox rows to chat, the 5-minute catch-up pull of chat's change feed, and the
// in-process worker loop that runs both (started by server/index.js).
//
// Claiming: one UPDATE ... WHERE event_id IN (SELECT ... FOR UPDATE SKIP LOCKED) bumps attempts and
// pushes next_attempt_at out by a lease, so two senders (two instances, or two loop turns) never
// send the same row at once. Only the oldest pending row of a ticket is eligible, which keeps a
// thread's events in order. A crash mid-send leaves the row to be retried after the lease: chat
// dedupes on event_id, so a redelivery is safe. Failed rows are never cleared automatically.
import { autoClose } from './core.js';
import { linkConfig, postSigned, receiveEnvelope, LinkError } from './link.js';

// Wait after the Nth failed attempt (same schedule as chat's retry.ts), 8 attempts in all (~7.5 h).
export const BACKOFF_MS = [10_000, 60_000, 300_000, 1_200_000, 3_600_000, 7_200_000, 14_400_000];
export const MAX_ATTEMPTS = 8;
export const LEASE_SECONDS = 60;
export const retryDelayMs = (attempts) => BACKOFF_MS[Math.min(Math.max(Math.trunc(attempts), 1), BACKOFF_MS.length) - 1];

const CLAIM_SQL = `
  UPDATE cs_outbox o SET attempts = o.attempts + 1, next_attempt_at = now() + make_interval(secs => ${LEASE_SECONDS})
  WHERE o.event_id IN (
    SELECT c.event_id FROM cs_outbox c
    WHERE c.status = 'pending' AND c.next_attempt_at <= now()
      AND NOT EXISTS (SELECT 1 FROM cs_outbox e WHERE e.ticket_id = c.ticket_id AND e.status = 'pending' AND e.seq_no < c.seq_no)
    ORDER BY c.seq_no
    FOR UPDATE SKIP LOCKED
    LIMIT $1)
  RETURNING o.event_id, o.message_id, o.kind, o.payload, o.attempts, o.seq_no`;

// Sends one claimed row. Returns null on success or an error code.
async function send(cfg, row) {
  try {
    const res = await postSigned(cfg, '/api/support-link/v1/events', row.payload);
    await res.arrayBuffer().catch(() => {});
    return res.ok ? null : `http_${res.status}`;
  } catch (err) {
    return err && (err.name === 'TimeoutError' || err.name === 'AbortError') ? 'timeout' : 'network';
  }
}

// One delivery round. Returns { claimed, delivered, failed }.
export async function deliverOnce(pool, cfg, { limit = 20 } = {}) {
  const out = { claimed: 0, delivered: 0, failed: 0 };
  if (!cfg.outbound) return out;
  const { rows } = await pool.query(CLAIM_SQL, [limit]);
  rows.sort((a, b) => Number(a.seq_no) - Number(b.seq_no));
  out.claimed = rows.length;
  for (const row of rows) {
    const error = await send(cfg, row);
    if (!error) {
      await pool.query(`UPDATE cs_outbox SET status = 'delivered', delivered_at = now(), last_error = NULL WHERE event_id = $1`, [row.event_id]);
      if (row.message_id) await pool.query(`UPDATE cs_messages SET delivery = 'delivered' WHERE id = $1`, [row.message_id]);
      await pool.query('UPDATE cs_link_state SET last_out_at = now() WHERE id = 1');
      out.delivered++;
      continue;
    }
    console.warn(`link: send failed ${error} ${row.event_id}`);
    if (row.attempts >= MAX_ATTEMPTS) {
      await pool.query(`UPDATE cs_outbox SET status = 'failed', last_error = $2 WHERE event_id = $1`, [row.event_id, error]);
      if (row.message_id) await pool.query(`UPDATE cs_messages SET delivery = 'failed' WHERE id = $1`, [row.message_id]);
      out.failed++;
    } else {
      await pool.query(
        `UPDATE cs_outbox SET last_error = $2, next_attempt_at = now() + make_interval(secs => $3) WHERE event_id = $1`,
        [row.event_id, error, retryDelayMs(row.attempts) / 1000]);
    }
  }
  return out;
}

// Puts a failed row back in the queue with a fresh attempt budget (the manual "Retry").
export async function retryOutbox(db, eventId) {
  const { rows } = await db.query(
    `UPDATE cs_outbox SET status = 'pending', attempts = 0, next_attempt_at = now(), last_error = NULL
     WHERE event_id = $1 AND status = 'failed' RETURNING event_id, ticket_id, message_id, kind`, [eventId]);
  if (rows[0] && rows[0].message_id) await db.query(`UPDATE cs_messages SET delivery = 'pending' WHERE id = $1`, [rows[0].message_id]);
  return rows[0] || null;
}

// Pulls chat's change feed from the saved cursor and applies each event (receipts dedupe the ones
// already delivered). Stops at the first event that cannot be applied, keeping the cursor before it.
export async function pullChanges(pool, cfg, { maxPages = 10, content = null } = {}) {
  const out = { applied: 0, duplicates: 0, pages: 0, error: null };
  if (!cfg.outbound || !cfg.inbound) return out;
  let cursor = (await pool.query('SELECT changes_cursor FROM cs_link_state WHERE id = 1')).rows[0]?.changes_cursor ?? null;
  for (let page = 0; page < maxPages; page++) {
    let body;
    try {
      const res = await postSigned(cfg, '/api/support-link/v1/changes', { cursor }, { timeoutMs: 10000 });
      const len = Number(res.headers.get('content-length'));
      if (!res.ok || (Number.isFinite(len) && len > 4 * 1024 * 1024)) { await res.arrayBuffer().catch(() => {}); out.error = `http_${res.status}`; break; }
      body = await res.json();
    } catch {
      out.error = 'network';
      break;
    }
    const events = Array.isArray(body && body.events) ? body.events.slice(0, 500) : [];
    let stopped = false;
    for (const e of events) {
      try {
        const r = await receiveEnvelope(pool, e, { content });
        if (r.duplicate) out.duplicates++; else out.applied++;
      } catch (err) {
        if (!(err instanceof LinkError)) throw err;
        console.warn(`link: pull refused ${err.code}`);
        out.error = err.code;
        stopped = true;
        break;
      }
    }
    if (stopped) break;
    out.pages++;
    const next = typeof body.next_cursor === 'string' && body.next_cursor.length <= 200 ? body.next_cursor : cursor;
    await pool.query('UPDATE cs_link_state SET changes_cursor = $1, last_pull_at = now() WHERE id = 1', [next]);
    cursor = next;
    if (!body.has_more || !events.length) break;
  }
  return out;
}

// The loop: deliver every 2 s (draining while there is work), pull every 5 min, and hourly
// housekeeping (receipts older than 30 days, auto-close of solved tickets). Returns stop().
export function startLinkWorker(pool, env = process.env, { intervalMs = 2000, pullMs = 5 * 60 * 1000, houseMs = 60 * 60 * 1000, content = null } = {}) {
  const cfg = linkConfig(env);
  let stopped = false, running = false, lastPull = 0, lastHouse = 0, timer = null;
  const tick = async () => {
    if (stopped || running) return;
    running = true;
    try {
      for (let i = 0; i < 10; i++) {
        const r = await deliverOnce(pool, cfg);
        if (!r.delivered) break;
      }
      const now = Date.now();
      if (now - lastPull >= pullMs) { lastPull = now; await pullChanges(pool, cfg, { content }); }
      if (now - lastHouse >= houseMs) {
        lastHouse = now;
        await pool.query(`DELETE FROM cs_link_receipts WHERE received_at < now() - interval '30 days'`);
        await autoClose(pool);
      }
    } catch (err) {
      console.error(`link: worker error ${err.code || ''}`);
    } finally {
      running = false;
      if (!stopped) timer = setTimeout(tick, intervalMs);
    }
  };
  timer = setTimeout(tick, intervalMs);
  return async function stop() {
    stopped = true;
    clearTimeout(timer);
    while (running) await new Promise((ok) => setTimeout(ok, 20));
  };
}
