// support-link/v1: the signed server-to-server link with Bodhinox Chat (docs/support-link-v1.md).
// Inbound: POST /link/v1/events, outside /api/ (no cookie, no Origin check); the HMAC is its only
// authentication. Applying an event is one local transaction with no outside side effect, so it runs
// inline and the 200 is sent after commit. Logs carry an error code and the event id only.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { withTx } from '../db.js';
import { HttpError, sendJson } from '../http.js';
import { addEvent, enqueue, firstName, OPEN_STATUSES, parseKey, QUEUE_BY_TOPIC, setStatus, ticketKey, TOPICS, UUID_RE } from './core.js';
import { BREACHING_SQL, customerMessaged, startClock } from './sla.js';
import { cleanAnnotation, MAX_ANNOTATIONS_BYTES } from './annotations.js';
import { RateLimiter } from '../security.js';
import { TEST_CASE_ID, testCaseLookup } from '../content.js';

export const SIGNATURE_HEADER = 'X-Khaga-Link-Signature';
export const TOLERANCE_SECONDS = 300;
export const MAX_BODY = 256 * 1024;
export const IN_KINDS = ['ticket.created', 'message.created', 'conversation.resolved', 'conversation.reopened',
  'csat.submitted', 'workspace.deleted', 'member.deleted', 'ping'];
export const OUT_KINDS = ['ticket.queued', 'ticket.assigned', 'staff.message.created', 'ticket.status', 'csat.requested',
  'ticket.viewed', 'ping'];
const MIN_SECRET = 32;

// ---------- signing ----------
// A key id is a fingerprint of the secret, so both sides derive the same id with no extra setting.
export const kidOf = (secret) => `k${createHash('sha256').update(`support-link/v1:kid:${secret}`).digest('hex').slice(0, 12)}`;
const mac = (secret, t, rawBody) => createHmac('sha256', secret).update(`${t}.${rawBody}`).digest('hex');

export function signatureHeader(rawBody, secret, t) {
  return `t=${t},kid=${kidOf(secret)},v1=${mac(secret, t, rawBody)}`;
}

// keys: Map kid -> secret. Returns { ok: true, kid } or { ok: false, code }.
export function verifySignature(header, rawBody, keys, nowSeconds, tolerance = TOLERANCE_SECONDS) {
  if (typeof header !== 'string' || header.length > 300) return { ok: false, code: 'bad_signature' };
  const parts = {};
  for (const kv of header.split(',')) {
    const i = kv.indexOf('=');
    if (i > 0) parts[kv.slice(0, i).trim()] = kv.slice(i + 1).trim();
  }
  const secret = parts.kid ? keys.get(parts.kid) : undefined;
  if (!secret) return { ok: false, code: 'bad_signature' };
  if (!/^\d{1,12}$/.test(parts.t || '')) return { ok: false, code: 'bad_signature' };
  if (Math.abs(nowSeconds - Number(parts.t)) > tolerance) return { ok: false, code: 'stale' };
  const given = String(parts.v1 || '').toLowerCase();
  const expected = mac(secret, parts.t, rawBody);
  if (given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return { ok: false, code: 'bad_signature' };
  }
  return { ok: true, kid: parts.kid };
}

// ---------- configuration (server environment only) ----------
export function linkConfig(env = {}) {
  const off = String(env.LINK_ENABLED ?? '').trim().toLowerCase() === 'false';
  const good = (s) => typeof s === 'string' && s.length >= MIN_SECRET;
  const keysIn = new Map();
  for (const s of [env.LINK_SECRET_IN, env.LINK_SECRET_IN_NEXT]) if (good(s)) keysIn.set(kidOf(s), s);
  const secretOut = good(env.LINK_SECRET_OUT) ? env.LINK_SECRET_OUT : null;
  let chatUrl = null;
  try { if (env.CHAT_LINK_URL) chatUrl = new URL(env.CHAT_LINK_URL).origin; } catch { chatUrl = null; }
  return {
    inbound: !off && keysIn.size > 0,
    outbound: !off && Boolean(secretOut && chatUrl),
    keysIn, secretOut, chatUrl,
  };
}

// A signed POST to chat. Returns the fetch Response; throws on network errors and timeouts.
export async function postSigned(cfg, path, body, { timeoutMs = 5000 } = {}) {
  const raw = JSON.stringify(body);
  return fetch(cfg.chatUrl + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', [SIGNATURE_HEADER]: signatureHeader(raw, cfg.secretOut, Math.floor(Date.now() / 1000)) },
    body: raw,
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs),
  });
}

// ---------- validation ----------
export class LinkError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
const invalid = () => new LinkError(422, 'invalid');
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
function str(v, max, { optional = true } = {}) {
  if (v === undefined || v === null) { if (optional) return null; throw invalid(); }
  if (typeof v !== 'string' || v.length > max) throw invalid();
  return v;
}
function uuid(v, { optional = false } = {}) {
  if ((v === undefined || v === null) && optional) return null;
  if (typeof v !== 'string' || !UUID_RE.test(v)) throw invalid();
  return v.toLowerCase();
}
function when(v, { optional = true } = {}) {
  if ((v === undefined || v === null) && optional) return null;
  const d = typeof v === 'string' && v.length <= 40 ? new Date(v) : new Date(NaN);
  if (Number.isNaN(d.getTime())) throw invalid();
  return d.toISOString();
}
function int(v, min, max, { optional = true } = {}) {
  if ((v === undefined || v === null) && optional) return null;
  if (!Number.isInteger(v) || v < min || v > max) throw invalid();
  return v;
}
// Page path only: the query and hash never cross (they may hold customer data).
const pathOnly = (p) => (p === null ? null : p.split(/[?#]/)[0]);

export function parseEnvelope(value) {
  if (!isObj(value) || !isObj(value.data)) throw invalid();
  if (!IN_KINDS.includes(value.kind)) throw invalid();
  return {
    event_id: uuid(value.event_id),
    kind: value.kind,
    occurred_at: when(value.occurred_at, { optional: false }),
    account_id: uuid(value.account_id, { optional: true }),
    conversation_id: uuid(value.conversation_id, { optional: true }),
    seq: int(value.seq, 0, Number.MAX_SAFE_INTEGER),
    data: value.data,
  };
}

function parseAttachment(a, messageId) {
  if (!isObj(a)) throw invalid();
  return {
    id: uuid(a.id), message_id: messageId,
    kind: a.kind === 'screenshot' ? 'screenshot' : 'file',
    name: str(a.name, 255, { optional: false }) || 'file',
    mime: str(a.mime, 100, { optional: false }),
    size: int(a.size, 0, 100 * 1024 * 1024, { optional: false }),
    width: int(a.width, 0, 100000), height: int(a.height, 0, 100000),
  };
}
function parseMessage(m, kinds = ['customer', 'khaga']) {
  if (!isObj(m)) throw invalid();
  const id = uuid(m.id);
  if (!kinds.includes(m.kind ?? 'customer')) throw invalid();
  const given = m.annotations ?? [];
  if (!Array.isArray(given) || given.length > 20 || !given.every(isObj)) throw invalid();
  const annotations = given.map(cleanAnnotation);
  if (Buffer.byteLength(JSON.stringify(annotations)) > MAX_ANNOTATIONS_BYTES) throw invalid();
  const attachments = m.attachments ?? [];
  if (!Array.isArray(attachments) || attachments.length > 5) throw invalid();
  return {
    id, kind: m.kind ?? 'customer', body: str(m.body, 4000) ?? '', annotations,
    occurred_at: when(m.occurred_at, { optional: false }),
    attachments: attachments.map((a) => parseAttachment(a, id)),
  };
}

// ---------- applying events ----------
// The ticket's test case: the first Quality Hub test id on a note (stamped by chat's server and kept
// by cleanAnnotation) that exists in this app's content. Set once; a later note never replaces it.
async function linkTestCase(db, ticket, messages, content) {
  if (!content || ticket.test_id) return;
  for (const m of messages) {
    for (const a of m.annotations) {
      const id = a.test_case && a.test_case.id;
      if (id && content.tests.has(id)) {
        await db.query('UPDATE cs_tickets SET test_id = $2 WHERE id = $1 AND test_id IS NULL', [ticket.id, id]);
        return;
      }
    }
  }
}

const latestTicket = async (db, conversationId) =>
  (await db.query('SELECT * FROM cs_tickets WHERE conversation_id = $1 ORDER BY created_at DESC, number DESC LIMIT 1 FOR UPDATE',
    [conversationId])).rows[0];

async function insertMessage(db, ticketId, requesterId, m) {
  const { rowCount } = await db.query(
    `INSERT INTO cs_messages (id, ticket_id, kind, requester_id, body, annotations, occurred_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
    [m.id, ticketId, m.kind, m.kind === 'customer' ? requesterId : null, m.body, JSON.stringify(m.annotations), m.occurred_at]);
  if (!rowCount) return false;
  for (const a of m.attachments) {
    await db.query(
      `INSERT INTO cs_attachments (id, ticket_id, message_id, kind, name, mime, size, width, height)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (id) DO NOTHING`,
      [a.id, ticketId, a.message_id, a.kind, a.name, a.mime, a.size, a.width, a.height]);
  }
  return true;
}

// A new ticket for a conversation (the first, or a follow-up after the last one closed). Queues
// ticket.queued so chat learns the key.
async function openTicket(db, env, { requesterId, subject, topic, context, previous = null }) {
  const queueName = QUEUE_BY_TOPIC[topic] || 'General';
  const { rows } = await db.query(
    `INSERT INTO cs_tickets (conversation_id, account_id, requester_id, subject, topic, queue_id, tags, context, follow_up_of)
     VALUES ($1, $2, $3, $4, $5, (SELECT id FROM cs_queues WHERE name = $6), $7, $8, $9) RETURNING *`,
    [env.conversation_id, env.account_id, requesterId, subject, topic, queueName, [topic], JSON.stringify(context), previous ? previous.id : null]);
  const t = rows[0];
  await startClock(db, t.id);
  await addEvent(db, t.id, null, previous ? 'follow_up' : 'created', { to: 'new', detail: { topic, ...(previous ? { follow_up_of: previous.number } : {}) } });
  if (previous) await addEvent(db, previous.id, null, 'follow_up', { detail: { follow_up: t.number } });
  await enqueue(db, 'ticket.queued', t, { queue: queueName, ...(previous ? { follow_up_of: ticketKey(previous.number) } : {}) });
  return t;
}

async function ticketCreated(db, env, { content } = {}) {
  const d = env.data;
  if (!env.account_id || !env.conversation_id || !isObj(d.requester) || !isObj(d.ticket)) throw invalid();
  const r = d.requester, w = isObj(d.workspace) ? d.workspace : {}, c = isObj(d.context) ? d.context : {};
  const requesterId = uuid(r.user_id);
  const topic = d.ticket.topic ?? 'question';
  if (!TOPICS.includes(topic)) throw invalid();
  const subject = (str(d.ticket.subject, 200) ?? '').trim();
  const context = {
    path: pathOnly(str(c.path, 500)), browser: str(c.browser, 80), os: str(c.os, 80), viewport: str(c.viewport, 20),
    build: str(c.build, 60), at: when(c.at),
  };
  const messages = d.messages ?? [];
  if (!Array.isArray(messages) || messages.length > 200) throw invalid();
  const parsed = messages.map((m) => parseMessage(m));
  const ws = { name: str(w.name, 200), plan: str(w.plan, 60), sub: str(w.sub_status, 60), locale: str(w.locale, 20), tz: str(w.tz, 64), created: when(w.created_at) };
  const rq = { name: str(r.name, 200), email: str(r.email, 254), role: str(r.role, 40) };

  await db.query(
    `INSERT INTO cs_workspaces (account_id, name, plan, sub_status, locale, tz, chat_created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (account_id) DO UPDATE SET name = EXCLUDED.name, plan = EXCLUDED.plan, sub_status = EXCLUDED.sub_status,
       locale = EXCLUDED.locale, tz = EXCLUDED.tz, chat_created_at = EXCLUDED.chat_created_at, updated_at = now()
     WHERE cs_workspaces.redacted_at IS NULL`,
    [env.account_id, ws.name, ws.plan, ws.sub, ws.locale, ws.tz, ws.created]);
  await db.query(
    `INSERT INTO cs_requesters (user_id, account_id, name, email, role) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET account_id = EXCLUDED.account_id, name = EXCLUDED.name, email = EXCLUDED.email,
       role = EXCLUDED.role, updated_at = now() WHERE cs_requesters.redacted_at IS NULL`,
    [requesterId, env.account_id, rq.name, rq.email, rq.role]);

  let t = await latestTicket(db, env.conversation_id);
  if (t && t.account_id !== env.account_id) throw new LinkError(409, 'unknown_conversation');
  // A repeated hand-off for a conversation that already has a live ticket only adds missing messages.
  if (!t || t.status === 'closed') t = await openTicket(db, env, { requesterId, subject, topic, context, previous: t || null });
  let lastCustomer = null;
  for (const m of parsed) {
    if (await insertMessage(db, t.id, requesterId, m) && m.kind === 'customer' && (!lastCustomer || m.occurred_at > lastCustomer)) lastCustomer = m.occurred_at;
  }
  if (lastCustomer) await db.query('UPDATE cs_tickets SET last_customer_at = greatest(last_customer_at, $2::timestamptz) WHERE id = $1', [t.id, lastCustomer]);
  await linkTestCase(db, t, parsed, content);
}

async function messageCreated(db, env, { content } = {}) {
  if (!env.conversation_id || !isObj(env.data.message)) throw invalid();
  const m = parseMessage(env.data.message);
  let t = await latestTicket(db, env.conversation_id);
  if (!t || (env.account_id && t.account_id !== env.account_id)) throw new LinkError(409, 'unknown_conversation');
  if ((await db.query('SELECT 1 FROM cs_messages WHERE id = $1', [m.id])).rowCount) return;
  if (t.status === 'closed' && m.kind === 'customer') {
    t = await openTicket(db, { ...env, account_id: t.account_id }, { requesterId: t.requester_id, subject: t.subject, topic: t.topic, context: t.context, previous: t });
  } else if (m.kind === 'customer' && (t.status === 'pending' || t.status === 'solved')) {
    t = await setStatus(db, t, null, 'open', { detail: { by: 'customer' } });
  }
  await insertMessage(db, t.id, t.requester_id, m);
  await linkTestCase(db, t, [m], content);
  if (m.kind === 'customer') {
    await db.query('UPDATE cs_tickets SET last_customer_at = greatest(last_customer_at, $2::timestamptz), updated_at = now() WHERE id = $1', [t.id, m.occurred_at]);
    await customerMessaged(db, t.id, m.occurred_at);
  }
  await addEvent(db, t.id, null, 'customer_message', { detail: { chars: m.body.length, attachments: m.attachments.length, kind: m.kind } });
}

async function conversationResolved(db, env) {
  const t = env.conversation_id && await latestTicket(db, env.conversation_id);
  if (!t) throw new LinkError(409, 'unknown_conversation');
  // The member closed it in chat, which already knows: no echo back.
  if (!['solved', 'closed'].includes(t.status)) await setStatus(db, t, null, 'solved', { notify: false, detail: { by: 'customer' } });
}

async function conversationReopened(db, env) {
  const t = env.conversation_id && await latestTicket(db, env.conversation_id);
  if (!t) throw new LinkError(409, 'unknown_conversation');
  if (t.status === 'closed') await openTicket(db, { ...env, account_id: t.account_id }, { requesterId: t.requester_id, subject: t.subject, topic: t.topic, context: t.context, previous: t });
  else if (['solved', 'pending'].includes(t.status)) await setStatus(db, t, null, 'open', { detail: { by: 'customer' } });
}

async function csatSubmitted(db, env) {
  const rating = env.data.rating;
  if (rating !== 'good' && rating !== 'bad') throw invalid();
  const comment = (str(env.data.comment, 500) ?? '').trim() || null;
  let t = null;
  if (env.data.ticket_key !== undefined) {
    const n = parseKey(str(env.data.ticket_key, 20));
    if (n !== null) t = (await db.query('SELECT * FROM cs_tickets WHERE number = $1 AND conversation_id = $2 FOR UPDATE', [n, env.conversation_id])).rows[0];
  }
  t ??= env.conversation_id && await latestTicket(db, env.conversation_id);
  if (!t) throw new LinkError(409, 'unknown_conversation');
  await db.query('UPDATE cs_tickets SET csat = $2, csat_comment = $3, csat_at = now(), updated_at = now() WHERE id = $1', [t.id, rating, comment]);
  await addEvent(db, t.id, null, 'csat', { to: rating, detail: { comment: Boolean(comment) } });
}

// Keeps ticket shells (number, dates, status, priority, SLA, CSAT rating) and removes everything the
// customer wrote or that names them (ยง4). `where` selects the tickets.
async function redactTickets(db, where, params, reason) {
  const { rows } = await db.query(
    `UPDATE cs_tickets SET subject = '', context = '{}'::jsonb, csat_comment = NULL, redacted_at = coalesce(redacted_at, now()), updated_at = now()
     WHERE ${where} RETURNING id`, params);
  const ids = rows.map((r) => r.id);
  if (!ids.length) return 0;
  await db.query(`UPDATE cs_messages SET body = '', annotations = '[]'::jsonb WHERE ticket_id = ANY($1::uuid[])`, [ids]);
  await db.query('DELETE FROM cs_attachments WHERE ticket_id = ANY($1::uuid[])', [ids]);
  // Outbound events still waiting are dropped (chat removed the thread); sent ones lose their text.
  await db.query(`UPDATE cs_outbox SET status = 'cancelled', last_error = 'redacted' WHERE ticket_id = ANY($1::uuid[]) AND status = 'pending'`, [ids]);
  await db.query(`UPDATE cs_outbox SET payload = payload || '{"data":{}}'::jsonb WHERE ticket_id = ANY($1::uuid[])`, [ids]);
  for (const id of ids) await addEvent(db, id, null, 'redacted', { detail: { reason } });
  return ids.length;
}

async function workspaceDeleted(db, env) {
  const accountId = env.account_id || uuid(env.data.account_id);
  await redactTickets(db, 'account_id = $1', [accountId], 'workspace.deleted');
  await db.query(`UPDATE cs_requesters SET name = NULL, email = NULL, redacted_at = coalesce(redacted_at, now()) WHERE account_id = $1`, [accountId]);
  await db.query(
    `INSERT INTO cs_workspaces (account_id, redacted_at) VALUES ($1, now())
     ON CONFLICT (account_id) DO UPDATE SET name = NULL, redacted_at = coalesce(cs_workspaces.redacted_at, now()), updated_at = now()`, [accountId]);
}

async function memberDeleted(db, env) {
  const userId = uuid(env.data.user_id);
  await redactTickets(db, 'requester_id = $1', [userId], 'member.deleted');
  await db.query(`UPDATE cs_requesters SET name = NULL, email = NULL, redacted_at = coalesce(redacted_at, now()) WHERE user_id = $1`, [userId]);
}

const APPLY = {
  'ticket.created': ticketCreated,
  'message.created': messageCreated,
  'conversation.resolved': conversationResolved,
  'conversation.reopened': conversationReopened,
  'csat.submitted': csatSubmitted,
  'workspace.deleted': workspaceDeleted,
  'member.deleted': memberDeleted,
  ping: async () => {},
};

// Records the receipt and applies the event in one transaction. A repeated event_id changes nothing.
// Throws LinkError (409, 422) and rolls back, so the sender retries later. `content` (the guide index)
// lets a note's test case id set cs_tickets.test_id.
export async function receiveEnvelope(pool, value, { content = null } = {}) {
  const env = parseEnvelope(value);
  return withTx(pool, async (db) => {
    const { rowCount } = await db.query(
      'INSERT INTO cs_link_receipts (event_id, kind) VALUES ($1, $2) ON CONFLICT (event_id) DO NOTHING', [env.event_id, env.kind]);
    if (!rowCount) return { duplicate: true, eventId: env.event_id };
    if (env.conversation_id && env.seq !== null) {
      const { rows } = await db.query(
        `INSERT INTO cs_link_seq (conversation_id, in_seq) VALUES ($1, 0) ON CONFLICT (conversation_id) DO UPDATE SET in_seq = cs_link_seq.in_seq
         RETURNING in_seq`, [env.conversation_id]);
      const last = Number(rows[0].in_seq);
      // A gap is filled by redelivery or the catch-up pull; receivers order by occurred_at.
      if (env.seq > last + 1) console.warn(`link: seq_gap ${env.event_id}`);
      if (env.seq > last) await db.query('UPDATE cs_link_seq SET in_seq = $2 WHERE conversation_id = $1', [env.conversation_id, env.seq]);
    }
    await APPLY[env.kind](db, env, { content });
    await db.query('UPDATE cs_link_state SET last_in_at = now() WHERE id = 1');
    return { duplicate: false, eventId: env.event_id };
  });
}

async function readRaw(req, limit) {
  const declared = Number(req.headers['content-length']);
  if (Number.isFinite(declared) && declared > limit) { req.resume(); throw new LinkError(413, 'too_large'); }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new LinkError(413, 'too_large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

// Headline numbers for chat's platform console (plan ง13). Counts only: no ticket text, no
// requester details, no assignee names. Read-only: nothing in the link can assign or change tickets.
export async function linkStats(pool) {
  const [s] = (await pool.query(`
    SELECT count(*) FILTER (WHERE status = 'new' AND assignee_id IS NULL)::int AS new_unassigned,
           count(*) FILTER (WHERE status = 'open')::int AS open,
           count(*) FILTER (WHERE status = 'pending')::int AS pending,
           count(*) FILTER (WHERE status = 'on_hold')::int AS on_hold,
           count(*) FILTER (WHERE ${BREACHING_SQL('t')})::int AS breaching,
           count(*) FILTER (WHERE solved_at >= date_trunc('day', now()))::int AS solved_today,
           percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first_response_at - created_at))
             FILTER (WHERE created_at > now() - interval '7 days' AND first_response_at IS NOT NULL) AS median_first_s,
           count(*) FILTER (WHERE csat = 'good' AND csat_at > now() - interval '30 days')::int AS csat_good,
           count(*) FILTER (WHERE csat IS NOT NULL AND csat_at > now() - interval '30 days')::int AS csat_rated
    FROM cs_tickets t`)).rows;
  const workspaces = (await pool.query(`
    SELECT account_id, count(*) FILTER (WHERE status IN ('new', 'open', 'pending', 'on_hold'))::int AS open,
           count(*) FILTER (WHERE ${BREACHING_SQL('t')})::int AS breaching
    FROM cs_tickets t WHERE status <> 'closed' GROUP BY account_id ORDER BY account_id`)).rows;
  return {
    new_unassigned: s.new_unassigned, open: s.open, pending: s.pending, on_hold: s.on_hold, breaching: s.breaching,
    solved_today: s.solved_today,
    median_first_response_7d_min: s.median_first_s === null ? null : Math.round(Number(s.median_first_s) / 60),
    csat_pct_30d: s.csat_rated ? Math.round((100 * s.csat_good) / s.csat_rated) : null,
    workspaces: workspaces.filter((w) => w.open || w.breaching).map((w) => ({ account_id: w.account_id, open: w.open, breaching: w.breaching })),
    generated_at: new Date().toISOString(),
  };
}

// POST /link/v1/test-cases: { id } -> the test case's id, module, area (section) and title, or
// { found: false }. Guide content only; steps and expected results are not returned. Exactly one key.
export function parseTestCaseRequest(value) {
  if (!isObj(value) || Object.keys(value).length !== 1 || typeof value.id !== 'string' || !TEST_CASE_ID.test(value.id)) throw invalid();
  return value.id;
}

// ---------- read endpoints for chat's platform console (tickets, team) ----------
// Both are read-only and carry staff data and ticket shells only: no subject, message text, tags,
// requester, context, internal note or retest note; no password, MFA or session material.

export const TICKETS_PAGE = 100;
export const TICKETS_CLOSED_DAYS = 30;
export const TEAM_MAX = 500;
const CURSOR_MAX = 200;
const CURSOR_AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;

// The cursor is opaque to chat: base64url of "<updated_at in UTC, microseconds>|<ticket number>",
// the keyset of the last row of the previous page.
export const encodeTicketCursor = (at, number) => Buffer.from(`${at}|${number}`, 'utf8').toString('base64url');
export function decodeTicketCursor(cursor) {
  if (typeof cursor !== 'string' || cursor.length < 1 || cursor.length > CURSOR_MAX || !/^[A-Za-z0-9_-]+$/.test(cursor)) throw invalid();
  const [at, n, extra] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
  if (extra !== undefined || !CURSOR_AT.test(at || '') || !/^\d{1,9}$/.test(n || '')) throw invalid();
  const d = new Date(at);
  // Date accepts 2026-02-31; the database would not: the cursor must round-trip exactly.
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 23) !== at.slice(0, 23)) throw invalid();
  return { at, number: Number(n) };
}

// POST /link/v1/tickets: {} or { "cursor": string } (no other key; a null cursor is the first page).
export function parseTicketsRequest(value) {
  if (!isObj(value) || Object.keys(value).some((k) => k !== 'cursor')) throw invalid();
  return { cursor: value.cursor === undefined || value.cursor === null ? null : decodeTicketCursor(value.cursor) };
}

// POST /link/v1/team: exactly {}.
export function parseTeamRequest(value) {
  if (!isObj(value) || Object.keys(value).length !== 0) throw invalid();
  return {};
}

const iso = (d) => (d === null || d === undefined ? null : new Date(d).toISOString());

// Live tickets, newest change first, 100 a page: every ticket that is not closed, and those closed in
// the last 30 days. Names are first names. A ticket changed while chat pages may move to the front
// and be missed on later pages; the next load shows it.
export async function linkTickets(pool, { cursor = null } = {}) {
  const { rows } = await pool.query(`
    SELECT t.number, t.account_id, t.status, t.retest_state, t.priority, q.name AS queue,
           CASE WHEN t.assignee_id IS NULL THEN NULL ELSE coalesce(aa.display_name, au.name) END AS assignee_name,
           CASE WHEN t.retest_assignee_id IS NULL THEN NULL ELSE coalesce(ra.display_name, ru.name) END AS retester_name,
           t.test_id, t.created_at, t.updated_at,
           to_char(t.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_at
    FROM cs_tickets t
    LEFT JOIN cs_queues q ON q.id = t.queue_id
    LEFT JOIN users au ON au.id = t.assignee_id
    LEFT JOIN cs_agents aa ON aa.user_id = t.assignee_id
    LEFT JOIN users ru ON ru.id = t.retest_assignee_id
    LEFT JOIN cs_agents ra ON ra.user_id = t.retest_assignee_id
    WHERE (t.status <> 'closed' OR t.closed_at > now() - make_interval(days => $3))
      AND ($1::timestamptz IS NULL OR (t.updated_at, t.number) < ($1::timestamptz, $2::int))
    ORDER BY t.updated_at DESC, t.number DESC
    LIMIT $4`, [cursor ? cursor.at : null, cursor ? cursor.number : null, TICKETS_CLOSED_DAYS, TICKETS_PAGE + 1]);
  const page = rows.slice(0, TICKETS_PAGE);
  const last = page[page.length - 1];
  return {
    tickets: page.map((r) => ({
      ticket_key: ticketKey(r.number),
      account_id: r.account_id,
      status: r.status,
      retest_state: r.retest_state ?? null,
      priority: r.priority,
      queue: r.queue ?? null,
      assignee_name: firstName(r.assignee_name) || null,
      retester_name: firstName(r.retester_name) || null,
      test_id: r.test_id ?? null,
      created_at: iso(r.created_at),
      updated_at: iso(r.updated_at),
    })),
    next_cursor: rows.length > TICKETS_PAGE ? encodeTicketCursor(last.cursor_at, last.number) : null,
  };
}

// The support team: every support row (active or not), at most 500, by name. `ref` is the same
// opaque id as `agent_ref` in link events. `tester` = a support agent with no queues (on the team
// only to retest). `mfa` says whether two-step sign-in is set up; never the secret or codes.
export async function linkTeam(pool) {
  const { rows } = await pool.query(`
    SELECT a.user_id, a.display_name, u.email, u.role AS hub_role, u.status AS hub_status, a.role AS support_role,
           (a.active AND u.status = 'approved') AS active, a.away, u.mfa_enabled_at IS NOT NULL AS mfa,
           NOT EXISTS (SELECT 1 FROM cs_agent_queues WHERE user_id = a.user_id) AS no_queues,
           (SELECT count(*)::int FROM cs_tickets t WHERE t.assignee_id = a.user_id AND t.status = ANY($1)) AS open,
           (SELECT count(*)::int FROM cs_tickets t WHERE t.retest_assignee_id = a.user_id AND t.retest_state = 'assigned' AND t.status = ANY($1)) AS retest,
           (SELECT count(*)::int FROM cs_tickets t WHERE t.solved_by = a.user_id AND t.solved_at > now() - interval '7 days') AS solved_week
    FROM cs_agents a JOIN users u ON u.id = a.user_id
    ORDER BY a.display_name, a.user_id
    LIMIT $2`, [OPEN_STATUSES, TEAM_MAX]);
  return {
    members: rows.map((r) => ({
      ref: r.user_id,
      name: r.display_name,
      email: r.email,
      hub_role: r.hub_role,
      hub_status: r.hub_status,
      support_role: r.support_role,
      tester: r.support_role === 'agent' && r.no_queues,
      active: r.active,
      away: r.away,
      mfa: r.mfa,
      open: r.open,
      retest: r.retest,
      solved_week: r.solved_week,
    })),
    generated_at: new Date().toISOString(),
  };
}

// One rate limit per read route (300 a minute), counted only after the signature.
export const READ_RATE = { max: 300, windowMs: 60 * 1000 };
export const TEST_CASE_RATE = READ_RATE;
const ROUTES = {
  '/link/v1/events': 'events', '/link/v1/stats': 'stats', '/link/v1/test-cases': 'test-cases',
  '/link/v1/tickets': 'tickets', '/link/v1/team': 'team',
};
const LIMITED = new Set(['test-cases', 'tickets', 'team']);

// POST /link/v1/events, /link/v1/stats, /link/v1/test-cases, /link/v1/tickets and /link/v1/team.
// `readLimiter` is shared by the rate-limited read routes and counts each route on its own key.
export function createLinkHandler({ pool, cfg, content = null, readLimiter = new RateLimiter(READ_RATE), now = () => Date.now() }) {
  return async function linkHandler(ctx) {
    const { req, res, url } = ctx;
    const route = Object.hasOwn(ROUTES, url.pathname) ? ROUTES[url.pathname] : null;
    if (!route) throw new HttpError(404, 'not_found', 'Not found.');
    if (req.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Use POST.');
    let eventId = null;
    try {
      if (!cfg.inbound) { req.resume(); throw new LinkError(503, 'link_disabled'); }
      const raw = await readRaw(req, MAX_BODY);
      const v = verifySignature(req.headers[SIGNATURE_HEADER.toLowerCase()], raw, cfg.keysIn, Math.floor(now() / 1000));
      if (!v.ok) throw new LinkError(401, v.code);
      let value;
      try { value = JSON.parse(raw); } catch { throw invalid(); }
      if (route === 'stats') {
        if (!isObj(value)) throw invalid();
        sendJson(res, 200, await linkStats(pool));
        return;
      }
      // One limit per read route, counted after the signature: it only stops a looping caller.
      if (LIMITED.has(route) && readLimiter.hit(route, now())) throw new LinkError(429, 'rate_limited');
      if (route === 'tickets') {
        sendJson(res, 200, await linkTickets(pool, parseTicketsRequest(value)));
        return;
      }
      if (route === 'team') {
        parseTeamRequest(value);
        sendJson(res, 200, await linkTeam(pool));
        return;
      }
      if (route === 'test-cases') {
        const id = parseTestCaseRequest(value);
        if (!content) throw new LinkError(503, 'content_unavailable');
        sendJson(res, 200, testCaseLookup(content, id));
        return;
      }
      if (isObj(value) && typeof value.event_id === 'string' && UUID_RE.test(value.event_id)) eventId = value.event_id.toLowerCase();
      const out = await receiveEnvelope(pool, value, { content });
      sendJson(res, 200, out.duplicate ? { ok: true, duplicate: true } : { ok: true });
    } catch (err) {
      if (!(err instanceof LinkError)) throw err;
      console.warn(`link: refused ${route} ${err.code}${eventId ? ` ${eventId}` : ''}`);
      sendJson(res, err.status, { error: err.code });
    }
  };
}
