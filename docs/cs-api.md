# Customer support API (`/api/cs/*`)

The staff API behind the `/support` team page and the admin **Customer tickets** module. Separate from
the internal testing tickets (`/api/tickets`, `/api/admin/tickets`): own tables (`cs_*`), routes and grant.

## Access

| Rule | Result |
| --- | --- |
| Not signed in | 401 `unauthorized` |
| Signed in, no active `cs_agents` row | **404** `not_found` (the page does not exist for them) |
| Agent without MFA set up | 403 `mfa_required` `{ enrolled: false }` → enrol |
| Support staff (lead, admin, or agent with a queue) whose session has no MFA check in the last 12 h (or idle 12 h), or made on another device | 403 `mfa_required` `{ enrolled: true }` → verify |
| Tester (agent with no queues) whose session has no MFA check in the last 24 h, or made on another device | 403 `mfa_required` `{ enrolled: true }` → verify |
| Role too low | 403 `forbidden` |
| Non-GET without `X-Requested-With: sop` or from another Origin | 403 `forbidden_origin` (same as the rest of `/api`) |

`GET /api/cs/me`, `GET /api/cs/badges`, `POST /api/cs/seen`, `GET /api/cs/retests/mine` and `POST /api/cs/mfa/*` need the agent row but not a
fresh MFA check. The super admin (`SUPER_ADMIN_EMAIL`) becomes a cs admin on first use (also when the one-team backfill
gave them an agent row and no active cs admin exists yet).

**One team.** Every approved Quality Hub user has a `cs_agents` row: migration 8 backfilled one (role `agent`, no
queues) for each, and approving or turning an account back on adds it in the same transaction (an existing row is never
changed). Disable, reject and delete still switch the person off. A **tester** is an `agent` with no queues: they only see
tickets assigned to them, solved by them or sent to them for retest.

**Two-step sign-in.** The check is stored on the session (one sign-in on one browser) with a hash of the browser's
User-Agent. Testers are asked once per session; it holds until sign-out, a new device (a new sign-in, or the cookie used
from another browser), or 24 h after it was given, whichever comes first. Support staff keep 12 h and 12 h idle.
Sign-out ends every session of support staff; a tester's sign-out ends only that browser's session.

Roles: `agent` (works tickets assigned to them, takes unassigned ones from their queues, reassigns their own),
`lead` (+ every ticket, assign, priority/queue, macros, SLA, close), `admin` (+ agents, link health). Only `lead` and
`admin` are leads; any other value is treated as an agent.

Errors are `{ error, message, ...extra }` like the rest of the app.

## Ticket shape (list rows and `ticket` in responses)

```json
{
  "id": "uuid", "key": "CS-0042", "number": 42, "subject": "…", "topic": "question|broken|billing|idea",
  "status": "new|open|pending|on_hold|solved|closed", "priority": "low|normal|high|urgent",
  "queue": { "id": 1, "name": "General" } | null,
  "assignee": { "id": "uuid", "name": "Asha Rao" } | null,
  "requester": { "id": "chat user uuid", "name": "…", "email": "…" } | null,
  "workspace": { "accountId": "uuid", "name": "…", "plan": "…" },
  "tags": ["billing"], "version": 3, "testId": "CON-PPL-01" | null,
  "sla": { "dueAt": "iso" | null, "breaching": false },
  "duplicateOf": null, "followUpOf": null, "csat": { "rating": "good|bad", "at": "iso" } | null,
  "createdAt": "iso", "updatedAt": "iso", "assignedAt": "iso", "lastCustomerAt": "iso", "lastAgentAt": "iso",
  "firstResponseAt": "iso", "solvedAt": "iso", "solvedBy": "uuid", "closedAt": "iso", "redacted": false,
  "retest": { "state": "assigned|failed|passed", "assignee": { "id", "name" } | null, "assignedBy": { "id", "name" } | null,
              "assignedAt": "iso", "doneAt": "iso" | null, "note": "fixer to retester" | null, "resultNote": "retester's note" | null } | null,
  "retestOnly": false
}
```

`retestOnly` is true when the caller sees the ticket only as its retester (not a lead, not the assignee): then
`requester` is null and `workspace.plan` is null. Retest notes are staff-only and never cross the link.

`testId` is the Quality Hub test case the ticket was filed under: set once by the link from the first note whose
`test_case.id` exists in the guide (docs/support-link-v1.md, "Test case"), never by staff. Redaction keeps it.

`version` must be sent back on every state change; a stale value returns **409** `conflict`
`{ currentVersion, updatedBy, message: "This ticket was updated by Asha. Reload it." }`.

## Routes

| Method and path | Who | Body / query | Response |
| --- | --- | --- | --- |
| GET `/api/cs/me` | agent (no MFA needed) | | `{ agent: { userId, role, displayName, away, queues: [id] }, mfa: { enrolled, fresh, recoveryLeft } }` |
| PATCH `/api/cs/me` | agent | `{ away: bool }` | 204 |
| POST `/api/cs/mfa/enroll` | agent, not enrolled | | `{ secret (base32), otpauthUrl }` (show as QR / text once) |
| POST `/api/cs/mfa/confirm` | agent | `{ code: "123456" }` | `{ recoveryCodes: [10] }` (show once); session is now MFA-fresh |
| POST `/api/cs/mfa/verify` | agent, enrolled | `{ code }` or `{ recoveryCode }` | `{ ok, recoveryLeft }`; 400 `invalid_code`; 429 after 10 tries / 15 min |
| POST `/api/cs/mfa/recovery-codes` | agent | | `{ recoveryCodes }` (replaces the old ones) |
| GET `/api/cs/tickets` | agent | `view`, `status` (comma list), `priority`, `queue`, `assignee` (uuid or `none`), `workspace`, `tag`, `test` (a test case id; 400 `invalid_test` when it is not one), `from`, `to` (YYYY-MM-DD), `q`, `member` (for `by_member`), `cursor` | `{ view, tickets: [ticket], total, nextCursor }` (50 a page) |
| POST `/api/cs/tickets/bulk-assign` | lead | `{ assigneeId, items: [{ key, version }] }` (≤100) | `{ results: [{ key, ok, error? }] }` |
| GET `/api/cs/tickets/:key` | agent who can see it | | see below; writes a `view` event and tells chat (at most once per agent per 10 min) |
| PATCH `/api/cs/tickets/:key` | lead (priority, queueId); assignee (tags) | `{ version, priority?, queueId?, tags? }` | `{ ticket }` |
| POST `/api/cs/tickets/:key/reply` | assignee or lead | `{ body (≤4000), version, status? (open/pending/on_hold/solved) }` | 201 `{ messageId, ticket }`; a New ticket becomes Open |
| POST `/api/cs/tickets/:key/notes` | assignee, lead or the retester | `{ body }` | 201 `{ messageId }` (internal, never sent to chat, no version) |
| POST `/api/cs/tickets/:key/status` | assignee or lead | `{ status, version }`; agents: open, pending, on_hold, solved; leads also closed | `{ ticket }` |
| POST `/api/cs/tickets/:key/assign` | lead (any member or `null`); agent (only themselves, unassigned ticket in their queue) | `{ assigneeId, version }` | `{ ticket }`; New → Open |
| POST `/api/cs/tickets/:key/reassign` | assignee or lead | `{ assigneeId, reason (required, ≤500, staff-only), version }` | `{ ticket }` |
| POST `/api/cs/tickets/:key/duplicate` | assignee or lead | `{ of: "CS-0040", version }` (same workspace) | `{ ticket }` (closed) |
| POST `/api/cs/tickets/:key/retest` | assignee or lead | `{ assigneeId, note? (≤2000, staff-only), version }` | `{ ticket }`. Sends it for retest, or changes the retester. Any active member except the caller (400 `invalid_assignee`); open, pending or on_hold only (409 `invalid_state`). Status unchanged, timeline `retest` → assigned, **no link event** |
| POST `/api/cs/tickets/:key/retest-result` | the retester or a lead (403 `not_retester`) | `{ outcome: "pass" \| "fail", note?, reply?, version }` | `{ ticket }`. 409 `no_retest` unless waiting; 409 `ticket_closed`. **fail**: `note` required (≤2000, staff-only), status stays, no link event. **pass**: `reply` required (≤4000), `note` optional; the public reply, `staff.message.created`, `ticket.status` solved and `csat.requested` commit in one transaction |
| GET `/api/cs/retests/mine` | agent (no MFA needed) | | `{ retests: [{ key, testId, moduleTitle, topic, priority, assignedAt, assignedByName }] }`: waiting for the caller's retest, oldest first. No subject or customer text |
| GET `/api/cs/attachments/:id` | agent who can see the ticket | | the file, streamed from chat (`nosniff`, `CSP: default-src 'none'; sandbox`, images inline, others download); 503 `link_disabled` |
| GET `/api/cs/macros` | agent | | `{ macros: [{ id, title, body, actions, shared, uses, updatedAt }] }` |
| POST `/api/cs/macros` | lead | `{ title, body, actions? { status?, priority?, tags? } }` | 201 `{ macro }` |
| PATCH / DELETE `/api/cs/macros/:id` | lead | same fields | `{ macro }` / 204 |
| POST `/api/cs/macros/:id/render` | agent | `{ ticket: "CS-0042" }` | `{ body, actions }`; placeholders `{{requester.first_name}}`, `{{requester.name}}`, `{{agent.first_name}}`, `{{ticket.key}}`, `{{workspace.name}}` |
| GET `/api/cs/queues` | agent | | `{ queues: [{ id, name }] }` |
| GET / PUT `/api/cs/sla` | agent / lead | PUT `{ policies: [{ priority, firstResponseMin, nextResponseMin }] }` | `{ policies }` (new values apply to new tickets and priority changes) |
| GET `/api/cs/agents` | agent | | `{ agents: [{ userId, displayName, role, away, queues, load: { open, breaching, solvedWeek, retest }, (admin:) email, active, mfaEnrolled }] }` (the assign picker) |
| POST `/api/cs/agents` | admin | `{ email (an approved SOP user), role, displayName?, queueIds? }` | 201 `{ agent }`; 200 when they already had a row (it is updated and turned on) |
| PATCH `/api/cs/agents/:userId` | admin | `{ role?, displayName?, active?, away?, queueIds? }` | `{ agent }`; the last active admin cannot be removed (409 `last_admin`) |
| POST `/api/cs/agents/:userId/mfa-reset` | admin | | 204 (they enrol again) |
| GET `/api/cs/stats` | lead | `tz` | `{ newUnassigned, open, pending, onHold, breaching, solvedToday, medianFirstResponseMin7d, csat30d: { good, bad, percent }, members: [{ userId, displayName, away, open, breaching, solvedWeek, retest }] }` (`retest`: tickets waiting for that member's retest; the Team load "To retest" column) |
| GET `/api/cs/badges` | agent (no MFA needed) | | `{ unassigned, unassignedNew, mine, assignedToYouNew, retest, retestNew, retestFailed }` (for the badge and tab-title count; poll every 15 s) |
| POST `/api/cs/seen` | agent (no MFA needed) | `{ scope: "unassigned" | "mine" | "retest" }` | 204 (clears the "new" counts) |
| GET `/api/cs/link/health` | admin | | `{ inboundEnabled, outboundEnabled, outbox: { pending, failed, delivered24h }, lastInAt, lastOutAt, lastPullAt, failed: [{ eventId, messageId, kind, ticketKey, attempts, lastError, createdAt }] }` |
| POST `/api/cs/link/outbox/:eventId/retry` | admin; assignee/lead for their ticket's events | | 204 (a failed event goes back to the queue) |
| POST `/api/cs/link/test` | admin | | `{ ok, status }` or `{ ok: false, error }` |

Views: `unassigned`, `mine` (agent default), `all_open` (lead default), `pending`, `breaching` (sorted by due time),
`solved`, `solved_by_me`, `by_member` (`member=<userId>`), `all`, `retest` (waiting for a retest: the agent's own; a lead
sees all, or one member's with `member=<userId>`). Agents only ever see their own tickets, tickets they solved, tickets
sent to them for retest and unassigned tickets in their queues, whatever the view. Text and email search never matches a
ticket the caller sees only as its retester. `q`: `CS-0042` or `42` → that ticket; text with `@` →
requester email; anything else → subject and full-text over the messages.

## Retest screens

What the pages do with the retest routes (the server enforces every rule; the pages only choose what to offer):

- **Ticket page.** The properties card has a **Retest** row for the assignee and leads on an open, pending or on-hold
  ticket: **Fixed · send for retest** (or **Change** while one waits) opens the member picker (open, breaching and
  to-retest load per member, the caller left out) with an optional **Note for the tester** (staff-only, 2000). A banner
  under the header shows the state: "Waiting for retest by Asha · sent 2 h ago by Uday" with the fixer's note,
  "Retest failed · Asha" with the retester's note, or "Retest passed · Asha". For the retester, while it waits, the
  composer is replaced by **Passed** (a reply box pre-filled with "This is fixed now. Please reload the page and try
  again. Reply here if you still see it.", **Send and solve**) and **Still broken** (a required staff-only note,
  **Send back**), plus their own internal note. The timeline shows each `retest` event with the retester's name.
- **Retest-only view** (`ticket.retestOnly`): the page renders only what the answer holds. The Requester card says
  "Not shown to retesters", the Workspace card shows the name and locale only, and the page offers no reply, status,
  tags, take, assign or send-for-retest.
- **Every retest change sends `version`.** Any 409 (`conflict`, `no_retest`, `ticket_closed`, `invalid_state`) shows
  the message and reloads the ticket instead of retrying.
- **List.** A **Retest** view (agents: theirs; leads: everyone's, or one member's with the member select) with the
  count from `badges.retest` and "N new" from `badges.retestNew` (opening the view posts `seen` scope `retest`). Rows
  waiting for a retest show a "Retest · Asha" chip ("Retest failed · Asha" after a fail). The tab title counts
  `retestNew` with the other new work.
- **Tester page, My tickets → Waiting for me.** Customer tickets from `GET /api/cs/retests/mine` appear next to the
  `BUG-` retests as "CS-0042 · Customer ticket · Contacts · CON-PPL-01", sent time and sender; no subject or customer
  text. A row opens `/support/tickets/CS-0042`, which asks for the two-step code when needed. The sidebar badge adds
  `badges.retest`; showing the tab posts `seen` scope `retest`. Anyone without a support row gets 404 and sees nothing new.
- **Admin → Users** reads `support` on each `/api/admin/users` row (`{ role, active, mfa, open, retest } | null`, staff
  data only) and shows "Support: Agent · Two-step on · 2 open · 1 to retest". **Support team** rows add the to-retest count.

## Ticket detail (`GET /api/cs/tickets/:key`)

```json
{
  "ticket": { …ticket shape… },
  "context": { "path": "/inbox", "browser": "Chrome 131", "os": "macOS", "viewport": "1440x900", "build": "sha", "at": "iso" },
  "requester": { "id", "name", "email", "role" } | null,
  "workspace": { "accountId", "name", "plan", "subStatus", "locale", "tz", "createdAt" } | null,
  "messages": [{ "id", "kind": "customer|khaga|public|internal|system", "body", "annotations": [ … ],
                 "occurredAt", "delivery": "pending|delivered|failed" | null,
                 "author": { "id", "name" } | null,
                 "attachments": [{ "id", "kind": "file|screenshot", "name", "mime", "size", "width", "height", "scanState": "not_scanned" }] }],
  "attachments": [ …files not tied to a message… ],
  "testCases": { "CON-PPL-01": { "id", "moduleId", "moduleTitle", "areaTitle", "title", "severity", "goal", "pre": [""], "steps": [{ "do", "see" }], "expected": [""] },
                 "ZZ-NONE-99": { "id": "ZZ-NONE-99", "unknown": true } },
  "events": [{ "id", "kind", "at", "actor": { "id", "name" } | null, "from", "to", "fromName"?, "toName"?, "detail": { … } }],
  "earlierTickets": [{ "key", "subject", "status", "createdAt" }],
  "undelivered": [{ "eventId", "messageId", "kind", "attempts", "lastError", "createdAt" }]
}
```

**Retest-only view** (`ticket.retestOnly`): `requester` is null, `workspace` is `{ accountId, name, locale, tz }`,
`earlierTickets` and `undelivered` are empty, and `messages` leave out internal notes other than the caller's own. The
subject, public thread, page notes, screenshots, test case and retest note stay. The retester's only writes are
`retest-result` and their own internal note.

`annotations` are the member's page notes as stored from the link: the original fields plus, when chat sent them, the
cleaned `location`, `locator`, `page`, `errors` and `report` objects (docs/support-link-v1.md, "Annotation location
fields"). The ticket page shows them in each note's Location block. **Copy for Claude** (ticket header, and per note)
builds a markdown brief in the browser from this response (`CSL.buildBrief`); it holds no requester name or email and
never internal notes:

```
# CS-0042 · <subject>   (bug|idea|question · priority · status)
Workspace: <name> (<plan>) · Requester role: <role> · Build: <sha> · <device>/<theme>/<locale>
## Note 1: <crumbs joined with " › ">
- Area: `<area>` · Files: `<file>`, `<file>`
- Route: `<route>` ?<query k=v> · Tab: <tab> · Dialog: <dialog>
- Element: <role> "<name>" · testid `<testid>` · path `<areaPath>` (fallback selector `<selector>`)
- Note: <the member's note text, when there is one>
- Did: … / Expected: … / Happened: …
- Errors (last 5 min): `POST /api/contacts/[id]/tags → 500` at …; `TypeError` at `src/...:120`
- Screenshot: <this ticket's attachment URL>

## Test case CON-PPL-01: <title>
Module: <module> › <section> · Severity: <severity>
Goal: <goal>
Before you start: <precondition>; <precondition>
Steps:
1. <do> → <see>
Expected:
- <expected>
Compare the bug above with this test case before fixing: say whether the app breaks the expected result, or the test case is out of date.
## Customer messages
<public thread, oldest first: customer, Khaga and public replies; internal notes excluded>
```

Lines with nothing to show are left out. The test case block follows each note that carries a test case, or comes
once after the notes when only the ticket has one. An id that is not in the guide gives one line instead:
`Test case CON-XXX-99: not found in the Quality Hub`. `testCases` maps every test case id on the ticket (its `testId`
and the notes' `test_case.id`, at most 20) to its brief from the guide, clipped to 20 steps and 400 characters a line.
The ticket header shows a **Test case CON-PPL-01** chip (opens `/#CON-PPL-01` in the guide), each note carrying one shows
the same chip, and the side column has a Test case card (title, module › section, goal, expected, Open test case).

Messages are ordered by when they were written (`occurredAt`). A public reply shows **Not delivered · Retry** when
`delivery` is `failed`; Retry posts `/api/cs/link/outbox/:eventId/retry` with the `undelivered` entry whose `messageId` is that reply's id.
`messageId` is the cs message an outbox event carries (`null` for events such as status changes, which get a Retry
in the ticket banner instead). Failed-event entries never hold message text, requester or agent details.
Event kinds: created, view, reply, note, status, priority, queue, tags, assign, reassign (`detail.reason`), duplicate,
follow_up, customer_message, csat, redacted, retry, retest (`from`/`to`: assigned, failed, passed, cancelled; `detail.assignee` is the retester's id). Event `detail` never holds message text.
