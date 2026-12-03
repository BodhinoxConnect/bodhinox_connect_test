# Design: Pending result, shared notes, one "My tickets", module counts (2026-12-03)

Five requests from the owner, built together because they share one data change.

1. Tester: merge **My results** into **My tickets**, with module and date filters.
2. Tester: a fourth result, **Pending** ("I have a doubt / another issue"), and a Pending filter.
3. Tester: a test closes by itself once it is marked.
4. Everyone: notes on tests that are Fail, Blocked or Pending are visible to all, with the writer's name; writer and admin can change or delete them.
5. Admin: per-module **unique** counts right after the overview cards; the Failures section merges into Tickets.

## Words and rules used everywhere

- Result statuses: `notrun`, `pass`, `fail`, `blocked`, `pending`. Label **Pending**, colour = the existing accent blue tokens (`--accent`, `--accent-soft`); never colour alone, always the word.
- **Decided** = pass, fail or blocked. Pending and not run are **not decided**: they do not count as run, done or coverage anywhere (tester progress bars, admin coverage, "done" per user).
- **Team status of a test** (one status per test, so module numbers add up to the module's test count). First match wins: any tester `fail` → Failed; else any `blocked` → Blocked; else any `pending` → Pending; else any `pass` → Passed; else Not run. Only results of approved users count.
- **Completed (unique)** for a module = tests whose team status is Passed, Failed or Blocked.
- A **shared note** = the `notes` text (and screenshots) of a result whose status is fail, blocked or pending. Notes on pass / not run results stay private to the tester and admins, as today.

## Database (migration 4, additive, safe to re-run)

```sql
ALTER TABLE results DROP CONSTRAINT IF EXISTS results_status_check;
ALTER TABLE results ADD CONSTRAINT results_status_check CHECK (status IN ('notrun','pass','fail','blocked','pending'));
ALTER TABLE results ADD COLUMN IF NOT EXISTS note_edited_at timestamptz;
ALTER TABLE results ADD COLUMN IF NOT EXISTS note_edited_by uuid REFERENCES users(id) ON DELETE SET NULL;
```
The original check is unnamed in migration 1; Postgres names it `results_status_check`. Also drop any other check on `results` whose definition mentions `status` (same DO-block pattern migration 3 uses) so the step works whatever the name is. Never edit migrations 1–3.

`note_edited_*` is set only when an **admin** changes or deletes someone else's note; cleared when the owner next saves the note themself.

## Server API (server/app.js)

All existing auth rules stay: `requireUser` (approved, session), `requireAdmin`, the `X-Requested-With: sop` + origin check on every non-GET.

1. `STATUSES` gains `'pending'`. `PUT /api/my/results/:testId` accepts it (error text lists five). Everything that filters `status <> 'notrun'` to mean "run/done" must become `status IN ('pass','fail','blocked')`: overview coverage, per-module testers, `userStats().done`, admin tests filters, CSV. `resultShape` unchanged apart from carrying the new status. When the owner saves, set `note_edited_at = NULL, note_edited_by = NULL` if `notes` changed.
2. `GET /api/tests/:testId/team` (any approved user; **no** assignment check, notes are for everyone) now returns **every** approved tester's row including the caller's own:
   `[{ userId, name, status, at, mine, notes, noteEditedAt, noteEditedBy, shots }]`
   - `notes` and `shots` are included only when `status` is fail, blocked or pending; otherwise `notes: ''`, `shots: []`.
   - `noteEditedBy` is the admin's name or null. `shots` use the existing `shotMeta` shape.
   - Rows with status `notrun` are left out. Order: newest first.
3. `GET /api/tests/notes-summary` (any approved user) → `{ counts: { "<testId>": n } }`: number of shared notes per test (status in fail/blocked/pending, `btrim(notes) <> ''`, approved users, known test ids). One query. Route must be declared before `/api/tests/:id/...` patterns or use an exact regex.
4. `PATCH /api/admin/results/:userId/:testId/note` body `{ notes }` (admin): replaces that tester's note (max 8000, same validation as putResult), sets `note_edited_at = now()`, `note_edited_by = admin`, does **not** touch `status`, `updated_at` or `stamp_at` (so the tester's offline queue ordering is not disturbed), writes an `audit` row `action: 'note_edit'` with `{ testId }` (no note text in audit). `DELETE` on the same path clears the note (`notes = ''`), `action: 'note_delete'`. 404 for unknown user/test/row. Returns the updated team row shape.
5. `GET /api/shots/:id`: additionally allowed for any approved user when the screenshot belongs to a result (no `ticket_id`) whose **current** status is fail, blocked or pending. Still 404 otherwise.
6. `GET /api/admin/overview` adds, keeping every existing field:
   - `totals.pending` (count of result rows), `coverage.testsRunByAnyone` now counts decided only.
   - `unique: { passed, failed, blocked, pending, notrun, completed, testsTotal }` (team status counts over all tests).
   - each `byModule[]` item adds `unique: { passed, failed, blocked, pending, notrun, completed }` and `pending` (row count). Compute team status in SQL with `bool_or` per `test_id` over approved users' results, then aggregate per module; tests with no rows are Not run (derive from `content`).
   - `byUser[]` items add `pending`.
7. `GET /api/admin/failures` accepts `status=fail|blocked|pending|all` (default all three) and includes pending rows; items add `noteEditedAt`, `noteEditedBy`. `GET /api/admin/tests` accepts `status=pending` and returns pending counts wherever it returns fail/blocked counts. `GET /api/admin/users/:id/results` and both CSV exports include pending.
8. `GET /api/my/tickets` unchanged (already returns up to 500 with `moduleId`, `createdAt`, `updatedAt`; module and date filtering happens in the page).

Tests (test/*.js, PGlite, same style as existing): pending accepted and not counted as done/coverage; team endpoint shares fail/blocked/pending notes with a second tester and hides a pass note; notes-summary counts; another tester can fetch a shared screenshot but not a pass-result screenshot; admin note edit/delete works, sets edited fields, is refused for a tester (403) and without the header (403); migration 4 applies on a database that already has data from migrations 1–3 and re-runs cleanly; overview `unique` numbers add up to `tests` per module with the precedence rule (one test with pass from A and fail from B counts once, as Failed).

## Tester page (sop-src/template.html)

### Pending result (request 2)
- Row quick buttons: **Pass | Fail | Blocked | Pending** (key `5`; keep 2/3/4). Detail status control: Not run, Pass, Fail, Blocked, Pending.
- Status pill, filters (wherever Pass/Fail/Blocked filters exist: module filter chips, search/status filters, Home counters), module and area progress: Pending shown as its own count; progress "x/y" counts decided only.
- Choosing Pending opens the test (if closed), focuses the notes box, placeholder `What is your doubt or issue?`. Notes are encouraged, not forced.
- The offline outbox, change-confirmation popup, assignment lock, export CSV and the "stamp" line all treat `pending` like the other statuses.

### Auto-collapse (request 3)
- Marking **Pass** on an open test closes it at once and moves focus to that test's row button (no scroll jump).
- Marking **Fail / Blocked / Pending** keeps it open with the cursor in the notes box and shows a **Save and close** button beside the notes (also Ctrl+Enter). Pressing it saves pending note text and closes the test. If the tester leaves the note empty the button reads **Close**.
- Marking from the row buttons of a closed test: Pass leaves it closed; the other three open it as above (today's behaviour for Fail's bug prompt is kept).
- Clearing back to Not run does not close.

### Team notes (request 4)
- In the test detail, under the tester's own notes: a collapsible **Team notes (n)** section (closed by default when n = 0, open when n > 0). It lists every shared note for the test, newest first: avatar initials, name, status pill, date, the note text, screenshot thumbnails (existing lightbox), and `Edited by <admin> · <date>` when set. The tester's own note appears in the list marked **You** with **Edit** (focuses the notes box) and **Delete note** (clears the text after the existing confirm pattern; status stays).
- When the signed-in user is an admin, every other tester's note shows **Edit** (inline textarea, Save / Cancel) and **Delete** (confirm), calling the admin endpoints.
- Closed rows show a small `2 notes` chip (speech-bubble icon + count) from `notes-summary`; fetched at load and with each background sync; hidden at 0.
- Data comes from `GET /api/tests/:id/team`, loaded when a test opens and refreshed after the user saves. The existing "team" line (who else marked it) is replaced by this section.
- All note text is rendered as text (escaped), never as HTML.

### One "My tickets" (request 1)
- Sidebar: remove **My results**; `#results` redirects to `#tickets`. The My tickets counter stays (fixes waiting for me).
- Page layout, top to bottom:
  1. Title + lede: `Bugs, feature requests and tests you marked Fail, Blocked or Pending.`
  2. Scope tabs: **Waiting for me n** | **Sent by me n** (as today). Result items (failed/blocked/pending tests) belong to **Sent by me**.
  3. Toolbar card: **Module** select (All modules + each module), **Date** select (`Any date`, `Today`, `Yesterday`, `Pick a date…` → shows a native date input), kind segmented control **All | Bugs | Features | Failed | Blocked | Pending** with counts, and **Export CSV** on the right (same export as today's My results).
  4. One list, newest first. Ticket rows as today. Result rows: status pill, test id, title, module · area, date, first line of the note, screenshot count; click opens that test in its module (existing "go to test" behaviour).
- Filters combine (scope AND module AND date AND kind). Date compares the browser's local day: tickets by `createdAt` in Sent by me and `updatedAt` in Waiting for me; results by their stamp/updated time. Counts on the kind control reflect the other active filters.
- Empty states say what is filtered and offer **Clear filters**.
- The summary line from My results (`x of 1,270 run · passed · failed · blocked`) moves here as a quiet line under the lede and gains `· n pending`.

## Admin page (sop-src/admin.html)

### Overview (request 5)
- Coverage card: `completed` unique tests of total; bar segments Passed (green), Failed (red), Blocked (amber), Pending (blue), rest grey; legend with the five numbers. Ring = completed %.
- Second row of four cards uses **unique tests**, not summed results: **Passed**, **Failed** (→ Tickets, Failed tests), **Blocked** (→ Tickets, Blocked tests), **Pending** (→ Tickets, Pending tests). Sub-line of each: `n results by all testers` so the old numbers are still findable.
- **Modules** card moves up, directly after these cards and before Bugs. Each module is an expandable row (`<details>`-style, keyboard accessible, one open at a time not required):
  - closed: module name · stacked bar · `Completed 96 of 142` · `68%` · testers · chevron.
  - open: six stat cells `Total | Passed | Failed | Blocked | Pending | Not run` (unique, add up to Total), a line `228 pass · 12 fail · 3 blocked · 2 pending results across 5 testers`, and buttons **See tests** (→ Test cases filtered to the module) and **See failed / blocked / pending** (→ Tickets with that module and kind) shown only when their count > 0.
- Testers table adds a Pending column.

### Failures merged into Tickets
- Sidebar: remove **Failures**. Order: Overview · Manage: Users, Test cases · Quality: Tickets, Activity. `#failures` redirects to `#tickets` with kind `failed`.
- Tickets section kind control: **All tickets | Bugs | Features | Failed tests | Blocked tests | Pending tests**. The three test kinds show the existing failure cards (now also for pending) with the module and tester filters; the ticket status tabs are hidden for them. Each card's note shows `Edited by` when set and has **Edit note** / **Delete note** (admin endpoints).
- Test cases section: add Pending to its status filter and counts.
- User sheet, CSV buttons, activity feed wording: show Pending.

## Not changing
- Ticket lifecycle, feature requests, registration/approval, assignments, screenshots upload limits, the guide content and pictures.

## Build order and owners
Three builders work in parallel on separate files against the API above:
- **Server**: `server/db.js`, `server/app.js`, `test/*.js`.
- **Tester page**: `sop-src/template.html` (+ its page tests if any assert statuses).
- **Admin page**: `sop-src/admin.html`.
Then one integration pass: `node sop-src/build.mjs`, `npm test`, a local run with two testers and an admin, light and dark, narrow and phone widths.
