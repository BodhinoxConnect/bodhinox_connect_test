// The HTTP application: auth, tester and admin API, static pages.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { withTx } from './db.js';
import { hashPassword, verifyPassword, newToken, hashToken, RateLimiter } from './security.js';
import { HttpError, bad, securityHeaders, sendJson, sendEmpty, sendError, readJson, parseCookies, sessionCookie } from './http.js';
import { toCsv } from './csv.js';
import { createCs } from './cs/routes.js';
import { OPEN_STATUSES as CS_OPEN_STATUSES } from './cs/core.js';
import { createLinkHandler } from './cs/link.js';

const COOKIE = 'sop_session';
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 3600 * 1000;
const TOUCH_MS = 5 * 60 * 1000; // refresh the sliding expiry at most every 5 minutes
const STATUSES = ['notrun', 'pass', 'fail', 'blocked', 'pending'];
// Results whose notes and screenshots every approved user may read.
const SHARED_STATUSES = ['fail', 'blocked', 'pending'];
// "Decided" results: the only ones that count as run, done or coverage. Pending is not decided.
const DECIDED_SQL = `status IN ('pass', 'fail', 'blocked')`;
const SHOT_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const SHOT_MAX_BYTES = 2 * 1024 * 1024;
const SHOTS_PER_TEST = 12;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TEST_PAGE = 100;
const TICKET_PAGE = 100;
const SHOTS_PER_TICKET = 12;
const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const TICKET_STATUSES = ['open', 'in_progress', 'retest', 'reopened', 'closed'];
const KINDS = ['bug', 'feature'];
const CLOSE_REASONS = { bug: ['fixed', 'wont_fix', 'duplicate', 'not_a_bug'], feature: ['done', 'wont_do', 'duplicate', 'already_exists'] };
const PASS_REASON = { bug: 'fixed', feature: 'done' };
const PRIORITIES = ['must', 'should', 'nice'];
const FREQUENCIES = ['always', 'sometimes', 'once'];
// The structured fields of each kind: [key, label, max length, required].
const DETAIL_FIELDS = {
  bug: [
    ['steps', 'Steps to reproduce', 4000, true],
    ['expected', 'Expected result', 2000, true],
    ['actual', 'Actual result', 2000, true],
    ['frequency', 'How often', 20, true],
    ['environment', 'Environment', 300, false],
    ['account', 'Account or role used', 200, false],
  ],
  feature: [
    ['problem', 'Problem or need', 4000, true],
    ['proposal', 'What it should do', 4000, true],
    ['users', 'Who needs it', 300, false],
    ['benefit', 'Why it matters', 2000, false],
    ['acceptance', 'How we will know it is done', 4000, false],
    ['examples', 'Examples or links', 1000, false],
  ],
};
const STATUS_LABELS = {
  bug: { open: 'open', in_progress: 'in progress', retest: 'ready for retest', reopened: 'reopened', closed: 'closed' },
  feature: { open: 'submitted', in_progress: 'in progress', retest: 'ready to verify', reopened: 'reopened', closed: 'closed' },
};
const KEY_PREFIX = { bug: 'BUG', feature: 'FEAT' };
const ticketKey = (n, kind = 'bug') => `${KEY_PREFIX[kind] || 'BUG'}-${String(n).padStart(4, '0')}`;
// SQL for a ticket's key, matching ticketKey().
const KEY_SQL = `(CASE WHEN t.kind = 'feature' THEN 'FEAT-' ELSE 'BUG-' END || lpad(t.number::text, 4, '0'))`;
// One ticket row with the names and counts the API returns. Callers append WHERE / ORDER BY.
const TICKET_SELECT = `
  SELECT t.*, ru.name AS reporter_name, au.name AS assignee_name, cu.name AS closed_by_name,
         (SELECT count(*)::int FROM screenshots s WHERE s.ticket_id = t.id) AS shot_count,
         (SELECT count(*)::int FROM ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'comment') AS comment_count
  FROM tickets t
  LEFT JOIN users ru ON ru.id = t.reporter_id
  LEFT JOIN users au ON au.id = t.assignee_id
  LEFT JOIN users cu ON cu.id = t.closed_by`;

// ---------- validation helpers ----------
function text(value, field, { min = 0, max, trim = true, optional = false } = {}) {
  if (value === undefined || value === null) {
    if (optional) return '';
    throw bad(`${field} is required.`);
  }
  if (typeof value !== 'string') throw bad(`${field} must be text.`);
  const s = trim ? value.trim() : value;
  if (s.length < min) throw bad(min <= 1 ? `${field} is required.` : `${field} must be at least ${min} characters.`);
  if (max && s.length > max) throw bad(`${field} must be at most ${max} characters.`);
  return s;
}
// A 400 that names the request field it is about ("title", "details.steps"), for inline messages.
const badField = (field, message, code = 'invalid') => new HttpError(400, code, message, { field });
function fieldText(value, field, label, opts) {
  try { return text(value, label, opts); } catch (err) { err.extra = { ...(err.extra || {}), field }; throw err; }
}
const given = (v) => v !== undefined && v !== null && v !== '';
// The details object of a ticket with every field of its kind present ('' when not set).
function fullDetails(kind, d) {
  const src = d && typeof d === 'object' ? d : {};
  return Object.fromEntries((DETAIL_FIELDS[kind] || DETAIL_FIELDS.bug).map(([k]) => [k, typeof src[k] === 'string' ? src[k] : '']));
}
// Validates a details object for a kind. With partial, only the keys present are checked and returned.
function parseDetails(kind, value, { partial = false } = {}) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw badField('details', 'details must be an object.', 'invalid_details');
  const fields = DETAIL_FIELDS[kind];
  const known = new Set(fields.map(([k]) => k));
  for (const k of Object.keys(value)) {
    if (!known.has(k)) throw badField(`details.${k}`, `"${k}" is not a field of a ${kind === 'feature' ? 'feature request' : 'bug report'}.`, 'unknown_detail');
  }
  const out = {};
  for (const [key, label, max, required] of fields) {
    if (partial && value[key] === undefined) continue;
    if (key === 'frequency') {
      if (!FREQUENCIES.includes(value[key])) throw badField('details.frequency', 'How often must be always, sometimes or once.', 'invalid_frequency');
      out[key] = value[key];
      continue;
    }
    out[key] = fieldText(value[key], `details.${key}`, label, { min: required ? 1 : 0, max, optional: !required });
  }
  return out;
}
function email(value) {
  const e = text(value, 'Email', { min: 3, max: 254 }).toLowerCase();
  if (!EMAIL_RE.test(e)) throw bad('Enter a valid email address.');
  return e;
}
const password = (value, field = 'Password') => text(value, field, { min: 10, max: 1024, trim: false });
function int(value, field, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) throw bad(`${field} must be a whole number from ${min} to ${max}.`);
  return value;
}
const iso = (d) => (d ? new Date(d).toISOString() : null);

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, mustChangePassword: u.must_change_password };
}
function adminUser(u) {
  return {
    ...publicUser(u),
    createdAt: iso(u.created_at), approvedAt: iso(u.approved_at),
    lastLoginAt: iso(u.last_login_at), lastActiveAt: iso(u.last_active_at),
  };
}
// Admins see every ticket; testers see the ones they reported or are assigned to.
const canSeeTicket = (user, t) => user.role === 'admin' || t.reporter_id === user.id || t.assignee_id === user.id;
function shotMeta(s) {
  return { id: s.id, name: s.name, size: s.size, width: s.width, height: s.height };
}

// Checks that the bytes really are the declared image type.
function looksLike(mime, buf) {
  if (mime === 'image/png') return buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === 'image/jpeg') return buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === 'image/webp') return buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP';
  return false;
}

// Validates a screenshot upload body: { name, mime, width, height, dataBase64 }.
function parseShot(body) {
  if (!SHOT_MIMES.includes(body.mime)) throw new HttpError(415, 'unsupported_type', 'Screenshots must be JPEG, PNG or WebP.');
  const name = text(body.name ?? 'screenshot', 'Name', { min: 1, max: 200 });
  const width = int(body.width, 'Width', 1, 30000);
  const height = int(body.height, 'Height', 1, 30000);
  if (typeof body.dataBase64 !== 'string') throw bad('dataBase64 is required.');
  const b64 = body.dataBase64.replace(/^data:[^,]*;base64,/, '');
  if (!b64 || b64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) throw bad('dataBase64 is not valid base64.');
  const data = Buffer.from(b64, 'base64');
  if (data.length > SHOT_MAX_BYTES) throw new HttpError(413, 'too_large', 'A screenshot can be at most 2 MB.');
  if (!looksLike(body.mime, data)) throw new HttpError(415, 'unsupported_type', 'The file is not a valid image of the stated type.');
  return { name, mime: body.mime, width, height, data };
}

// ---------- static files ----------
const SUPPORT_TICKET_RE = /^\/support\/tickets\/[A-Za-z0-9-]{1,20}$/;
function loadStatic(publicDir) {
  const files = new Map();
  const add = (route, file, type) => {
    const path = join(publicDir, file);
    if (!existsSync(path)) return;
    const body = readFileSync(path);
    files.set(route, { body, gz: gzipSync(body), type, etag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 27)}"` });
  };
  if (publicDir) {
    add('/', 'index.html', 'text/html; charset=utf-8');
    add('/admin', 'admin.html', 'text/html; charset=utf-8');
    add('/support', 'support.html', 'text/html; charset=utf-8');
    add('/content.json', 'content.json', 'application/json; charset=utf-8');
  }
  return files;
}

// Guide screenshots: public/shots/<moduleId>/<file>, read once at startup (the build rewrites the
// folder, and a deploy restarts the server). Only names matching SHOT_PATH_RE are ever loaded or
// served, so a request path never reaches the file system.
const SHOT_PATH_RE = /^\/shots\/([a-z0-9][a-z0-9-]*)\/([a-z0-9-]+\.(webp|png|jpg))$/;
const SHOT_TYPES = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
function loadGuideShots(publicDir) {
  const files = new Map();
  const root = publicDir ? join(publicDir, 'shots') : null;
  if (!root || !existsSync(root)) return files;
  for (const dir of readdirSync(root)) {
    const dirPath = join(root, dir);
    if (!statSync(dirPath).isDirectory()) continue;
    for (const name of readdirSync(dirPath)) {
      const m = SHOT_PATH_RE.exec(`/shots/${dir}/${name}`);
      const path = join(dirPath, name);
      if (!m || !statSync(path).isFile()) continue;
      const body = readFileSync(path);
      files.set(`/shots/${dir}/${name}`, { body, type: SHOT_TYPES[m[3]], etag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 27)}"` });
    }
  }
  return files;
}

function serveStatic(req, res, file) {
  res.setHeader('Content-Type', file.type);
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('ETag', file.etag);
  res.setHeader('Vary', 'Accept-Encoding');
  if (req.headers['if-none-match'] === file.etag) { res.statusCode = 304; res.end(); return; }
  const gzip = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
  const body = gzip ? file.gz : file.body;
  if (gzip) res.setHeader('Content-Encoding', 'gzip');
  res.setHeader('Content-Length', body.length);
  res.statusCode = 200;
  res.end(req.method === 'HEAD' ? undefined : body);
}

// ---------- app ----------
export function createApp({ pool, content, publicDir, publicUrl, production = false, trustProxy = production, superAdminEmail, limiter, ticketLimiter: ticketLimiterOption, linkLimiter, env = {} }) {
  const statics = loadStatic(publicDir);
  const guideShots = loadGuideShots(publicDir);
  const rateLimiter = limiter || new RateLimiter();
  // New accounts per network, whatever the email: stops one source filling the approval queue.
  const signupLimiter = new RateLimiter({ max: 20, windowMs: 60 * 60 * 1000 });
  // PUBLIC_URL may list several addresses, comma-separated (e.g. a custom domain and the Railway one).
  const siteOrigins = publicUrl ? String(publicUrl).split(',').map((s) => s.trim()).filter(Boolean).map((u) => new URL(u).origin) : [];
  const bootstrapEmail = superAdminEmail ? superAdminEmail.trim().toLowerCase() : null;
  const q = async (sql, params, db = pool) => (await db.query(sql, params)).rows;
  const audit = (db, actorId, action, targetId, detail = {}) =>
    db.query('INSERT INTO audit (actor_id, action, target_user_id, detail) VALUES ($1, $2, $3, $4)', [actorId, action, targetId, JSON.stringify(detail)]);

  function clientIp(req) {
    if (trustProxy) {
      const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (xff.length) return xff[xff.length - 1];
    }
    return req.socket.remoteAddress || 'unknown';
  }

  // The first PUBLIC_URL address is the app. Every other listed address is an old one: it only shows
  // a "moved" notice (no sign-in, no data), so the app works at one address only.
  const mainOrigin = siteOrigins[0] || null;
  const movedHosts = siteOrigins.slice(1).map((o) => new URL(o).host.toLowerCase());
  function movedNotice(res, path) {
    res.setHeader('Cache-Control', 'no-store');
    if (path.startsWith('/api/')) {
      res.statusCode = 410;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'moved', message: `The Quality Hub has moved to ${mainOrigin}. Open it there and sign in.` }));
      return;
    }
    const to = mainOrigin + (path === '/admin' || path === '/support' ? path : '/');
    res.statusCode = 410;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Quality Hub has moved</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f5f7;color:#1d1d1f;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
@media (prefers-color-scheme:dark){body{background:#000;color:#f5f5f7}.card{background:#1c1c1e!important}}
.card{background:#fff;border-radius:18px;padding:36px 32px;max-width:440px;margin:16px;text-align:center;box-shadow:0 4px 24px rgba(0,0,0,.08)}
h1{font-size:24px;margin:0 0 8px}p{margin:0 0 22px;color:#86868b}
a.btn{display:inline-block;background:#0071e3;color:#fff;text-decoration:none;border-radius:980px;padding:11px 22px;font-weight:600}
.addr{display:block;margin-top:14px;font-size:14px;color:#86868b}</style></head><body><main class="card">
<h1>Quality Hub has moved</h1><p>Bodhinox Connect Quality Hub is now at <b>${new URL(mainOrigin).host}</b>. This old address no longer works. Open the new address and sign in again.</p>
<a class="btn" href="${to}">Go to ${new URL(mainOrigin).host}</a><span class="addr">${mainOrigin}</span></main></body></html>`);
  }

  function originAllowed(req) {
    const origin = req.headers.origin;
    if (origin === undefined) return true;
    if (mainOrigin) return origin === mainOrigin;
    try { return new URL(origin).host === req.headers.host; } catch { return false; }
  }

  function setSessionCookie(res, token) {
    res.setHeader('Set-Cookie', sessionCookie(COOKIE, token, { maxAge: SESSION_DAYS * 86400, secure: production }));
  }
  function clearSessionCookie(res) {
    res.setHeader('Set-Cookie', sessionCookie(COOKIE, '', { maxAge: 0, secure: production }));
  }

  async function loadSession(ctx) {
    if (ctx.session !== undefined) return ctx.session;
    ctx.session = null;
    const token = parseCookies(ctx.req.headers.cookie)[COOKIE];
    if (!token || token.length > 100) return null;
    const hash = hashToken(token);
    const rows = await q(
      `SELECT s.id AS session_id, s.last_seen_at, s.mfa_at, s.mfa_device, u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`, [hash]);
    if (!rows.length) return null;
    const row = rows[0];
    if (row.status !== 'approved') {
      await q('DELETE FROM sessions WHERE id = $1', [row.session_id]);
      return null;
    }
    if (Date.now() - new Date(row.last_seen_at).getTime() > TOUCH_MS) {
      await q(`UPDATE sessions SET last_seen_at = now(), expires_at = now() + interval '${SESSION_DAYS} days' WHERE id = $1`, [row.session_id]);
      await q('UPDATE users SET last_active_at = now() WHERE id = $1', [row.id]);
      setSessionCookie(ctx.res, token);
    }
    ctx.session = { id: row.session_id, user: row };
    return ctx.session;
  }

  async function requireUser(ctx, { allowMustChange = false } = {}) {
    const s = await loadSession(ctx);
    if (!s) throw new HttpError(401, 'unauthorized', 'Please sign in.');
    if (s.user.must_change_password && !allowMustChange) {
      throw new HttpError(403, 'password_change_required', 'Choose a new password first.');
    }
    return s.user;
  }
  async function requireAdmin(ctx) {
    const u = await requireUser(ctx);
    if (u.role !== 'admin') throw new HttpError(403, 'forbidden', 'Only admins can do this.');
    return u;
  }

  function knownTest(testId) {
    const t = content.tests.get(testId);
    if (!t) throw bad('Unknown test id.', 'unknown_test');
    return t;
  }

  async function assignmentsOf(userId) {
    return (await q('SELECT module_id FROM assignments WHERE user_id = $1 ORDER BY module_id', [userId])).map((r) => r.module_id);
  }
  // Testers with at least one assigned module may only change results in those modules; testers with
  // none may test everything; admins are never restricted. One query: true when no rows or a match.
  async function requireAssigned(user, moduleId, db = pool) {
    if (user.role === 'admin') return;
    const [{ ok }] = await q('SELECT coalesce(bool_or(module_id = $2), true) AS ok FROM assignments WHERE user_id = $1', [user.id, moduleId], db);
    if (!ok) throw new HttpError(403, 'not_assigned', "This module isn't assigned to you. Ask an admin to assign it.");
  }

  async function shotsFor(userId, testId) {
    // Result screenshots only; ticket screenshots belong to their ticket.
    const where = testId ? 'user_id = $1 AND test_id = $2 AND ticket_id IS NULL' : 'user_id = $1 AND ticket_id IS NULL';
    return q(`SELECT id, test_id, name, size, width, height FROM screenshots WHERE ${where} ORDER BY created_at`, testId ? [userId, testId] : [userId]);
  }

  function resultShape(r, userName, shots) {
    return {
      status: r ? r.status : 'notrun',
      notes: r ? r.notes : '',
      ticket: r ? r.ticket : '',
      updatedAt: r ? iso(r.updated_at) : null,
      stamp: r && r.stamp_at ? { status: r.status, at: iso(r.stamp_at), tester: userName } : null,
      shots: shots.map(shotMeta),
    };
  }

  async function userResults(user) {
    const rows = await q('SELECT test_id, status, notes, ticket, updated_at, stamp_at FROM results WHERE user_id = $1', [user.id]);
    const shots = await shotsFor(user.id);
    const byTest = new Map();
    for (const s of shots) {
      if (!byTest.has(s.test_id)) byTest.set(s.test_id, []);
      byTest.get(s.test_id).push(s);
    }
    const results = {};
    for (const r of rows) results[r.test_id] = resultShape(r, user.name, byTest.get(r.test_id) || []);
    for (const [testId, list] of byTest) if (!results[testId]) results[testId] = resultShape(null, user.name, list);
    return results;
  }

  async function userStats() {
    const rows = await q(`
      SELECT u.id, u.name, u.email, u.status, u.role, u.must_change_password, u.created_at, u.approved_at,
             u.last_login_at, u.last_active_at,
             coalesce(r.pass, 0) AS pass, coalesce(r.fail, 0) AS fail, coalesce(r.blocked, 0) AS blocked,
             coalesce(r.pending, 0) AS pending, coalesce(r.done, 0) AS done, coalesce(a.mods, '{}') AS assignments,
             coalesce(tr.n, 0) AS tickets_reported, coalesce(ta.n, 0) AS tickets_to_retest,
             ca.role AS cs_role, ca.active AS cs_active, u.mfa_enabled_at IS NOT NULL AS cs_mfa,
             coalesce(co.n, 0) AS cs_open, coalesce(cr.n, 0) AS cs_retest
      FROM users u
      LEFT JOIN (
        SELECT user_id,
               count(*) FILTER (WHERE status = 'pass')::int AS pass,
               count(*) FILTER (WHERE status = 'fail')::int AS fail,
               count(*) FILTER (WHERE status = 'blocked')::int AS blocked,
               count(*) FILTER (WHERE status = 'pending')::int AS pending,
               count(*) FILTER (WHERE ${DECIDED_SQL})::int AS done
        FROM results WHERE test_id = ANY($1) GROUP BY user_id
      ) r ON r.user_id = u.id
      LEFT JOIN (SELECT user_id, array_agg(module_id ORDER BY module_id) AS mods FROM assignments GROUP BY user_id) a ON a.user_id = u.id
      LEFT JOIN (SELECT reporter_id, count(*)::int AS n FROM tickets WHERE reporter_id IS NOT NULL GROUP BY reporter_id) tr ON tr.reporter_id = u.id
      LEFT JOIN (SELECT assignee_id, count(*)::int AS n FROM tickets WHERE status = 'retest' AND assignee_id IS NOT NULL GROUP BY assignee_id) ta
        ON ta.assignee_id = u.id
      LEFT JOIN cs_agents ca ON ca.user_id = u.id
      LEFT JOIN (SELECT assignee_id, count(*)::int AS n FROM cs_tickets WHERE status = ANY($2) AND assignee_id IS NOT NULL GROUP BY assignee_id) co
        ON co.assignee_id = u.id
      LEFT JOIN (SELECT retest_assignee_id, count(*)::int AS n FROM cs_tickets
                 WHERE retest_state = 'assigned' AND status = ANY($2) AND retest_assignee_id IS NOT NULL GROUP BY retest_assignee_id) cr
        ON cr.retest_assignee_id = u.id
      ORDER BY u.created_at`, [content.testIds, CS_OPEN_STATUSES]);
    return rows.map((u) => ({
      ...adminUser(u), pass: u.pass, fail: u.fail, blocked: u.blocked, pending: u.pending, done: u.done, assignments: u.assignments,
      ticketsReported: u.tickets_reported, ticketsToRetest: u.tickets_to_retest,
      // Customer support (one team): role, two-step set up or not, open tickets and customer retests waiting.
      support: u.cs_role ? { role: u.cs_role, active: u.cs_active, mfa: u.cs_mfa, open: u.cs_open, retest: u.cs_retest } : null,
    }));
  }

  async function loadTarget(db, id, lock = true) {
    if (!UUID_RE.test(id)) throw new HttpError(404, 'not_found', 'No such user.');
    const rows = await q(`SELECT * FROM users WHERE id = $1${lock ? ' FOR UPDATE' : ''}`, [id], db);
    if (!rows.length) throw new HttpError(404, 'not_found', 'No such user.');
    return rows[0];
  }

  // Refuses when removing `target` from the approved admins would leave none.
  async function guardLastAdmin(db, target) {
    if (target.role !== 'admin' || target.status !== 'approved') return;
    const rows = await q(`SELECT id FROM users WHERE role = 'admin' AND status = 'approved' AND id <> $1 FOR UPDATE`, [target.id], db);
    if (!rows.length) throw new HttpError(409, 'last_admin', 'There must always be at least one admin.');
  }
  function guardSelf(actor, target, what) {
    if (actor.id === target.id) throw new HttpError(409, 'self', `You cannot ${what} your own account.`);
  }

  // ---------- handlers ----------
  async function register(ctx) {
    const body = await ctx.body();
    const name = text(body.name, 'Name', { min: 1, max: 100 });
    const mail = email(body.email);
    const pw = password(body.password);
    const wait = rateLimiter.hit(`register|${clientIp(ctx.req)}|${mail}`) || signupLimiter.hit(`signup|${clientIp(ctx.req)}`);
    if (wait) throw new HttpError(429, 'rate_limited', 'Too many attempts. Try again later.', { retryAfter: wait });
    const hash = await hashPassword(pw);
    const bootstrap = bootstrapEmail !== null && mail === bootstrapEmail;
    let user;
    try {
      [user] = await q(
        `INSERT INTO users (name, email, password_hash, role, status, approved_at)
         VALUES ($1, $2, $3, $4, $5, CASE WHEN $5 = 'approved' THEN now() END) RETURNING *`,
        [name, mail, hash, bootstrap ? 'admin' : 'tester', bootstrap ? 'approved' : 'pending']);
    } catch (err) {
      if (err.code === '23505') throw new HttpError(409, 'email_taken', 'An account with this email already exists.');
      throw err;
    }
    await audit(pool, user.id, bootstrap ? 'bootstrap_admin' : 'register', user.id, { via: 'register' });
    sendJson(ctx.res, 201, { status: user.status });
  }

  async function login(ctx) {
    const body = await ctx.body();
    const mail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const pw = body.password;
    if (!mail || typeof pw !== 'string' || !pw || pw.length > 1024 || mail.length > 254) throw bad('Enter your email and password.');
    const key = `login|${clientIp(ctx.req)}|${mail}`;
    const wait = rateLimiter.hit(key);
    if (wait) throw new HttpError(429, 'rate_limited', 'Too many sign-in attempts. Try again later.', { retryAfter: wait });
    const [user] = await q('SELECT * FROM users WHERE email = $1', [mail]);
    const ok = await verifyPassword(pw, user?.password_hash);
    if (!ok) {
      await audit(pool, null, 'login_failed', user?.id ?? null, user ? {} : { email: mail });
      throw new HttpError(401, 'invalid_credentials', 'The email or password is not right.');
    }
    if (user.status !== 'approved') {
      await audit(pool, user.id, 'login_refused', user.id, { status: user.status });
      const messages = {
        pending: 'An admin must approve your account before you can test.',
        rejected: 'Your account request was not approved. Ask an admin if you think this is a mistake.',
        disabled: 'Your account is turned off. Ask an admin to turn it back on.',
      };
      throw new HttpError(403, user.status, messages[user.status]);
    }
    rateLimiter.reset(key);
    const token = newToken();
    await q(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '${SESSION_DAYS} days')`, [hashToken(token), user.id]);
    await q('UPDATE users SET last_login_at = now(), last_active_at = now() WHERE id = $1', [user.id]);
    await audit(pool, user.id, 'login', user.id);
    setSessionCookie(ctx.res, token);
    sendJson(ctx.res, 200, { user: publicUser(user) });
  }

  async function logout(ctx) {
    const token = parseCookies(ctx.req.headers.cookie)[COOKIE];
    if (token) {
      const [s] = await q('DELETE FROM sessions WHERE token_hash = $1 RETURNING user_id', [hashToken(token)]);
      if (s) await cs.onLogout(s.user_id);
    }
    clearSessionCookie(ctx.res);
    sendEmpty(ctx.res);
  }

  async function me(ctx) {
    const user = await requireUser(ctx, { allowMustChange: true });
    sendJson(ctx.res, 200, { user: publicUser(user), assignments: await assignmentsOf(user.id) });
  }

  async function changePassword(ctx) {
    const user = await requireUser(ctx, { allowMustChange: true });
    const body = await ctx.body();
    if (typeof body.current !== 'string' || !body.current) throw bad('Enter your current password.');
    const next = password(body.next, 'New password');
    if (!(await verifyPassword(body.current, user.password_hash))) {
      throw new HttpError(400, 'wrong_password', 'Your current password is not right.');
    }
    if (next === body.current) throw bad('Choose a password different from the current one.');
    const hash = await hashPassword(next);
    await withTx(pool, async (db) => {
      await db.query('UPDATE users SET password_hash = $1, must_change_password = false WHERE id = $2', [hash, user.id]);
      await db.query('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [user.id, ctx.session.id]);
      await audit(db, user.id, 'password_changed', user.id);
    });
    sendEmpty(ctx.res);
  }

  async function myResults(ctx) {
    const user = await requireUser(ctx);
    const results = await userResults(user);
    sendJson(ctx.res, 200, { results, assignments: await assignmentsOf(user.id) });
  }

  async function putResult(ctx, testId) {
    const user = await requireUser(ctx);
    const test = knownTest(testId);
    await requireAssigned(user, test.moduleId);
    const body = await ctx.body();
    if (!STATUSES.includes(body.status)) throw bad('Status must be notrun, pass, fail, blocked or pending.');
    const notes = text(body.notes, 'Notes', { max: 8000, trim: false, optional: true });
    const ticket = text(body.ticket, 'Ticket', { max: 300, optional: true });
    let at = new Date();
    if (body.updatedAt !== undefined && body.updatedAt !== null) {
      const parsed = typeof body.updatedAt === 'string' ? new Date(body.updatedAt) : new Date(NaN);
      if (Number.isNaN(parsed.getTime())) throw bad('updatedAt must be a date and time.');
      // A client clock far in the future must not lock the row; never store a time after now.
      if (parsed < at) at = parsed;
    }
    const outcome = await withTx(pool, async (db) => {
      const [old] = await q('SELECT * FROM results WHERE user_id = $1 AND test_id = $2 FOR UPDATE', [user.id, testId], db);
      if (old && new Date(old.updated_at) >= at) return { row: old, applied: false };
      // A change made before the module was reset (for example one queued offline) is not applied.
      const [reset] = await q('SELECT reset_at FROM module_resets WHERE module_id = $1', [test.moduleId], db);
      if (reset && at <= new Date(reset.reset_at)) return { row: old || null, applied: false };
      const changed = (old ? old.status : 'notrun') !== body.status;
      const stampAt = changed ? (body.status === 'notrun' ? null : at) : (old ? old.stamp_at : null);
      const [row] = await q(
        `INSERT INTO results (user_id, test_id, module_id, status, notes, ticket, updated_at, stamp_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (user_id, test_id) DO UPDATE SET module_id = EXCLUDED.module_id, status = EXCLUDED.status,
           notes = EXCLUDED.notes, ticket = EXCLUDED.ticket, updated_at = EXCLUDED.updated_at, stamp_at = EXCLUDED.stamp_at,
           -- The owner rewriting their note removes an admin's "edited by" mark.
           note_edited_at = CASE WHEN results.notes IS DISTINCT FROM EXCLUDED.notes THEN NULL ELSE results.note_edited_at END,
           note_edited_by = CASE WHEN results.notes IS DISTINCT FROM EXCLUDED.notes THEN NULL ELSE results.note_edited_by END
         RETURNING *`, [user.id, testId, test.moduleId, body.status, notes, ticket, at, stampAt], db);
      if (changed) {
        await db.query('INSERT INTO result_history (user_id, test_id, module_id, status, at) VALUES ($1, $2, $3, $4, $5)',
          [user.id, testId, test.moduleId, body.status, at]);
      }
      await db.query('UPDATE users SET last_active_at = now() WHERE id = $1', [user.id]);
      return { row, applied: true };
    });
    const shots = await shotsFor(user.id, testId);
    sendJson(ctx.res, 200, { result: resultShape(outcome.row, user.name, shots), applied: outcome.applied });
  }

  async function uploadShot(ctx, testId) {
    const user = await requireUser(ctx);
    await requireAssigned(user, knownTest(testId).moduleId);
    const { name, mime, width, height, data } = parseShot(await ctx.body());
    const shot = await withTx(pool, async (db) => {
      await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${user.id}|${testId}`]);
      const [{ n }] = await q('SELECT count(*)::int AS n FROM screenshots WHERE user_id = $1 AND test_id = $2 AND ticket_id IS NULL', [user.id, testId], db);
      if (n >= SHOTS_PER_TEST) throw new HttpError(409, 'too_many', `A test can have at most ${SHOTS_PER_TEST} screenshots.`);
      const [row] = await q(
        `INSERT INTO screenshots (user_id, test_id, name, mime, width, height, size, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, name, size, width, height`,
        [user.id, testId, name, mime, width, height, data.length, data], db);
      await db.query('UPDATE users SET last_active_at = now() WHERE id = $1', [user.id]);
      return row;
    });
    sendJson(ctx.res, 201, { shot: shotMeta(shot) });
  }

  async function deleteShot(ctx, id) {
    const user = await requireUser(ctx);
    if (!UUID_RE.test(id)) throw new HttpError(404, 'not_found', 'No such screenshot.');
    const [shot] = await q('SELECT test_id FROM screenshots WHERE id = $1 AND user_id = $2 AND ticket_id IS NULL', [id, user.id]);
    if (!shot) throw new HttpError(404, 'not_found', 'No such screenshot.');
    const test = content.tests.get(shot.test_id);
    if (test) await requireAssigned(user, test.moduleId); // shots of tests no longer in the guide stay deletable
    const rows = await q('DELETE FROM screenshots WHERE id = $1 AND user_id = $2 AND ticket_id IS NULL RETURNING id', [id, user.id]);
    if (!rows.length) throw new HttpError(404, 'not_found', 'No such screenshot.');
    sendEmpty(ctx.res);
  }

  // GET /shots/<moduleId>/<file>: a guide screenshot, for signed-in approved users only.
  async function guideShot(ctx, path) {
    await requireUser(ctx, { allowMustChange: true });
    const file = SHOT_PATH_RE.test(path) ? guideShots.get(path) : undefined;
    if (!file) throw new HttpError(404, 'not_found', 'No such picture.');
    const { req, res } = ctx;
    res.setHeader('Content-Type', file.type);
    res.setHeader('Cache-Control', 'private, max-age=604800');
    res.setHeader('ETag', file.etag);
    if (req.headers['if-none-match'] === file.etag) { res.statusCode = 304; res.end(); return; }
    res.setHeader('Content-Length', file.body.length);
    res.statusCode = 200;
    res.end(req.method === 'HEAD' ? undefined : file.body);
  }

  async function getShot(ctx, id) {
    const user = await requireUser(ctx);
    if (!UUID_RE.test(id)) throw new HttpError(404, 'not_found', 'No such screenshot.');
    // A result screenshot is shared while its result is fail, blocked or pending (approved owner only).
    const [shot] = await q(
      `SELECT s.user_id, s.mime, s.data, s.ticket_id, t.reporter_id, t.assignee_id,
              (s.ticket_id IS NULL AND r.status = ANY($2) AND ou.status = 'approved') AS shared
       FROM screenshots s LEFT JOIN tickets t ON t.id = s.ticket_id
       LEFT JOIN results r ON r.user_id = s.user_id AND r.test_id = s.test_id
       LEFT JOIN users ou ON ou.id = s.user_id
       WHERE s.id = $1`, [id, SHARED_STATUSES]);
    const allowed = shot && (shot.user_id === user.id || user.role === 'admin'
      || (shot.ticket_id && canSeeTicket(user, shot)) || shot.shared === true);
    if (!allowed) throw new HttpError(404, 'not_found', 'No such screenshot.');
    const res = ctx.res;
    res.statusCode = 200;
    res.setHeader('Content-Type', shot.mime);
    res.setHeader('Content-Length', shot.data.length);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('Content-Disposition', 'inline');
    res.end(ctx.req.method === 'HEAD' ? undefined : shot.data);
  }

  // One result row as the team view shows it. Notes and screenshots only for shared statuses, unless
  // `all` (an admin's own edit response).
  const TEAM_SELECT = `
    SELECT r.user_id, u.name, r.status, coalesce(r.stamp_at, r.updated_at) AS at, r.notes, r.note_edited_at, eu.name AS note_edited_by_name,
           coalesce((SELECT json_agg(json_build_object('id', s.id, 'name', s.name, 'size', s.size, 'width', s.width, 'height', s.height) ORDER BY s.created_at)
                     FROM screenshots s WHERE s.user_id = r.user_id AND s.test_id = r.test_id AND s.ticket_id IS NULL), '[]'::json) AS shots
    FROM results r JOIN users u ON u.id = r.user_id LEFT JOIN users eu ON eu.id = r.note_edited_by`;
  function teamRow(r, viewerId, { all = false } = {}) {
    const shared = all || SHARED_STATUSES.includes(r.status);
    return {
      userId: r.user_id, name: r.name, status: r.status, at: iso(r.at), mine: r.user_id === viewerId,
      notes: shared ? r.notes : '', noteEditedAt: iso(r.note_edited_at), noteEditedBy: r.note_edited_by_name ?? null,
      shots: shared ? r.shots.map(shotMeta) : [],
    };
  }

  async function team(ctx, testId) {
    const user = await requireUser(ctx);
    knownTest(testId);
    const rows = await q(`${TEAM_SELECT}
       WHERE r.test_id = $1 AND u.status = 'approved' AND r.status <> 'notrun' ORDER BY at DESC, u.name`, [testId]);
    sendJson(ctx.res, 200, rows.map((r) => teamRow(r, user.id)));
  }

  // Number of shared notes per test, for the note chips on closed rows.
  async function notesSummary(ctx) {
    await requireUser(ctx);
    const rows = await q(`
      SELECT r.test_id, count(*)::int AS n FROM results r JOIN users u ON u.id = r.user_id
      WHERE u.status = 'approved' AND r.status = ANY($1) AND btrim(r.notes) <> '' AND r.test_id = ANY($2)
      GROUP BY r.test_id`, [SHARED_STATUSES, content.testIds]);
    sendJson(ctx.res, 200, { counts: Object.fromEntries(rows.map((r) => [r.test_id, r.n])) });
  }

  // PATCH (replace) or DELETE (clear) a tester's note. Leaves status, updated_at and stamp_at alone so
  // the tester's offline queue ordering is not disturbed. The audit row never holds the note text.
  async function adminNote(ctx, userId, testId) {
    const admin = await requireAdmin(ctx);
    const remove = ctx.req.method === 'DELETE';
    const notes = remove ? '' : text((await ctx.body()).notes, 'Notes', { max: 8000, trim: false });
    const noRow = () => new HttpError(404, 'not_found', 'No such result.');
    if (!UUID_RE.test(userId) || !content.tests.has(testId)) throw noRow();
    const row = await withTx(pool, async (db) => {
      const own = userId === admin.id;
      const updated = await q(
        `UPDATE results SET notes = $3, note_edited_at = CASE WHEN $4 THEN NULL ELSE now() END, note_edited_by = CASE WHEN $4 THEN NULL ELSE $5::uuid END
         WHERE user_id = $1 AND test_id = $2 RETURNING user_id`, [userId, testId, notes, own, admin.id], db);
      if (!updated.length) throw noRow();
      await audit(db, admin.id, remove ? 'note_delete' : 'note_edit', userId, { testId });
      return (await q(`${TEAM_SELECT} WHERE r.user_id = $1 AND r.test_id = $2`, [userId, testId], db))[0];
    });
    sendJson(ctx.res, 200, teamRow(row, admin.id, { all: true }));
  }

  // ---------- admin ----------
  // Browsers may report old zone names (Asia/Calcutta) that a Postgres build does not know.
  // Use the name if Postgres knows it, else a known modern alias, else UTC: never fail the page.
  const TZ_ALIASES = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Rangoon': 'Asia/Yangon', 'Europe/Kiev': 'Europe/Kyiv', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires' };
  const tzCache = new Map();
  async function usableTimeZone(requested) {
    const name = typeof requested === 'string' && /^[A-Za-z0-9_+\-/]{1,64}$/.test(requested) ? requested : 'UTC';
    if (tzCache.has(name)) return tzCache.get(name);
    let chosen = 'UTC';
    for (const candidate of [name, TZ_ALIASES[name]]) {
      if (!candidate) continue;
      try { new Intl.DateTimeFormat('en', { timeZone: candidate }); } catch { continue; }
      const rows = await q('SELECT 1 FROM pg_timezone_names WHERE name = $1', [candidate]);
      if (rows.length) { chosen = candidate; break; }
    }
    tzCache.set(name, chosen);
    return chosen;
  }

  async function overview(ctx) {
    await requireAdmin(ctx);
    const tz = await usableTimeZone(ctx.url.searchParams.get('tz'));
    const ids = content.testIds;
    const users = { pending: 0, approved: 0, rejected: 0, disabled: 0 };
    for (const r of await q('SELECT status, count(*)::int AS n FROM users GROUP BY status')) users[r.status] = r.n;

    const [cov] = await q(`
      SELECT count(DISTINCT test_id) FILTER (WHERE ${DECIDED_SQL})::int AS run,
             count(DISTINCT test_id) FILTER (WHERE status = 'pass')::int AS passed,
             count(*) FILTER (WHERE status = 'pass')::int AS pass,
             count(*) FILTER (WHERE status = 'fail')::int AS fail,
             count(*) FILTER (WHERE status = 'blocked')::int AS blocked,
             count(*) FILTER (WHERE status = 'pending')::int AS pending
      FROM results WHERE test_id = ANY($1)`, [ids]);
    const testsTotal = ids.length;

    const modRows = await q(`
      SELECT module_id,
             count(*) FILTER (WHERE status = 'pass')::int AS pass,
             count(*) FILTER (WHERE status = 'fail')::int AS fail,
             count(*) FILTER (WHERE status = 'blocked')::int AS blocked,
             count(*) FILTER (WHERE status = 'pending')::int AS pending,
             count(DISTINCT user_id) FILTER (WHERE ${DECIDED_SQL})::int AS testers
      FROM results WHERE test_id = ANY($1) GROUP BY module_id`, [ids]);
    const modMap = new Map(modRows.map((r) => [r.module_id, r]));

    // Team status per test (approved users only), first match wins: fail, blocked, pending, pass.
    // Tests with no row stay Not run, so each module's numbers add up to its test count.
    const teamRows = await q(`
      SELECT r.test_id,
             CASE WHEN bool_or(r.status = 'fail') THEN 'failed' WHEN bool_or(r.status = 'blocked') THEN 'blocked'
                  WHEN bool_or(r.status = 'pending') THEN 'pending' WHEN bool_or(r.status = 'pass') THEN 'passed'
                  ELSE 'notrun' END AS team
      FROM results r JOIN users u ON u.id = r.user_id
      WHERE r.test_id = ANY($1) AND u.status = 'approved' GROUP BY r.test_id`, [ids]);
    const teamOf = new Map(teamRows.map((r) => [r.test_id, r.team]));
    const emptyUnique = () => ({ passed: 0, failed: 0, blocked: 0, pending: 0, notrun: 0, completed: 0 });
    const unique = { ...emptyUnique(), testsTotal };
    const uniqueByModule = new Map();
    for (const t of content.list) {
      const s = teamOf.get(t.testId) || 'notrun';
      if (!uniqueByModule.has(t.moduleId)) uniqueByModule.set(t.moduleId, emptyUnique());
      for (const u of [unique, uniqueByModule.get(t.moduleId)]) {
        u[s]++;
        if (s === 'passed' || s === 'failed' || s === 'blocked') u.completed++;
      }
    }

    const byModule = content.modules.filter((m) => m.tests > 0).map((m) => {
      const r = modMap.get(m.id) || { pass: 0, fail: 0, blocked: 0, pending: 0, testers: 0 };
      return {
        moduleId: m.id, title: m.title, tests: m.tests, pass: r.pass, fail: r.fail, blocked: r.blocked, pending: r.pending,
        testers: r.testers, unique: uniqueByModule.get(m.id) || emptyUnique(),
      };
    });

    const byUser = (await userStats()).map(({ id, name, email: mail, status, role, pass, fail, blocked, pending, done, lastActiveAt, assignments, ticketsReported, ticketsToRetest }) =>
      ({ id, name, email: mail, status, role, pass, fail, blocked, pending, done, lastActiveAt, assignments, ticketsReported, ticketsToRetest }));

    const [tk] = await q(`
      SELECT count(*) FILTER (WHERE status = 'open')::int AS open,
             count(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
             count(*) FILTER (WHERE status = 'retest')::int AS retest,
             count(*) FILTER (WHERE status = 'reopened')::int AS reopened,
             count(*) FILTER (WHERE status = 'closed' AND closed_at >= now() - interval '7 days')::int AS closed7,
             count(*) FILTER (WHERE status <> 'closed' AND severity = 'critical')::int AS critical,
             count(*) FILTER (WHERE status <> 'closed' AND severity = 'high')::int AS high,
             count(*) FILTER (WHERE status <> 'closed' AND severity = 'medium')::int AS medium,
             count(*) FILTER (WHERE status <> 'closed' AND severity = 'low')::int AS low
      FROM tickets WHERE kind = 'bug'`);
    const [fk] = await q(`
      SELECT count(*) FILTER (WHERE status = 'open')::int AS open,
             count(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
             count(*) FILTER (WHERE status = 'retest')::int AS retest,
             count(*) FILTER (WHERE status = 'reopened')::int AS reopened,
             count(*) FILTER (WHERE status = 'closed' AND closed_at >= now() - interval '7 days')::int AS closed7
      FROM tickets WHERE kind = 'feature'`);
    // Bug numbers stay at the top level for older pages; feature requests have their own block.
    const tickets = {
      open: tk.open, in_progress: tk.in_progress, retest: tk.retest, reopened: tk.reopened, closedLast7Days: tk.closed7,
      openBySeverity: { critical: tk.critical, high: tk.high, medium: tk.medium, low: tk.low },
      features: { open: fk.open, in_progress: fk.in_progress, retest: fk.retest, reopened: fk.reopened, closedLast7Days: fk.closed7 },
    };

    const activity = (await q(`
      SELECT h.at, h.user_id, u.name, h.test_id, h.status FROM result_history h JOIN users u ON u.id = h.user_id
      ORDER BY h.at DESC, h.id DESC LIMIT 50`)).map((r) => ({ at: iso(r.at), userId: r.user_id, userName: r.name, testId: r.test_id, status: r.status }));

    const dailyRows = await q(`
      SELECT to_char(at AT TIME ZONE $1, 'YYYY-MM-DD') AS d, count(*)::int AS n FROM result_history
      WHERE at >= (date_trunc('day', now() AT TIME ZONE $1) - interval '13 days') AT TIME ZONE $1
      GROUP BY d`, [tz]);
    const dayMap = new Map(dailyRows.map((r) => [r.d, r.n]));
    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    const daily = [];
    for (let i = 13; i >= 0; i--) {
      const d = fmt.format(new Date(Date.now() - i * 86400000));
      daily.push({ date: d, results: dayMap.get(d) || 0 });
    }

    sendJson(ctx.res, 200, {
      users,
      totals: { pass: cov.pass, fail: cov.fail, blocked: cov.blocked, pending: cov.pending, notrun: testsTotal - cov.run, testsTotal },
      coverage: { testsRunByAnyone: cov.run, testsPassedByAnyone: cov.passed },
      unique, byModule, byUser, activity, daily, tickets,
    });
  }

  async function listUsers(ctx) {
    await requireAdmin(ctx);
    sendJson(ctx.res, 200, { users: await userStats() });
  }

  // One team: every approved Quality Hub user is a support member (agent, no queues), in the same
  // transaction as the approval. An existing row (a lead, an admin, or someone turned off on the
  // Support team screen) is left as it is.
  async function addSupportMember(db, u) {
    const name = String(u.name || '').trim().slice(0, 80);
    if (!name) return;
    await db.query(`INSERT INTO cs_agents (user_id, role, display_name) VALUES ($1, 'agent', $2) ON CONFLICT (user_id) DO NOTHING`, [u.id, name]);
  }

  async function userAction(ctx, id, action) {
    const actor = await requireAdmin(ctx);
    const body = action === 'role' || action === 'temp-password' ? await ctx.body() : null;
    let hash;
    if (action === 'temp-password') hash = await hashPassword(password(body.password, 'Temporary password'));
    const user = await withTx(pool, async (db) => {
      const t = await loadTarget(db, id);
      const set = async (sql, params = []) => (await q(`UPDATE users SET ${sql} WHERE id = $1 RETURNING *`, [t.id, ...params], db))[0];
      let out;
      if (action === 'approve') {
        out = t.status === 'approved' ? t : await set(`status = 'approved', approved_at = now(), approved_by = $2`, [actor.id]);
        if (t.status !== 'approved') await audit(db, actor.id, 'approve', t.id, { from: t.status });
        await addSupportMember(db, out);
      } else if (action === 'reject') {
        if (t.status !== 'pending') throw new HttpError(409, 'invalid_state', 'Only pending accounts can be rejected.');
        out = await set(`status = 'rejected'`);
        await audit(db, actor.id, 'reject', t.id);
      } else if (action === 'disable') {
        guardSelf(actor, t, 'turn off');
        await guardLastAdmin(db, t);
        out = t.status === 'disabled' ? t : await set(`status = 'disabled'`);
        await db.query('DELETE FROM sessions WHERE user_id = $1', [t.id]);
        if (t.status !== 'disabled') await audit(db, actor.id, 'disable', t.id, { from: t.status });
      } else if (action === 'enable') {
        if (t.status !== 'disabled') throw new HttpError(409, 'invalid_state', 'Only turned-off accounts can be turned on.');
        out = await set(`status = 'approved', approved_at = coalesce(approved_at, now()), approved_by = coalesce(approved_by, $2)`, [actor.id]);
        await addSupportMember(db, out);
        await audit(db, actor.id, 'enable', t.id);
      } else if (action === 'role') {
        if (body.role !== 'admin' && body.role !== 'tester') throw bad('Role must be admin or tester.');
        if (body.role !== t.role) {
          guardSelf(actor, t, 'change the role of');
          if (body.role === 'tester') await guardLastAdmin(db, t);
          out = await set('role = $2', [body.role]);
          await audit(db, actor.id, 'role_change', t.id, { from: t.role, to: body.role });
        } else out = t;
      } else if (action === 'temp-password') {
        guardSelf(actor, t, 'set a temporary password for');
        out = await set('password_hash = $2, must_change_password = true', [hash]);
        await db.query('DELETE FROM sessions WHERE user_id = $1', [t.id]);
        await audit(db, actor.id, 'temp_password', t.id);
      }
      return out;
    });
    sendJson(ctx.res, 200, { user: adminUser(user) });
  }

  async function deleteUser(ctx, id) {
    const actor = await requireAdmin(ctx);
    await withTx(pool, async (db) => {
      const t = await loadTarget(db, id);
      guardSelf(actor, t, 'delete');
      await guardLastAdmin(db, t);
      await db.query('DELETE FROM users WHERE id = $1', [t.id]);
      await audit(db, actor.id, 'delete_user', t.id, { name: t.name, email: t.email });
    });
    sendEmpty(ctx.res);
  }

  async function setAssignments(ctx, id) {
    const actor = await requireAdmin(ctx);
    const body = await ctx.body();
    if (!Array.isArray(body.modules) || body.modules.length > 200) throw bad('modules must be a list of module ids.');
    const modules = [...new Set(body.modules)];
    for (const m of modules) {
      if (typeof m !== 'string' || !content.moduleById.has(m)) throw bad('Unknown module id.', 'unknown_module');
    }
    await withTx(pool, async (db) => {
      const t = await loadTarget(db, id);
      await db.query('DELETE FROM assignments WHERE user_id = $1 AND NOT (module_id = ANY($2))', [t.id, modules]);
      if (modules.length) {
        await db.query(
          `INSERT INTO assignments (user_id, module_id, assigned_by) SELECT $1, unnest($2::text[]), $3
           ON CONFLICT (user_id, module_id) DO NOTHING`, [t.id, modules, actor.id]);
      }
      await audit(db, actor.id, 'assignments', t.id, { modules });
    });
    sendJson(ctx.res, 200, { assignments: modules.sort() });
  }

  async function adminUserResults(ctx, id) {
    await requireAdmin(ctx);
    const t = await loadTarget(pool, id, false);
    const results = await userResults(t);
    const history = (await q('SELECT test_id, module_id, status, at FROM result_history WHERE user_id = $1 ORDER BY at DESC, id DESC LIMIT 2000', [t.id]))
      .map((r) => ({ testId: r.test_id, moduleId: r.module_id, status: r.status, at: iso(r.at) }));
    const assignments = (await q('SELECT module_id FROM assignments WHERE user_id = $1 ORDER BY module_id', [t.id])).map((r) => r.module_id);
    const tickets = (await q(`${TICKET_SELECT} WHERE t.reporter_id = $1 OR t.assignee_id = $1 ORDER BY t.updated_at DESC, t.number DESC LIMIT 500`, [t.id]))
      .map(ticketShape);
    sendJson(ctx.res, 200, { user: adminUser(t), results, history, assignments, tickets });
  }

  async function adminTests(ctx) {
    await requireAdmin(ctx);
    const sp = ctx.url.searchParams;
    const module = sp.get('module') || '';
    const status = sp.get('status') || '';
    const severity = sp.get('severity') || '';
    const term = (sp.get('q') || '').trim().toLowerCase();
    const cursor = Number(sp.get('cursor') || 0);
    if (status && !STATUSES.includes(status)) throw bad('Unknown status.');
    if (severity && !SEVERITIES.includes(severity)) throw bad('Severity must be critical, high, medium or low.', 'invalid_severity');
    if (!Number.isInteger(cursor) || cursor < 0) throw bad('Bad cursor.');
    const counts = new Map();
    for (const r of await q('SELECT test_id, status, count(*)::int AS n FROM results WHERE test_id = ANY($1) GROUP BY test_id, status', [content.testIds])) {
      if (!counts.has(r.test_id)) counts.set(r.test_id, { pass: 0, fail: 0, blocked: 0, pending: 0, notrun: 0 });
      counts.get(r.test_id)[r.status] = r.n;
    }
    const zero = { pass: 0, fail: 0, blocked: 0, pending: 0, notrun: 0 };
    const matching = content.list.filter((t) => {
      if (module && t.moduleId !== module) return false;
      if (severity && t.severity !== severity) return false;
      if (term && !t.testId.toLowerCase().includes(term) && !t.title.toLowerCase().includes(term)) return false;
      if (status) {
        const c = counts.get(t.testId) || zero;
        // Not run matches the team status: nobody passed, failed, blocked or marked it pending.
        if (status === 'notrun') return c.pass + c.fail + c.blocked + c.pending === 0;
        return c[status] > 0;
      }
      return true;
    });
    const page = matching.slice(cursor, cursor + TEST_PAGE);
    const ids = page.map((t) => t.testId);
    const rows = ids.length ? await q(`
      SELECT r.test_id, r.user_id, u.name, r.status, coalesce(r.stamp_at, r.updated_at) AS at, r.notes <> '' AS has_notes,
             coalesce(s.n, 0) AS shots
      FROM results r JOIN users u ON u.id = r.user_id
      LEFT JOIN (SELECT user_id, test_id, count(*)::int AS n FROM screenshots WHERE test_id = ANY($1) AND ticket_id IS NULL GROUP BY user_id, test_id) s
        ON s.user_id = r.user_id AND s.test_id = r.test_id
      WHERE r.test_id = ANY($1) ORDER BY u.name`, [ids]) : [];
    const byTest = new Map();
    for (const r of rows) {
      if (!byTest.has(r.test_id)) byTest.set(r.test_id, []);
      byTest.get(r.test_id).push({ userId: r.user_id, name: r.name, status: r.status, at: iso(r.at), hasNotes: r.has_notes, shots: r.shots });
    }
    const next = cursor + TEST_PAGE < matching.length ? String(cursor + TEST_PAGE) : null;
    sendJson(ctx.res, 200, {
      tests: page.map((t) => ({
        testId: t.testId, moduleId: t.moduleId, areaId: t.areaId, areaTitle: t.areaTitle, title: t.title, severity: t.severity,
        statusCounts: { ...zero, ...(counts.get(t.testId) || {}) }, byUser: byTest.get(t.testId) || [],
      })),
      total: matching.length,
      nextCursor: next,
    });
  }

  // scope 'failures' = fail, blocked and pending results (or only `statuses` when given); 'all' = every row.
  async function failureRows({ module, user, scope = 'failures', statuses = SHARED_STATUSES }) {
    const where = ['r.test_id = ANY($1)'];
    const params = [content.testIds];
    if (scope === 'failures') { params.push(statuses); where.push(`r.status = ANY($${params.length})`); }
    if (module) { params.push(module); where.push(`r.module_id = $${params.length}`); }
    if (user) { params.push(user); where.push(`r.user_id = $${params.length}`); }
    return q(`
      SELECT r.user_id, u.name, u.email, r.test_id, r.module_id, r.status, r.notes, r.ticket,
             coalesce(r.stamp_at, r.updated_at) AS at, r.updated_at, r.note_edited_at, eu.name AS note_edited_by_name,
             coalesce((SELECT json_agg(json_build_object('id', s.id, 'name', s.name, 'size', s.size, 'width', s.width, 'height', s.height) ORDER BY s.created_at)
                       FROM screenshots s WHERE s.user_id = r.user_id AND s.test_id = r.test_id AND s.ticket_id IS NULL), '[]'::json) AS shots
      FROM results r JOIN users u ON u.id = r.user_id LEFT JOIN users eu ON eu.id = r.note_edited_by
      WHERE ${where.join(' AND ')}
      ORDER BY at DESC`, params);
  }

  async function failures(ctx) {
    await requireAdmin(ctx);
    const module = ctx.url.searchParams.get('module') || '';
    const user = ctx.url.searchParams.get('user') || '';
    const status = ctx.url.searchParams.get('status') || 'all';
    if (user && !UUID_RE.test(user)) throw bad('Unknown user.');
    if (status !== 'all' && !SHARED_STATUSES.includes(status)) throw bad('status must be fail, blocked, pending or all.');
    const rows = await failureRows({ module, user, statuses: status === 'all' ? SHARED_STATUSES : [status] });
    sendJson(ctx.res, 200, {
      failures: rows.map((r) => {
        const t = content.tests.get(r.test_id);
        return {
          userId: r.user_id, name: r.name, email: r.email, testId: r.test_id, moduleId: r.module_id,
          areaTitle: t.areaTitle, title: t.title, status: r.status, notes: r.notes, ticket: r.ticket, at: iso(r.at), shots: r.shots,
          noteEditedAt: iso(r.note_edited_at), noteEditedBy: r.note_edited_by_name ?? null,
        };
      }),
    });
  }

  async function exportCsv(ctx) {
    await requireAdmin(ctx);
    const scope = ctx.url.searchParams.get('scope') || 'all';
    if (scope !== 'all' && scope !== 'failures') throw bad('scope must be all or failures.');
    const rows = await failureRows({ scope });
    rows.sort((a, b) => (content.tests.get(a.test_id).order - content.tests.get(b.test_id).order) || a.name.localeCompare(b.name));
    const csv = toCsv(
      ['Module', 'Area', 'Test id', 'Title', 'Tester', 'Email', 'Status', 'Updated', 'Ticket', 'Notes', 'Screenshots'],
      rows.map((r) => {
        const t = content.tests.get(r.test_id);
        return [t.moduleTitle, t.areaTitle, r.test_id, t.title, r.name, r.email, r.status, iso(r.updated_at), r.ticket, r.notes, r.shots.length];
      }));
    const res = ctx.res;
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bodhinox-test-results-${scope}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.end(csv);
  }

  async function activityFeed(ctx) {
    await requireAdmin(ctx);
    const sp = ctx.url.searchParams;
    const limit = Math.min(Math.max(Number(sp.get('limit')) || 200, 1), 1000);
    const where = ['true'];
    const params = [limit];
    const user = sp.get('user'), module = sp.get('module'), status = sp.get('status');
    if (user) { if (!UUID_RE.test(user)) throw bad('Unknown user.'); params.push(user); where.push(`h.user_id = $${params.length}`); }
    if (module) { params.push(module); where.push(`h.module_id = $${params.length}`); }
    if (status) { if (!STATUSES.includes(status)) throw bad('Unknown status.'); params.push(status); where.push(`h.status = $${params.length}`); }
    const rows = await q(`
      SELECT h.at, h.user_id, u.name, h.test_id, h.module_id, h.status FROM result_history h JOIN users u ON u.id = h.user_id
      WHERE ${where.join(' AND ')} ORDER BY h.at DESC, h.id DESC LIMIT $1`, params);
    sendJson(ctx.res, 200, {
      activity: rows.map((r) => ({
        at: iso(r.at), userId: r.user_id, userName: r.name, testId: r.test_id, moduleId: r.module_id,
        title: content.tests.get(r.test_id)?.title ?? null, status: r.status,
      })),
    });
  }

  // ---------- tickets ----------
  // Ticket writes: 60 a minute per user.
  const ticketLimiter = ticketLimiterOption || new RateLimiter({ max: 60, windowMs: 60 * 1000 });
  function limitTicketWrite(user) {
    const wait = ticketLimiter.hit(`ticket|${user.id}`);
    if (wait) throw new HttpError(429, 'rate_limited', 'Too many ticket changes. Try again in a minute.', { retryAfter: wait });
  }
  const person = (id, name) => (id ? { id, name } : null);
  function ticketShape(t) {
    const kind = t.kind || 'bug';
    const test = t.test_id ? content.tests.get(t.test_id) : null;
    const mod = t.module_id ? content.moduleById.get(t.module_id) : null;
    // Tickets made before sections were recorded take the section of their test.
    const areaId = t.area_id || (test ? test.areaId : null);
    return {
      id: t.id, number: t.number, kind, key: ticketKey(t.number, kind), testId: t.test_id, moduleId: t.module_id,
      moduleTitle: mod ? mod.title : null, areaId, areaTitle: (mod && areaId && mod.areas.get(areaId)) || null,
      testTitle: test ? test.title : null, title: t.title, description: t.description,
      severity: kind === 'bug' ? t.severity : null, priority: t.priority ?? null, details: fullDetails(kind, t.details),
      status: t.status, closeReason: t.close_reason,
      reporter: person(t.reporter_id, t.reporter_name), assignee: person(t.assignee_id, t.assignee_name),
      createdAt: iso(t.created_at), updatedAt: iso(t.updated_at), closedAt: iso(t.closed_at),
      closedBy: person(t.closed_by, t.closed_by_name), shotCount: t.shot_count, commentCount: t.comment_count,
    };
  }
  const eventShape = (e) => ({
    id: Number(e.id), kind: e.kind, fromStatus: e.from_status, toStatus: e.to_status, note: e.note,
    actor: person(e.actor_id, e.actor_name), at: iso(e.at),
  });
  const noTicket = () => new HttpError(404, 'not_found', 'No such ticket.');
  // Accepts "BUG-0007", "FEAT-0003", or a bare number ("7", "0007"), which means a bug (old links).
  function ticketRef(param) {
    const m = /^(?:(BUG|FEAT)-)?(\d{1,9})$/i.exec(param);
    if (!m) throw noTicket();
    return { kind: m[1] && m[1].toUpperCase() === 'FEAT' ? 'feature' : 'bug', number: Number(m[2]) };
  }
  // Where a ticket points: { moduleId, areaId, testId, test }. A bug needs a module and section, or a
  // test (which gives both); a feature request may name a module and section, never a test. The
  // legacy bug shape (no details) keeps the old rules: everything optional.
  function ticketPlace(kind, { moduleId, areaId, testId }, { legacy = false } = {}) {
    for (const [k, v] of [['moduleId', moduleId], ['areaId', areaId], ['testId', testId]]) {
      if (given(v) && typeof v !== 'string') throw badField(k, `${k} must be text.`);
    }
    if (given(testId)) {
      if (kind === 'feature') throw badField('testId', 'A feature request is not for a test case.', 'invalid_test');
      const test = content.tests.get(testId);
      if (!test) throw badField('testId', 'Unknown test id.', 'unknown_test');
      if (given(moduleId) && moduleId !== test.moduleId) throw badField('testId', 'This test case is not in the chosen module.', 'test_mismatch');
      if (given(areaId) && areaId !== test.areaId) throw badField('testId', 'This test case is not in the chosen section.', 'test_mismatch');
      return { moduleId: test.moduleId, areaId: test.areaId, testId: test.testId, test };
    }
    const strict = kind === 'bug' && !legacy;
    let mod = null;
    if (given(moduleId)) {
      mod = content.moduleById.get(moduleId);
      if (!mod) throw badField('moduleId', 'Unknown module.', 'unknown_module');
    } else if (strict || given(areaId)) throw badField('moduleId', 'Choose a module.', 'module_required');
    if (given(areaId)) {
      if (!mod.areas.has(areaId)) throw badField('areaId', 'This section is not in the chosen module.', 'unknown_area');
    } else if (strict) throw badField('areaId', 'Choose a section.', 'area_required');
    return { moduleId: mod ? mod.id : null, areaId: given(areaId) ? areaId : null, testId: null, test: null };
  }
  function priorityOf(value) {
    if (!given(value)) throw badField('priority', 'Choose a priority.', 'priority_required');
    if (!PRIORITIES.includes(value)) throw badField('priority', 'Priority must be must, should or nice.', 'invalid_priority');
    return value;
  }
  // Bugs have a severity and no priority; feature requests the other way round.
  function refuseOther(kind, body) {
    if (kind === 'bug' && given(body.priority)) throw badField('priority', 'Only feature requests have a priority.', 'invalid_priority');
    if (kind === 'feature' && given(body.severity)) throw badField('severity', 'Feature requests have a priority, not a severity.', 'invalid_severity');
  }
  function noteText(value, { required = false } = {}) {
    const s = text(value, 'Note', { max: 4000, optional: true });
    if (required && !s) throw bad('Add a note.', 'note_required');
    return s || null;
  }
  function severityOf(value, fallback) {
    if (value === undefined || value === null) return fallback;
    if (!SEVERITIES.includes(value)) throw badField('severity', 'Severity must be critical, high, medium or low.', 'invalid_severity');
    return value;
  }
  function allowFrom(t, allowed, action) {
    if (!allowed.includes(t.status)) {
      const labels = STATUS_LABELS[t.kind] || STATUS_LABELS.bug;
      throw new HttpError(409, 'invalid_transition', `A ticket that is ${labels[t.status]} cannot be ${action}.`, { currentStatus: t.status });
    }
  }
  async function loadTicket(id, db = pool) {
    return ticketShape((await q(`${TICKET_SELECT} WHERE t.id = $1`, [id], db))[0]);
  }
  async function addEvent(db, ticketId, actorId, kind, { from = null, to = null, note = null } = {}) {
    const [e] = await q(
      `INSERT INTO ticket_events (ticket_id, actor_id, kind, from_status, to_status, note) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [ticketId, actorId, kind, from, to, note], db);
    return e;
  }
  // Locks the ticket row (so concurrent changes run one after another), checks the caller may see it,
  // then runs fn(db, ticketRow) in the same transaction.
  async function withTicket(user, param, fn) {
    const { kind, number } = ticketRef(param);
    return withTx(pool, async (db) => {
      const [t] = await q('SELECT * FROM tickets WHERE kind = $1 AND number = $2 FOR UPDATE', [kind, number], db);
      if (!t || !canSeeTicket(user, t)) throw noTicket();
      return fn(db, t);
    });
  }
  async function changeStatus(db, t, actor, to, note, sets = '', params = []) {
    await db.query(`UPDATE tickets SET status = $2, updated_at = now()${sets ? `, ${sets}` : ''} WHERE id = $1`, [t.id, to, ...params]);
    await addEvent(db, t.id, actor.id, 'status', { from: t.status, to, note });
  }
  // A passed retest also passes the tester's own result for the test, like a normal result write.
  async function markPassed(db, userId, test) {
    const [old] = await q('SELECT status FROM results WHERE user_id = $1 AND test_id = $2 FOR UPDATE', [userId, test.testId], db);
    if (old && old.status === 'pass') return;
    const at = new Date();
    await db.query(
      `INSERT INTO results (user_id, test_id, module_id, status, notes, ticket, updated_at, stamp_at)
       VALUES ($1, $2, $3, 'pass', '', '', $4, $4)
       ON CONFLICT (user_id, test_id) DO UPDATE SET module_id = EXCLUDED.module_id, status = 'pass',
         updated_at = EXCLUDED.updated_at, stamp_at = EXCLUDED.stamp_at`, [userId, test.testId, test.moduleId, at]);
    await db.query('INSERT INTO result_history (user_id, test_id, module_id, status, at) VALUES ($1, $2, $3, $4, $5)',
      [userId, test.testId, test.moduleId, 'pass', at]);
  }

  async function createTicket(ctx) {
    const user = await requireUser(ctx);
    const body = await ctx.body();
    const kind = body.kind ?? 'bug';
    if (!KINDS.includes(kind)) throw badField('kind', 'kind must be bug or feature.', 'invalid_kind');
    // Old clients send { testId?, title, description?, severity? } with no details.
    const legacy = kind === 'bug' && body.details === undefined;
    const place = ticketPlace(kind, body, { legacy });
    const test = place.test;
    // The assignment lock applies only to bugs about a test.
    if (test) await requireAssigned(user, test.moduleId);
    refuseOther(kind, body);
    const title = fieldText(body.title, 'title', 'Title', { min: 1, max: 200 });
    const description = fieldText(body.description, 'description', 'Description', { max: 8000, optional: true });
    const severity = kind === 'bug' ? severityOf(body.severity, test ? test.severity : 'medium') : 'medium';
    const priority = kind === 'feature' ? priorityOf(body.priority) : null;
    const details = legacy ? fullDetails('bug', {}) : parseDetails(kind, body.details);
    const shotIds = body.shotIds ?? [];
    if (!Array.isArray(shotIds) || shotIds.length > SHOTS_PER_TICKET || !shotIds.every((id) => typeof id === 'string' && UUID_RE.test(id))) {
      throw badField('shotIds', `shotIds must be a list of at most ${SHOTS_PER_TICKET} screenshot ids.`, 'invalid_shots');
    }
    const ids = [...new Set(shotIds.map((id) => id.toLowerCase()))];
    if (ids.length && !test) throw badField('shotIds', 'Screenshots can only be copied when the ticket is for a test. Upload them after creating it.', 'invalid_shots');
    limitTicketWrite(user);
    const seq = kind === 'feature' ? 'feature_number_seq' : 'ticket_number_seq';
    const ticket = await withTx(pool, async (db) => {
      const [t] = await q(
        `INSERT INTO tickets (number, kind, test_id, module_id, area_id, title, description, severity, priority, details, reporter_id)
         VALUES (nextval('${seq}'), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
        [kind, place.testId, place.moduleId, place.areaId, title, description, severity, priority, details, user.id], db);
      if (ids.length) {
        // Copies of the reporter's own result screenshots for this test, so deleting those later keeps the ticket's.
        const copied = await q(
          `INSERT INTO screenshots (user_id, test_id, ticket_id, name, mime, width, height, size, data, created_at)
           SELECT user_id, test_id, $1, name, mime, width, height, size, data, created_at FROM screenshots
           WHERE id = ANY($2::uuid[]) AND user_id = $3 AND test_id = $4 AND ticket_id IS NULL RETURNING id`,
          [t.id, ids, user.id, test.testId], db);
        if (copied.length !== ids.length) throw bad('Some screenshots are not yours or not from this test.', 'invalid_shots');
      }
      await addEvent(db, t.id, user.id, 'created', { to: 'open' });
      return loadTicket(t.id, db);
    });
    sendJson(ctx.res, 201, { ticket });
  }

  async function myTickets(ctx) {
    const user = await requireUser(ctx);
    const reported = await q(`${TICKET_SELECT} WHERE t.reporter_id = $1 ORDER BY t.updated_at DESC, t.number DESC LIMIT 500`, [user.id]);
    const toRetest = await q(`${TICKET_SELECT} WHERE t.status = 'retest' AND t.assignee_id = $1 ORDER BY t.updated_at DESC, t.number DESC`, [user.id]);
    sendJson(ctx.res, 200, { reported: reported.map(ticketShape), toRetest: toRetest.map(ticketShape) });
  }

  async function getTicket(ctx, number) {
    const user = await requireUser(ctx);
    const ref = ticketRef(number);
    const [t] = await q(`${TICKET_SELECT} WHERE t.kind = $1 AND t.number = $2`, [ref.kind, ref.number]);
    if (!t || !canSeeTicket(user, t)) throw noTicket();
    const events = await q(
      `SELECT e.*, u.name AS actor_name FROM ticket_events e LEFT JOIN users u ON u.id = e.actor_id
       WHERE e.ticket_id = $1 ORDER BY e.at, e.id`, [t.id]);
    const shots = await q('SELECT id, name, size, width, height FROM screenshots WHERE ticket_id = $1 ORDER BY created_at, id', [t.id]);
    sendJson(ctx.res, 200, { ticket: ticketShape(t), events: events.map(eventShape), shots: shots.map(shotMeta) });
  }

  async function editTicket(ctx, number) {
    const user = await requireUser(ctx);
    const body = await ctx.body();
    const PLACE = ['moduleId', 'areaId', 'testId'];
    if (body.kind !== undefined) throw badField('kind', 'The kind of a ticket cannot be changed.', 'invalid_kind');
    if (!['title', 'description', 'severity', 'priority', 'details', ...PLACE].some((k) => body[k] !== undefined)) throw bad('Nothing to change.');
    limitTicketWrite(user);
    const ticket = await withTicket(user, number, async (db, t) => {
      if (user.role !== 'admin') {
        if (t.reporter_id !== user.id) throw new HttpError(403, 'forbidden', 'Only the reporter or an admin can edit this ticket.');
        if (t.status !== 'open') throw new HttpError(409, 'not_editable', 'You can edit your ticket only while it is open.');
      }
      const kind = t.kind;
      const changes = {};
      if (body.title !== undefined) changes.title = fieldText(body.title, 'title', 'Title', { min: 1, max: 200 });
      if (body.description !== undefined) changes.description = fieldText(body.description, 'description', 'Description', { max: 8000, optional: true });
      if (kind === 'bug' && body.severity !== undefined) changes.severity = severityOf(body.severity, 'medium');
      if (kind === 'feature' && body.priority !== undefined) changes.priority = priorityOf(body.priority);
      refuseOther(kind, body);
      // A new place is sent whole: moduleId, areaId and testId together (a missing one means none).
      if (PLACE.some((k) => body[k] !== undefined)) {
        const place = ticketPlace(kind, body);
        if (place.test && place.testId !== t.test_id) await requireAssigned(user, place.moduleId, db);
        changes.module_id = place.moduleId;
        changes.area_id = place.areaId;
        changes.test_id = place.testId;
      }
      let detailKeys = [];
      if (body.details !== undefined) {
        const patch = parseDetails(kind, body.details, { partial: true });
        const old = fullDetails(kind, t.details);
        detailKeys = Object.keys(patch).filter((k) => patch[k] !== old[k]);
        if (detailKeys.length) changes.details = { ...t.details, ...patch };
      }
      const fields = Object.keys(changes).filter((k) => k === 'details' || changes[k] !== t[k]);
      if (fields.length) {
        await db.query(
          `UPDATE tickets SET ${fields.map((f, i) => `${f} = $${i + 2}`).join(', ')}, updated_at = now() WHERE id = $1`,
          [t.id, ...fields.map((f) => changes[f])]);
        const what = [];
        for (const f of fields) {
          if (f === 'severity') what.push(`severity ${t.severity} to ${changes.severity}`);
          else if (f === 'priority') what.push(`priority ${t.priority || 'none'} to ${changes.priority}`);
          else if (f === 'details') what.push(`details (${detailKeys.join(', ')})`);
          else if (['module_id', 'area_id', 'test_id'].includes(f)) { if (!what.includes('place')) what.push('place'); }
          else what.push(f);
        }
        await addEvent(db, t.id, user.id, 'edit', { note: `Changed ${what.join(', ')}` });
      }
      return loadTicket(t.id, db);
    });
    sendJson(ctx.res, 200, { ticket });
  }

  async function commentTicket(ctx, number) {
    const user = await requireUser(ctx);
    const note = noteText((await ctx.body()).note, { required: true });
    limitTicketWrite(user);
    const event = await withTicket(user, number, async (db, t) => {
      const e = await addEvent(db, t.id, user.id, 'comment', { note });
      await db.query('UPDATE tickets SET updated_at = now() WHERE id = $1', [t.id]);
      return { ...e, actor_name: user.name };
    });
    sendJson(ctx.res, 200, { event: eventShape(event) });
  }

  async function retestTicket(ctx, number) {
    const user = await requireUser(ctx);
    const body = await ctx.body();
    if (body.outcome !== 'pass' && body.outcome !== 'fail') throw bad('outcome must be pass or fail.');
    const note = noteText(body.note, { required: body.outcome === 'fail' });
    limitTicketWrite(user);
    const ticket = await withTicket(user, number, async (db, t) => {
      if (user.role !== 'admin' && t.assignee_id !== user.id) {
        throw new HttpError(403, 'forbidden', 'Only the tester asked to retest, or an admin, can do this.');
      }
      allowFrom(t, ['retest'], 'retested');
      if (body.outcome === 'pass') {
        await changeStatus(db, t, user, 'closed', note, 'close_reason = $3, closed_at = now(), closed_by = $4', [PASS_REASON[t.kind], user.id]);
        // Only a bug about a test passes the tester's result for it.
        const test = t.kind === 'bug' && t.test_id ? content.tests.get(t.test_id) : null;
        if (test && t.assignee_id) await markPassed(db, t.assignee_id, test);
      } else {
        await changeStatus(db, t, user, 'reopened', note, 'assignee_id = NULL');
      }
      return loadTicket(t.id, db);
    });
    sendJson(ctx.res, 200, { ticket });
  }

  async function uploadTicketShot(ctx, number) {
    const user = await requireUser(ctx);
    const { name, mime, width, height, data } = parseShot(await ctx.body());
    limitTicketWrite(user);
    const shot = await withTicket(user, number, async (db, t) => {
      if (t.status === 'closed') throw new HttpError(409, 'ticket_closed', 'This ticket is closed. Ask an admin to reopen it first.');
      const [{ n }] = await q('SELECT count(*)::int AS n FROM screenshots WHERE ticket_id = $1', [t.id], db);
      if (n >= SHOTS_PER_TICKET) throw new HttpError(409, 'too_many', `A ticket can have at most ${SHOTS_PER_TICKET} screenshots.`);
      const [row] = await q(
        `INSERT INTO screenshots (user_id, test_id, ticket_id, name, mime, width, height, size, data)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id, name, size, width, height`,
        [user.id, t.test_id || '', t.id, name, mime, width, height, data.length, data], db);
      await addEvent(db, t.id, user.id, 'screenshot', { note: name });
      await db.query('UPDATE tickets SET updated_at = now() WHERE id = $1', [t.id]);
      return row;
    });
    sendJson(ctx.res, 201, { shot: shotMeta(shot) });
  }

  // Summary of a test's tickets for every signed-in user, so nobody reports the same bug twice.
  async function testTickets(ctx, testId) {
    const user = await requireUser(ctx);
    knownTest(testId);
    const rows = await q(`SELECT number, title, status, severity, reporter_id, assignee_id FROM tickets WHERE test_id = $1 AND kind = 'bug' ORDER BY number DESC`, [testId]);
    sendJson(ctx.res, 200, rows.map((r) => ({
      number: r.number, kind: 'bug', key: ticketKey(r.number, 'bug'), title: r.title, status: r.status, severity: r.severity, canOpen: canSeeTicket(user, r),
    })));
  }

  async function adminTicketAction(ctx, number, action) {
    const admin = await requireAdmin(ctx);
    const body = await ctx.body();
    let note, reason, assigneeId;
    if (action === 'reopen') note = noteText(body.note, { required: true });
    else note = noteText(body.note);
    if (action === 'send-retest' && body.assigneeId !== undefined && body.assigneeId !== null && body.assigneeId !== '') {
      if (typeof body.assigneeId !== 'string' || !UUID_RE.test(body.assigneeId)) throw bad('Choose an approved tester.', 'invalid_assignee');
      assigneeId = body.assigneeId;
    }
    if (action === 'close') {
      if (!given(body.reason)) throw bad('Choose a reason for closing.', 'reason_required');
      if (typeof body.reason !== 'string') throw bad('Unknown reason.', 'invalid_reason');
      reason = body.reason;
    }
    limitTicketWrite(admin);
    const ticket = await withTicket(admin, number, async (db, t) => {
      if (action === 'close' && !CLOSE_REASONS[t.kind].includes(reason)) {
        throw bad(`Reason must be ${CLOSE_REASONS[t.kind].join(', ')}.`, 'invalid_reason');
      }
      if (action === 'start') {
        allowFrom(t, ['open', 'reopened'], 'started');
        await changeStatus(db, t, admin, 'in_progress', note);
      } else if (action === 'send-retest') {
        allowFrom(t, ['open', 'in_progress', 'reopened'], t.kind === 'feature' ? 'sent to verify' : 'sent for retest');
        const target = assigneeId || t.reporter_id;
        if (!target) throw bad('The reporter has left. Choose who should retest.', 'assignee_required');
        const [u] = await q(`SELECT id, name FROM users WHERE id = $1 AND status = 'approved' FOR SHARE`, [target], db);
        if (!u) throw bad('Choose an approved tester.', 'invalid_assignee');
        await changeStatus(db, t, admin, 'retest', note, 'assignee_id = $3', [u.id]);
        await addEvent(db, t.id, admin.id, 'assign', { note: `Assigned to ${u.name}` });
      } else if (action === 'close') {
        allowFrom(t, ['open', 'in_progress', 'retest', 'reopened'], 'closed');
        await changeStatus(db, t, admin, 'closed', note, 'close_reason = $3, closed_at = now(), closed_by = $4', [reason, admin.id]);
      } else if (action === 'reopen') {
        allowFrom(t, ['closed'], 'reopened');
        await changeStatus(db, t, admin, 'reopened', note, 'close_reason = NULL, closed_at = NULL, closed_by = NULL');
      }
      return loadTicket(t.id, db);
    });
    sendJson(ctx.res, 200, { ticket });
  }

  // Filters shared by the admin list and its per-status counts (everything except status).
  function ticketFilters(sp) {
    const where = ['true'];
    const params = [];
    const add = (sql, value) => { params.push(value); where.push(sql.replace('?', `$${params.length}`)); };
    const module = sp.get('module'), severity = sp.get('severity'), reporter = sp.get('reporter'), assignee = sp.get('assignee');
    const kind = sp.get('kind');
    if (kind && kind !== 'all') {
      if (!KINDS.includes(kind)) throw bad('Unknown kind.', 'invalid_kind');
      add('t.kind = ?', kind);
    }
    if (module) add('t.module_id = ?', module);
    if (severity) { add('t.severity = ?', severityOf(severity)); where.push(`t.kind = 'bug'`); }
    if (reporter) { if (!UUID_RE.test(reporter)) throw bad('Unknown reporter.'); add('t.reporter_id = ?', reporter); }
    if (assignee) { if (!UUID_RE.test(assignee)) throw bad('Unknown assignee.'); add('t.assignee_id = ?', assignee); }
    const term = (sp.get('q') || '').trim().slice(0, 200);
    if (term) {
      params.push(`%${term.replace(/[\\%_]/g, '\\$&')}%`);
      const p = `$${params.length}`;
      let cond = `t.title ILIKE ${p} OR t.description ILIKE ${p} OR t.details::text ILIKE ${p} OR ${KEY_SQL} ILIKE ${p}`;
      const m = /^(?:(bug|feat)-?)?(\d{1,9})$/i.exec(term);
      if (m) {
        params.push(Number(m[2]));
        let numCond = `t.number = $${params.length}`;
        if (m[1]) { params.push(m[1].toLowerCase() === 'feat' ? 'feature' : 'bug'); numCond += ` AND t.kind = $${params.length}`; }
        cond += ` OR (${numCond})`;
      }
      where.push(`(${cond})`);
    }
    return { where, params };
  }

  async function adminTickets(ctx) {
    await requireAdmin(ctx);
    const sp = ctx.url.searchParams;
    const status = sp.get('status') === 'all' ? '' : sp.get('status') || '';
    if (status && !TICKET_STATUSES.includes(status)) throw bad('Unknown status.');
    const cursor = Number(sp.get('cursor') || 0);
    if (!Number.isInteger(cursor) || cursor < 0) throw bad('Bad cursor.');
    const { where, params } = ticketFilters(sp);
    const counts = { open: 0, in_progress: 0, retest: 0, reopened: 0, closed: 0 };
    for (const r of await q(`SELECT t.status, count(*)::int AS n FROM tickets t WHERE ${where.join(' AND ')} GROUP BY t.status`, params)) counts[r.status] = r.n;
    const total = status ? counts[status] : Object.values(counts).reduce((a, b) => a + b, 0);
    const listWhere = [...where];
    const listParams = [...params];
    if (status) { listParams.push(status); listWhere.push(`t.status = $${listParams.length}`); }
    listParams.push(TICKET_PAGE, cursor);
    const rows = await q(
      `${TICKET_SELECT} WHERE ${listWhere.join(' AND ')} ORDER BY t.updated_at DESC, t.number DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`, listParams);
    sendJson(ctx.res, 200, {
      tickets: rows.map(ticketShape), total, counts,
      nextCursor: cursor + TICKET_PAGE < total ? String(cursor + TICKET_PAGE) : null,
    });
  }

  async function exportTicketsCsv(ctx) {
    await requireAdmin(ctx);
    const rows = (await q(`${TICKET_SELECT} ORDER BY t.kind, t.number`)).map(ticketShape);
    const detailCols = [...DETAIL_FIELDS.bug, ...DETAIL_FIELDS.feature];
    const csv = toCsv(
      ['Key', 'Kind', 'Status', 'Severity', 'Priority', 'Module', 'Area', 'Test id', 'Test title', 'Title', 'Reporter', 'Assignee',
        'Created', 'Updated', 'Closed', 'Close reason', 'Description', ...detailCols.map(([, label]) => label)],
      rows.map((t) => [
        t.key, t.kind, t.status, t.severity || '', t.priority || '', t.moduleTitle || t.moduleId || '', t.areaTitle || t.areaId || '',
        t.testId || '', t.testTitle || '',
        t.title, t.reporter ? t.reporter.name : 'Former member', t.assignee ? t.assignee.name : '',
        t.createdAt, t.updatedAt, t.closedAt || '', t.closeReason || '', t.description,
        ...detailCols.map(([k]) => t.details[k] ?? ''),
      ]));
    const res = ctx.res;
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bodhinox-tickets-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.end(csv);
  }

  async function healthz(ctx) {
    try {
      await pool.query('SELECT 1');
      ctx.res.statusCode = 200;
      ctx.res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      ctx.res.setHeader('Cache-Control', 'no-store');
      ctx.res.end('ok');
    } catch {
      ctx.res.statusCode = 503;
      ctx.res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      ctx.res.end('database unavailable');
    }
  }

  // ---------- customer support (/api/cs/*) and the chat link (/link/v1/*) ----------
  const cs = createCs({ pool, content, requireUser, audit, bootstrapEmail, env, production });
  const link = createLinkHandler({ pool, cfg: cs.cfg, content, ...(linkLimiter ? { testCaseLimiter: linkLimiter } : {}) });

  // ---------- routing ----------
  const routes = [
    ['POST', /^\/api\/auth\/register$/, register],
    ['POST', /^\/api\/auth\/login$/, login],
    ['POST', /^\/api\/auth\/logout$/, logout],
    ['GET', /^\/api\/me$/, me],
    ['POST', /^\/api\/me\/password$/, changePassword],
    ['GET', /^\/api\/my\/results$/, myResults],
    ['PUT', /^\/api\/my\/results\/([^/]+)$/, putResult],
    ['POST', /^\/api\/my\/results\/([^/]+)\/shots$/, uploadShot],
    ['DELETE', /^\/api\/my\/shots\/([^/]+)$/, deleteShot],
    ['GET', /^\/api\/shots\/([^/]+)$/, getShot],
    ['GET', /^\/api\/tests\/notes-summary$/, notesSummary],
    ['GET', /^\/api\/tests\/([^/]+)\/team$/, team],
    ['GET', /^\/api\/tests\/([^/]+)\/tickets$/, testTickets],
    ['POST', /^\/api\/tickets$/, createTicket],
    ['GET', /^\/api\/my\/tickets$/, myTickets],
    ['GET', /^\/api\/tickets\/([^/]+)$/, getTicket],
    ['PATCH', /^\/api\/tickets\/([^/]+)$/, editTicket],
    ['POST', /^\/api\/tickets\/([^/]+)\/comments$/, commentTicket],
    ['POST', /^\/api\/tickets\/([^/]+)\/retest$/, retestTicket],
    ['POST', /^\/api\/tickets\/([^/]+)\/shots$/, uploadTicketShot],
    ['GET', /^\/api\/admin\/tickets$/, adminTickets],
    ['GET', /^\/api\/admin\/tickets\/export\.csv$/, exportTicketsCsv],
    ['POST', /^\/api\/admin\/tickets\/([^/]+)\/(start|send-retest|close|reopen)$/, adminTicketAction],
    ['GET', /^\/api\/admin\/overview$/, overview],
    ['GET', /^\/api\/admin\/users$/, listUsers],
    ['POST', /^\/api\/admin\/users\/([^/]+)\/(approve|reject|disable|enable|role|temp-password)$/, userAction],
    ['DELETE', /^\/api\/admin\/users\/([^/]+)$/, deleteUser],
    ['PUT', /^\/api\/admin\/users\/([^/]+)\/assignments$/, setAssignments],
    ['GET', /^\/api\/admin\/users\/([^/]+)\/results$/, adminUserResults],
    ['PATCH', /^\/api\/admin\/results\/([^/]+)\/([^/]+)\/note$/, adminNote],
    ['DELETE', /^\/api\/admin\/results\/([^/]+)\/([^/]+)\/note$/, adminNote],
    ['GET', /^\/api\/admin\/tests$/, adminTests],
    ['GET', /^\/api\/admin\/failures$/, failures],
    ['GET', /^\/api\/admin\/export\.csv$/, exportCsv],
    ['GET', /^\/api\/admin\/activity$/, activityFeed],
    ...cs.routes,
  ];

  return async function handler(req, res) {
    securityHeaders(res, production);
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch { res.statusCode = 400; res.end(); return; }
    const path = url.pathname;
    const method = req.method === 'HEAD' ? 'GET' : req.method;
    const ctx = { req, res, url, session: undefined, body: () => readJson(req) };
    try {
      if (path === '/healthz' && method === 'GET') return await healthz(ctx);
      if (movedHosts.includes(String(req.headers.host || '').toLowerCase())) return movedNotice(res, path);
      // Server-to-server, HMAC only: no cookie and no Origin check (docs/support-link-v1.md).
      if (path.startsWith('/link/v1/')) return await link(ctx);
      if (path.startsWith('/api/')) {
        if (method !== 'GET') {
          if (req.headers['x-requested-with'] !== 'sop' || !originAllowed(req)) {
            throw new HttpError(403, 'forbidden_origin', 'This request was blocked. Reload the page and try again.');
          }
        }
        for (const [m, re, fn] of routes) {
          const match = re.exec(path);
          if (!match) continue;
          if (m !== method) continue;
          let params;
          try { params = match.slice(1).map(decodeURIComponent); } catch { throw new HttpError(404, 'not_found', 'Not found.'); }
          return await fn(ctx, ...params);
        }
        throw new HttpError(404, 'not_found', 'Not found.');
      }
      if (path.startsWith('/shots/') && method === 'GET') return await guideShot(ctx, path);
      // /support/tickets/CS-0042 (links from the platform console) is the team page, which opens that ticket.
      const file = method === 'GET' ? statics.get(SUPPORT_TICKET_RE.test(path) ? '/support' : path) : undefined;
      if (file) return serveStatic(req, res, file);
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Not found');
    } catch (err) {
      if (res.headersSent) { res.destroy(); return; }
      if (err instanceof HttpError) return sendError(res, err);
      console.error(`error ${req.method} ${path}: ${err.code || ''} ${err.message}`);
      sendError(res, new HttpError(500, 'server_error', 'Something went wrong. Try again.'));
    }
  };
}

