// Customer-ticket lists: saved views, filters and search (key, requester email, or full text).
import { HttpError } from '../http.js';
import { CS_STATUSES, OPEN_STATUSES, parseKey, UUID_RE } from './core.js';
import { TEST_CASE_ID } from '../content.js';
import { BREACHING_SQL, PRIORITIES, SLA_DUE_SQL } from './sla.js';

export const PAGE = 50;
export const VIEWS = ['unassigned', 'mine', 'all_open', 'pending', 'breaching', 'solved', 'solved_by_me', 'by_member', 'all', 'retest'];

// One list row with the names the API returns. Callers append WHERE / ORDER BY.
export const LIST_SELECT = `
  SELECT t.*, qu.name AS queue_name, ag.display_name AS assignee_name, rq.name AS requester_name, rq.email AS requester_email,
         ws.name AS workspace_name, ws.plan AS workspace_plan, ${SLA_DUE_SQL('t')} AS sla_due_at,
         rag.display_name AS retest_assignee_name, rby.display_name AS retest_assigned_by_name
  FROM cs_tickets t
  LEFT JOIN cs_queues qu ON qu.id = t.queue_id
  LEFT JOIN cs_agents ag ON ag.user_id = t.assignee_id
  LEFT JOIN cs_agents rag ON rag.user_id = t.retest_assignee_id
  LEFT JOIN cs_agents rby ON rby.user_id = t.retest_assigned_by
  LEFT JOIN cs_requesters rq ON rq.user_id = t.requester_id
  LEFT JOIN cs_workspaces ws ON ws.account_id = t.account_id`;

// What an agent (not a lead or admin) may see: their tickets, tickets they solved, tickets sent to them
// for retest, and unassigned tickets in their queues. `p` is the parameter holding the agent's user id.
export const AGENT_VISIBLE_SQL = (p) => `(t.assignee_id = ${p} OR t.solved_by = ${p} OR t.retest_assignee_id = ${p}
  OR (t.assignee_id IS NULL AND t.queue_id IN (SELECT queue_id FROM cs_agent_queues WHERE user_id = ${p})))`;
// Rows an agent sees only as the retester (not the ticket's assignee): the retest-only view.
export const RETEST_ONLY_SQL = (p) => `(t.retest_assignee_id = ${p} AND t.assignee_id IS DISTINCT FROM ${p})`;

const bad = (message, code = 'invalid') => new HttpError(400, code, message);
const list = (v) => String(v).split(',').map((s) => s.trim()).filter(Boolean);
function day(v, field) {
  const d = /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/.test(v) ? new Date(v) : new Date(NaN);
  if (Number.isNaN(d.getTime())) throw bad(`${field} must be a date (YYYY-MM-DD).`);
  return d.toISOString();
}

// Builds { where, params, order } for GET /api/cs/tickets. `actor` = { userId, lead }.
export function buildList(sp, actor) {
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  // Parameters are added only when used: Postgres refuses unused ones.
  let meP = null;
  const me = () => (meP ??= p(actor.userId));
  if (!actor.lead) where.push(AGENT_VISIBLE_SQL(me()));

  const view = sp.get('view') || (actor.lead ? 'all_open' : 'mine');
  if (!VIEWS.includes(view)) throw bad('Unknown view.', 'invalid_view');
  const open = () => `t.status = ANY(${p(OPEN_STATUSES)})`;
  let order = 't.updated_at DESC, t.number DESC';
  if (view === 'unassigned') where.push('t.assignee_id IS NULL', open());
  else if (view === 'mine') where.push(`t.assignee_id = ${me()}`, open());
  else if (view === 'all_open') where.push(open());
  else if (view === 'pending') where.push(`t.status = 'pending'`);
  else if (view === 'breaching') { where.push(BREACHING_SQL('t')); order = `${SLA_DUE_SQL('t')} ASC, t.number`; }
  else if (view === 'solved') where.push(`t.status IN ('solved', 'closed')`);
  else if (view === 'solved_by_me') where.push(`t.solved_by = ${me()}`, `t.status IN ('solved', 'closed')`);
  else if (view === 'by_member') {
    const m = sp.get('member') || '';
    if (!UUID_RE.test(m)) throw bad('Choose a member.', 'member_required');
    where.push(`t.assignee_id = ${p(m)}`, open());
  } else if (view === 'retest') {
    // Waiting for a retest: an agent's own; a lead sees all, or one member's with member=<id>.
    where.push(`t.retest_state = 'assigned'`, open());
    order = 't.retest_assigned_at ASC, t.number';
    const m = sp.get('member');
    if (!actor.lead) where.push(`t.retest_assignee_id = ${me()}`);
    else if (m) {
      if (!UUID_RE.test(m)) throw bad('Choose a member.', 'member_required');
      where.push(`t.retest_assignee_id = ${p(m)}`);
    }
  }

  const status = sp.get('status');
  if (status) {
    const s = list(status);
    if (!s.every((x) => CS_STATUSES.includes(x))) throw bad('Unknown status.', 'invalid_status');
    where.push(`t.status = ANY(${p(s)})`);
  }
  const priority = sp.get('priority');
  if (priority) {
    const s = list(priority);
    if (!s.every((x) => PRIORITIES.includes(x))) throw bad('Unknown priority.', 'invalid_priority');
    where.push(`t.priority = ANY(${p(s)})`);
  }
  const queue = sp.get('queue');
  if (queue) {
    if (!/^\d{1,9}$/.test(queue)) throw bad('Unknown queue.', 'invalid_queue');
    where.push(`t.queue_id = ${p(Number(queue))}`);
  }
  const assignee = sp.get('assignee');
  if (assignee === 'none') where.push('t.assignee_id IS NULL');
  else if (assignee) {
    if (!UUID_RE.test(assignee)) throw bad('Unknown assignee.', 'invalid_assignee');
    where.push(`t.assignee_id = ${p(assignee)}`);
  }
  const account = sp.get('workspace');
  if (account) {
    if (!UUID_RE.test(account)) throw bad('Unknown workspace.', 'invalid_workspace');
    where.push(`t.account_id = ${p(account)}`);
  }
  const testId = sp.get('test');
  if (testId) {
    if (!TEST_CASE_ID.test(testId)) throw bad('Unknown test case.', 'invalid_test');
    where.push(`t.test_id = ${p(testId)}`);
  }
  const tag = sp.get('tag');
  if (tag) where.push(`${p(tag.trim().toLowerCase().slice(0, 40))} = ANY(t.tags)`);
  if (sp.get('from')) where.push(`t.created_at >= ${p(day(sp.get('from'), 'from'))}`);
  if (sp.get('to')) where.push(`t.created_at < ${p(day(sp.get('to'), 'to'))}::timestamptz + interval '1 day'`);

  const term = (sp.get('q') || '').trim().slice(0, 200);
  if (term) {
    const n = parseKey(term);
    // Text and email search never match a ticket an agent sees only as its retester: which rows
    // match would reveal the requester's email or internal notes.
    if (n === null && !actor.lead) where.push(`NOT ${RETEST_ONLY_SQL(me())}`);
    if (n !== null) where.push(`t.number = ${p(n)}`);
    else if (term.includes('@')) where.push(`rq.email ILIKE ${p(`%${term.replace(/[\\%_]/g, '\\$&')}%`)}`);
    else {
      const like = p(`%${term.replace(/[\\%_]/g, '\\$&')}%`);
      const tsq = p(term);
      where.push(`(t.subject ILIKE ${like} OR rq.email ILIKE ${like} OR EXISTS (SELECT 1 FROM cs_messages m WHERE m.ticket_id = t.id
        AND m.tsv @@ websearch_to_tsquery('simple', ${tsq})))`);
    }
  }

  const cursor = Number(sp.get('cursor') || 0);
  if (!Number.isInteger(cursor) || cursor < 0) throw bad('Bad cursor.');
  return { where: where.length ? where : ['true'], params, order, cursor, view };
}
