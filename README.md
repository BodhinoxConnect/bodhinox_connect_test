# Bodhinox Connect Quality Hub

Bodhinox Connect Quality Hub is the support SOP and team test-tracking app for Bodhinox Chat: an interactive guide for support engineers: what every screen and control in Bodhinox Chat does, step-by-step manual test cases, and troubleshooting. It covers 17 modules, 1,270 test cases and about 390 troubleshooting entries.

## Using the guide

Open `bodhinox-support-sop.html` in Chrome, Edge, Firefox or Safari. It is one self-contained file and needs no server or internet connection.

- Enter your name in **Tester**, then mark each test **Pass**, **Fail** or **Blocked**. You can add notes, a ticket reference and screenshots.
- Your entries are saved in your browser automatically, so a refresh keeps them.
- **Save file** writes a new copy of the HTML with your results inside it. Send that file to someone and they will see your results when they open it.
- **⋯ → Import results…** brings results from an older copy into a newer build of the guide.
- **⋯ → Export results (CSV)** produces a spreadsheet of results.
- Test cases marked **Sends a real message** send WhatsApp or Instagram messages. Run them only with your own test phone or contact, never in a real customer's conversation.

## Editing the content

The content lives in `sop-src/modules/NN-<module>.json`, one file per module. `sop-src/modules/00-sample.json` shows the format.

```
node sop-src/build.mjs              # checks every module and rebuilds bodhinox-support-sop.html
node sop-src/save-roundtrip.test.mjs  # tests the save and merge logic
node sop-src/export-md.mjs          # writes docs/inbox-module-guide.md (app overview + Inbox guide and test cases)
```

Test ids such as `INB-LIST-01` are the keys of saved results. Do not rename an id once testers have used it.

Brand images live in `sop-src/brand/` (`mark-128.png`, `logo-440.png`, `favicon-32.png`). The build replaces the tokens `__BRAND_MARK_SRC__`, `__BRAND_LOGO_SRC__` and `__FAVICON_SRC__` in `template.html` and `admin.html` with data URIs of those files, so every page stays one self-contained file; a token left over fails the build.

## Running the team app

The same guide also runs as a team app: testers sign in, results save to a shared Postgres database, and admins see everyone's progress at `/admin`. Production: https://bodhinox-connect-testing.up.railway.app

Environment variables (see `.env.example`; never commit real values, this repository is public):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. Tables are created at startup. |
| `PORT` | Port to listen on (default 8080; Railway sets it). |
| `NODE_ENV` | `production` turns on Secure cookies and HSTS. |
| `PUBLIC_URL` | Public address. Changes to data must come from this origin. Several addresses may be listed, comma-separated (e.g. `https://support.bodhinoxconnect.in,https://bodhinox-connect-testing.up.railway.app`): the first is the app; every other one only shows a "moved" page pointing to the first (API calls there get 410). |
| `SUPER_ADMIN_EMAIL` | The owner's email. Registering with it creates an approved admin straight away. |
| `SUPER_ADMIN_PASSWORD` | Optional. Creates that admin at startup with this password. Leave unset in production. |
| `MFA_ENC_KEY` | Customer support: encrypts agents' two-step sign-in secrets (at least 32 random characters). Without it agents cannot set up MFA. Never change it once agents have enrolled. |
| `LINK_SECRET_IN`, `LINK_SECRET_IN_NEXT` | Customer support link: verify events from Bodhinox Chat (`_NEXT` during a key change). At least 32 characters each. |
| `LINK_SECRET_OUT` | Customer support link: sign events to Bodhinox Chat. |
| `CHAT_LINK_URL` | Bodhinox Chat's address, e.g. `https://app.bodhinoxconnect.in`. |
| `LINK_ENABLED` | `false` pauses the link: inbound answers 503 and outbound events wait. Without the secrets the link is off. |

Local development (Node 24, no Docker needed):

```
npm install
npm run dev      # builds, starts a local PGlite database and the app on http://localhost:8080
npm test         # API tests against PGlite, then the save round-trip tests
```

`npm run dev` creates the admin `admin@example.test` and prints its password once. Data is kept in `.pglite-dev/`; delete that folder to start fresh.

Feedback tickets: any signed-in tester can report a bug (from a test, or for a module and section, with steps to reproduce, expected and actual result and how often it happens) or request a feature (for the whole app or a module, with a priority, the problem and what it should do). Bugs get a permanent number such as `BUG-0007`, feature requests their own sequence such as `FEAT-0003`; old links with a bare number open the bug. Feature requests close as done, won't do, duplicate or already exists. Admins start work, send it back to a tester for retest, close it with a reason (fixed, won't fix, duplicate, not a bug) or reopen it. The tester asked to retest either closes it as fixed, which also marks their result for that test as Pass, or sends it back with a note saying what is still broken. Testers see full detail only for tickets they reported or are retesting; everyone can see the list of a test's tickets so nobody reports the same bug twice. Every change is kept in the ticket's timeline. Admins can export all tickets as CSV from `/api/admin/tickets/export.csv`. The database tables are added at startup without touching existing results; deleting a user keeps their tickets.

Deploy on Railway: create a project with a Postgres database and a service from this repository. Set `DATABASE_URL` to the database's URL reference, `NODE_ENV=production`, `PUBLIC_URL` and `SUPER_ADMIN_EMAIL`. `railway.json` runs `npm run build`, starts with `npm start` and checks `/healthz`. After the first deploy, register with the `SUPER_ADMIN_EMAIL` address to become the admin, then approve testers at `/admin`.

Customer support (Khaga Support tickets, `CS-0001`): a separate ticketing system for customers of Bodhinox Chat, for members of the support team only (`cs_agents`, with TOTP two-step sign-in). Its API is in `docs/cs-api.md` and the signed link with Bodhinox Chat in `docs/support-link-v1.md` (with `docs/test-vectors.json`, shared with the chat repository). It never mixes with the internal testing tickets (`BUG-`, `FEAT-`). Every approved Quality Hub user is on the support team (an agent with no queues, called a tester) and can be sent a customer ticket to retest: a pass sends the retester's reply and solves the ticket; a fail keeps a staff-only note. On the ticket page the assignee or a lead uses **Fixed · send for retest**; the retester gets **Passed** (a pre-filled reply, **Send and solve**) and **Still broken** (a required note); a banner shows the retest state. The `/support` list has a **Retest** view, the tester page's **My tickets → Waiting for me** lists customer tickets to retest by number, module and test case only (no customer text) and counts them in the badge, and Admin → Users and Team load show each member's retest load. Testers confirm two-step sign-in once per session (valid until sign-out, a new device, or 24 hours). The server delivers link events every 2 seconds and pulls chat's change feed every 5 minutes; undelivered events are never dropped and can be retried from Link health.

Test cases on customer tickets: Bodhinox Chat looks up a Quality Hub test case id (such as `CON-PPL-01`) over the signed link (`POST /link/v1/test-cases`, read-only, 300 a minute, returns only the id, module, section and title) before it lets an internal tester send a bug note with it, and stamps the id on the note. The ticket then carries that test case (`testId`, a chip in the header and on the note, a Test case card) and **Copy for Claude** adds the test case's goal, steps and expected result so the fixer can compare them with the bug. It uses the existing link secrets; no new setting.

The app's platform console reads the live ticket list and the support team over the same signed link (`POST /link/v1/tickets`, 100 a page, ticket shells and first names only, no subjects or text; `POST /link/v1/team`, staff roles, two-step on or off and load). Both are read-only, 300 a minute each; see `docs/support-link-v1.md`.
