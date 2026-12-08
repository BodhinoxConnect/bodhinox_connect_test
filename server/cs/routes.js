// /api/cs/*: the customer-support API for agents, leads and admins, plus agent MFA.
// Separate from the internal testing tickets (/api/tickets, /api/admin/tickets): different tables,
// routes and grant (cs_agents). A signed-in user without an active cs_agents row gets 404 here.
// Every ticket read and action writes a cs_events row with no message text.
import { createHash, randomUUID } from 'node:crypto';
import { withTx } from '../db.js';
import { HttpError, bad, sendJson, sendEmpty } from '../http.js';
import { RateLimiter } from '../security.js';
import {
  addEvent, CS_STATUSES, enqueue, firstName, OPEN_STATUSES, parseKey, setStatus, staffRef, ticketKey, UUID_RE,
} from './core.js';
import { linkConfig, postSigned, signatureHeader, SIGNATURE_HEADER } from './link.js';
import {
  base32Encode, decryptSecret, encryptSecret, hashRecovery, mfaKey, newRecoveryCodes, newTotpSecret, otpauthUrl, verifyTotp,
} from './mfa.js';
import { retryOutbox } from './outbox.js';
import { AGENT_VISIBLE_SQL, buildList, LIST_SELECT, PAGE } from './search.js';
import { agentReplied, BREACHING_SQL, PRIORITIES, priorityChanged, SLA_DUE_SQL } from './sla.js';
import { TEST_CASE_ID, testCaseBrief } from '../content.js';

export const MFA_FRESH_MS = 12 * 3600 * 1000;
export const IDLE_MS = 12 * 3600 * 1000;
// Testers (support role agent with no queues: they only get tickets to retest) are asked once per
// session; the check holds until sign-out, a new device, or 24 hours after it was given.
export const TESTER_MFA_MS = 24 * 3600 * 1000;
const RETEST_NOTE_MAX = 2000;
const ROLES = ['agent', 'lead', 'admin'];
const AGENT_STATUSES = ['open', 'pending', 'on_hold', 'solved'];
const VIEW_NOTIFY_MS = 10 * 60 * 1000;
const INLINE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const SAFE_MIMES = new Set([...INLINE_MIMES, 'application/pdf', 'text/plain', 'text/csv', 'application/json', 'video/mp4', 'video/webm',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
const MAX_FILE = 25 * 1024 * 1024;
const iso = (d) => (d ? new Date(d).toISOString() : null);
const notFound = (what = 'ticket') => new HttpError(404, 'not_found', `No such ${what}.`);

function textField(value, field, { min = 0, max }) {
  if (typeof value !== 'string') throw bad(`${field} is required.`, `${field.toLowerCase().replace(/\s+/g, '_')}_required`);
  const s = value.trim();
  if (s.length < min) throw bad(`${field} is required.`, `${field.toLowerCase().replace(/\s+/g, '_')}_required`);
  if (s.length > max) throw bad(`${field} must be at most ${max} characters.`);
  return s;
}
function versionOf(body) {
  if (!Number.isInteger(body.version) || body.version < 1) throw bad('version is required: reload the ticket.', 'version_required');
  return body.version;
}
function parseTags(value) {
  if (!Array.isArray(value) || value.length > 20) throw bad('tags must be a list of at most 20 tags.', 'invalid_tags');
  const out = [...new Set(value.map((t) => (typeof t === 'string' ? t.trim().toLowerCase() : '')))];
  if (!out.every((t) => /^[a-z0-9][a-z0-9 _-]{0,39}$/.test(t))) throw bad('A tag is 1 to 40 letters, digits, spaces, - or _.', 'invalid_tags');
  return out.sort();
}
// RFC 6266 filename for Content-Disposition: an ASCII fallback plus the UTF-8 name.
function disposition(type, name) {
  const ascii = String(name).replace(/[^\x20-\x7e]/g, '_').replace(/["\\;\r\n]/g, '_').slice(0, 150) || 'file';
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(String(name).slice(0, 150))}`;
}

// Every Quality Hub test case id on a ticket (its test_id, then the notes' test_case ids in thread order),
// at most 20, each mapped to its brief from the guide or { id, unknown: true }.
export function ticketTestCases(content, t, messages) {
  const ids = [];
  const add = (id) => { if (typeof id === 'string' && TEST_CASE_ID.test(id) && !ids.includes(id) && ids.length < 20) ids.push(id); };
  add(t.test_id);
  for (const m of messages) {
    if (m.kind === 'internal' || !Array.isArray(m.annotations)) continue;
    for (const a of m.annotations) add(a && a.test_case && a.test_case.id);
  }
  const out = {};
  for (const id of ids) out[id] = (content && testCaseBrief(content, id)) || { id, unknown: true };
  return out;
}

// The device a request comes from, as stored on the session when the two-step check is made. A
// session cookie replayed from another browser therefore has to pass the check again.
export function deviceOf(req) {
  const ua = String((req && req.headers && req.headers['user-agent']) || '').slice(0, 512);
  return createHash('sha256').update(`sop-device-v1:${ua}`).digest('base64url');
}

// Whether this session's two-step check still holds. Testers: 24 h from the check, same device.
// Everyone else on the support team: 12 h from the check and 12 h idle at most, same device. A
// session is one sign-in on one browser, and sign-out deletes it, so both rules end at sign-out.
export function mfaFresh({ mfaAt, mfaDevice, lastSeenAt, device, tester, now = Date.now() }) {
  if (!mfaAt || !mfaDevice || mfaDevice !== device) return false;
  const age = now - new Date(mfaAt).getTime();
  if (age < 0) return false;
  if (tester) return age < TESTER_MFA_MS;
  return age < MFA_FRESH_MS && now - new Date(lastSeenAt).getTime() < IDLE_MS;
}

export function createCs({ pool, content = null, requireUser, audit, bootstrapEmail = null, env = {}, production = false }) {
  const cfg = linkConfig(env);
  const encKey = mfaKey(env);
  const mfaLimiter = new RateLimiter({ max: 10, windowMs: 15 * 60 * 1000 });
  const writeLimiter = new RateLimiter({ max: 120, windowMs: 60 * 1000 });
  const q = async (sql, params, db = pool) => (await db.query(sql, params)).rows;

  // ---------- access ----------
  // The caller as { user, agent, userId, lead, admin }. 404 without an active cs_agents row (the bootstrap
  // super admin gets one as cs admin on first use); 403 mfa_required without a fresh MFA check.
  async function requireAgent(ctx, { mfa = true, roles = null } = {}) {
    const user = await requireUser(ctx);
    let [agent] = await q(
      `SELECT a.*, EXISTS (SELECT 1 FROM cs_agent_queues WHERE user_id = a.user_id) AS has_queues FROM cs_agents a WHERE a.user_id = $1`, [user.id]);
    // The bootstrap super admin becomes a support admin on first use: with no row, or with the
    // agent row every approved user gets (one team) while no active support admin exists yet.
    if (bootstrapEmail && user.email === bootstrapEmail && user.role === 'admin' && (!agent
      || (agent.role !== 'admin' && !(await q(`SELECT 1 FROM cs_agents WHERE role = 'admin' AND active LIMIT 1`)).length))) {
      [agent] = await q(
        `INSERT INTO cs_agents (user_id, role, display_name) VALUES ($1, 'admin', $2)
         ON CONFLICT (user_id) DO UPDATE SET role = 'admin', active = true, updated_at = now() RETURNING *`,
        [user.id, user.name.slice(0, 80)]);
      await audit(pool, user.id, 'cs_agent_bootstrap', user.id, { role: 'admin' });
    }
    if (!agent || !agent.active) throw new HttpError(404, 'not_found', 'Not found.');
    const tester = agent.role === 'agent' && !agent.has_queues;
    if (mfa) {
      if (!user.mfa_enabled_at) throw new HttpError(403, 'mfa_required', 'Set up two-step sign-in first.', { enrolled: false });
      const s = ctx.session.user;
      if (!mfaFresh({ mfaAt: s.mfa_at, mfaDevice: s.mfa_device, lastSeenAt: s.last_seen_at, device: deviceOf(ctx.req), tester })) {
        throw new HttpError(403, 'mfa_required', 'Enter a code from your authenticator app.', { enrolled: true });
      }
    }
    if (roles && !roles.includes(agent.role)) throw new HttpError(403, 'forbidden', 'Your support role cannot do this.');
    return {
      user, userId: user.id, lead: agent.role === 'lead' || agent.role === 'admin', admin: agent.role === 'admin', tester,
      agent: { ...agent, email: user.email },
    };
  }
  function limitWrite(actor) {
    const wait = writeLimiter.hit(`cs|${actor.userId}`);
    if (wait) throw new HttpError(429, 'rate_limited', 'Too many changes. Try again in a minute.', { retryAfter: wait });
  }
  const canSee = async (actor, t, db = pool) => {
    if (actor.lead || t.assignee_id === actor.userId || t.solved_by === actor.userId || t.retest_assignee_id === actor.userId) return true;
    if (t.assignee_id) return false;
    return (await q('SELECT 1 FROM cs_agent_queues WHERE user_id = $1 AND queue_id = $2', [actor.userId, t.queue_id], db)).length > 0;
  };
  // The retest-only view: the caller is the ticket's retester, not a lead and not its assignee. They
  // never see the requester's identity, and may only record the retest result and their own notes.
  const retestOnly = (actor, t) => !actor.lead && t.assignee_id !== actor.userId && t.retest_assignee_id === actor.userId;

  // Locks the ticket, checks the caller may see it (and, with `write`, work it: agents only their own
  // tickets; with `retester` too, the ticket's retester) and the version, then runs fn(db, t) in the
  // same transaction.
  async function withTicket(actor, key, fn, { write = true, version = null, retester = false } = {}) {
    const n = parseKey(key);
    if (n === null) throw notFound();
    return withTx(pool, async (db) => {
      const [t] = await q('SELECT * FROM cs_tickets WHERE number = $1 FOR UPDATE', [n], db);
      if (!t || !(await canSee(actor, t, db))) throw notFound();
      if (write && !actor.lead && t.assignee_id !== actor.userId && !(retester && t.retest_assignee_id === actor.userId)) {
        throw new HttpError(403, 'not_assignee', 'Assign the ticket to yourself first.');
      }
      if (version !== null && t.version !== version) {
        const [last] = await q(
          `SELECT a.display_name FROM cs_events e JOIN cs_agents a ON a.user_id = e.actor_id WHERE e.ticket_id = $1 AND e.kind <> 'view'
           ORDER BY e.at DESC, e.id DESC LIMIT 1`, [t.id], db);
        const by = last ? last.display_name : 'someone else';
        throw new HttpError(409, 'conflict', `This ticket was updated by ${by}. Reload it.`, { currentVersion: t.version, updatedBy: last ? last.display_name : null });
      }
      return fn(db, t);
    });
  }
  const bump = (db, id) => db.query('UPDATE cs_tickets SET version = version + 1, updated_at = now() WHERE id = $1', [id]);
  async function activeAgent(db, id) {
    if (typeof id !== 'string' || !UUID_RE.test(id)) throw bad('Choose an active support member.', 'invalid_assignee');
    const [a] = await q(
      `SELECT a.*, u.email FROM cs_agents a JOIN users u ON u.id = a.user_id
       WHERE a.user_id = $1 AND a.active AND u.status = 'approved' FOR SHARE OF a`, [id], db);
    if (!a) throw bad('Choose an active support member.', 'invalid_assignee');
    return a;
  }

  // ---------- shapes ----------
  // `viewer` is the caller: in the retest-only view the requester and the workspace plan are left out.
  function ticketShape(t, viewer = null) {
    const due = t.sla_due_at ? new Date(t.sla_due_at) : null;
    const hide = Boolean(viewer && retestOnly(viewer, t));
    return {
      id: t.id, key: ticketKey(t.number), number: t.number, subject: t.subject, topic: t.topic, status: t.status, priority: t.priority,
      queue: t.queue_id ? { id: t.queue_id, name: t.queue_name ?? null } : null,
      assignee: t.assignee_id ? { id: t.assignee_id, name: t.assignee_name ?? null } : null,
      requester: t.requester_id && !hide ? { id: t.requester_id, name: t.requester_name ?? null, email: t.requester_email ?? null } : null,
      workspace: { accountId: t.account_id, name: t.workspace_name ?? null, plan: hide ? null : t.workspace_plan ?? null },
      retest: t.retest_state ? {
        state: t.retest_state,
        assignee: t.retest_assignee_id ? { id: t.retest_assignee_id, name: t.retest_assignee_name ?? null } : null,
        assignedBy: t.retest_assigned_by ? { id: t.retest_assigned_by, name: t.retest_assigned_by_name ?? null } : null, assignedAt: iso(t.retest_assigned_at), doneAt: iso(t.retest_done_at),
        note: t.retest_note ?? null, resultNote: t.retest_result_note ?? null,
      } : null,
      retestOnly: hide,
      tags: t.tags, version: t.version, testId: t.test_id ?? null,
      sla: { dueAt: iso(due), breaching: Boolean(due && due < new Date()) },
      duplicateOf: t.duplicate_of, followUpOf: t.follow_up_of,
      csat: t.csat ? { rating: t.csat, at: iso(t.csat_at) } : null,
      createdAt: iso(t.created_at), updatedAt: iso(t.updated_at), assignedAt: iso(t.assigned_at),
      lastCustomerAt: iso(t.last_customer_at), lastAgentAt: iso(t.last_agent_at), firstResponseAt: iso(t.first_response_at),
      solvedAt: iso(t.solved_at), solvedBy: t.solved_by, closedAt: iso(t.closed_at), redacted: Boolean(t.redacted_at),
    };
  }
  const loadShaped = async (db, id, viewer = null) => ticketShape((await q(`${LIST_SELECT} WHERE t.id = $1`, [id], db))[0], viewer);

  // ---------- me and MFA ----------
  async function me(ctx) {
    const a = await requireAgent(ctx, { mfa: false });
    const s = ctx.session.user;
    const fresh = mfaFresh({ mfaAt: s.mfa_at, mfaDevice: s.mfa_device, lastSeenAt: s.last_seen_at, device: deviceOf(ctx.req), tester: a.tester });
    const queues = (await q('SELECT queue_id FROM cs_agent_queues WHERE user_id = $1 ORDER BY queue_id', [a.userId])).map((r) => r.queue_id);
    sendJson(ctx.res, 200, {
      agent: { userId: a.userId, role: a.agent.role, displayName: a.agent.display_name, away: a.agent.away, queues, tester: a.tester },
      mfa: { enrolled: Boolean(a.user.mfa_enabled_at), fresh: Boolean(a.user.mfa_enabled_at) && fresh, recoveryLeft: a.user.mfa_recovery.length },
    });
  }

  async function setMyAway(ctx) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    if (typeof body.away !== 'boolean') throw bad('away must be true or false.');
    await withTx(pool, async (db) => {
      await db.query('UPDATE cs_agents SET away = $2, updated_at = now() WHERE user_id = $1', [a.userId, body.away]);
      await addEvent(db, null, a.userId, 'agent', { to: a.userId, detail: { away: body.away } });
    });
    sendEmpty(ctx.res);
  }

  function mfaGuard(a) {
    if (!encKey) throw new HttpError(503, 'mfa_unavailable', 'Two-step sign-in is not configured on this server.');
    const wait = mfaLimiter.hit(`mfa|${a.userId}`);
    if (wait) throw new HttpError(429, 'rate_limited', 'Too many attempts. Try again later.', { retryAfter: wait });
  }

  async function mfaEnroll(ctx) {
    const a = await requireAgent(ctx, { mfa: false });
    if (a.user.mfa_enabled_at) throw new HttpError(409, 'mfa_enrolled', 'Two-step sign-in is already set up.');
    mfaGuard(a);
    const secret = newTotpSecret();
    await q('UPDATE users SET totp_secret_enc = $2, mfa_last_step = NULL WHERE id = $1 AND mfa_enabled_at IS NULL', [a.userId, encryptSecret(encKey, secret, a.userId)]);
    const b32 = base32Encode(secret);
    sendJson(ctx.res, 200, { secret: b32, otpauthUrl: otpauthUrl(b32, a.user.email) });
  }

  async function mfaConfirm(ctx) {
    const a = await requireAgent(ctx, { mfa: false });
    const body = await ctx.body();
    if (a.user.mfa_enabled_at) throw new HttpError(409, 'mfa_enrolled', 'Two-step sign-in is already set up.');
    if (!a.user.totp_secret_enc) throw new HttpError(409, 'mfa_not_started', 'Start the set-up first.');
    mfaGuard(a);
    const step = verifyTotp(decryptSecret(encKey, a.user.totp_secret_enc, a.userId), body.code, Math.floor(Date.now() / 1000));
    if (step === null) {
      await audit(pool, a.userId, 'mfa_failed', a.userId, { stage: 'enrol' });
      throw new HttpError(400, 'invalid_code', 'That code is not right. Check your phone\'s clock and try again.');
    }
    const codes = newRecoveryCodes();
    await withTx(pool, async (db) => {
      await db.query('UPDATE users SET mfa_enabled_at = now(), mfa_last_step = $2, mfa_recovery = $3 WHERE id = $1',
        [a.userId, step, codes.map(hashRecovery)]);
      await db.query('UPDATE sessions SET mfa_at = now(), mfa_device = $2 WHERE id = $1', [ctx.session.id, deviceOf(ctx.req)]);
      await audit(db, a.userId, 'mfa_enrolled', a.userId);
    });
    mfaLimiter.reset(`mfa|${a.userId}`);
    sendJson(ctx.res, 200, { recoveryCodes: codes });
  }

  async function mfaVerify(ctx) {
    const a = await requireAgent(ctx, { mfa: false });
    const body = await ctx.body();
    if (!a.user.mfa_enabled_at) throw new HttpError(409, 'mfa_not_enrolled', 'Set up two-step sign-in first.');
    mfaGuard(a);
    let left = a.user.mfa_recovery.length;
    const ok = await withTx(pool, async (db) => {
      const [u] = await q('SELECT totp_secret_enc, mfa_last_step, mfa_recovery FROM users WHERE id = $1 FOR UPDATE', [a.userId], db);
      if (typeof body.recoveryCode === 'string' && body.recoveryCode.length <= 40) {
        const h = hashRecovery(body.recoveryCode);
        if (!u.mfa_recovery.includes(h)) return false;
        const rest = u.mfa_recovery.filter((x) => x !== h);
        left = rest.length;
        await db.query('UPDATE users SET mfa_recovery = $2 WHERE id = $1', [a.userId, rest]);
        await audit(db, a.userId, 'mfa_recovery_used', a.userId, { left });
      } else {
        const step = verifyTotp(decryptSecret(encKey, u.totp_secret_enc, a.userId), body.code, Math.floor(Date.now() / 1000), u.mfa_last_step);
        if (step === null) return false;
        await db.query('UPDATE users SET mfa_last_step = $2 WHERE id = $1', [a.userId, step]);
        await audit(db, a.userId, 'mfa_verified', a.userId);
      }
      await db.query('UPDATE sessions SET mfa_at = now(), mfa_device = $2 WHERE id = $1', [ctx.session.id, deviceOf(ctx.req)]);
      return true;
    });
    if (!ok) {
      await audit(pool, a.userId, 'mfa_failed', a.userId, { stage: 'verify' });
      throw new HttpError(400, 'invalid_code', 'That code is not right.');
    }
    mfaLimiter.reset(`mfa|${a.userId}`);
    sendJson(ctx.res, 200, { ok: true, recoveryLeft: left });
  }

  async function mfaNewRecovery(ctx) {
    const a = await requireAgent(ctx);
    const codes = newRecoveryCodes();
    await withTx(pool, async (db) => {
      await db.query('UPDATE users SET mfa_recovery = $2 WHERE id = $1', [a.userId, codes.map(hashRecovery)]);
      await audit(db, a.userId, 'mfa_recovery_regenerated', a.userId);
    });
    sendJson(ctx.res, 200, { recoveryCodes: codes });
  }

  // ---------- tickets ----------
  async function listTickets(ctx) {
    const a = await requireAgent(ctx);
    const { where, params, order, cursor, view } = buildList(ctx.url.searchParams, { userId: a.userId, lead: a.lead });
    const [{ n }] = await q(`SELECT count(*)::int AS n FROM (${LIST_SELECT} WHERE ${where.join(' AND ')}) x`, params);
    const rows = await q(`${LIST_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ${PAGE} OFFSET ${cursor}`, params);
    sendJson(ctx.res, 200, {
      view, tickets: rows.map((r) => ticketShape(r, a)), total: n,
      nextCursor: cursor + PAGE < n ? String(cursor + PAGE) : null,
    });
  }

  async function getTicket(ctx, key) {
    const a = await requireAgent(ctx);
    const n = parseKey(key);
    if (n === null) throw notFound();
    const [t] = await q(`${LIST_SELECT} WHERE t.number = $1`, [n]);
    if (!t || !(await canSee(a, t))) throw notFound();
    // Retest-only view: no requester identity, workspace plan or subscription, earlier tickets, other
    // people's internal notes or undelivered events.
    const hide = retestOnly(a, t);
    const allMessages = await q(
      `SELECT m.id, m.kind, m.body, m.annotations, m.occurred_at, m.delivery, m.agent_id, ag.display_name AS agent_name
       FROM cs_messages m LEFT JOIN cs_agents ag ON ag.user_id = m.agent_id
       WHERE m.ticket_id = $1 ORDER BY m.occurred_at, m.received_at, m.id`, [t.id]);
    const messages = hide ? allMessages.filter((m) => m.kind !== 'internal' || m.agent_id === a.userId) : allMessages;
    const shown = new Set(messages.map((m) => m.id));
    const files = (await q('SELECT id, message_id, kind, name, mime, size, width, height, scan_state FROM cs_attachments WHERE ticket_id = $1 ORDER BY name, id', [t.id]))
      .filter((f) => !f.message_id || shown.has(f.message_id));
    const byMessage = new Map();
    for (const f of files) {
      const k = f.message_id || '';
      if (!byMessage.has(k)) byMessage.set(k, []);
      byMessage.get(k).push({ id: f.id, kind: f.kind, name: f.name, mime: f.mime, size: Number(f.size), width: f.width, height: f.height, scanState: f.scan_state });
    }
    const events = await q(
      `SELECT e.id, e.kind, e.from_value, e.to_value, e.detail, e.at, e.actor_id, ag.display_name AS actor_name
       FROM cs_events e LEFT JOIN cs_agents ag ON ag.user_id = e.actor_id WHERE e.ticket_id = $1 ORDER BY e.at, e.id`, [t.id]);
    const names = new Map((await q('SELECT user_id, display_name FROM cs_agents')).map((r) => [r.user_id, r.display_name]));
    const earlier = t.requester_id && !hide ? await q(
      `SELECT number, subject, status, created_at FROM cs_tickets WHERE requester_id = $1 AND id <> $2 ORDER BY created_at DESC LIMIT 10`,
      [t.requester_id, t.id]) : [];
    const failed = hide ? [] : await q(
      `SELECT event_id, message_id, kind, attempts, last_error, created_at FROM cs_outbox WHERE ticket_id = $1 AND status = 'failed' ORDER BY seq_no`, [t.id]);
    const [ws] = await q('SELECT name, plan, sub_status, locale, tz, chat_created_at FROM cs_workspaces WHERE account_id = $1', [t.account_id]);
    const [rq] = t.requester_id && !hide ? await q('SELECT name, email, role FROM cs_requesters WHERE user_id = $1', [t.requester_id]) : [];

    // The view is audited; chat hears about it (support.viewed) at most once per agent per 10 minutes.
    await withTx(pool, async (db) => {
      const [recent] = await q(
        `SELECT 1 FROM cs_events WHERE ticket_id = $1 AND actor_id = $2 AND kind = 'view' AND at > now() - make_interval(secs => $3) LIMIT 1`,
        [t.id, a.userId, VIEW_NOTIFY_MS / 1000], db);
      await addEvent(db, t.id, a.userId, 'view');
      if (!recent && !t.redacted_at) await enqueue(db, 'ticket.viewed', t, staffRef(a.agent));
    });
    const versionedEvent = (e) => ({
      id: Number(e.id), kind: e.kind, at: iso(e.at), actor: e.actor_id ? { id: e.actor_id, name: e.actor_name ?? null } : null,
      from: e.from_value, to: e.to_value,
      fromName: ['assign', 'reassign'].includes(e.kind) && e.from_value ? names.get(e.from_value) ?? null : undefined,
      toName: ['assign', 'reassign'].includes(e.kind) && e.to_value ? names.get(e.to_value) ?? null : undefined,
      detail: e.detail,
    });
    sendJson(ctx.res, 200, {
      ticket: ticketShape(t, a),
      context: t.context,
      requester: rq ? { id: t.requester_id, name: rq.name, email: rq.email, role: rq.role } : null,
      workspace: !ws ? null : hide ? { accountId: t.account_id, name: ws.name, locale: ws.locale, tz: ws.tz }
        : { accountId: t.account_id, name: ws.name, plan: ws.plan, subStatus: ws.sub_status, locale: ws.locale, tz: ws.tz, createdAt: iso(ws.chat_created_at) },
      messages: messages.map((m) => ({
        id: m.id, kind: m.kind, body: m.body, annotations: m.annotations, occurredAt: iso(m.occurred_at), delivery: m.delivery,
        author: m.agent_id ? { id: m.agent_id, name: m.agent_name ?? null } : null,
        attachments: byMessage.get(m.id) || [],
      })),
      attachments: byMessage.get('') || [],
      testCases: ticketTestCases(content, t, messages),
      events: events.map(versionedEvent),
      earlierTickets: earlier.map((e) => ({ key: ticketKey(e.number), subject: e.subject, status: e.status, createdAt: iso(e.created_at) })),
      undelivered: failed.map((f) => ({ eventId: f.event_id, messageId: f.message_id ?? null, kind: f.kind, attempts: f.attempts, lastError: f.last_error, createdAt: iso(f.created_at) })),
    });
  }

  // A public reply in the caller's transaction: the message (delivery pending), the SLA clock, the
  // staff.message.created outbox row and the timeline row. Returns the message id.
  async function insertReply(db, a, t, text) {
    const id = randomUUID();
    const [m] = await q(
      `INSERT INTO cs_messages (id, ticket_id, kind, agent_id, body, delivery) VALUES ($1, $2, 'public', $3, $4, 'pending')
       RETURNING id, occurred_at`, [id, t.id, a.userId, text], db);
    await agentReplied(db, t.id);
    await enqueue(db, 'staff.message.created', t, { message: { id, body: text, occurred_at: iso(m.occurred_at) }, ...staffRef(a.agent) }, { messageId: id });
    await addEvent(db, t.id, a.userId, 'reply', { detail: { chars: text.length } });
    return id;
  }

  async function reply(ctx, key) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    const text = textField(body.body, 'Reply', { min: 1, max: 4000 });
    const version = versionOf(body);
    const status = body.status ?? null;
    if (status !== null && !AGENT_STATUSES.includes(status)) throw bad('Status must be open, pending, on_hold or solved.', 'invalid_status');
    limitWrite(a);
    const out = await withTicket(a, key, async (db, t) => {
      if (t.status === 'closed') throw new HttpError(409, 'ticket_closed', 'This ticket is closed. The customer can open a follow-up.');
      if (t.redacted_at) throw new HttpError(409, 'redacted', 'This ticket was removed by the customer\'s workspace.');
      const id = await insertReply(db, a, t, text);
      await bump(db, t.id);
      const next = status || (t.status === 'new' ? 'open' : null);
      if (next && next !== t.status) await setStatus(db, { ...t, version: t.version + 1 }, a.agent, next);
      return { id, ticket: await loadShaped(db, t.id) };
    }, { version });
    sendJson(ctx.res, 201, { messageId: out.id, ticket: out.ticket });
  }

  async function note(ctx, key) {
    const a = await requireAgent(ctx);
    const text = textField((await ctx.body()).body, 'Note', { min: 1, max: 4000 });
    limitWrite(a);
    const id = await withTicket(a, key, async (db, t) => {
      if (t.redacted_at) throw new HttpError(409, 'redacted', 'This ticket was removed by the customer\'s workspace.');
      const mid = randomUUID();
      await db.query(`INSERT INTO cs_messages (id, ticket_id, kind, agent_id, body) VALUES ($1, $2, 'internal', $3, $4)`, [mid, t.id, a.userId, text]);
      await addEvent(db, t.id, a.userId, 'note', { detail: { chars: text.length } });
      await db.query('UPDATE cs_tickets SET updated_at = now() WHERE id = $1', [t.id]);
      return mid;
    }, { retester: true });
    sendJson(ctx.res, 201, { messageId: id });
  }

  async function changeStatus(ctx, key) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    const version = versionOf(body);
    const allowed = a.lead ? [...AGENT_STATUSES, 'closed'] : AGENT_STATUSES;
    if (!allowed.includes(body.status)) throw bad(`Status must be ${allowed.join(', ')}.`, 'invalid_status');
    limitWrite(a);
    const ticket = await withTicket(a, key, async (db, t) => {
      if (t.status === 'closed') throw new HttpError(409, 'ticket_closed', 'This ticket is closed.');
      await setStatus(db, t, a.agent, body.status);
      return loadShaped(db, t.id);
    }, { version });
    sendJson(ctx.res, 200, { ticket });
  }

  async function editTicket(ctx, key) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    const version = versionOf(body);
    if (body.priority === undefined && body.queueId === undefined && body.tags === undefined) throw bad('Nothing to change.');
    if ((body.priority !== undefined || body.queueId !== undefined) && !a.lead) throw new HttpError(403, 'forbidden', 'Only leads and admins change priority or queue.');
    if (body.priority !== undefined && !PRIORITIES.includes(body.priority)) throw bad('Priority must be low, normal, high or urgent.', 'invalid_priority');
    if (body.queueId !== undefined && !Number.isInteger(body.queueId)) throw bad('Choose a queue.', 'invalid_queue');
    const tags = body.tags !== undefined ? parseTags(body.tags) : undefined;
    limitWrite(a);
    const ticket = await withTicket(a, key, async (db, t) => {
      let changed = false;
      if (body.priority !== undefined && body.priority !== t.priority) {
        await db.query('UPDATE cs_tickets SET priority = $2 WHERE id = $1', [t.id, body.priority]);
        await priorityChanged(db, t.id);
        await addEvent(db, t.id, a.userId, 'priority', { from: t.priority, to: body.priority });
        changed = true;
      }
      if (body.queueId !== undefined && body.queueId !== t.queue_id) {
        const [qu] = await q('SELECT id, name FROM cs_queues WHERE id = $1', [body.queueId], db);
        if (!qu) throw bad('Choose a queue.', 'invalid_queue');
        await db.query('UPDATE cs_tickets SET queue_id = $2 WHERE id = $1', [t.id, qu.id]);
        await addEvent(db, t.id, a.userId, 'queue', { from: t.queue_id ? String(t.queue_id) : null, to: String(qu.id), detail: { queue: qu.name } });
        changed = true;
      }
      if (tags && tags.join('\n') !== [...t.tags].sort().join('\n')) {
        await db.query('UPDATE cs_tickets SET tags = $2 WHERE id = $1', [t.id, tags]);
        await addEvent(db, t.id, a.userId, 'tags', { detail: { added: tags.filter((x) => !t.tags.includes(x)), removed: t.tags.filter((x) => !tags.includes(x)) } });
        changed = true;
      }
      if (changed) await bump(db, t.id);
      return loadShaped(db, t.id);
    }, { version });
    sendJson(ctx.res, 200, { ticket });
  }

  // Assigning sets the assignee, moves New to Open, audits it and tells the customer (ticket.assigned).
  async function assignIn(db, a, t, target, { kind = 'assign', reason = null } = {}) {
    const status = t.status === 'new' && target ? 'open' : t.status;
    await db.query(
      `UPDATE cs_tickets SET assignee_id = $2, assigned_at = CASE WHEN $2::uuid IS NULL THEN NULL ELSE now() END, status = $3,
         version = version + 1, updated_at = now() WHERE id = $1`, [t.id, target ? target.user_id : null, status]);
    await addEvent(db, t.id, a.userId, kind, { from: t.assignee_id, to: target ? target.user_id : null, detail: reason ? { reason } : {} });
    if (status !== t.status) await addEvent(db, t.id, a.userId, 'status', { from: t.status, to: status });
    await enqueue(db, 'ticket.assigned', t, {
      status, reassigned: kind === 'reassign',
      ...(target ? staffRef(target, { email: false }) : { agent_ref: null, display_name: null }),
    });
  }

  async function assign(ctx, key) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    const version = versionOf(body);
    const targetId = body.assigneeId ?? null;
    limitWrite(a);
    const ticket = await withTicket(a, key, async (db, t) => {
      if (t.status === 'closed') throw new HttpError(409, 'ticket_closed', 'This ticket is closed.');
      if (!a.lead) {
        // Members may only take an unassigned ticket from their own queues (visibility already checked;
        // a ticket seen only as its retester cannot be taken).
        if (targetId !== a.userId || t.assignee_id || retestOnly(a, t)) throw new HttpError(403, 'forbidden', 'You can only take unassigned tickets for yourself. Use reassign for your own tickets.');
      }
      if ((t.assignee_id ?? null) === targetId) return loadShaped(db, t.id);
      const target = targetId === null ? null : await activeAgent(db, targetId);
      await assignIn(db, a, t, target);
      return loadShaped(db, t.id);
    }, { write: false, version });
    sendJson(ctx.res, 200, { ticket });
  }

  async function reassign(ctx, key) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    const version = versionOf(body);
    const reason = textField(body.reason, 'Reason', { min: 1, max: 500 });
    limitWrite(a);
    const ticket = await withTicket(a, key, async (db, t) => {
      if (t.status === 'closed') throw new HttpError(409, 'ticket_closed', 'This ticket is closed.');
      if (!a.lead && t.assignee_id !== a.userId) throw new HttpError(403, 'not_assignee', 'You can only reassign your own tickets.');
      const target = await activeAgent(db, body.assigneeId);
      if (target.user_id === t.assignee_id) throw bad('The ticket is already with this member.', 'same_assignee');
      await assignIn(db, a, t, target, { kind: 'reassign', reason });
      return loadShaped(db, t.id);
    }, { write: false, version });
    sendJson(ctx.res, 200, { ticket });
  }

  async function bulkAssign(ctx) {
    const a = await requireAgent(ctx, { roles: ['lead', 'admin'] });
    const body = await ctx.body();
    if (!Array.isArray(body.items) || !body.items.length || body.items.length > 100) throw bad('items must list 1 to 100 tickets.', 'invalid_items');
    const items = body.items.map((it) => ({ key: it && typeof it.key === 'string' ? it.key : '', version: it && it.version }));
    limitWrite(a);
    const target = await activeAgent(pool, body.assigneeId);
    const results = [];
    for (const it of items) {
      try {
        if (!Number.isInteger(it.version)) throw bad('version is required.', 'version_required');
        await withTicket(a, it.key, async (db, t) => {
          if (t.status === 'closed') throw new HttpError(409, 'ticket_closed', 'This ticket is closed.');
          if (t.assignee_id !== target.user_id) await assignIn(db, a, t, target);
        }, { write: false, version: it.version });
        results.push({ key: it.key, ok: true });
      } catch (err) {
        if (!(err instanceof HttpError)) throw err;
        results.push({ key: it.key, ok: false, error: err.code });
      }
    }
    sendJson(ctx.res, 200, { results });
  }

  // Close as a duplicate of another ticket of the same workspace (R1; a full merge is R2).
  async function duplicate(ctx, key) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    const version = versionOf(body);
    const of = parseKey(body.of);
    if (of === null) throw bad('Name the ticket this duplicates.', 'invalid_duplicate');
    limitWrite(a);
    const ticket = await withTicket(a, key, async (db, t) => {
      if (t.status === 'closed') throw new HttpError(409, 'ticket_closed', 'This ticket is closed.');
      const [o] = await q('SELECT id, number, account_id FROM cs_tickets WHERE number = $1', [of], db);
      if (!o || o.id === t.id || o.account_id !== t.account_id) throw bad('The original must be another ticket from the same workspace.', 'invalid_duplicate');
      await db.query('UPDATE cs_tickets SET duplicate_of = $2 WHERE id = $1', [t.id, o.id]);
      await addEvent(db, t.id, a.userId, 'duplicate', { to: ticketKey(o.number) });
      await setStatus(db, t, a.agent, 'closed', { detail: { duplicate_of: ticketKey(o.number) } });
      return loadShaped(db, t.id);
    }, { version });
    sendJson(ctx.res, 200, { ticket });
  }

  // ---------- retest ----------
  // Send for retest (or change the retester): the ticket's assignee or a lead picks any active team
  // member except themselves. Staff-only: status is unchanged and nothing goes to the customer.
  async function sendForRetest(ctx, key) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    const version = versionOf(body);
    const note = body.note === undefined || body.note === null ? '' : textField(body.note, 'Note', { max: RETEST_NOTE_MAX });
    limitWrite(a);
    const ticket = await withTicket(a, key, async (db, t) => {
      if (!['open', 'pending', 'on_hold'].includes(t.status)) {
        throw new HttpError(409, 'invalid_state', 'Only an open, pending or on-hold ticket can be sent for retest.');
      }
      if (t.redacted_at) throw new HttpError(409, 'redacted', 'This ticket was removed by the customer\'s workspace.');
      const target = await activeAgent(db, body.assigneeId);
      if (target.user_id === a.userId) throw bad('Choose someone else to retest your fix.', 'invalid_assignee');
      await db.query(
        `UPDATE cs_tickets SET retest_state = 'assigned', retest_assignee_id = $2, retest_assigned_by = $3, retest_assigned_at = now(),
           retest_done_at = NULL, retest_note = $4, retest_result_note = NULL, version = version + 1, updated_at = now() WHERE id = $1`,
        [t.id, target.user_id, a.userId, note || null]);
      await addEvent(db, t.id, a.userId, 'retest', { from: t.retest_state, to: 'assigned', detail: { assignee: target.user_id, chars: note.length } });
      return loadShaped(db, t.id, a);
    }, { version });
    sendJson(ctx.res, 200, { ticket });
  }

  // The retest result, by the retester or a lead. Fail keeps a staff-only note and the ticket open;
  // nothing goes to the customer. Pass sends the retester's reply and solves the ticket in one
  // transaction: the message, staff.message.created, ticket.status solved and csat.requested all
  // commit together, before the answer.
  async function retestResult(ctx, key) {
    const a = await requireAgent(ctx);
    const body = await ctx.body();
    const version = versionOf(body);
    if (body.outcome !== 'pass' && body.outcome !== 'fail') throw bad('outcome must be pass or fail.', 'invalid_outcome');
    const pass = body.outcome === 'pass';
    const note = pass
      ? (body.note === undefined || body.note === null ? '' : textField(body.note, 'Note', { max: RETEST_NOTE_MAX }))
      : textField(body.note, 'Note', { min: 1, max: RETEST_NOTE_MAX });
    const text = pass ? textField(body.reply, 'Reply', { min: 1, max: 4000 }) : null;
    limitWrite(a);
    const ticket = await withTicket(a, key, async (db, t) => {
      if (!a.lead && t.retest_assignee_id !== a.userId) throw new HttpError(403, 'not_retester', 'Only the retester or a lead records the result.');
      if (t.retest_state !== 'assigned') throw new HttpError(409, 'no_retest', 'This ticket is not waiting for a retest.');
      if (t.status === 'closed' || t.status === 'solved') throw new HttpError(409, 'ticket_closed', 'This ticket is already solved or closed.');
      if (t.redacted_at) throw new HttpError(409, 'redacted', 'This ticket was removed by the customer\'s workspace.');
      if (pass) await insertReply(db, a, t, text);
      await db.query(
        `UPDATE cs_tickets SET retest_state = $2, retest_done_at = now(), retest_result_note = $3, version = version + 1, updated_at = now()
         WHERE id = $1`, [t.id, pass ? 'passed' : 'failed', note || null]);
      await addEvent(db, t.id, a.userId, 'retest', { from: 'assigned', to: pass ? 'passed' : 'failed', detail: { chars: note.length } });
      if (pass) await setStatus(db, { ...t, retest_state: 'passed' }, a.agent, 'solved', { detail: { retest: 'passed' } });
      return loadShaped(db, t.id, a);
    }, { write: false, version });
    sendJson(ctx.res, 200, { ticket });
  }

  // The caller's tickets waiting for their retest. Needs a support row but not a fresh two-step check,
  // so it holds no customer text: no subject, requester, workspace or message.
  async function myRetests(ctx) {
    const a = await requireAgent(ctx, { mfa: false });
    const rows = await q(
      `SELECT t.number, t.test_id, t.topic, t.priority, t.retest_assigned_at, rb.display_name AS assigned_by_name
       FROM cs_tickets t LEFT JOIN cs_agents rb ON rb.user_id = t.retest_assigned_by
       WHERE t.retest_assignee_id = $1 AND t.retest_state = 'assigned' AND t.status = ANY($2)
       ORDER BY t.retest_assigned_at, t.number LIMIT 200`, [a.userId, OPEN_STATUSES]);
    sendJson(ctx.res, 200, {
      retests: rows.map((r) => {
        const brief = r.test_id && content ? testCaseBrief(content, r.test_id) : null;
        return {
          key: ticketKey(r.number), testId: r.test_id ?? null, moduleTitle: brief ? brief.moduleTitle : null, topic: r.topic, priority: r.priority,
          assignedAt: iso(r.retest_assigned_at), assignedByName: r.assigned_by_name ?? null,
        };
      }),
    });
  }

  // ---------- attachments (proxied from chat's storage; the S3 host never reaches the browser) ----------
  async function attachment(ctx, id) {
    const a = await requireAgent(ctx);
    if (!UUID_RE.test(id)) throw notFound('file');
    const [f] = await q(
      `SELECT f.id, f.name, f.mime, f.size, t.id AS ticket_id, t.account_id, t.conversation_id, t.assignee_id, t.solved_by, t.queue_id, t.redacted_at,
              t.retest_assignee_id, m.kind AS message_kind, m.agent_id AS message_agent_id
       FROM cs_attachments f JOIN cs_tickets t ON t.id = f.ticket_id LEFT JOIN cs_messages m ON m.id = f.message_id WHERE f.id = $1`, [id]);
    if (!f || f.redacted_at || !(await canSee(a, f))) throw notFound('file');
    if (retestOnly(a, f) && f.message_kind === 'internal' && f.message_agent_id !== a.userId) throw notFound('file');
    if (!cfg.outbound) throw new HttpError(503, 'link_disabled', 'The link to Bodhinox Chat is turned off.');
    let url;
    try {
      const r = await postSigned(cfg, '/api/support-link/v1/files/url', { attachment_id: f.id, account_id: f.account_id, conversation_id: f.conversation_id });
      if (r.status === 404) { await r.arrayBuffer().catch(() => {}); throw notFound('file'); }
      if (!r.ok) { await r.arrayBuffer().catch(() => {}); throw new HttpError(502, 'upstream_error', 'Bodhinox Chat did not return the file.'); }
      const j = await r.json();
      url = new URL(j.url);
      const httpOk = url.protocol === 'https:' || (url.protocol === 'http:' && new URL(cfg.chatUrl).protocol === 'http:');
      if (!httpOk) throw new Error('bad url');
    } catch (err) {
      if (err instanceof HttpError) throw err;
      console.warn(`cs: file url failed ${f.id}`);
      throw new HttpError(502, 'upstream_error', 'Bodhinox Chat did not return the file.');
    }
    let up;
    try {
      up = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
    } catch {
      throw new HttpError(502, 'upstream_error', 'The file could not be fetched.');
    }
    if (!up.ok || !up.body) { await up.arrayBuffer().catch(() => {}); throw new HttpError(502, 'upstream_error', 'The file could not be fetched.'); }
    const limit = Math.min(MAX_FILE, Number(f.size) || MAX_FILE);
    const len = Number(up.headers.get('content-length'));
    if (Number.isFinite(len) && len > limit) { await up.body.cancel().catch(() => {}); throw new HttpError(502, 'upstream_error', 'The file is larger than expected.'); }
    await withTx(pool, (db) => addEvent(db, f.ticket_id, a.userId, 'view', { detail: { attachment: f.id } }));
    const res = ctx.res;
    const mime = SAFE_MIMES.has(f.mime) ? f.mime : 'application/octet-stream';
    res.statusCode = 200;
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Content-Disposition', disposition(INLINE_MIMES.has(mime) ? 'inline' : 'attachment', f.name));
    res.setHeader('Cache-Control', 'private, no-store');
    if (Number.isFinite(len) && len > 0) res.setHeader('Content-Length', len);
    if (ctx.req.method === 'HEAD') { await up.body.cancel().catch(() => {}); res.end(); return; }
    let sent = 0;
    for await (const chunk of up.body) {
      sent += chunk.length;
      if (sent > limit) { res.destroy(); return; }
      if (!res.write(chunk)) await new Promise((ok) => res.once('drain', ok));
    }
    res.end();
  }

  // ---------- macros ----------
  function parseActions(v) {
    if (v === undefined) return {};
    if (v === null || typeof v !== 'object' || Array.isArray(v)) throw bad('actions must be an object.', 'invalid_actions');
    const out = {};
    if (v.status !== undefined) { if (!AGENT_STATUSES.includes(v.status)) throw bad('Unknown status in actions.', 'invalid_actions'); out.status = v.status; }
    if (v.priority !== undefined) { if (!PRIORITIES.includes(v.priority)) throw bad('Unknown priority in actions.', 'invalid_actions'); out.priority = v.priority; }
    if (v.tags !== undefined) out.tags = parseTags(v.tags);
    return out;
  }
  const macroShape = (m) => ({ id: m.id, title: m.title, body: m.body, actions: m.actions, shared: m.shared, uses: m.uses, updatedAt: iso(m.updated_at) });

  async function listMacros(ctx) {
    const a = await requireAgent(ctx);
    const rows = await q('SELECT * FROM cs_macros WHERE shared OR owner_id = $1 ORDER BY uses DESC, title', [a.userId]);
    sendJson(ctx.res, 200, { macros: rows.map(macroShape) });
  }
  async function createMacro(ctx) {
    const a = await requireAgent(ctx, { roles: ['lead', 'admin'] });
    const body = await ctx.body();
    const title = textField(body.title, 'Title', { min: 1, max: 100 });
    const text = textField(body.body ?? '', 'Body', { max: 4000 });
    const actions = parseActions(body.actions);
    const [m] = await q('INSERT INTO cs_macros (title, body, actions, owner_id) VALUES ($1, $2, $3, $4) RETURNING *', [title, text, JSON.stringify(actions), a.userId]);
    sendJson(ctx.res, 201, { macro: macroShape(m) });
  }
  async function editMacro(ctx, id) {
    await requireAgent(ctx, { roles: ['lead', 'admin'] });
    if (!UUID_RE.test(id)) throw notFound('macro');
    const body = await ctx.body();
    const sets = [], params = [id];
    if (body.title !== undefined) { params.push(textField(body.title, 'Title', { min: 1, max: 100 })); sets.push(`title = $${params.length}`); }
    if (body.body !== undefined) { params.push(textField(body.body, 'Body', { max: 4000 })); sets.push(`body = $${params.length}`); }
    if (body.actions !== undefined) { params.push(JSON.stringify(parseActions(body.actions))); sets.push(`actions = $${params.length}`); }
    if (!sets.length) throw bad('Nothing to change.');
    const [m] = await q(`UPDATE cs_macros SET ${sets.join(', ')}, updated_at = now() WHERE id = $1 RETURNING *`, params);
    if (!m) throw notFound('macro');
    sendJson(ctx.res, 200, { macro: macroShape(m) });
  }
  async function deleteMacro(ctx, id) {
    await requireAgent(ctx, { roles: ['lead', 'admin'] });
    if (!UUID_RE.test(id) || !(await q('DELETE FROM cs_macros WHERE id = $1 RETURNING id', [id])).length) throw notFound('macro');
    sendEmpty(ctx.res);
  }
  // Fills the placeholders for one ticket. The composer shows the text; nothing is sent until the
  // agent sends the reply (with the macro's status) and applies the other actions.
  async function renderMacro(ctx, id) {
    const a = await requireAgent(ctx);
    if (!UUID_RE.test(id)) throw notFound('macro');
    const body = await ctx.body();
    const n = parseKey(body.ticket);
    const [m] = await q('SELECT * FROM cs_macros WHERE id = $1 AND (shared OR owner_id = $2)', [id, a.userId]);
    if (!m) throw notFound('macro');
    const [t] = n === null ? [] : await q(`${LIST_SELECT} WHERE t.number = $1`, [n]);
    if (!t || !(await canSee(a, t))) throw notFound();
    if (retestOnly(a, t)) throw new HttpError(403, 'forbidden', 'A retester records the result, not a reply.');
    const values = {
      'requester.first_name': firstName(t.requester_name) || 'there', 'requester.name': t.requester_name || '',
      'agent.first_name': firstName(a.agent.display_name), 'ticket.key': ticketKey(t.number), 'workspace.name': t.workspace_name || '',
    };
    const text = m.body.replace(/\{\{\s*([a-z_.]+)\s*\}\}/g, (all, k) => (k in values ? values[k] : all)).slice(0, 4000);
    await withTx(pool, async (db) => {
      await db.query('UPDATE cs_macros SET uses = uses + 1 WHERE id = $1', [id]);
    });
    sendJson(ctx.res, 200, { body: text, actions: m.actions });
  }

  // ---------- queues, SLA, agents ----------
  async function listQueues(ctx) {
    await requireAgent(ctx);
    sendJson(ctx.res, 200, { queues: await q('SELECT id, name FROM cs_queues ORDER BY id') });
  }
  async function getSla(ctx) {
    await requireAgent(ctx);
    const rows = await q(`SELECT * FROM cs_sla_policy ORDER BY array_position(ARRAY['urgent','high','normal','low'], priority)`);
    sendJson(ctx.res, 200, { policies: rows.map((r) => ({ priority: r.priority, firstResponseMin: r.first_response_min, nextResponseMin: r.next_response_min })) });
  }
  async function putSla(ctx) {
    const a = await requireAgent(ctx, { roles: ['lead', 'admin'] });
    const body = await ctx.body();
    if (!Array.isArray(body.policies) || body.policies.length > 4) throw bad('policies must list up to 4 priorities.');
    const ok = (v) => Number.isInteger(v) && v >= 1 && v <= 100000;
    for (const p of body.policies) {
      if (!p || !PRIORITIES.includes(p.priority) || !ok(p.firstResponseMin) || !ok(p.nextResponseMin)) throw bad('Each policy needs a priority and minutes from 1 to 100000.', 'invalid_policy');
    }
    await withTx(pool, async (db) => {
      for (const p of body.policies) {
        await db.query('UPDATE cs_sla_policy SET first_response_min = $2, next_response_min = $3 WHERE priority = $1', [p.priority, p.firstResponseMin, p.nextResponseMin]);
      }
      await audit(db, a.userId, 'cs_sla_changed', null, { priorities: body.policies.map((p) => p.priority) });
    });
    return getSla(ctx);
  }

  async function agentRows(includeInactive) {
    return q(`
      SELECT a.user_id, a.role, a.display_name, a.active, a.away, u.email, u.mfa_enabled_at IS NOT NULL AS mfa,
             coalesce((SELECT array_agg(queue_id ORDER BY queue_id) FROM cs_agent_queues WHERE user_id = a.user_id), '{}') AS queues,
             (SELECT count(*)::int FROM cs_tickets t WHERE t.assignee_id = a.user_id AND t.status = ANY($1)) AS open,
             (SELECT count(*)::int FROM cs_tickets t WHERE t.assignee_id = a.user_id AND ${BREACHING_SQL('t')}) AS breaching,
             (SELECT count(*)::int FROM cs_tickets t WHERE t.solved_by = a.user_id AND t.solved_at > now() - interval '7 days') AS solved_week,
             (SELECT count(*)::int FROM cs_tickets t WHERE t.retest_assignee_id = a.user_id AND t.retest_state = 'assigned' AND t.status = ANY($1)) AS retest
      FROM cs_agents a JOIN users u ON u.id = a.user_id
      WHERE $2 OR (a.active AND u.status = 'approved') ORDER BY a.display_name`, [OPEN_STATUSES, includeInactive]);
  }
  const agentShape = (r, full) => ({
    userId: r.user_id, displayName: r.display_name, role: r.role, away: r.away, queues: r.queues,
    load: { open: r.open, breaching: r.breaching, solvedWeek: r.solved_week, retest: r.retest },
    ...(full ? { email: r.email, active: r.active, mfaEnrolled: r.mfa } : {}),
  });
  async function listAgents(ctx) {
    const a = await requireAgent(ctx);
    sendJson(ctx.res, 200, { agents: (await agentRows(a.admin)).map((r) => agentShape(r, a.admin)) });
  }
  async function setQueues(db, userId, ids) {
    if (!Array.isArray(ids) || ids.length > 50 || !ids.every(Number.isInteger)) throw bad('queueIds must be a list of queue ids.', 'invalid_queue');
    const known = (await q('SELECT id FROM cs_queues WHERE id = ANY($1)', [ids], db)).map((r) => r.id);
    if (known.length !== new Set(ids).size) throw bad('Unknown queue.', 'invalid_queue');
    await db.query('DELETE FROM cs_agent_queues WHERE user_id = $1', [userId]);
    if (known.length) await db.query('INSERT INTO cs_agent_queues (user_id, queue_id) SELECT $1, unnest($2::int[])', [userId, known]);
  }
  async function guardLastCsAdmin(db, userId) {
    const others = await q(`SELECT 1 FROM cs_agents WHERE role = 'admin' AND active AND user_id <> $1 FOR UPDATE`, [userId], db);
    if (!others.length) throw new HttpError(409, 'last_admin', 'There must always be at least one support admin.');
  }
  async function addAgent(ctx) {
    const a = await requireAgent(ctx, { roles: ['admin'] });
    const body = await ctx.body();
    const mail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const role = body.role ?? 'agent';
    if (!ROLES.includes(role)) throw bad('Role must be agent, lead or admin.', 'invalid_role');
    const [u] = await q(`SELECT id, name FROM users WHERE email = $1 AND status = 'approved'`, [mail]);
    if (!u) throw bad('Add someone who already has an approved account here.', 'unknown_user');
    const name = textField(body.displayName ?? u.name, 'Display name', { min: 1, max: 80 });
    let created = false;
    await withTx(pool, async (db) => {
      // Every approved user already has a row (one team): adding them again updates it and turns it on.
      const [old] = await q('SELECT role FROM cs_agents WHERE user_id = $1 FOR UPDATE', [u.id], db);
      if (old && old.role === 'admin' && role !== 'admin') await guardLastCsAdmin(db, u.id);
      await db.query(
        `INSERT INTO cs_agents (user_id, role, display_name) VALUES ($1, $2, $3)
         ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name, active = true, updated_at = now()`,
        [u.id, role, name]);
      if (body.queueIds !== undefined) await setQueues(db, u.id, body.queueIds);
      await addEvent(db, null, a.userId, 'agent', { to: u.id, detail: { action: old ? 'update' : 'add', role } });
      await audit(db, a.userId, old ? 'cs_agent_edit' : 'cs_agent_add', u.id, { role });
      created = !old;
    });
    sendJson(ctx.res, created ? 201 : 200, { agent: agentShape((await agentRows(true)).find((r) => r.user_id === u.id), true) });
  }
  async function editAgent(ctx, id) {
    const a = await requireAgent(ctx, { roles: ['admin'] });
    if (!UUID_RE.test(id)) throw notFound('member');
    const body = await ctx.body();
    await withTx(pool, async (db) => {
      const [t] = await q('SELECT * FROM cs_agents WHERE user_id = $1 FOR UPDATE', [id], db);
      if (!t) throw notFound('member');
      const sets = [], params = [id], changes = {};
      if (body.role !== undefined) {
        if (!ROLES.includes(body.role)) throw bad('Role must be agent, lead or admin.', 'invalid_role');
        if (t.role === 'admin' && body.role !== 'admin') await guardLastCsAdmin(db, id);
        params.push(body.role); sets.push(`role = $${params.length}`); changes.role = body.role;
      }
      if (body.displayName !== undefined) { params.push(textField(body.displayName, 'Display name', { min: 1, max: 80 })); sets.push(`display_name = $${params.length}`); changes.displayName = true; }
      for (const k of ['active', 'away']) {
        if (body[k] === undefined) continue;
        if (typeof body[k] !== 'boolean') throw bad(`${k} must be true or false.`);
        if (k === 'active' && !body.active && t.role === 'admin') await guardLastCsAdmin(db, id);
        params.push(body[k]); sets.push(`${k} = $${params.length}`); changes[k] = body[k];
      }
      if (sets.length) await db.query(`UPDATE cs_agents SET ${sets.join(', ')}, updated_at = now() WHERE user_id = $1`, params);
      if (body.queueIds !== undefined) { await setQueues(db, id, body.queueIds); changes.queues = body.queueIds; }
      await addEvent(db, null, a.userId, 'agent', { to: id, detail: { action: 'edit', ...changes } });
      await audit(db, a.userId, 'cs_agent_edit', id, changes);
    });
    sendJson(ctx.res, 200, { agent: agentShape((await agentRows(true)).find((r) => r.user_id === id), true) });
  }
  async function resetAgentMfa(ctx, id) {
    const a = await requireAgent(ctx, { roles: ['admin'] });
    if (!UUID_RE.test(id)) throw notFound('member');
    await withTx(pool, async (db) => {
      const r = await q(`UPDATE users SET totp_secret_enc = NULL, mfa_enabled_at = NULL, mfa_recovery = '{}', mfa_last_step = NULL
                         WHERE id = $1 AND EXISTS (SELECT 1 FROM cs_agents WHERE user_id = $1) RETURNING id`, [id], db);
      if (!r.length) throw notFound('member');
      await db.query('UPDATE sessions SET mfa_at = NULL WHERE user_id = $1', [id]);
      await audit(db, a.userId, 'mfa_reset', id);
    });
    sendEmpty(ctx.res);
  }

  // ---------- stats, badges ----------
  async function stats(ctx) {
    await requireAgent(ctx, { roles: ['lead', 'admin'] });
    let tz = ctx.url.searchParams.get('tz') || 'UTC';
    if (!/^[A-Za-z0-9_+\-/]{1,64}$/.test(tz) || !(await q('SELECT 1 FROM pg_timezone_names WHERE name = $1', [tz])).length) tz = 'UTC';
    const [s] = await q(`
      SELECT count(*) FILTER (WHERE status = 'new' AND assignee_id IS NULL)::int AS new_unassigned,
             count(*) FILTER (WHERE status = 'open')::int AS open,
             count(*) FILTER (WHERE status = 'pending')::int AS pending,
             count(*) FILTER (WHERE status = 'on_hold')::int AS on_hold,
             count(*) FILTER (WHERE ${BREACHING_SQL('t')})::int AS breaching,
             count(*) FILTER (WHERE solved_at >= date_trunc('day', now() AT TIME ZONE $1) AT TIME ZONE $1)::int AS solved_today,
             percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first_response_at - created_at))
               FILTER (WHERE created_at > now() - interval '7 days' AND first_response_at IS NOT NULL) AS median_first_s,
             count(*) FILTER (WHERE csat = 'good' AND csat_at > now() - interval '30 days')::int AS csat_good,
             count(*) FILTER (WHERE csat = 'bad' AND csat_at > now() - interval '30 days')::int AS csat_bad
      FROM cs_tickets t`, [tz]);
    const rated = s.csat_good + s.csat_bad;
    sendJson(ctx.res, 200, {
      newUnassigned: s.new_unassigned, open: s.open, pending: s.pending, onHold: s.on_hold, breaching: s.breaching, solvedToday: s.solved_today,
      medianFirstResponseMin7d: s.median_first_s === null ? null : Math.round(Number(s.median_first_s) / 60),
      csat30d: { good: s.csat_good, bad: s.csat_bad, percent: rated ? Math.round((100 * s.csat_good) / rated) : null },
      members: (await agentRows(false)).map((r) => ({ userId: r.user_id, displayName: r.display_name, away: r.away, open: r.open, breaching: r.breaching, solvedWeek: r.solved_week, retest: r.retest })),
    });
  }

  // Counts only, so no fresh two-step check is needed (a tester's sidebar badge works before it).
  async function badges(ctx) {
    const a = await requireAgent(ctx, { mfa: false });
    const vis = a.lead ? 'true' : AGENT_VISIBLE_SQL('$1');
    const [b] = await q(`
      SELECT count(*) FILTER (WHERE t.assignee_id IS NULL AND t.status = ANY($2))::int AS unassigned,
             count(*) FILTER (WHERE t.assignee_id IS NULL AND t.status = ANY($2)
               AND t.created_at > coalesce((SELECT seen_at FROM cs_seen WHERE user_id = $1 AND scope = 'unassigned'), '-infinity'))::int AS unassigned_new,
             count(*) FILTER (WHERE t.assignee_id = $1 AND t.status = ANY($2))::int AS mine,
             count(*) FILTER (WHERE t.assignee_id = $1 AND t.status = ANY($2)
               AND t.assigned_at > coalesce((SELECT seen_at FROM cs_seen WHERE user_id = $1 AND scope = 'mine'), '-infinity'))::int AS assigned_new,
             count(*) FILTER (WHERE t.retest_assignee_id = $1 AND t.retest_state = 'assigned' AND t.status = ANY($2))::int AS retest,
             count(*) FILTER (WHERE t.retest_assignee_id = $1 AND t.retest_state = 'assigned' AND t.status = ANY($2)
               AND t.retest_assigned_at > coalesce((SELECT seen_at FROM cs_seen WHERE user_id = $1 AND scope = 'retest'), '-infinity'))::int AS retest_new,
             count(*) FILTER (WHERE t.assignee_id = $1 AND t.retest_state = 'failed' AND t.status = ANY($2))::int AS retest_failed
      FROM cs_tickets t WHERE ${vis}`, [a.userId, OPEN_STATUSES]);
    sendJson(ctx.res, 200, {
      unassigned: b.unassigned, unassignedNew: b.unassigned_new, mine: b.mine, assignedToYouNew: b.assigned_new,
      retest: b.retest, retestNew: b.retest_new, retestFailed: b.retest_failed,
    });
  }
  async function seen(ctx) {
    const a = await requireAgent(ctx, { mfa: false }); // clears the caller's own badge counts only
    const scope = (await ctx.body()).scope;
    if (!['unassigned', 'mine', 'retest'].includes(scope)) throw bad('scope must be unassigned, mine or retest.');
    await q(`INSERT INTO cs_seen (user_id, scope) VALUES ($1, $2) ON CONFLICT (user_id, scope) DO UPDATE SET seen_at = now()`, [a.userId, scope]);
    sendEmpty(ctx.res);
  }

  // ---------- link health ----------
  async function linkHealth(ctx) {
    await requireAgent(ctx, { roles: ['admin'] });
    const [c] = await q(`SELECT count(*) FILTER (WHERE status = 'pending')::int AS pending, count(*) FILTER (WHERE status = 'failed')::int AS failed,
                               count(*) FILTER (WHERE status = 'delivered' AND delivered_at > now() - interval '24 hours')::int AS delivered24h
                        FROM cs_outbox`);
    const [st] = await q('SELECT last_in_at, last_out_at, last_pull_at FROM cs_link_state WHERE id = 1');
    const failed = await q(
      `SELECT o.event_id, o.message_id, o.kind, o.attempts, o.last_error, o.created_at, t.number FROM cs_outbox o LEFT JOIN cs_tickets t ON t.id = o.ticket_id
       WHERE o.status = 'failed' ORDER BY o.seq_no DESC LIMIT 100`);
    sendJson(ctx.res, 200, {
      inboundEnabled: cfg.inbound, outboundEnabled: cfg.outbound,
      outbox: c, lastInAt: iso(st?.last_in_at), lastOutAt: iso(st?.last_out_at), lastPullAt: iso(st?.last_pull_at),
      failed: failed.map((f) => ({ eventId: f.event_id, messageId: f.message_id ?? null, kind: f.kind, ticketKey: f.number ? ticketKey(f.number) : null, attempts: f.attempts, lastError: f.last_error, createdAt: iso(f.created_at) })),
    });
  }
  async function retry(ctx, eventId) {
    const a = await requireAgent(ctx);
    if (!UUID_RE.test(eventId)) throw notFound('event');
    limitWrite(a);
    await withTx(pool, async (db) => {
      const [o] = await q(`SELECT o.ticket_id, t.number FROM cs_outbox o LEFT JOIN cs_tickets t ON t.id = o.ticket_id WHERE o.event_id = $1 AND o.status = 'failed'`, [eventId], db);
      if (!o) throw notFound('undelivered event');
      if (!a.admin) {
        // Agents retry events of tickets they work (the "Not delivered · Retry" on their reply).
        const [t] = o.ticket_id ? await q('SELECT * FROM cs_tickets WHERE id = $1', [o.ticket_id], db) : [];
        if (!t || !(await canSee(a, t, db)) || (!a.lead && t.assignee_id !== a.userId)) throw notFound('undelivered event');
      }
      await retryOutbox(db, eventId);
      if (o.ticket_id) await addEvent(db, o.ticket_id, a.userId, 'retry', { detail: { event_id: eventId } });
    });
    sendEmpty(ctx.res);
  }
  // Sends a signed ping straight away and reports the answer (Link health -> Test connection).
  async function linkTest(ctx) {
    await requireAgent(ctx, { roles: ['admin'] });
    if (!cfg.outbound) throw new HttpError(503, 'link_disabled', 'The link to Bodhinox Chat is turned off.');
    const envelope = { event_id: randomUUID(), kind: 'ping', occurred_at: new Date().toISOString(), account_id: null, conversation_id: null, seq: null, data: {} };
    let result;
    try {
      const r = await postSigned(cfg, '/api/support-link/v1/events', envelope);
      await r.arrayBuffer().catch(() => {});
      result = { ok: r.ok, status: r.status };
    } catch (err) {
      result = { ok: false, error: err && err.name === 'TimeoutError' ? 'timeout' : 'network' };
    }
    sendJson(ctx.res, 200, result);
  }

  const routes = [
    ['GET', /^\/api\/cs\/me$/, me],
    ['PATCH', /^\/api\/cs\/me$/, setMyAway],
    ['POST', /^\/api\/cs\/mfa\/enroll$/, mfaEnroll],
    ['POST', /^\/api\/cs\/mfa\/confirm$/, mfaConfirm],
    ['POST', /^\/api\/cs\/mfa\/verify$/, mfaVerify],
    ['POST', /^\/api\/cs\/mfa\/recovery-codes$/, mfaNewRecovery],
    ['GET', /^\/api\/cs\/tickets$/, listTickets],
    ['POST', /^\/api\/cs\/tickets\/bulk-assign$/, bulkAssign],
    ['GET', /^\/api\/cs\/tickets\/([^/]+)$/, getTicket],
    ['PATCH', /^\/api\/cs\/tickets\/([^/]+)$/, editTicket],
    ['POST', /^\/api\/cs\/tickets\/([^/]+)\/reply$/, reply],
    ['POST', /^\/api\/cs\/tickets\/([^/]+)\/notes$/, note],
    ['POST', /^\/api\/cs\/tickets\/([^/]+)\/status$/, changeStatus],
    ['POST', /^\/api\/cs\/tickets\/([^/]+)\/assign$/, assign],
    ['POST', /^\/api\/cs\/tickets\/([^/]+)\/reassign$/, reassign],
    ['POST', /^\/api\/cs\/tickets\/([^/]+)\/duplicate$/, duplicate],
    ['POST', /^\/api\/cs\/tickets\/([^/]+)\/retest$/, sendForRetest],
    ['POST', /^\/api\/cs\/tickets\/([^/]+)\/retest-result$/, retestResult],
    ['GET', /^\/api\/cs\/retests\/mine$/, myRetests],
    ['GET', /^\/api\/cs\/attachments\/([^/]+)$/, attachment],
    ['GET', /^\/api\/cs\/macros$/, listMacros],
    ['POST', /^\/api\/cs\/macros$/, createMacro],
    ['PATCH', /^\/api\/cs\/macros\/([^/]+)$/, editMacro],
    ['DELETE', /^\/api\/cs\/macros\/([^/]+)$/, deleteMacro],
    ['POST', /^\/api\/cs\/macros\/([^/]+)\/render$/, renderMacro],
    ['GET', /^\/api\/cs\/queues$/, listQueues],
    ['GET', /^\/api\/cs\/sla$/, getSla],
    ['PUT', /^\/api\/cs\/sla$/, putSla],
    ['GET', /^\/api\/cs\/agents$/, listAgents],
    ['POST', /^\/api\/cs\/agents$/, addAgent],
    ['PATCH', /^\/api\/cs\/agents\/([^/]+)$/, editAgent],
    ['POST', /^\/api\/cs\/agents\/([^/]+)\/mfa-reset$/, resetAgentMfa],
    ['GET', /^\/api\/cs\/stats$/, stats],
    ['GET', /^\/api\/cs\/badges$/, badges],
    ['POST', /^\/api\/cs\/seen$/, seen],
    ['GET', /^\/api\/cs\/link\/health$/, linkHealth],
    ['POST', /^\/api\/cs\/link\/outbox\/([^/]+)\/retry$/, retry],
    ['POST', /^\/api\/cs\/link\/test$/, linkTest],
  ];

  // Sign-out ends every session of a support member (§5), not just this browser's. Testers (agent, no
  // queues: on the team only to retest) keep the tester behaviour: only this browser signs out, and
  // with it that session's two-step check.
  async function onLogout(userId) {
    const r = await q(
      `SELECT 1 FROM cs_agents a WHERE a.user_id = $1
         AND (a.role <> 'agent' OR EXISTS (SELECT 1 FROM cs_agent_queues WHERE user_id = a.user_id))`, [userId]);
    if (r.length) await q('DELETE FROM sessions WHERE user_id = $1', [userId]);
  }

  return { routes, cfg, onLogout, requireAgent, CS_STATUSES, signatureHeader, SIGNATURE_HEADER, production };
}
