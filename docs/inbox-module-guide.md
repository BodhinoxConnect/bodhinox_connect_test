# Bodhinox Connect: Inbox module guide and test cases

> Support guide for **Bodhinox Connect** (https://app.bodhinoxconnect.in). Part 1 is a short overview of the whole application.
> Parts 2 to 6 cover the **Inbox** module in full: every screen area, button and menu, with
> annotated pictures, use cases, 172 test cases with test case ids, troubleshooting and questions.

|  |  |
| --- | --- |
| Module | Inbox (`/inbox`) |
| Content checked against the live app | 2026-12-08 |
| Features explained | 49 |
| Test cases | 172 (62 send a real WhatsApp or Instagram message) |
| Troubleshooting entries | 28 |
| Source | `sop-src/modules/04-inbox.json`, written by `node sop-src/export-md.mjs` |

Names, phone numbers and photos in the pictures are made up. The numbered red markers in each picture match the **Marker** column of the table under it.

## Contents

1. [Bodhinox Connect at a glance](#part-1)
2. [Inbox overview](#part-2)
3. [Inbox features, one by one](#part-3)
4. [Test case index](#part-4)
5. [Test cases in full](#part-5)
6. [Troubleshooting and questions](#part-6)

<a id="part-1"></a>

## Part 1. Bodhinox Connect at a glance

**Bodhinox Connect** is a customer messaging platform for businesses on **WhatsApp** and **Instagram**. A team shares one Inbox for every customer chat, gets help from **Khaga AI** (the AI that can answer customers and assist agents), and runs flows, campaigns, forms, appointments, sales pipelines, a store and payments from the same workspace.

### Main ideas

- **Workspace**: one business account in the app. A person can belong to several workspaces; each has its own channels, team, contacts and settings.
- **Channels**: the connected WhatsApp Business numbers and Instagram professional accounts. Customer messages on any of them arrive in the Inbox.
- **Contact**: one customer record. Every conversation belongs to a contact.
- **Conversation (chat)**: the messages between one contact and the business on one channel.
- **Roles**: every member is an **Owner**, **Admin**, **Agent** or **Viewer**. The role decides what they can see and change.
- **Khaga AI**: the built-in AI. It can reply to customers on its own, hand over to a person, and help agents with suggestions, summaries and translation.
- **24-hour rule (WhatsApp)**: a business can send free-form messages only within 24 hours of the customer's last message. After that, only an approved template can be sent.

### The app frame

- **Sign-in pages**: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, `/mfa` and the invitation page `/join/<token>`. They show one card in the middle of the screen, outside the app frame.
- **Left navigation (sidebar)**: Logo, then Home, Inbox, Contacts; the groups Grow (Automation, Campaigns, AI), Sell (Sales, Products, Store) and Insights (Analytics); Settings at the bottom with Collapse/Expand and the account menu. On phones it is a drawer opened from the menu button.
- **Top bar (header)**: Menu button (phones), breadcrumb, Search (⌘ / Ctrl K), Notifications bell, light/dark switch, and on phones the account menu. On the Inbox the open-windows strip sits in the middle.
- **Section tabs**: A row of tabs above the page for sections with more than one page (for example Sales: Pipelines, Appointments, Orders, Payments).
- **Home (`/dashboard`)**: Title and Open inbox, channel picker (first use), Get started / Next moves checklists, four metric cards, four business cards, quick actions, the KHAGA card, the Operations panel, then the charts and Recent Activity.
- **Notifications (`/notifications`)**: Your own alerts, newest first, with Mark all as read.
- **Your settings**: Settings → You: Your profile, Login & security, Appearance, Notifications, Privacy & access.

### Modules of the application

Each module is a part of the app. Open the page by adding the path to https://app.bodhinoxconnect.in.

| # | Module | Page | What it covers |
| --- | --- | --- | --- |
| 1 | Getting started | `/dashboard` | Signing up and signing in (password, Google, two-step verification, password reset), workspaces, the app shell (left navigation, top bar, search, notifications, light/dark), the Home dashboard with every card, the Notifications page and the member's own profile settings. |
| 2 | Team and roles | `/settings?tab=members` | Settings → Team members: inviting people with a link, the four roles and what each can do, changing roles, removing members, teams (groups) for routing and the My team view, per-member phone masking, feature permissions per role, presence, seats on the plan, and the workspace audit log. |
| 3 | WhatsApp setup | `/settings?tab=whatsapp` | Connecting WhatsApp Business numbers to a workspace (Connect with Facebook or manual credentials), managing several numbers, checking the connection and registration with Meta, the business profile, per-number extras, quality and limits, Meta warnings, and what to do with Meta's error codes. |
| 4 | **Inbox** (this guide) | `/inbox` | The shared screen where the team, with help from Khaga AI, reads and answers customer chats from WhatsApp and Instagram. |
| 5 | Contacts | `/contacts` | The customer records behind every chat: the People table with search, filters, sorting and bulk actions, the full contact page, import and export, tags, custom fields, lists, segments, consent (opt-in, opt-out, STOP and START), block and unblock, duplicates and merge. |
| 6 | Automation (flows and automations) | `/automation` | One list for every flow, rule and sequence on WhatsApp and Instagram; the visual flow builder with triggers, steps, testing and versions; the rules builder; sequences; and how all of them hand over to people and the AI. |
| 7 | Templates | `/templates` | WhatsApp message templates: the list and its filters, statuses and categories, Sync from Meta, building templates of every type (standard, carousel, authentication, limited-time offer) with headers, variables and buttons, Meta review and rejections, deletion, and how approved templates are used in the Inbox, Campaigns, Flows and Automations. |
| 8 | Campaigns | `/broadcasts` | Broadcasts: one approved WhatsApp template (or one Instagram text) sent to many contacts at once, with scheduling, quiet hours, live results, retries and a per-recipient report. |
| 9 | AI agents and assistant | `/agents` | The AI page (/agents) sets up the AI provider, the AI agents that answer customers on WhatsApp and Instagram, their knowledge, the assistant features for the team, the token budget, and the records of what the AI did. Settings → AI assistant holds a second, smaller set of the same switches. |
| 10 | WhatsApp Forms | `/forms` | Build multi-screen forms that customers fill in inside WhatsApp, publish them to Meta, send them from the Inbox, a flow or a template button, and read or export the answers. |
| 11 | Appointments | `/appointments` | Book consultations for customers, confirm them on WhatsApp, send reminders and record what happened after the visit. |
| 12 | Sales (pipelines) | `/pipelines` | The sales board: pipelines split into stages, deals for contacts that move from stage to stage, won and lost tracking, team notes on each deal and the sales totals. |
| 13 | Products, store and orders | `/commerce/catalogue` | The product catalogue, stock, the WhatsApp (Meta) catalogue, the public online shop and its settings, and every order from a WhatsApp cart, the shop, a quote, a manual order or a counter sale, through shipping, returns and invoices. |
| 14 | Payments | `/commerce/payments` | Collecting money with the workspace's own Razorpay account: payment links from the Inbox, orders and flows, verified customer payments, refunds, staff-recorded offline payments, exceptions that need a decision and the daily reconciliation report. |
| 15 | Instagram | `/instagram` | Connecting Instagram professional accounts, answering Instagram DMs within Instagram's rules, comment and story automations, the Instagram tools, and the Meta ads screens that bring customers into chats. |
| 16 | Analytics | `/analytics` | Charts, figures and downloadable reports that show how conversations, the team, campaigns, automations, the AI agent and sales performed over a chosen period, and how each number is worked out. |
| 17 | Settings | `/settings` | One page with a left menu for everything that is set up once: your own profile, login and notifications, and the workspace's hours, inbox rules, channels, integrations, API access, plan and billing. |

### Roles

| Role | What they do |
| --- | --- |
| **Owner** | One per workspace. Full control, including billing, deleting the workspace and changing the Admin column of Feature permissions. Cannot be demoted, removed or leave. |
| **Admin** | Invites people, changes roles (except the owner), removes members, edits teams, masks phone numbers, restricts features for agents and viewers, reads the audit log, and changes workspace settings. |
| **Agent** | Does the daily work: replies, assigns, creates contacts, deals, orders and campaigns. Sees the roster read-only; cannot invite or change settings. |
| **Viewer** | Read-only across the app. Sees the roster read-only. |
| **Support engineer** | Explains why a person cannot see or do something (role, feature permission, phone masking, team visibility), helps re-invite people, and uses the audit log to find out who changed a role or setting and when. |

<a id="part-2"></a>

## Part 2. Inbox overview

The shared screen where the team, with help from Khaga AI, reads and answers customer chats from WhatsApp and Instagram.

### What it is for

The Inbox is where every customer conversation lands. A message a customer sends to the business's WhatsApp number or Instagram account appears here within seconds. Everything the business sends back (by a teammate, by Khaga AI, by a flow or by an automation) is recorded in the same thread.

It answers three questions for a support team: **who is waiting**, **who is handling it** (Khaga AI, a flow or a named person), and **how long is left** to reply before the 24-hour rule closes the chat to free-form messages.

New in this guide: the Overview has a **Features** section. Each part of the screen gets its own block with an annotated picture, a plain explanation of every button and menu item, real use cases and short steps. Start with **The Inbox screen and its six parts**, then open the feature you need.

Every test case names the feature it checks and has a **Learn this feature first** link back to it. Read the feature, then run the test.

How to run tests: use your own phone as the customer and only your own test chat, never a real customer's conversation. Record Pass, Fail or Blocked on each test, add notes and screenshots, and press **Save file** to keep your results inside this file. Tests marked **Sends a real message** send WhatsApp or Instagram messages from the live number.

### Who uses it

| Role | How they use it |
| --- | --- |
| **Owner / Admin** | Sets the rules in Settings → Inbox (working hours, away reply, first reply target, auto-resolve, routing, assignment, what agents can see), watches waiting and overdue chats, deletes labels, and can do everything an agent does. |
| **Agent** | Works in the Inbox all day: answers customers, takes chats from Khaga AI or hands them back, assigns, resolves, adds labels and notes, sets reminders and snoozes. |
| **Viewer** | Reads conversations, notes and the contact panel. Cannot reply, assign, resolve or change anything. Opening a chat does not mark it read for a viewer. |
| **Khaga AI and bots** | Answer automatically until a person steps in. In the thread their messages are labelled **Khaga AI** or **Automation** above the bubble, and Khaga's own replies carry a small `Khaga` badge. |
| **Support engineer** | Uses the Status views, row chips, the contact panel's **Chat history**, notes and the Khaga AI chip to work out what happened in a conversation when a customer or teammate reports a problem. |

### The screen and its parts

![The Inbox screen at a glance](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-screen-map.webp)

*The Inbox screen at a glance.* The whole Inbox on a laptop screen. Names, numbers and photos in these pictures are made up.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **App sidebar** | Moves between Home, Inbox, Contacts and the other parts of the app. |
| 2 | **Header bar** | Select, Status, Unread, channels, + Filter and saved views. |
| 3 | **Quick chats strip** | Round avatars of the chats you want to reach in one click, with New message beside it. |
| 4 | **Folder rail** | All, Unassigned, Assigned to me, Reminders, Labels, Tags and Team. |
| 5 | **Conversation list** | Search box and one row per chat. |
| 6 | **Thread area** | The open chat, or an empty page until you pick one. |

- **1. App sidebar (far left)**: Moves between the parts of the app: Home, Inbox, Contacts; Grow (Automation, Campaigns, Khaga AI); Sell (Sales, Products, Store); Insights (Analytics); and at the bottom Settings, Support and Collapse. Some items depend on the member's role, so a teammate may not see all of them.
- **2. Header bar (top)**: One bar across the top of the list and the chat: the `Inbox` title, **Select**, **Status ▾**, **Unread**, **All channels ▾**, **+ Filter** and the bookmark for saved views. On the right: **New message**, the Notifications bell, the theme switch and your account.
- **3. Quick chats strip (middle of the header bar)**: Round avatars of up to 10 chats you can open in one click. Pinned chats come first; the mode icon on its left chooses what fills the rest (`Expiring soon`, `Most recent`, `Unread`, `Assigned to me`, `Pinned only`). The ‹ › arrows page through it.
- **4. Folder rail (narrow column left of the list)**: Folders `All`, `Unassigned`, `Assigned to me` and `Reminders`, then the Labels, Tags and Team sections. Folded it shows only icons; the `»` at the bottom opens it with names and counts.
- **5. Conversation list**: The `Search conversations...` box (with a button at its right to search message text), then one row per chat: avatar with window ring and channel badge, name, time left, last message and chips such as labels, `Bot`, `Assigned`, `Resolved` and `Overdue`.
- **6. Thread and contact panel (right)**: The open chat. At the top the thread header (customer, assignee, reply-window chip, Resolve, panel button, `…` More actions); then the messages; then the composer with Reply/Note, attach, `+`, ⚡ quick replies and the `Khaga AI` chip. On the far right, the contact panel: profile, Consent, Automation, Khaga AI, Tags, Labels, Details, Notes, Orders, Payments, Leads, Bookings, Chat history and Flow answers.

### What each role can do

| Action | Owner | Admin | Agent | Viewer | Note |
| --- | --- | --- | --- | --- | --- |
| See the Inbox, read chats, internal notes and the contact panel; search | Yes | Yes | Yes | Yes | If Settings → Inbox → What agents can see is set to "Only their own, their team's and unassigned conversations", agents and viewers see only those. A member can also be limited to some WhatsApp numbers or Instagram accounts. |
| See every item in the app sidebar (for example Analytics) | Yes | Depends | Depends | Depends | Some sidebar items depend on the member's role, so a teammate may not see them. A teammate without Analytics access does not see Analytics. |
| Star a chat (favourites) and use personal saved views | Yes | Yes | Yes | Yes |  |
| Opening a chat marks it read | Yes | Yes | Yes | No |  |
| Reply: text, media, templates, interactive messages, forms, payment links, products | Yes | Yes | Yes | No |  |
| React to a message | Yes | Yes | Yes | Unclear | The React button shows for everyone; whether a viewer's reaction is accepted is decided by the server and is not confirmed. |
| Assign, unassign, Resolve, Reopen, mark unread | Yes | Yes | Yes | No |  |
| Row right-click menu (Pin to top, Mark as read/unread, Assign to me, Resolve) | Yes | Yes | Yes | No |  |
| Select mode, bulk actions and New message | Yes | Yes | Yes | No |  |
| Step in or hand back to Khaga AI; pause or resume automation | Yes | Yes | Yes | No |  |
| Add internal notes; edit own notes | Yes | Yes | Yes | No |  |
| Delete an internal note | Any | Any | Own only | No |  |
| Reminders and snooze (personal) | Yes | Yes | Yes | No |  |
| Schedule send | Yes | Yes | Yes | No |  |
| Cancel a scheduled reply | Any | Any | Own only | No |  |
| Apply labels to a chat; create labels | Yes | Yes | Yes | No |  |
| Delete a label | Yes | Yes | No | No |  |
| Add or delete tags in the folder rail | Yes | Yes | No | No | Based on the code; not yet confirmed on the live screen. |
| Edit contact details, tags, consent and contact notes; Automation switch | Yes | Yes | Yes | View only |  |
| Block contact; Export chat | Yes | Yes | Yes | No |  |
| Khaga AI help: suggest a reply, catch me up, translate, summary, lead score | Yes | Yes* | Yes* | No | * Also needs the feature on for the workspace. It can be switched off for a role in Feature permissions. Owners are never restricted. |
| See Orders and Payments in the contact panel | Yes | Yes | Yes | No |  |
| Upload to the media library | Yes | Yes | Yes | No |  |
| Delete media library files | Any | Any | Own uploads | No |  |
| Change Settings → Inbox (hours, away reply, reply time, routing, assignment, visibility) | Yes | Yes | View only | View only |  |
| Get `First reply overdue` alerts | Yes | Yes | If assignee | No |  |
| Always sees full phone numbers | Yes | Yes | Unless masked | Unless masked |  |

### Words used in this guide

| Term | Meaning |
| --- | --- |
| **Conversation (chat)** | The chat between one customer and the business on one channel and one business number or Instagram account. The same person on WhatsApp and Instagram has two conversations. |
| **24-hour window (reply window)** | WhatsApp's rule: the business may send free-form messages only within 24 hours of the customer's last message. Only the customer's messages restart it. The thread header shows it as a green chip such as `Expires in 12h` (amber in the last hour) and `Window closed` after it ends; then only an approved template can be sent. Instagram also has a 24-hour window and no WhatsApp templates; if Meta approved the Human Agent feature, a person can still reply for up to 7 days. |
| **Template** | A message approved in advance by Meta. The only way to start a new WhatsApp conversation or to write after the window has closed. Sent from **+ → Send template**, or from **Use template**, which replaces the Send button when the window is closed. |
| **Open and closed (resolved)** | A chat is open or closed. **Resolve** closes it and **Reopen** opens it again; auto-resolve can close it, and it reopens by itself when the customer writes. **Status ▾ → Open chats / Closed chats** filters by this. Rows of closed chats show a `Resolved` chip. |
| **Lifecycle** | Who is handling an open chat: **Bot** (a flow or Khaga AI answered), **Requesting** (waiting for a person, nobody assigned; no chip on the row), **Assigned** (a teammate owns it). **+ Filter → Lifecycle** filters by it. |
| **Assignee** | The one teammate who owns the conversation. Shown under the contact's name in the thread header, with ▾ to change it. While someone is assigned, Khaga AI stays quiet (its chip says `Listening`). |
| **Khaga AI** | The workspace's AI. It can answer customers automatically, and it helps staff: **Suggest a reply**, **Catch me up** (a summary only the team sees), **Translate their message**, and a lead score in the contact panel. The `Khaga AI` chip in the composer (or Ctrl+J) shows what it is doing in this chat. |
| **Step in / hand back** | A person taking a chat from Khaga AI (**I'll take it from here** in the Khaga AI chip, or simply replying), or giving it back (**Hand back to Khaga**, which also removes the assignee). Khaga can also hand a chat to the team by itself. A yellow line `You stepped in · <name> is handling this chat` shows when a teammate replies in a chat that someone else owns. |
| **Automation pause** | Stops flows and Khaga AI replies in one chat, for a set time or until resumed. Set with **… → Pause**, the **Automation** switch in the contact panel, or automatically when a teammate replies. The banner `Automation paused for this chat.` shows while it is on. |
| **First reply target** | The minutes allowed before a person must give the first reply (Settings → Inbox → Reply time). Rows show `Reply in …` and then a red `Overdue …` chip; owners, admins and the assignee get a `First reply overdue` notification. |
| **Waiting, Expiring soon, Failed** | Views under **Status ▾ → Needs attention**. **Waiting**: the customer wrote last and nobody has replied. **Expiring soon**: waiting, and the 24-hour window closes within 2 hours. **Failed**: the latest message from the team or a bot was not delivered (last 30 days). |
| **Quick chats and Pin to top** | The avatar strip in the header bar. **Pin to top** (row right-click menu) puts a chat at the front of the strip, for you only, up to 10 pins. It does not move the row in the list. |
| **Label vs tag** | A **label** is put on a conversation, to organise the Inbox (Labels folder, row chips). A **tag** is put on a contact, and is used by segments, broadcasts and routing. |
| **Internal note vs contact note** | An **internal note** belongs to a conversation: written in **Note** mode of the composer, shown as a yellow bubble in the thread. A **contact note** belongs to the customer: added in the contact panel's **Notes** section and shown on the contact page. Customers see neither. |
| **Reminder vs snooze** | Both are personal and set in **… → Remind**. **Set reminder** sends you a notification at the time. **Snooze** hides the chat from your open list until the time; it is listed only in the **Reminders** folder meanwhile. |
| **Saved view** | A named set of filters you saved from the bookmark button in the header bar. Personal: teammates do not see yours. |
| **Consent (opt-in / opt-out)** | Whether the customer agreed to receive templates and broadcasts on WhatsApp. Shown in the contact panel's **Consent** row (`Opted in`, `Opted out`, `No opt-in`). STOP opts out, START opts back in. You can still reply to an opted-out customer inside the 24-hour window. |

### How it connects to other modules

| Module | How |
| --- | --- |
| **Contacts** | Every conversation belongs to a contact. The contact panel reads and edits the contact's details, tags, notes and consent; **View contact** opens the contact page. **New message** picks from existing contacts. Blocking a contact (… → Block contact) stops all automated messages to them and resolves the chat. |
| **Khaga AI** | Khaga AI answers WhatsApp and Instagram text messages automatically when auto-reply is switched on for the channel, until a person steps in. It also powers Suggest a reply, Catch me up, Translate, the contact-panel lead score and **Ask Khaga to summarise**. Its setup lives in the **Khaga AI** part of the app. |
| **Automation (flows and automations)** | A flow or automation that answers a customer puts the chat in the Bot state. A teammate's reply pauses automation in that chat. Interactive buttons can start a flow. Flow answers show in the contact panel's **Flow answers** section. |
| **Campaigns (broadcasts)** | A customer's reply to a broadcast opens or reopens a conversation here and opens the 24-hour window. Broadcast messages show `Broadcast` above the bubble. Opted-out contacts are skipped by broadcasts. |
| **Sales (leads)** | **+ → Create → Lead** creates a lead for this customer; the contact panel's **Leads** section lists them. |
| **Products and Store** | **+ → Send products** and **Send storefront link** share the catalogue; **+ → Send payment link** creates a payment link; **+ → Create → Order / Quote** opens the order form. The contact panel lists the customer's **Orders** and **Payments**. |
| **Bookings** | **+ → Create → Booking** and the **+** in the contact panel's **Bookings** section create a booking for this customer. Booking messages appear in the thread. |
| **Templates** | **+ → Send template** lists the templates approved by Meta and synced in Settings → Templates. They are required after the 24-hour window and to start a WhatsApp conversation. |
| **Forms** | **+ → Send form** sends a published WhatsApp form; the answers come back into the chat. |
| **Settings** | Inbox (hours, away reply, reply time, routing, assignment, what agents can see), Quick replies, Templates, Team members (roles, teams, phone masking, channel access, feature permissions), WhatsApp and Instagram connections, Notifications, Media library, Needs review. |
| **Analytics and Home** | Response times, waiting counts and workload are calculated from Inbox activity. Links from Analytics can open the Inbox on a view such as Failed. |

### Settings that change how it behaves

| Setting | Where | Effect | Value in the test workspace |
| --- | --- | --- | --- |
| **Time zone** | Settings → Inbox → Hours | Used for working hours, the away message, reminders and the times shown in the app. It is the same value as the workspace time zone. | Asia/Kolkata |
| **Working hours** | Settings → Inbox → Hours | Per weekday, with up to 4 ranges a day. Outside these hours the away message may be sent, and routing rules can match "Outside working hours". Leave every day closed to treat the inbox as always open. |  |
| **Away message** | Settings → Inbox → Away reply | Sent once per closed period to a customer who writes outside working hours, unless a bot or flow already answered or automation is paused in that chat. A separate switch, "Send the away message on Instagram", turns it on for Instagram. |  |
| **First reply target (minutes)** | Settings → Inbox → Reply time | Starts the `Reply in` / `Overdue` chip on rows and the `First reply overdue` notification to the assignee, owners and admins. Empty means off. | 5 minutes |
| **Auto-resolve after (hours)** | Settings → Inbox → Reply time | Resolves idle chats where the team spoke last. A customer waiting for a reply is never resolved. Empty means off. | 24 hours |
| **Automations after an agent replies** | Settings → Inbox | How long flows and Khaga AI stay paused in a chat after a teammate replies: "Only when someone resumes them" (default) or after 30 minutes to 1 day. |  |
| **Automatic assignment and capacity** | Settings → Inbox → Assignment | Off, Evenly (spread across online agents) or By rules. Also the most open conversations per agent; an agent at the limit is skipped. |  |
| **Routing rules** | Settings → Inbox → Routing | Assign new conversations automatically. The first enabled rule, from the top, whose conditions all match decides who gets the chat. |  |
| **What agents can see** | Settings → Inbox | "Every conversation" (default) or "Only their own, their team's and unassigned conversations" for agents and viewers. Owners and admins always see every conversation. |  |
| **Khaga AI auto-reply and handoff** | Khaga AI (app sidebar) | Whether Khaga answers customers on each channel, and when it hands a chat to the team. The `Khaga AI` chip shows in the composer only when auto-reply is on for that channel. |  |
| **Quick replies** | Settings → Quick replies | Saved answers for the ⚡ button and the `/` shortcut in the composer. |  |
| **Phone masking, teams, channel access, feature permissions** | Settings → Team members | What each member can see and do: masked numbers, which WhatsApp numbers and Instagram accounts they can use, and which features (such as AI help) are turned off for a role. |  |

<a id="part-3"></a>

## Part 3. Inbox features, one by one

Every feature has an id (F01 to F49). Each test case in Part 5 lists the features it checks, and each feature lists its test cases.

| Group | Features |
| --- | --- |
| The Inbox screen | [F01 The Inbox screen and its six parts](#f-screen-layout) |
| Header bar | [F02 Select and bulk actions](#f-select-mode), [F03 Status (Open, Closed, All, Needs attention, More views)](#f-status-menu), [F04 Unread](#f-unread-toggle), [F05 All channels (WhatsApp / Instagram)](#f-channel-menu), [F06 + Filter and filter chips](#f-filter-picker), [F07 Saved views (bookmark)](#f-saved-views), [F08 Quick chats strip and Pin to top](#f-quick-chats), [F09 New message](#f-new-message), [F10 Notifications, theme and account menu](#f-app-header) |
| Folder rail | [F11 Folders: All, Unassigned, Assigned to me, Reminders](#f-rail-folders), [F12 Labels and Tags folders](#f-rail-labels-tags), [F13 Team folder (chats per teammate)](#f-rail-team), [F14 Fold or open the rail](#f-rail-fold) |
| Conversation list | [F15 Search conversations](#f-list-search), [F16 Search in messages](#f-search-messages), [F17 Reading a conversation row](#f-row-anatomy), [F18 Row chips: Bot, Assigned, Resolved, Opted out, Overdue](#f-row-chips), [F19 Row menu (right-click)](#f-row-menu) |
| Open chat: header | [F20 Contact name and the contact panel button](#f-thread-header), [F21 Assign and unassign](#f-assign), [F22 Reply window (24-hour rule)](#f-reply-window), [F23 Resolve and Reopen](#f-resolve), [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions), [F25 Reminders and Snooze](#f-reminders) |
| Open chat: messages | [F26 Messages, media and system events](#f-messages), [F27 Message actions: Reply, React, Copy text](#f-message-actions), [F28 Internal notes in the chat](#f-internal-notes), [F29 Khaga AI, flows and human takeover](#f-automation-handoff) |
| Composer | [F30 Writing and sending a reply](#f-composer), [F31 Reply or Note](#f-note-mode), [F32 Emoji](#f-emoji), [F33 Attach media (photo, video, document, voice note, media library, location)](#f-attach), [F34 More (+) menu](#f-plus-menu), [F35 Send template](#f-templates), [F36 Interactive message (buttons or list)](#f-interactive), [F37 Send a form](#f-send-form), [F38 Send a payment link](#f-payment-link), [F39 Quick replies (⚡ and /)](#f-quick-replies), [F40 Khaga AI help: suggest, catch up, translate](#f-khaga-assist) |
| Contact panel | [F41 Profile and View contact](#f-contact-profile), [F42 Consent and the Automation switch](#f-consent-automation), [F43 Khaga AI lead score and summary](#f-khaga-panel), [F44 Tags and Labels](#f-tags-labels), [F45 Details and contact notes](#f-details-notes), [F46 Orders, Payments, Leads and Bookings](#f-business), [F47 Chat history and Flow answers](#f-chat-history) |
| Rules behind the Inbox | [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F49 Roles, visibility and small screens](#f-roles-access) |

### The Inbox screen

<a id="f-screen-layout"></a>

#### F01. The Inbox screen and its six parts

**Where on the screen:** The whole Inbox page. Click **Inbox** in the app sidebar on the left, or go to https://app.bodhinoxconnect.in/inbox.

**Who can use it:** Everyone who can open the Inbox sees these parts. Viewers can look but get no **Select**, **New message** or working composer. Some sidebar items, such as Analytics, depend on the member's role.

![The Inbox screen at a glance](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-screen-map.webp)

*The Inbox screen at a glance.* The whole Inbox on a laptop screen. Names, numbers and photos in these pictures are made up.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **App sidebar** | Moves between Home, Inbox, Contacts and the other parts of the app. |
| 2 | **Header bar** | Select, Status, Unread, channels, + Filter and saved views. |
| 3 | **Quick chats strip** | Round avatars of the chats you want to reach in one click, with New message beside it. |
| 4 | **Folder rail** | All, Unassigned, Assigned to me, Reminders, Labels, Tags and Team. |
| 5 | **Conversation list** | Search box and one row per chat. |
| 6 | **Thread area** | The open chat, or an empty page until you pick one. |

![An open chat](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-overview.webp)

*An open chat.* A chat opened from the list.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Thread header** | Who the customer is, who handles the chat and the main actions. |
| 2 | **Messages** | Every message, note and event in time order. |
| 3 | **Composer** | Where you write replies and notes. |
| 4 | **Contact panel** | Facts about the customer and tools such as tags, notes and orders. |

**What it does**

- The screen has six parts. **1 App sidebar** on the far left moves you to other parts of the app. **2 Header bar** across the top holds **Select**, **Status ▾**, **Unread**, **All channels ▾**, **+ Filter** and the saved-views bookmark. **3 Quick chats strip** in the middle of the header shows round avatars of chats you can open in one click, with **New message**, the Notifications bell, the theme switch and your account to its right.
- **4 Folder rail** is the narrow column of icons left of the list: `All`, `Unassigned`, `Assigned to me`, `Reminders`, then Labels, Tags and Team. **5 Conversation list** has the `Search conversations...` box and one row per chat. **6 Thread area** shows the open chat, or an empty page with `Select a conversation` until you pick one.
- When you open a chat, the thread area splits into four parts (second picture): **1 Thread header** (who the customer is, who handles the chat, the reply-window chip, Resolve and More actions), **2 Messages**, **3 Composer** (where you write replies and notes) and **4 Contact panel** on the right (facts about the customer, tags, notes, orders and more).
- The parts work together from left to right: pick a folder in the rail, narrow the list with the header bar, click a row, then read and answer in the thread. Each part has its own feature block below with the details.

**Use cases**

- **Your first hour on the Inbox.** Hold the picture next to the live screen and find each numbered part. Then open your own test chat from the list and find the four parts of an open chat: header, messages, composer and contact panel.
- **A customer says nobody replied.** Open **Status ▾ → Waiting** in the header bar (part 2) to list chats where the customer wrote last. Or set the Quick chats mode (part 3) to `Expiring soon` to see who must be answered before their 24-hour window closes.
- **A teammate says a button or menu is missing.** Ask which part of the screen they are looking at, using these six names. Then check their role and screen width: viewers do not get **Select**, **New message** or the composer tools, some sidebar items such as Analytics depend on the role, and on a narrow screen the rail and the contact panel move or fold away.
- **Writing a clear bug report.** Name the part where the problem is (for example "5 Conversation list, the row chips" or "Thread header, the `…` menu") and add a screenshot. Engineers find the right control much faster.

**How to use it**

1. Click **Inbox** in the app sidebar.
2. Find the header bar at the top: **Select** is its first button.
3. Find the Quick chats avatars in the middle of the header bar.
4. Find the folder rail left of the list. Click `»` at its bottom to open it with names, and **Collapse folders** to fold it again.
5. Click a row in the conversation list.
6. Look at the thread: header at the top, messages in the middle, composer at the bottom, contact panel on the right.

**Good to know**

- Opening a chat marks it read for agents and above. Use only your own test chat when you practise.
- Screen width changes the layout. Below 1024px wide only one pane shows at a time (the list, or the open chat with a back arrow). The folder rail shows from 1280px; between 1366px and 1535px it starts folded to icons. The contact panel is a column beside the chat from 1366px; on smaller screens it slides over the chat and closes when you switch chats.
- The sidebar is long. On a short screen **Support** sits at the bottom and you may need to scroll the sidebar to see it.
- Remembered after a reload: the open folder or Status view and the open chat (both in the page address), the rail folded or open and the contact panel shown or hidden (in this browser), the Quick chats mode and your pins (on the server, so on every device). Reset by a reload: the search text, the channel choice and the **+ Filter** chips. Save a view with the bookmark to keep a set of filters.

**Test cases for this feature (1):** [INB-VIEW-01](#inb-view-01)

[Back to the feature list](#part-3)

### Header bar

<a id="f-select-mode"></a>

#### F02. Select and bulk actions

**Where on the screen:** Top of the screen, in the header bar. It is the first button after the `Inbox` title.

**Who can use it:** Agents, admins and owners. Viewers do not see **Select**.

![Header bar: left side](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-header-filters.webp)

*Header bar: left side.* The controls that decide which chats the list shows.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Select** | Turns on select mode, so you can tick several chats and act on them together. |

![Select mode](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-select-mode.webp)

*Select mode.* Select mode with two chats ticked.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Select bar** | Select all, the number ticked, and Done to leave select mode. |
| 2 | **Ticked row** | Click a row's circle to tick or untick it. |
| 3 | **Bulk bar** | Assign, Resolve, Label and Mark read for every ticked chat. |

**What it does**

- **Select** turns on select mode, so you can change many chats in one go. A tick circle appears on each row, and clicking a row ticks it instead of opening it.
- A select bar appears under the header: **Select all** (ticks every row loaded so far; it then offers to untick them all), the number ticked (for example `2 selected`) and **Done** (unticks everything and leaves select mode).
- A bulk bar appears at the bottom of the list: **Assign** (pick a teammate, or **Unassign**), **Resolve**, **Label** (adds one label) and **Mark read**.
- When every loaded row is ticked and more chats match the filter, a **Select all {count}** button appears. It acts on every matching chat, even ones not loaded yet.

**Use cases**

- **A campaign left 40 unread replies.** Turn on **Unread**, click **Select**, then **Select all**, and press **Mark read** in the bulk bar. The unread dots go away in one step.
- **A teammate is off sick.** Click their name under **Team** in the folder rail, click **Select**, tick their chats and use **Assign** to hand them to someone who is in today.
- **Closing old chats after an event.** Filter the list to the event label, tick the chats that are done and press **Resolve**. The app asks you to confirm first.

**How to use it**

1. Click **Select** in the header bar.
2. Click the circle on each chat you want. Shift-click a second circle to tick every row in between.
3. Pick an action in the bulk bar at the bottom of the list: **Assign**, **Resolve**, **Label** or **Mark read**.
4. Confirm if the app asks. Read the toast, for example `2 conversations updated`.
5. Click **Done** to leave select mode.

**Good to know**

- **Resolve** always asks first: `Resolve 2 conversations?` with the note `Resolved conversations move out of the Open view.`
- Any action on **Select all {count}** asks first and warns: `This changes every conversation that matches the filter, including ones not loaded yet.`
- At most 5,000 chats at once. Above that the app says `At most 5,000 conversations at once. Narrow the filter.`
- `Nothing to change` means every ticked chat was already in that state. `{n} conversations were skipped because you can't change them` means some chats are hidden from you.
- There is no bulk Mark unread, Reopen, Pin or remove-label.
- Changing a filter or the search clears the ticks. Select mode is not remembered after a reload.

**Test cases for this feature (7):** [INB-BULK-01](#inb-bulk-01), [INB-BULK-02](#inb-bulk-02), [INB-BULK-03](#inb-bulk-03), [INB-BULK-04](#inb-bulk-04), [INB-BULK-05](#inb-bulk-05), [INB-BULK-06](#inb-bulk-06), [INB-BULK-07](#inb-bulk-07)

[Back to the feature list](#part-3)

<a id="f-status-menu"></a>

#### F03. Status (Open, Closed, All, Needs attention, More views)

**Where on the screen:** Header bar, the second button from the left, right after **Select**. It reads **Status ▾** until you pick something; then it shows your choice.

**Who can use it:** Everyone who can open the Inbox.

![Status menu](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-status-menu.webp)

*Status menu.* Status ▾ opened. The ticked item is the one in use.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Status button** | Shows the status in use and opens this menu. |

![Header bar: left side](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-header-filters.webp)

*Header bar: left side.* The controls that decide which chats the list shows.

| Marker | Name | What it is |
| --- | --- | --- |
| 2 | **Status** | Open chats, Closed chats or All, plus the Needs attention and More views shortcuts. |

**What it does**

- First group: **Open chats** (not resolved), **Closed chats** (resolved) and **All** (both). Each shows a count.
- **Needs attention**: **Waiting** (the customer wrote last and nobody has replied yet), **Expiring soon** (waiting, and the 24-hour window closes within 2 hours) and **Failed** (the latest message from your side failed, in the last 30 days).
- **More views**: **Active** (chats whose 24-hour window is still open, sorted so the one closing soonest is on top) and **Favourites** (chats you starred).
- A tick marks the choice in use. Click a ticked item under Needs attention or More views again to turn it off.

**Use cases**

- **A customer says nobody replied.** Open **Status ▾** → **Waiting**. Every chat where the customer wrote last is listed, so you can find theirs and answer.
- **Start of a shift.** Pick **Expiring soon** first. These chats lose the free reply window within 2 hours; after that only a template can reach the customer.
- **A customer says your message never arrived.** Pick **Failed**. Chats whose last outgoing message failed are listed; open the chat to see the red error under the message.
- **Checking work you closed.** Pick **Closed chats** to see resolved chats. Pick **Open chats** to get back to live work.

**How to use it**

1. Click **Status ▾** in the header bar.
2. Click the view you want.
3. The button now shows its name, for example `Waiting`, and the list changes.
4. To go back to every chat, open the menu and click **All** (or click **Reset**).

**Good to know**

- The choice is kept in the page address (for example `?filter=waiting`), so a reload or a shared link keeps it.
- A template or a failed message does not count as a reply for **Waiting**.
- Only one view works at a time. Unread, a folder or a label in the rail uses the same slot, so picking one of them replaces the Status choice.
- The counts cover this inbox and ignore the other filters. Snoozed chats are not counted; they show only under **Reminders**.
- If + Filter → Lifecycle → **Requesting** or **Assigned** is on, this button reads `Requesting` or `Intervened`.

**Test cases for this feature (7):** [INB-VIEW-02](#inb-view-02), [INB-VIEW-04](#inb-view-04), [INB-VIEW-05](#inb-view-05), [INB-VIEW-06](#inb-view-06), [INB-VIEW-07](#inb-view-07), [INB-VIEW-12](#inb-view-12), [INB-VIEW-13](#inb-view-13)

[Back to the feature list](#part-3)

<a id="f-unread-toggle"></a>

#### F04. Unread

**Where on the screen:** Header bar, the third button, right after **Status ▾**. It has an envelope icon and the word **Unread**.

**Who can use it:** Everyone.

![Header bar: left side](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-header-filters.webp)

*Header bar: left side.* The controls that decide which chats the list shows.

| Marker | Name | What it is |
| --- | --- | --- |
| 3 | **Unread** | Shows only chats with messages nobody has read yet. |

**What it does**

- A switch, not a menu. Click once to show only chats with messages nobody has opened yet. Click again to show every chat.
- When there are unread chats, a small number next to the word shows how many.
- Unread rows have a small dot and a darker last-message line. Opening a chat marks it read, so it leaves this list.

**Use cases**

- **Catching up after lunch.** Turn on **Unread** to see only what came in while you were away. Work down the list; each chat drops out as you open it.
- **A teammate marked a chat unread for you.** Turn on **Unread** to find it fast. Marking unread is how teammates flag a chat to look at again.

**How to use it**

1. Click **Unread** in the header bar. It turns blue.
2. Open the chats one by one.
3. Click **Unread** again to switch it off.

**Good to know**

- The page address ends with `?filter=unread` while it is on, so a reload keeps it.
- It shares the slot with **Status ▾** views and folders: turning Unread on switches off a choice such as **Waiting**.
- A viewer who opens a chat does not mark it read.

**Test cases for this feature (1):** [INB-VIEW-01](#inb-view-01)

[Back to the feature list](#part-3)

<a id="f-channel-menu"></a>

#### F05. All channels (WhatsApp / Instagram)

**Where on the screen:** Header bar, the fourth button, right after **Unread**. It reads **All channels ▾**, or the channel you picked.

**Who can use it:** Everyone.

![Channel menu](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-channel-menu.webp)

*Channel menu.* All channels ▾ opened: All channels, WhatsApp or Instagram.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Channel button** | Shows the channel in use and opens this menu. |

**What it does**

- Limits the list to one channel: **All channels**, **WhatsApp** or **Instagram**. Each line shows how many chats it holds in the current view.
- If the workspace has two or more WhatsApp numbers (or Instagram accounts), point at **WhatsApp** (or **Instagram**) to pick one number or account.

**Use cases**

- **An Instagram-only campaign is running.** Pick **Instagram** so the WhatsApp chats do not get in the way.
- **One WhatsApp number is for support, one for sales.** Point at **WhatsApp** and pick the support number to see only its chats.

**How to use it**

1. Click **All channels ▾**.
2. Click **WhatsApp** or **Instagram**.
3. To go back, open the menu again and click **All channels**.

**Good to know**

- It shows only in the all-channels Inbox, and only when more than one channel is connected.
- The channel choice is not remembered: after a reload the button reads **All channels** again.
- A chosen number or Instagram account is remembered in this browser, and still narrows the list after a reload.

**Test cases for this feature (2):** [INB-VIEW-08](#inb-view-08), [INB-VIEW-12](#inb-view-12)

[Back to the feature list](#part-3)

<a id="f-filter-picker"></a>

#### F06. + Filter and filter chips

**Where on the screen:** Header bar, the fifth button, right after **All channels ▾**. It reads **+ Filter**.

**Who can use it:** Everyone. **Agent** shows only when the workspace has more than one member.

![+ Filter picker](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-filter-picker.webp)

*+ Filter picker.* + Filter opened. Each line is a kind of filter; pick one to choose its value.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **+ Filter button** | Opens the picker. A chip appears under the bar for each filter you add. |

**What it does**

- Opens a picker with a **Search filters** box, kinds of filter on the left and values on the right. The kinds are **Session**, **Lifecycle**, **Consent**, **Agent**, **Company** and **Instagram account**. Some only show when they apply (for example **Number** with two or more WhatsApp numbers).
- **Session**: **Expired** keeps chats whose 24-hour window has closed. **Lifecycle**: **Bot**, **Requesting** (waiting for a person, nobody assigned) or **Assigned**. **Consent**: **Opted in**, **Opted out** or **No opt-in** (WhatsApp only). **Agent**: **Assigned to now** or **Handled by, any time** for each teammate. **Company**: one company name.
- Each filter you add shows as a chip under the header bar. Click the × on a chip to remove just that filter. **Reset** in the header bar clears everything at once.
- At the bottom of the picker, **Clear all** removes the picker's filters and **Save as view** saves the current set under a name.

**Use cases**

- **A manager asks what Nisha worked on this week.** Use **Agent** → **Handled by, any time** → Nisha. It finds chats she was assigned, resolved or wrote in, even if someone else has them now.
- **Before sending a template.** Use **Consent** → **Opted out** to see who must not get marketing messages.
- **Finding chats that need a template.** Use **Session** → **Expired**. Only an approved template can reach these customers now.
- **A big client calls.** Use **Company** and pick their company to see every chat from their staff.

**How to use it**

1. Click **+ Filter**.
2. Click a kind on the left, or type in **Search filters**.
3. Click a value on the right. A chip appears under the header bar.
4. Remove one filter with the × on its chip, or all with **Reset**.

**Good to know**

- These filters are not kept after a reload. Save them as a view if you need them again.
- Any **Consent** value other than **Any consent** hides Instagram chats, because consent is a WhatsApp setting.
- On screens 1280 pixels wide or more, tags are picked in the folder rail, not here.
- **Requesting** and **Assigned** show no chip. Instead the **Status** button reads `Requesting` or `Intervened`. **Clear all** does not remove them; click the value again or use **Reset**.
- Agent and Consent filters are not stored in a saved view.

**Test cases for this feature (5):** [INB-VIEW-05](#inb-view-05), [INB-VIEW-07](#inb-view-07), [INB-VIEW-09](#inb-view-09), [INB-VIEW-10](#inb-view-10), [INB-VIEW-14](#inb-view-14)

[Back to the feature list](#part-3)

<a id="f-saved-views"></a>

#### F07. Saved views (bookmark)

**Where on the screen:** Header bar, the bookmark icon right after **+ Filter**. Its tooltip says `Views`.

**Who can use it:** Everyone, viewers included. Views are private to each person.

![Saved views menu](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-views-menu.webp)

*Saved views menu.* The bookmark opened before any view is saved.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Saved views button** | Opens your saved views and Save current view… |

**What it does**

- Saves the current mix of filters under a name, so you can get it back in one click. Only you see your views.
- The menu lists your views. With none yet it says `No saved views yet`. **Save current view…** opens the **Saved views** window, where you type a name and click **Save**. **Manage views…** (once you have a view) opens the same window, where the bin icon deletes a view.
- A view stores the Status or folder choice, the session filter, tags, company, number, Instagram account, search text and channel. The icon turns blue with a tick when the list matches a saved view.

**Use cases**

- **A daily check you always set up by hand.** Set **Unassigned** + a VIP tag once, then **Save current view…** as `Unassigned VIP`. Tomorrow it is one click.
- **A tester checks the same filter every week.** Save it as a view. Views live on the server, so they are there on any computer you sign in on.

**How to use it**

1. Set the filters you want.
2. Click the bookmark icon, then **Save current view…**.
3. Type a name and click **Save**. A toast reads `Saved view “{name}”`.
4. Later, click the bookmark icon and click the view's name to apply it.

**Good to know**

- **Save current view…** is greyed out until something narrows the list, or when the list already matches a saved view.
- Delete happens at once, with no question. There is no rename; delete and save again.
- Up to 50 views per person; names of 1 to 80 characters.
- Agent and Consent filters are not saved in a view.
- With the folder rail open, your views also show in a **Views** section of the rail.

**Test cases for this feature (1):** [INB-VIEW-11](#inb-view-11)

[Back to the feature list](#part-3)

<a id="f-quick-chats"></a>

#### F08. Quick chats strip and Pin to top

**Where on the screen:** Middle of the header bar, after the bookmark: a small round mode button, a ‹ arrow, a row of round avatars and a › arrow.

**Who can use it:** Everyone sees the strip. Pinning needs the row menu, which viewers may not have.

![Header bar: right side](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-header-right.webp)

*Header bar: right side.* Quick chats, New message and the app-wide buttons.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Quick chats mode** | Chooses which chats the avatar strip shows. |
| 2 | **Earlier (‹)** | Scrolls the strip back. |
| 3 | **Quick chat avatar** | One click opens that chat. The ring shows how much of the reply window is left. |
| 4 | **More (›)** | Scrolls the strip forward. |

![Show in quick chats](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-quick-chats-menu.webp)

*Show in quick chats.* The quick-chats mode menu. Pinned chats always come first, up to 10.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Quick chats mode button** | Opens this menu. |

**What it does**

- Up to 10 chats you can open in one click, 5 at a time. Click an avatar to open that chat. The ‹ and › arrows page through them.
- The ring round each avatar drains as the 24-hour reply window runs out: green with 2 hours or more left, amber under 2 hours, red under 30 minutes, grey when closed. Point at an avatar to read the name and time left.
- The mode button opens **Show in quick chats**: **Expiring soon** (customer wrote last and the window is still open, closing soonest first), **Most recent**, **Unread**, **Assigned to me** and **Pinned only**.
- Pinned chats always come first. Pin a chat with **Pin to top** in its row menu (right-click the row).

**Use cases**

- **Two VIP customers you look after.** Right-click each row → **Pin to top**. Their avatars stay at the front of the strip, whatever the list shows.
- **Racing the 24-hour window.** Keep the mode on **Expiring soon**. Red rings are the chats to answer first.
- **Your own queue.** Choose **Assigned to me** to keep your chats one click away while you work through other lists.

**How to use it**

1. Click the round mode button left of the avatars and pick a mode.
2. Click an avatar to open that chat.
3. To pin, right-click a row in the list and click **Pin to top**. To unpin, right-click it and click **Unpin**.

**Good to know**

- The mode and your pins are saved on the server for you, so they follow you to other devices and survive a reload.
- At most 10 pins. The 11th gives `You can pin up to 10 chats. Unpin one first.`
- Pin to top does not move the row in the list; it only puts the chat first in this strip. A small pin shows on the row.
- The strip is built from the chats loaded under your current filters, so a filter narrows it too.
- When nothing fits the mode, a short line says so, for example `No pinned chats`.
- If saving the mode fails, the old mode comes back with `Couldn't save your choice. Try again.`
- On touch screens the arrows are hidden; swipe instead.

**Test cases for this feature (3):** [INB-ROW-04](#inb-row-04), [INB-ROW-07](#inb-row-07), [INB-ROW-08](#inb-row-08)

[Back to the feature list](#part-3)

<a id="f-new-message"></a>

#### F09. New message

**Where on the screen:** Header bar, the blue **New message** button with a pencil, right of the quick chats strip. On narrow screens it is only the pencil.

**Who can use it:** Agents, admins and owners. Viewers do not see the button.

![Header bar: right side](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-header-right.webp)

*Header bar: right side.* Quick chats, New message and the app-wide buttons.

| Marker | Name | What it is |
| --- | --- | --- |
| 5 | **New message** | Starts a chat with a saved contact. |

![New message](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-new-message.webp)

*New message.* New message: search a saved contact, pick WhatsApp or Instagram, then Start conversation.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Search** | Find a saved contact by name or number. |
| 2 | **WhatsApp** | Start the chat on WhatsApp. |
| 3 | **Instagram** | Start the chat on Instagram. |
| 4 | **Start conversation** | Opens the new chat. |

**What it does**

- Starts or reopens a chat with a contact who is already saved. The window has a `Search contacts by name` box, **WhatsApp** / **Instagram** tabs (when both are connected), **Cancel** and **Start conversation**.
- If a chat with that contact on that channel already exists, it opens with the toast `Opened the existing conversation`. No second chat is made.
- On WhatsApp, a brand-new chat must start with an approved template, so **Start conversation** opens the **Send template** window. On Instagram the business cannot start a chat; only the customer can.

**Use cases**

- **A customer called and asked for a WhatsApp follow-up.** Click **New message**, find the contact, keep **WhatsApp** and click **Start conversation**. If they never chatted before, pick an approved template.
- **You cannot find an old chat in the list.** Use **New message** and the contact's name. It opens the existing chat instead of making a duplicate.

**How to use it**

1. Click **New message**.
2. Type the contact's name and click them in the list.
3. Pick **WhatsApp** or **Instagram** if asked.
4. Click **Start conversation**. Double-clicking the contact does the same.

**Good to know**

- Search works by name only, not phone number. You cannot type a new number; the contact must exist in Contacts first.
- Blocked contacts are not listed.
- A contact with no phone number switches to **Instagram**. With WhatsApp chosen anyway, the app says `{name} has no WhatsApp number.`
- Instagram with no chat yet: `There is no Instagram chat with this contact yet. Instagram only lets the customer start one.`

**Test cases for this feature (7):** [INB-BULK-06](#inb-bulk-06), [INB-NEW-01](#inb-new-01), [INB-NEW-02](#inb-new-02), [INB-NEW-03](#inb-new-03), [INB-NEW-04](#inb-new-04), [INB-NEW-05](#inb-new-05), [INB-NEW-06](#inb-new-06)

[Back to the feature list](#part-3)

<a id="f-app-header"></a>

#### F10. Notifications, theme and account menu

**Where on the screen:** Far right of the header bar, after **New message**: a bell, a sun icon, then your photo and name.

**Who can use it:** Everyone.

![Header bar: right side](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-header-right.webp)

*Header bar: right side.* Quick chats, New message and the app-wide buttons.

| Marker | Name | What it is |
| --- | --- | --- |
| 6 | **Notifications** | Bell with the number of unread notifications. |
| 7 | **Theme** | Switches between light and dark. |
| 8 | **Account menu** | Your name, profile and sign out. |

**What it does**

- **Notifications** (bell): opens your notifications. The number on it is how many you have not read. Alerts such as `First reply overdue` and reminders arrive here.
- **Theme** (sun): switches the app between light and dark.
- **Account** (your photo and name): opens your account menu, including sign out.

**Use cases**

- **You set a reminder and it fired.** The bell shows a number. Open it and click the reminder to jump to the chat.
- **Testing as a second member.** Open your account menu and sign out, then sign in with the other test account.
- **Working late on a dim screen.** Click the sun icon to switch to the dark theme.

**How to use it**

1. Click the bell to see notifications.
2. Click the sun icon to switch theme.
3. Click your photo or name for the account menu.

**Good to know**

- These buttons belong to the whole app, not only the Inbox, so they show on every page.

**Test cases for this feature (3):** [INB-VIEW-18](#inb-view-18), [INB-ROW-03](#inb-row-03), [INB-RULE-09](#inb-rule-09)

[Back to the feature list](#part-3)

### Folder rail

<a id="f-rail-folders"></a>

#### F11. Folders: All, Unassigned, Assigned to me, Reminders

**Where on the screen:** The narrow column between the app sidebar and the conversation list, at the top. Folded, it shows icons only; point at an icon to read its name.

**Who can use it:** Everyone.

![Folder rail (open)](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail-expanded.webp)

*Folder rail (open).* The rail opened, with counts and the Labels, Tags and Team sections.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **All** | Every chat you can see, with a count. |
| 2 | **Unassigned** | Chats waiting for an owner. |
| 3 | **Assigned to me** | Your chats. |
| 4 | **Reminders** | Chats with a reminder. |

![Folder rail (folded)](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail.webp)

*Folder rail (folded).* The narrow rail between the app sidebar and the list. Hover an icon to see its name.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **All** | Every chat you are allowed to see. |
| 2 | **Unassigned** | Chats nobody is handling yet. |
| 3 | **Assigned to me** | Chats assigned to you. |
| 4 | **Reminders** | Chats with a reminder you set. |

**What it does**

- **All**: every chat you are allowed to see. It also clears a Status or session choice.
- **Unassigned**: open chats nobody owns yet. A blue dot shows when there are some.
- **Assigned to me**: open chats you own.
- **Reminders**: chats where you set a reminder or a snooze. It is the only place a snoozed chat is listed. **My team** also shows here if you belong to a team.

**Use cases**

- **Picking up new work.** Click **Unassigned**, open the oldest chat and assign it to yourself.
- **A customer you snoozed has gone missing.** Click **Reminders**. Snoozed chats are hidden everywhere else until their time comes.
- **End of day.** Click **Assigned to me** to check nothing of yours is still waiting.

**How to use it**

1. Click a folder in the rail.
2. The list shows that folder and the page address changes (for example `?filter=unassigned`).
3. Click **All** to go back.

**Good to know**

- The rail shows on screens 1280 pixels wide or more. On smaller screens the same folders are chips at the top of the list (**All**, **Unassigned**, **Mine**, **Reminders**).
- Folders, Status views, Unread and labels share one slot: picking a folder replaces the Status choice.
- If your admin limits what agents see, the folders and counts only include chats you are allowed to open.

**Test cases for this feature (6):** [INB-VIEW-03](#inb-view-03), [INB-VIEW-15](#inb-view-15), [INB-VIEW-19](#inb-view-19), [INB-BULK-02](#inb-bulk-02), [INB-FUP-01](#inb-fup-01), [INB-FUP-04](#inb-fup-04)

[Back to the feature list](#part-3)

<a id="f-rail-labels-tags"></a>

#### F12. Labels and Tags folders

**Where on the screen:** Folder rail, under the main folders: the **Labels** section (amber tag icon), then **Tags** (pink # icon). Click a heading to open or close it.

**Who can use it:** Everyone can filter. Adding a label: agents, admins and owners. Adding a tag and deleting labels or tags: admins and owners.

![Folder rail (open)](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail-expanded.webp)

*Folder rail (open).* The rail opened, with counts and the Labels, Tags and Team sections.

| Marker | Name | What it is |
| --- | --- | --- |
| 5 | **Add label (+)** | Creates a new label (agents and above). |
| 6 | **A label** | Shows chats with that label. |
| 7 | **Add tag (+)** | Creates a new tag (admins). |

![Folder rail (folded)](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail.webp)

*Folder rail (folded).* The narrow rail between the app sidebar and the list. Hover an icon to see its name.

| Marker | Name | What it is |
| --- | --- | --- |
| 5 | **Labels** | Your workspace labels. |
| 6 | **Tags** | Contact tags. |

**What it does**

- **Labels** belong to chats and are shared by the whole workspace (up to 20). Each label row has a coloured dot and a count. Click a label to list its chats; click it again to go back to All.
- **Tags** belong to contacts. Click a tag to show chats whose contact has it. You can pick several tags; a chat shows if it has any of them. Tags have no count.
- The **+** on a heading adds a label (**Add label**) or a tag (**Add tag**): type a name, pick a colour and confirm. Point at a label or tag to see its bin icon for deleting it.

**Use cases**

- **Tracking refund requests.** Create a `Refund` label once. Agents add it to chats, and anyone clicks **Refund** in the rail to see them all.
- **Finding VIP customers' chats.** Click the `VIP` tag in the **Tags** section.

**How to use it**

1. Click **Labels** or **Tags** to open the section.
2. Click a label or tag to filter the list.
3. To add one, click **+** on the heading, type a name, pick a colour and click **Add label** or **Add tag**.

**Good to know**

- Label names are up to 40 characters and must be unique. Errors: `A label with this name already exists.` and `Up to 20 labels per workspace.`
- Deleting a label asks first and removes it from every chat. Deleting a tag removes it from every contact and cannot be undone.
- Label counts include closed and snoozed chats.
- Tag choices are not kept after a reload. Which sections are open or closed is remembered in this browser; every section starts closed.
- A section with nothing in it and no **+** is not shown.

**Test cases for this feature (5):** [INB-VIEW-09](#inb-view-09), [INB-VIEW-13](#inb-view-13), [INB-VIEW-17](#inb-view-17), [INB-BULK-04](#inb-bulk-04), [INB-HEAD-16](#inb-head-16)

[Back to the feature list](#part-3)

<a id="f-rail-team"></a>

#### F13. Team folder (chats per teammate)

**Where on the screen:** Folder rail, the **Team** section (violet people icon) below Tags.

**Who can use it:** Everyone.

![Folder rail (open)](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail-expanded.webp)

*Folder rail (open).* The rail opened, with counts and the Labels, Tags and Team sections.

| Marker | Name | What it is |
| --- | --- | --- |
| 8 | **Team** | Opens the list of teammates; pick one to see their chats. |

**What it does**

- Lists every member of the workspace with initials and name. Click a person to show the chats assigned to them now. Click them again to clear it.
- A chip `Assigned to {name}` appears under the header bar while it is on.

**Use cases**

- **A teammate is going on leave.** Click their name under **Team** to see what they still own, then hand those chats on.
- **A customer asks for a specific agent.** Click that agent under **Team** to check if they have the chat.

**How to use it**

1. Click **Team** to open the section.
2. Click a teammate's name.
3. Click the name again, or the × on the chip, to clear it.

**Good to know**

- It shows only when the workspace has more than one member.
- It shows current owners only. For past work use **+ Filter** → **Agent** → **Handled by, any time**.
- Not kept after a reload.

**Test cases for this feature (1):** [INB-VIEW-16](#inb-view-16)

[Back to the feature list](#part-3)

<a id="f-rail-fold"></a>

#### F14. Fold or open the rail

**Where on the screen:** The bottom of the folder rail. Open, it is **Collapse folders** («). Folded, it is an `»` button.

**Who can use it:** Everyone.

![Fold or open the rail](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail-toggle.webp)

*Fold or open the rail.* The button at the bottom of the rail.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Collapse / expand folders** | Folds the rail to icons or opens it with names. The app remembers your choice. |

**What it does**

- Folds the rail to a thin column of icons, or opens it with names, counts and sections.
- Clicking a section icon in the folded rail opens the rail with that section unfolded.

**Use cases**

- **The chat feels cramped on a laptop.** Fold the rail to give the chat more room. The icons still work.
- **You need the counts.** Open the rail to see how many chats are in each folder and label.

**How to use it**

1. Click **Collapse folders** at the bottom of the rail to fold it.
2. Click `»` at the bottom of the folded rail to open it.

**Good to know**

- Your choice is remembered in this browser after a reload. Another browser or computer has its own setting.
- With nothing saved, the rail starts folded on screens 1366 to 1535 pixels wide and open on others.

**Test cases for this feature (1):** [INB-VIEW-15](#inb-view-15)

[Back to the feature list](#part-3)

### Conversation list

<a id="f-list-search"></a>

#### F15. Search conversations

**Where on the screen:** Top of the conversation list: the box that says `Search conversations...`.

**Who can use it:** Everyone.

![Search box](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-list-search.webp)

*Search box.* The search box at the top of the conversation list.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Search conversations** | Finds chats by contact name or number as you type. |

**What it does**

- Narrows the list as you type, after a short pause. It matches the contact's name, phone number and last message.
- With 3 or more letters or digits it also finds words in older messages. The row then shows the matching message, with the words highlighted.

**Use cases**

- **A customer phones in.** Type the last digits of their number to find their chat.
- **Someone remembers only an order number.** Type the order number. Chats where it was written show up with the match highlighted.

**How to use it**

1. Click `Search conversations...`.
2. Type a name, number or word.
3. Clear the box to see the full list again.

**Good to know**

- The search text is not kept after a reload. It is stored if you save a view.
- It works together with the other filters. If you see nothing, click **Reset**.
- If phone numbers are masked for you, you can search only by the last few digits.
- With no match the list says `No conversations found` and offers **Clear filters**.

**Test cases for this feature (5):** [INB-VIEW-12](#inb-view-12), [INB-VIEW-14](#inb-view-14), [INB-SRCH-01](#inb-srch-01), [INB-SRCH-02](#inb-srch-02), [INB-SRCH-06](#inb-srch-06)

[Back to the feature list](#part-3)

<a id="f-search-messages"></a>

#### F16. Search in messages

**Where on the screen:** The button at the right end of the `Search conversations...` box. Its tooltip says `Search in messages`. Results open in the middle of the screen, where the chat usually is.

**Who can use it:** Everyone. Agents and viewers only find chats they are allowed to see.

![Message search results](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-search-messages.webp)

*Message search results.* Searching message text. Click a result to open that chat at the message.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Search words** | What you are looking for. |
| 2 | **Result filters** | All accounts, Any status, Anyone and Any time narrow the results. |

![Search box](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-list-search.webp)

*Search box.* The search box at the top of the conversation list.

| Marker | Name | What it is |
| --- | --- | --- |
| 2 | **Search in messages** | Searches the text of messages instead and opens the results in the thread area. |

**What it does**

- Searches the text of every message you are allowed to see and lists matches newest first: contact, date and time, and the words highlighted. With an empty box it says `Search message text, or a phone number.`
- Filter pills narrow the results: **Any status** (Open, Resolved), **Anyone** (Assigned to me, Unassigned), **Any time** (Today, Last 7 days, Last 30 days, Custom range) and **All accounts** (one Instagram account, when you have more than one). **Clear filters** resets them.
- Click a result to open that chat, scrolled to the message, with a ring flashing round it for a moment.

**Use cases**

- **A customer says “I sent you my address last week”.** Search a word from the address, set **Any time** → **Last 7 days**, and click the result to land on that message.
- **Finding a phone number written in a message.** Type 4 or more digits. Messages containing them are listed.

**How to use it**

1. Type in `Search conversations...` (optional).
2. Click the search-in-messages button at the right of the box. Your text is carried over.
3. Change the words or the pills if needed.
4. Click a result.

**Good to know**

- It matches whole words: `deliv` does not find `delivery`. Internal notes are not searched.
- Owners and admins can also find a chat by the contact's full phone number. Members whose numbers are masked cannot.
- 20 results at a time; **Load more** gets the next 20.
- Messages: `No messages match your search.`, `Search failed. Try again.`, `Too many searches. Wait a moment and try again.` (more than 30 searches a minute) and `That message is too far back in the history to show here.`
- Dates follow your computer's calendar day. Nothing is kept after a reload.

**Test cases for this feature (4):** [INB-SRCH-03](#inb-srch-03), [INB-SRCH-04](#inb-srch-04), [INB-SRCH-05](#inb-srch-05), [INB-SRCH-06](#inb-srch-06)

[Back to the feature list](#part-3)

<a id="f-row-anatomy"></a>

#### F17. Reading a conversation row

**Where on the screen:** Each line of the conversation list is one chat: one customer on one channel.

**Who can use it:** Everyone. A viewer opening a chat does not mark it read.

![A conversation row](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-row-anatomy.webp)

*A conversation row.* One row in the list.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Window ring** | Coloured ring round the avatar: how much of the 24-hour reply window is left. |
| 2 | **Channel badge** | WhatsApp or Instagram. |
| 3 | **Contact name** | Who the chat is with. |
| 4 | **Time left** | How long until the reply window closes. |
| 5 | **Last message** | The newest message. It looks darker when the chat has unread messages. |

**What it does**

- **Avatar and window ring**: a coloured ring round the picture shows how much of the 24-hour reply window is left: green with 2 hours or more, amber under 2 hours, red under 30 minutes, no ring once closed. The small badge on the picture is the channel: green for WhatsApp, pink for Instagram.
- **Name**: the contact's name, or the phone number, or `Unknown`. Small marks may follow: a pin (you pinned it), a star (your favourite), a crossed bell (opted out). In the window's last hour a red clock and the minutes left show, for example `40m`.
- **Last message**: the newest message, or `No messages yet`. Unread chats have a small dot and a darker line. During a search this line shows the matching message.
- Under it: a red `Due …` line when you set a reminder, then chips (see Row chips).

**Use cases**

- **Choosing what to answer first.** Look for red rings and red `40m`-style times. These customers can still get a normal reply, but not for long.
- **A customer says they replied but you see nothing new.** Check the row: if it has no unread dot and the last message is theirs, someone already opened it. Check who owns it in the chips.

**How to use it**

1. Click a row to open the chat. This marks it read.
2. Use ↑ and ↓ with the list focused to move between chats.
3. Scroll down to load older chats, 50 at a time.

**Good to know**

- Rows have no last-message time; the contact panel shows it.
- New messages update the row live; you do not need to reload.
- Pins, stars and unread do not change the order. Newest activity is on top, except under **Active**, where the soonest-closing window is on top.
- If the list fails to load it says `Couldn't load conversations.` with a retry.

**Test cases for this feature (7):** [INB-VIEW-01](#inb-view-01), [INB-VIEW-06](#inb-view-06), [INB-ROW-01](#inb-row-01), [INB-ROW-05](#inb-row-05), [INB-ROW-06](#inb-row-06), [INB-SRCH-02](#inb-srch-02), [INB-RULE-10](#inb-rule-10)

[Back to the feature list](#part-3)

<a id="f-row-chips"></a>

#### F18. Row chips: Bot, Assigned, Resolved, Opted out, Overdue

**Where on the screen:** Under the last-message line of each row, a line of small chips.

**Who can use it:** Everyone.

![Row chips](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-row-chips.webp)

*Row chips.* Small chips under the last message tell you the state of the chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Bot** | Khaga AI or a flow is handling the chat. |
| 2 | **Assigned** | A teammate owns the chat. |
| 3 | **Resolved** | The chat is closed. |
| 4 | **Opted out** | The contact asked not to get marketing messages. |
| 5 | **Overdue** | The first reply is later than your reply-time target. |

**What it does**

- Labels come first: a coloured dot and the label name.
- One stage chip: **Bot** (Khaga AI or a flow is handling the chat), **Assigned** (a teammate owns it) or **Resolved** (closed). No chip means the chat is waiting for a person and nobody owns it.
- **Opted out**: a crossed bell by the name. The contact asked not to get marketing messages (WhatsApp).
- Reply-time chip: grey `Reply in 12m` counts down to your first-reply target; red `Overdue 37h` means the target was missed. It goes away after the first reply from a person.

**Use cases**

- **A manager asks which chats missed the reply target.** Scan for red `Overdue` chips. Point at one to see `First reply overdue`.
- **Before sending a promotion by template.** Check for the crossed bell. Opted-out contacts must not get templates or broadcasts; normal replies inside 24 hours are fine.

**How to use it**

1. Read the chips under each row.
2. Point at a reply-time chip to see the due time.

**Good to know**

- The Assigned chip does not name the owner. Open the chat to see who it is.
- The reply-time chip shows only when your admin set a first-reply target in Settings → Inbox, and never on Bot or Resolved chats.
- Many labels may not fit; the line is cut off at the right.
- With two or more WhatsApp numbers or Instagram accounts, a chip also shows which one the chat is on.

**Test cases for this feature (6):** [INB-ROW-02](#inb-row-02), [INB-ROW-03](#inb-row-03), [INB-ROW-09](#inb-row-09), [INB-AUTO-09](#inb-auto-09), [INB-RULE-04](#inb-rule-04), [INB-RULE-12](#inb-rule-12)

[Back to the feature list](#part-3)

<a id="f-row-menu"></a>

#### F19. Row menu (right-click)

**Where on the screen:** Right-click any row in the conversation list. With the keyboard, focus the row and press Shift+F10.

**Who can use it:** **Assign to me** and **Resolve** need agent or above. Viewers may get no menu at all (the browser's own menu shows instead).

![Row menu](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-row-menu.webp)

*Row menu.* Right-click a row (or press Shift+F10): Pin to top, Mark as unread, Assign to me and Resolve.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Pin to top** | Puts the chat first in your quick chats strip (only for you). |
| 2 | **Mark as unread** | Flags the chat to look at again (Mark as read when it is unread). |
| 3 | **Assign to me** | Makes you the owner of the chat. |
| 4 | **Resolve** | Closes the chat. Nothing is sent to the customer. |

**What it does**

- **Pin to top** (or **Unpin**): puts the chat first in the quick chats strip, for you only.
- **Mark as unread** (or **Mark as read**): flags the chat to look at again, or clears its unread dot without opening it.
- **Assign to me**: makes you the owner. **Resolve** (or **Reopen**): closes the chat, or opens it again. Nothing is sent to the customer.

**Use cases**

- **You read a chat but cannot answer now.** Right-click → **Mark as unread** so it stays on your radar under **Unread**.
- **Taking a chat from Unassigned without opening it.** Right-click → **Assign to me**.
- **Spam that needs no reply.** Right-click → **Resolve**.

**How to use it**

1. Right-click the row.
2. Click an item. A toast confirms, for example `Assigned to you` or `Conversation resolved`.
3. Esc, a click outside or scrolling closes the menu.

**Good to know**

- Toasts: `Marked as read`, `Marked as unread`, `Assigned to you`, `Conversation resolved`, `Conversation reopened`. On error: `That did not work. Try again.`
- Marking the open chat unread also closes it, because an open chat would mark itself read again.
- **Assign to me** on a chat you already own does nothing.
- To change many chats at once, use **Select** instead.

**Test cases for this feature (4):** [INB-VIEW-03](#inb-view-03), [INB-ROW-02](#inb-row-02), [INB-ROW-05](#inb-row-05), [INB-ROW-07](#inb-row-07)

[Back to the feature list](#part-3)

### Open chat: header

<a id="f-thread-header"></a>

#### F20. Contact name and the contact panel button

**Where on the screen:** Top of the open chat. The avatar and the **contact name** are at the far left. The **contact panel** button is on the right, between the ✓ (**Resolve**) button and **…** (**More actions**).

**Who can use it:** Everyone, viewers included.

![Thread header](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-header.webp)

*Thread header.* The bar at the top of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Contact name** | Click to show or hide the contact panel. |
| 5 | **Contact panel** | Shows or hides the right-hand panel. |

**What it does**

- The header tells you who you are talking to: the avatar, the contact name and a small WhatsApp or Instagram mark after the name. The line under the name shows who handles the chat (see **Assign and unassign**).
- Click the **contact name** (or the avatar) to show or hide the contact panel on the right. The **contact panel** button (a square with a bar on its right side) does the same. Its tooltip reads `Hide contact` or `Show contact`.
- On a wide screen (1366 px or wider) the panel is a column beside the chat, open by default. The app remembers in this browser whether you left it open or closed. On a smaller screen the panel slides over the chat instead: it starts closed, closes when you switch chats, and also closes with **Esc** or a click on the dimmed area.

**Use cases**

- **Check who the customer is before you reply.** Click the **contact name**. The contact panel opens with the phone number, consent, tags, orders and chat history, so you can greet the customer correctly.
- **A long chat needs more room.** Click the **contact panel** button to hide the panel. The messages get the full width. The app remembers this the next time you open the Inbox on this computer.
- **Working on a small laptop or a phone.** The panel button may be hidden when the chat area is narrow. Tap the **contact name** instead. On a phone, the **Back to conversations** arrow at the far left takes you back to the list.

**How to use it**

1. Open a chat from the conversation list.
2. Click the **contact name** at the top-left of the chat.
3. Read what you need in the contact panel.
4. Click the name again (or the **contact panel** button) to hide the panel.

**Good to know**

- Below 1024 px wide, the list and the chat take turns filling the screen. A back arrow (`Back to conversations`) appears at the far left of the header.
- When the chat area is narrow, the **contact panel** button is hidden. The contact name always works.
- With no chat open, the thread area shows `Select a conversation` and there is no header.

**Test cases for this feature (2):** [INB-HEAD-13](#inb-head-13), [INB-HEAD-14](#inb-head-14)

[Back to the feature list](#part-3)

<a id="f-assign"></a>

#### F21. Assign and unassign

**Where on the screen:** Top-left of the open chat, on the line just **under the contact name**. It shows the assignee's name with a small ▾, or `Unassigned`.

**Who can use it:** Agents, admins and owners. A viewer can open the menu, but should not be able to change the assignee.

![Assign menu](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-assign-menu.webp)

*Assign menu.* Teammates with their presence. The tick marks the current assignee.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Assignee button** | Opens this menu. |

![Thread header](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-header.webp)

*Thread header.* The bar at the top of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 2 | **Assignee** | Who handles the chat. Click to assign or unassign. |

**What it does**

- Click the assignee line to open the **ASSIGN** menu. It lists your teammates, each with an avatar, a presence dot and a line such as `Away — idle` or `Offline — last seen 11 hours ago`. Your own row ends with `(me)`. A tick marks the person who has the chat now.
- Click a name to give the chat to that person. A chat has one assignee at a time. **Unassign** at the bottom of the menu (shown only when someone is assigned) removes the assignee.
- Each change adds a grey line in the chat, for example `Assigned to Nisha Thomas by Farhan Ali`, and a line in the contact panel's **Chat history**. On the conversation row the **Assigned** chip appears or goes away.
- While a person is assigned, Khaga AI stays quiet in this chat (its chip shows `Listening`).

**Use cases**

- **A question needs a specialist.** A customer asks about a refund that only Nisha handles. Click the assignee line, pick **Nisha Thomas**, then add an internal note saying what the customer wants.
- **Take a chat yourself.** Open an `Unassigned` chat, click the assignee line and pick your own name (`(me)`). The chat moves to your **Assigned to me** folder.
- **Going off shift.** Open each of your open chats and choose **Unassign**, so the chat goes back to the **Unassigned** folder for the next person.
- **A customer says two people answered.** Open **Chat history** in the contact panel or read the grey lines in the chat to see who was assigned and when.

**How to use it**

1. Open the chat.
2. Click the name (or `Unassigned`) under the contact name.
3. Click a teammate, or **Unassign**.
4. Check that the line under the contact name shows the new assignee.

**Good to know**

- Assigning does not send anything to the customer.
- When you reply by hand in a chat that nobody has, the chat is assigned to you automatically.
- If the change does not save you see the toast `Failed to update assignment`.
- `No teammates available` means the app has no teammates to list for you.
- Agents can only be given chats on channels they are allowed to use.
- Assign to me is also in the row menu (right-click a row), and **Assign** is in the bulk bar of **Select** mode.

**Test cases for this feature (8):** [INB-HEAD-02](#inb-head-02), [INB-HEAD-03](#inb-head-03), [INB-HEAD-12](#inb-head-12), [INB-AUTO-05](#inb-auto-05), [INB-AUTO-06](#inb-auto-06), [INB-AUTO-07](#inb-auto-07), [INB-AUTO-10](#inb-auto-10), [INB-MSG-11](#inb-msg-11)

[Back to the feature list](#part-3)

<a id="f-reply-window"></a>

#### F22. Reply window (24-hour rule)

**Where on the screen:** Top-right of the open chat, the first item on the right: a green chip such as `Expires in 12h`. In the conversation list, the coloured ring round each avatar and the small red time on the row show the same window.

**Who can use it:** Everyone sees it.

![Thread header](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-header.webp)

*Thread header.* The bar at the top of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 3 | **Reply window chip** | Time left to send a free-form reply. |

![A conversation row](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-row-anatomy.webp)

*A conversation row.* One row in the list.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Window ring** | Coloured ring round the avatar: how much of the 24-hour reply window is left. |
| 4 | **Time left** | How long until the reply window closes. |

**What it does**

- On WhatsApp you can send free-form replies for **24 hours after the customer's last message**. Only a new message from the customer starts the 24 hours again. Your own replies do not.
- The chip shows the time left: whole hours (`5h`), minutes in the last hour (`37m`), or days when 48 hours or more are left. It is green, turns **amber in the last hour**, and is **violet** in the Instagram human-agent window. Point at it to read when the window closes.
- When a WhatsApp window has closed the chip reads `Window closed` (amber). The message box is locked with `Window closed: send a template to reach them`, and the round Send button becomes **Use template**. Internal notes still work.
- Instagram also has a 24-hour window. If Meta approved the Human Agent feature for your workspace, a person (not automation) can still reply for up to 7 days; the chip then reads `Human agent reply only ({time} left)`. A closed Instagram chat shows no chip; the composer shows `Can't reply: the window is closed`.

**Use cases**

- **The customer wrote late last night.** Open the chat and read the chip. `Expires in 9h` means you can still reply normally this morning.
- **The chip has turned amber.** Less than an hour is left. Reply now. If you need more time, ask the customer a question so their answer restarts the 24 hours.
- **The customer went quiet two days ago.** The chip reads `Window closed` and the box is locked. Click **Use template** and send an approved template to reach them.
- **Which chats close soon?.** Look for red clocks on the rows, or open **Status ▾ → Needs attention → Expiring soon**.

**How to use it**

1. Open the chat.
2. Read the chip at the top-right of the chat.
3. Point at the chip to see the exact closing time.
4. If it reads `Window closed`, click **Use template** in the composer.

**Good to know**

- On a narrow chat area the chip shows only the time (for example `3h`).
- Row ring: green with 2 hours or more left, amber under 2 hours, red under 30 minutes, no ring once the window has closed. The red time on the row shows only in the last hour.
- Display only: you cannot click the chip to change anything.

**Test cases for this feature (7):** [INB-HEAD-01](#inb-head-01), [INB-HEAD-14](#inb-head-14), [INB-COMP-03](#inb-comp-03), [INB-RICH-01](#inb-rich-01), [INB-RICH-12](#inb-rich-12), [INB-FUP-08](#inb-fup-08), [INB-FUP-10](#inb-fup-10)

[Back to the feature list](#part-3)

<a id="f-resolve"></a>

#### F23. Resolve and Reopen

**Where on the screen:** Top-right of the open chat, the round ✓ button right after the reply-window chip. On a wide chat area it also shows the word **Resolve**. On a resolved chat the same button shows a circular arrow and reads **Reopen**.

**Who can use it:** Agents, admins and owners. The button is hidden for viewers.

![Thread header](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-header.webp)

*Thread header.* The bar at the top of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 4 | **Resolve** | Closes the chat. On a closed chat it reads Reopen. |

**What it does**

- **Resolve** closes the chat when the customer's question is done. Nothing is sent to the customer. The row gets the grey **Resolved** chip and the chat moves to **Status ▾ → Closed chats**.
- **Reopen** opens a resolved chat again.
- Both add a grey line in the chat (`Resolved by …`, `Reopened by …`) and a line in the contact panel's **Chat history**.
- If the customer writes into a resolved chat, it reopens by itself (`Reopened when the customer wrote`). If an admin set **Auto-resolve after (hours)** in Settings → Inbox, idle chats where your team spoke last are closed automatically (`Resolved automatically`). A customer who is waiting for a reply is never auto-resolved.

**Use cases**

- **The order is delivered and the customer said thanks.** Click **Resolve**. The chat leaves your open list, so you only see chats that still need work.
- **A customer comes back with a new problem.** You do not need to do anything: their message reopens the chat and it shows again in **Open chats**.
- **You closed a chat too early.** Open it from **Status ▾ → Closed chats** and click **Reopen**.

**How to use it**

1. Open the chat.
2. Click the ✓ button (**Resolve**) at the top-right.
3. Check that the button now reads **Reopen** and the row shows **Resolved**.

**Good to know**

- There is no confirmation and no `Pending` status.
- If it fails you see `Couldn't update the conversation. Try again.`
- A reply you scheduled for later is skipped if the chat is resolved before it goes out.
- **Resolve** / **Reopen** is also in the row menu and the **Select** bulk bar.

**Test cases for this feature (5):** [INB-VIEW-04](#inb-view-04), [INB-HEAD-04](#inb-head-04), [INB-HEAD-05](#inb-head-05), [INB-HEAD-12](#inb-head-12), [INB-FUP-09](#inb-fup-09)

[Back to the feature list](#part-3)

<a id="f-more-actions"></a>

#### F24. More actions (Star, Unread, Pause, Label, view options, contact actions)

**Where on the screen:** Top-right corner of the open chat, the last button: **…** (**More actions**).

**Who can use it:** Everyone sees **Star**, the **VIEW** group and **View contact**. **Unread**, **Remind**, **Pause**, **Label**, **Export chat** and **Block contact** are for agents, admins and owners.

![More actions](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-more-actions.webp)

*More actions.* The … menu in the thread header.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **More actions button** | Opens this menu. |

**What it does**

- A row of tiles at the top: **Star** adds the chat to your own favourites (**Status ▾ → More views → Favourites**). **Unread** marks the chat unread and closes it, so it waits for you. **Remind** opens the **Reminders** window (see **Reminders and Snooze**). **Pause** stops flows and Khaga AI in this chat until someone resumes them; while paused the tile reads **Resume**.
- **Label ›** opens the list of workspace labels. A tick shows the labels on this chat. Click a label to add or remove it.
- **VIEW**: **Hide system events** hides the grey lines such as `Assigned to …` (click again for **Show system events**). **Show internal notes** opens the **Notes** panel beside the messages.
- **CONTACT**: **View contact** opens this person on the Contacts page. **Export chat** downloads the chat as a CSV table. **Block contact** asks `Block {name}?`, then stops all automated messages, flows and Khaga AI replies to this person, resolves the chat and removes the message box. On a blocked contact the item reads **Unblock contact**.

**Use cases**

- **You must come back to a chat later.** Click **…** → **Unread**. The toast `Marked as unread` shows, the chat closes and its row keeps the unread dot.
- **A manager asks for the full conversation.** Click **…** → **Export chat**. A CSV file named after the contact downloads, with one row per message.
- **You only want to read the messages.** Click **…** → **Hide system events**. The grey assignment lines go away in this browser until you show them again.
- **Sort chats by topic.** Click **…** → **Label ›** → **Refund**. The label shows on the row and the chat appears in the **Refund** label folder.

**How to use it**

1. Open the chat.
2. Click **…** at the top-right.
3. Click the tile or item you need.

**Good to know**

- There is no Refresh or Status item: the chat updates by itself, and Resolve and Assign are in the header.
- **Hide system events** is remembered in this browser. **Show internal notes** is not remembered.
- The `You stepped in · … is handling this chat` line still shows when system events are hidden.
- **Label ›** shows only when the workspace has at least one label.
- Export chat: columns `Time`, `From` (Customer, Team or Automation), `Sender`, `Type`, `Text`, `Attachment`, `Status`; oldest first; times in workspace time; only the latest 10,000 messages. Toast `Chat exported as {name}`.
- **Unblock contact** works at once, with no confirmation. It brings the message box back but does not reopen the chat.

**Test cases for this feature (10):** [INB-VIEW-13](#inb-view-13), [INB-HEAD-06](#inb-head-06), [INB-HEAD-07](#inb-head-07), [INB-HEAD-08](#inb-head-08), [INB-HEAD-12](#inb-head-12), [INB-HEAD-15](#inb-head-15), [INB-HEAD-16](#inb-head-16), [INB-HEAD-17](#inb-head-17), [INB-AUTO-08](#inb-auto-08), [INB-MSG-06](#inb-msg-06)

[Back to the feature list](#part-3)

<a id="f-reminders"></a>

#### F25. Reminders and Snooze

**Where on the screen:** There is no separate bell or snooze button. Click **…** (**More actions**) at the top-right of the chat, then the **Remind** tile. The **Reminders** window opens.

**Who can use it:** Agents, admins and owners. Viewers have no **Remind** tile (`Your role cannot set reminders.`).

![Reminders](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-reminders-dialog.webp)

*Reminders.* More actions → Remind. Pick a time, add a note, then Set reminder or Snooze.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Quick times** | For example In 1 hour. |
| 2 | **Remind me at** | Pick your own date and time. |
| 3 | **Note** | What the reminder is about. |
| 4 | **Snooze** | Hides the chat from your lists until that time. |
| 5 | **Set reminder** | Saves the reminder. |

**What it does**

- Pick a time: the quick choices `In 1 hour`, `In 3 hours`, `Tomorrow morning` and `Next week` show the exact time they mean. Or set **Remind me at** with the date and time buttons. Times are in workspace time (for example GMT+5:30). Add a **Note (optional)** to say what to follow up on.
- **Set reminder** saves a reminder. Until then the chat shows a banner `Follow up {time} · {note}` with **Done** and **Change**, the row shows a red bell `Due {time}`, and the chat is listed in the **Reminders** folder. At the time you get a **Reminder** notification (`Time to follow up on a conversation.`) and the banner changes to `Due now` with **Dismiss**.
- **Snooze** hides the chat from your lists until the time you pick. It is listed only in the **Reminders** folder, with a banner `Snoozed until {time}` and **Wake now**. At the time it comes back by itself.
- Reminders and snoozes are personal. Your teammates do not see yours, and the chat stays in their lists.

**Use cases**

- **The customer will send the payment proof tomorrow.** **…** → **Remind** → `Tomorrow morning`, note `Check payment proof`, **Set reminder**. At 9:00 you get a notification.
- **Too many chats, one can wait.** **…** → **Remind** → `In 3 hours` → **Snooze**. The chat leaves your list and comes back in 3 hours.
- **You finished early.** Open the chat from the **Reminders** folder and click **Done** (reminder) or **Wake now** (snooze) on the banner.
- **The time has changed.** Click **Change** on the banner, pick the new time and click **Set reminder**.

**How to use it**

1. Open the chat.
2. Click **…** (**More actions**), then **Remind**.
3. Pick a quick time or set **Remind me at**.
4. Optionally type a note.
5. Click **Set reminder**, or **Snooze** to hide the chat until then.

**Good to know**

- The time must be in the future (`Pick a time in the future.`) and at most a year ahead (`A reminder can be set up to a year ahead.`).
- One snooze per chat per person: a new snooze replaces the old one.
- The note is not copied into the notification. Open the chat to read it.
- A chat you have open stays on screen after you snooze it. It disappears when you move to another chat.
- When a snooze ends, the chat comes back within about a minute, without reloading.
- Failure toast: `Could not save the reminder. Try again.`

**Test cases for this feature (8):** [INB-VIEW-19](#inb-view-19), [INB-FUP-01](#inb-fup-01), [INB-FUP-02](#inb-fup-02), [INB-FUP-03](#inb-fup-03), [INB-FUP-04](#inb-fup-04), [INB-FUP-05](#inb-fup-05), [INB-FUP-11](#inb-fup-11), [INB-FUP-12](#inb-fup-12)

[Back to the feature list](#part-3)

### Open chat: messages

<a id="f-messages"></a>

#### F26. Messages, media and system events

**Where on the screen:** The middle of the open chat, between the header and the message box.

**Who can use it:** Everyone can read messages.

![An open chat](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-overview.webp)

*An open chat.* A chat opened from the list.

| Marker | Name | What it is |
| --- | --- | --- |
| 2 | **Messages** | Every message, note and event in time order. |

**What it does**

- Customer messages are on the left (grey). Messages from your side are on the right (blue). Above each run of your side's messages is the sender: a teammate's name, `Khaga AI`, `Automation`, `Broadcast`, `Your team` or `Former member`. Messages written by Khaga carry a small `Khaga` badge. The time (24-hour clock) is under each message.
- Ticks on WhatsApp messages you sent: a clock = still sending, one tick = sent, two grey ticks = delivered, two blue ticks = read, a red ✕ = failed, with `Not delivered: {reason}` under it. Instagram has no ticks; the newest message shows `Sending…`, `Sent` or `Seen`. Point at a message to see when it was sent, delivered and read.
- Photos show as thumbnails; click one to open the viewer (`2 of 5`, **Previous** / **Next**, **Zoom to full size** / **Fit to screen**, **Open original**, **Download**). Videos and voice notes play in place. Documents show their name and **Download**. Templates carry a `Template` badge. A customer's button tap shows as `↩ Button reply` with the quoted message. A location shows as `Location shared`.
- Grey lines in the middle record events: `Assigned to Nisha Thomas by Farhan Ali · 11:30 AM`, `Resolved by …`, `Reopened when the customer wrote`. Day separators read `Today`, `Yesterday` or the date. A yellow line `You stepped in · {name} is handling this chat` shows when someone replied in a chat that another person is handling.

**Use cases**

- **A customer says they never got your message.** Look at the ticks under your message. One tick means WhatsApp has it but the phone has not received it yet. A red ✕ shows why it was not delivered.
- **The customer sent a photo of a damaged item.** Click the photo to open the viewer, use **Zoom to full size**, and **Download** it for the claim.
- **Who changed this chat?.** Scroll to the grey lines, for example `Assigned to Nisha Thomas by Farhan Ali`. If they are hidden, use **…** → **Show system events**.
- **You need last month's messages.** Scroll to the top and click **Load older messages**. Older messages load 50 at a time.

**How to use it**

1. Open the chat. It opens at the newest message.
2. Scroll up to read older messages; click **Load older messages** at the top for more.
3. Click a photo to open it in the viewer. Press **Esc** to close it.

**Good to know**

- Opening a chat marks it read (for agents and above). A viewer opening a chat does not clear the unread mark.
- New messages appear by themselves. The view follows them only if you are near the bottom.
- Sent messages cannot be edited, deleted or forwarded, and a failed message has no retry button: send it again by hand.
- `Photo unavailable` (or another type) means the file can no longer be fetched. Instagram media may show `Media no longer available on Instagram`.
- `[Unsupported message type]` means the customer sent something the Inbox cannot show (for example a sticker or contact card). Ask them to send text.

**Test cases for this feature (11):** [INB-HEAD-02](#inb-head-02), [INB-HEAD-11](#inb-head-11), [INB-HEAD-17](#inb-head-17), [INB-AUTO-01](#inb-auto-01), [INB-COMP-12](#inb-comp-12), [INB-MSG-02](#inb-msg-02), [INB-MSG-04](#inb-msg-04), [INB-MSG-05](#inb-msg-05), [INB-MSG-08](#inb-msg-08), [INB-MSG-11](#inb-msg-11), [INB-MSG-12](#inb-msg-12)

[Back to the feature list](#part-3)

<a id="f-message-actions"></a>

#### F27. Message actions: Reply, React, Copy text

**Where on the screen:** Move the mouse over a message, or move to it with the **Tab** key. Small round buttons appear beside the bubble, on the side facing the middle of the chat. On a touch screen, press and hold the message.

**Who can use it:** Everyone sees the buttons. Only agents, admins and owners can send a reply or a reaction.

![Message actions](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-message-actions.webp)

*Message actions.* Hover or focus a message to show its actions.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Reply** | Quotes this message in your answer. |
| 2 | **React** | Adds an emoji to the message. |
| 3 | **Copy text** | Copies the message text. |

**What it does**

- **Reply** quotes the message. A quote chip appears above the message box with the author and a short preview; the ✕ (`Cancel reply`) removes it. Your next reply shows the quote at the top of its bubble.
- **React** opens 👍 ❤️ 😂 😮 😢 🙏 (Instagram offers only the heart). The reaction shows as a small pill under the message and on the customer's phone. Click your pill again to remove it; pick another emoji to swap it. Customer reactions show the same way.
- **Copy text** copies the message text. Toasts: `Copied`, `Nothing to copy` (a photo without a caption) or `Copy failed`.

**Use cases**

- **The customer asked three questions at once.** Hover the question you are answering and click **Reply**, so the customer sees which question your answer is for.
- **Say thanks without a new message.** Hover the customer's `Payment done` message, click **React** and pick 🙏.
- **Pass an order number to another tool.** Hover the message with the order number, click **Copy text**, and paste it where you need it.

**How to use it**

1. Move the mouse over the message.
2. Click **Reply**, **React** or **Copy text**.
3. For a reaction, click the emoji you want.

**Good to know**

- One reaction per person per message.
- You cannot react to a message that is still sending: `Wait for the message to finish sending`. A failed reaction shows `Reaction failed: {reason}`.
- **Reply** is not offered for a blocked contact. The quote chip clears when you switch chats.
- Templates, payment links, forms and scheduled replies are sent without the quote.
- The quote inside a bubble is not clickable.
- There is no Forward, Edit or Delete for messages.

**Test cases for this feature (5):** [INB-COMP-11](#inb-comp-11), [INB-MSG-01](#inb-msg-01), [INB-MSG-02](#inb-msg-02), [INB-MSG-03](#inb-msg-03), [INB-MSG-09](#inb-msg-09)

[Back to the feature list](#part-3)

<a id="f-internal-notes"></a>

#### F28. Internal notes in the chat

**Where on the screen:** Two places. In the composer, click **Note** at the left end of the toolbar (next to **Reply**) and type. Or click **…** (**More actions**) → **VIEW** → **Show internal notes** to open the **Notes** panel at the right of the messages.

**Who can use it:** Agents, admins and owners write notes. Viewers can read them.

![Note mode](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-note-mode.webp)

*Note mode.* With Note on, the box turns yellow and the customer never sees what you write.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Note** | Switches the box to internal notes. |

**What it does**

- An internal note is a message for your team only. The customer never sees it. Notes show in the chat as yellow bubbles labelled `Internal note`, with `{author} · {time}` under them.
- **Note** in the composer: the box turns yellow with `Write a note for your team (the customer never sees it)`. Press **Enter** or the Send button to add it (toast `Note added`). Typing `@name` here does not notify anyone.
- The **Notes** panel (`Only your team can see these`) lists every note of the chat. Its box `Add an internal note. Type @ to mention a teammate.` opens a teammate list when you type `@`. Save with **Add note** or **Ctrl+Enter**. A teammate you mention gets a notification.
- You can edit your own notes in the panel (they then show `(edited)`). You can delete your own notes; admins and owners can delete any note. Delete asks `Delete this note? This cannot be undone.`

**Use cases**

- **Hand over with context.** Before assigning a chat to Nisha, open the **Notes** panel and write `@Nisha the customer wants a refund for order 1042`. Nisha gets a notification.
- **Remember a detail.** Click **Note**, type `Prefers a call after 6 pm`, press **Enter**. The yellow note stays in the chat for the whole team.
- **The window has closed but you need to leave a message for the team.** Notes still work when the 24-hour window is closed.

**How to use it**

1. Open the chat.
2. Click **Note** in the composer, type the note, press **Enter**.
3. To mention a teammate, use **…** → **Show internal notes**, type `@`, pick the teammate, then press **Ctrl+Enter**.

**Good to know**

- **Reply** and **Note** share one text box. Text typed as a note and sent after switching back to **Reply** goes to the customer. Check the mode before pressing Enter.
- Up to 4,000 characters. The panel shows `Notes can be up to 4000 characters.`; a longer note from the composer fails with `The note could not be saved.`
- Up to 20 mentions per note. Only names picked from the list count as mentions.
- On a phone the **Notes** panel takes the whole width and hides the messages until you close it.

**Test cases for this feature (5):** [INB-COMP-04](#inb-comp-04), [INB-MSG-06](#inb-msg-06), [INB-MSG-07](#inb-msg-07), [INB-MSG-10](#inb-msg-10), [INB-MSG-12](#inb-msg-12)

[Back to the feature list](#part-3)

<a id="f-automation-handoff"></a>

#### F29. Khaga AI, flows and human takeover

**Where on the screen:** At the right end of the composer toolbar, just left of the round Send button: the **Khaga AI** chip with a status dot. **Ctrl+J** (⌘J on Mac) opens it from anywhere in the chat. **Pause** is in **…** (**More actions**), and the pause banner shows at the top of the chat.

**Who can use it:** Agents, admins and owners. Viewers should not be able to take over or hand back.

![Khaga AI chip](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-khaga-chip.webp)

*Khaga AI chip.* The chip's menu. Its status line says what Khaga is doing in this chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Khaga AI chip** | Opens this menu (Ctrl+J). |

**What it does**

- A chat is answered by automation (flows and Khaga AI) or by a person, not both. The chip shows only when Khaga AI auto-reply is on for this channel. Its status: `Replying for you` (green: Khaga answers new messages), `Stepped back` (amber: someone took over or Khaga handed the chat to the team; it may say `I handed this over: …`) or `Listening` (grey: `A teammate has this chat, so I'm staying quiet.`).
- The chip's menu offers **Suggest a reply**, **Catch me up** and **Translate their message** (see **Khaga AI help**). Below them: **I'll take it from here** while Khaga is replying, or **Hand back to Khaga** otherwise. Taking over stops Khaga in this chat and assigns the chat to you (`You’ve taken over this chat.`). Handing back turns Khaga on again and removes the assignee (`AI resumed.`).
- Replying by hand also steps in: your reply pauses automation in this chat and, if nobody had the chat, assigns it to you. How long the pause lasts is set in Settings → Inbox; by default until someone resumes. The banner `Automation paused for this chat.` then shows at the top of the chat.
- On the pause banner, **Resume** turns flows and Khaga back on now. **Resume later ▾** sets a timer (`30 minutes`, `1 hour`, `3 hours`, `6 hours`, `12 hours`, `1 day` or `Until I resume`); the banner then adds `Automation turns back on {time}.` **…** → **Pause** pauses until resumed.

**Use cases**

- **The customer asks for a person.** Open the chat, click **Khaga AI** → **I'll take it from here**. Khaga stops and the chat is yours. Or simply reply: your reply pauses automation too.
- **The bot answered while you were typing.** Check the chip. `Replying for you` means Khaga is still on. Take over before you reply to complex questions.
- **The question is solved and the bot can continue.** Click **Khaga AI** → **Hand back to Khaga**. Nobody is assigned any more and Khaga answers the next message.
- **You need an hour to sort out a refund.** On the pause banner click **Resume later ▾** → `1 hour`. Automation comes back by itself.

**How to use it**

1. Open the chat.
2. Click the **Khaga AI** chip (or press **Ctrl+J**) and read the status.
3. Click **I'll take it from here** to step in, or **Hand back to Khaga** to give the chat back.
4. To stop flows as well, click **…** → **Pause**. Use **Resume** on the banner to undo.

**Good to know**

- There is no full-width "Take over / Resume AI" banner any more. Use the **Khaga AI** chip.
- **Resume** on the pause banner also turns Khaga back on. While a teammate is still assigned, Khaga stays quiet (`Listening`).
- **Hand back to Khaga** removes the assignee, whoever it is.
- While automation handles a chat its row shows the **Bot** chip, and no first-reply timer runs.
- The chip is not shown for a blocked contact (there is no composer).
- The contact panel's **Automation** switch pauses too, and can cover all of the contact's chats.
- Errors: `Couldn’t update the AI assistant.`, `Could not change the pause. Try again.`

**Test cases for this feature (15):** [INB-AUTO-01](#inb-auto-01), [INB-AUTO-02](#inb-auto-02), [INB-AUTO-03](#inb-auto-03), [INB-AUTO-04](#inb-auto-04), [INB-AUTO-05](#inb-auto-05), [INB-AUTO-06](#inb-auto-06), [INB-AUTO-07](#inb-auto-07), [INB-AUTO-08](#inb-auto-08), [INB-AUTO-09](#inb-auto-09), [INB-AUTO-10](#inb-auto-10), [INB-AUTO-11](#inb-auto-11), [INB-AUTO-12](#inb-auto-12), [INB-AUTO-13](#inb-auto-13), [INB-AI-07](#inb-ai-07), [INB-FUP-06](#inb-fup-06)

[Back to the feature list](#part-3)

### Composer

<a id="f-composer"></a>

#### F30. Writing and sending a reply

**Where on the screen:** Bottom of an open chat, under the messages. The message box is on top; the toolbar row is under it, with the round **Send** button at its right end.

**Who can use it:** Agents, admins and owners. Viewers see `Read-only — viewers can browse but not reply` and cannot type or send.

![Composer](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer.webp)

*Composer.* The message box at the bottom of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Message box** | Type here. Type / to search quick replies. |
| 2 | **Reply** | What you type goes to the customer. |
| 9 | **Send** | Sends the reply or saves the note. Enter does the same. |

**What it does**

- Type your reply in the box `Type a message, or / for quick replies`, then press **Enter** or click the round **Send** button. The customer gets it on WhatsApp or Instagram. **Shift+Enter** starts a new line instead of sending.
- Your message appears at once on the right, in blue, with your name above it. The ticks under it change as it travels: clock = sending, one tick = sent, two grey ticks = delivered, two blue ticks = read, red ✕ = failed. Instagram has no ticks: the newest message says `Sent` or `Seen` under it.
- The toolbar, from left to right: **Reply** | **Note**, emoji, paperclip (**Attach media**), **+** (**More**) and ⚡ (quick replies). At the right end: the **Khaga AI** chip and **Send**. Once you type, a counter shows at the right, for example `120/4096` on WhatsApp or `120 / 1000 bytes` on Instagram.
- A free reply can only be sent while the 24-hour window is open. When it has closed, the box reads `Window closed: send a template to reach them`, you cannot type in it, and the **Send** button is replaced by **Use template**.

**Use cases**

- **A customer asks if you deliver on Sundays.** Open the chat, type the answer and press **Enter**. Watch the ticks: two blue ticks mean the customer has read it.
- **An answer with several steps.** Type the first step, press **Shift+Enter**, type the next one. The customer gets one message with separate lines instead of three messages.
- **The customer wrote yesterday morning.** The chip at the top shows `Window closed` and the box reads `Window closed: send a template to reach them`. Click **Use template** and pick an approved template. Their next message opens the window again.
- **A message shows a red ✕.** The toast `Failed to send: …` gave the reason. There is no retry button: fix the cause (for example your internet), then type the message again and send it.

**How to use it**

1. Open the chat.
2. Check the chip at the top right: `Expires in …` means you can reply freely.
3. Click in the message box and type your reply.
4. Press **Enter**, or click the round **Send** button.
5. Watch the ticks under your message.

**Good to know**

- Limits: 4,096 characters on WhatsApp, 1,000 bytes on Instagram (emoji and non-English letters take more than one byte). Over the limit the counter turns red and **Send** is greyed out.
- Drafts are not saved. Switching to another chat, or reloading the page, empties the box.
- The box is emptied as soon as you press Send. If the send then fails, the text is no longer in the box, but you can still read it in the failed message.
- On a phone or tablet, Enter adds a new line. Tap **Send** to send.
- A blocked contact has no message box at all. A resolved chat still has a working message box.
- For WhatsApp customers who opted out, a banner above the box says templates and broadcasts are blocked; you can still reply inside the 24-hour window.

**Test cases for this feature (10):** [INB-COMP-01](#inb-comp-01), [INB-COMP-02](#inb-comp-02), [INB-COMP-03](#inb-comp-03), [INB-COMP-11](#inb-comp-11), [INB-COMP-12](#inb-comp-12), [INB-COMP-13](#inb-comp-13), [INB-COMP-14](#inb-comp-14), [INB-COMP-15](#inb-comp-15), [INB-COMP-19](#inb-comp-19), [INB-ACC-05](#inb-acc-05)

[Back to the feature list](#part-3)

<a id="f-note-mode"></a>

#### F31. Reply or Note

**Where on the screen:** Far left of the composer toolbar: the two-part switch **Reply** | **Note**.

**Who can use it:** Agents, admins and owners. Viewers can read notes but cannot add them.

![Note mode](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-note-mode.webp)

*Note mode.* With Note on, the box turns yellow and the customer never sees what you write.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Note** | Switches the box to internal notes. |

![Composer](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer.webp)

*Composer.* The message box at the bottom of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 2 | **Reply** | What you type goes to the customer. |
| 3 | **Note** | What you type stays inside your team. |

**What it does**

- **Reply** (the default) sends what you type to the customer. **Note** keeps it inside your team: the box turns yellow and reads `Write a note for your team (the customer never sees it)`.
- In Note mode, press **Enter** or the round button (its tooltip now says **Add note**). A toast `Note added` appears, and a yellow bubble labelled **Internal note** is added to the chat, with `You` and the time under it.
- In Note mode the toolbar shows only emoji, the **Khaga AI** chip and the round button. Attach media, **+**, ⚡ and the `/` quick replies are hidden.

**Use cases**

- **Handing a chat to a teammate.** Before you assign it, click **Note** and write `Wants a refund for order 1043, called twice`. The next person reads it in the chat. The customer sees nothing.
- **The window has closed, but you learnt something.** Note mode works even when the window is closed. Write what the customer told you on the phone so the team has it.
- **Asking a colleague to look.** Typing `@name` in the Note tab does not notify anyone. Open **…** (More actions) → **Show internal notes** and write the note there; mentions in that panel notify the teammate.

**How to use it**

1. Click **Note** at the bottom left of the composer. The box turns yellow.
2. Type the note.
3. Press **Enter** (or click the round button).
4. Click **Reply** to go back to writing to the customer.

**Good to know**

- **Careful:** Reply and Note share the same box. Switching does not clear the text. If you type a note, click **Reply** and press Enter, the text goes to the customer. Check the colour before you press Enter: yellow = note, white = reply.
- Notes can be up to 4,000 characters. The Note tab shows no counter; a longer note fails with `The note could not be saved.`
- Opening another chat sets the switch back to **Reply**.
- Notes work when the 24-hour window is closed.

**Test cases for this feature (4):** [INB-COMP-03](#inb-comp-03), [INB-COMP-04](#inb-comp-04), [INB-COMP-16](#inb-comp-16), [INB-MSG-10](#inb-msg-10)

[Back to the feature list](#part-3)

<a id="f-emoji"></a>

#### F32. Emoji

**Where on the screen:** Composer toolbar, the smiley right after **Reply** | **Note**.

![Emoji picker](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-emoji.webp)

*Emoji picker.* Click an emoji to put it where the cursor is.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Emoji button** | Opens the picker. |

**What it does**

- Opens a small grid of 24 common emoji, for example 😀 🙏 👍 🎉 ✅ 📦 📅 📍. Click one to put it where the cursor is in the box. The grid then closes.
- There is no search and no skin-tone choice. For other emoji, use your computer's own emoji keyboard (on Windows: **Windows key + .**).

**Use cases**

- **Thanking a customer.** Type `Thank you for your order`, click the smiley and pick 🙏.
- **Confirming an appointment.** Add ✅ and 📅 before the date so the confirmation stands out on the phone.

**How to use it**

1. Click in the box where the emoji should go.
2. Click the smiley in the toolbar.
3. Click an emoji.

**Good to know**

- Works in Note mode too.
- Greyed out for viewers, and in Reply mode when the 24-hour window has closed.
- On Instagram each emoji counts as several bytes towards the 1,000-byte limit.

**Test cases for this feature (1):** [INB-COMP-17](#inb-comp-17)

[Back to the feature list](#part-3)

<a id="f-attach"></a>

#### F33. Attach media (photo, video, document, voice note, media library, location)

**Where on the screen:** Composer toolbar, the paperclip (**Attach media**), after the smiley.

**Who can use it:** Agents, admins and owners.

![Attach media](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-attach-menu.webp)

*Attach media.* The paperclip menu.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Attach media button** | Opens this menu. |

**What it does**

- Opens a menu: **Photo**, **Video**, **Document**, **Voice note**, **Media library** and **Location**. On Instagram only **Photo**, **Video** and **Document** appear.
- **Photo**, **Video** and **Document** open your computer's file window. The file uploads and shows as a preview above the toolbar, with a caption box `Add a caption…` and an × (**Remove attachment**). Nothing is sent until you press **Send**.
- **Voice note** records from your microphone. A bar shows `Recording… 0:12 / 5:00` with **Cancel** and a round stop button (**Stop and attach**). **Media library** opens the files your team has saved, with a search box, the filters **All**, **Images**, **Videos**, **Audio**, **Documents**, and **Upload**.
- **Location** opens **Send a location**: place name, address, latitude and longitude, or **Use my current location**. The customer gets a map pin.

**Use cases**

- **A customer asks for the price list.** Paperclip → **Document**, choose the PDF, add the caption `Our prices for December` and send.
- **Showing a product.** Paperclip → **Photo**, choose a photo under 5 MB. Or use **Media library** if the team has already saved the product photos.
- **The customer cannot find the shop.** Paperclip → **Location**, type the shop name and its latitude and longitude, then **Send location**. The customer gets a map pin they can open.
- **A long explanation is easier to say.** Paperclip → **Voice note**, allow the microphone, speak, click the stop button, then **Send**.

**How to use it**

1. Click the paperclip.
2. Pick the kind of file.
3. Choose the file (or record, or fill in the location).
4. Add a caption if you want one.
5. Click **Send**.

**Good to know**

- One file at a time. You cannot drag files into the chat or paste them.
- File types on WhatsApp: photos JPG, PNG, WEBP; videos MP4, 3GP; documents PDF, Word, Excel, PowerPoint, TXT. On Instagram: JPG and PNG photos, MP4 videos, and PDF documents only.
- Photos can be up to 5 MB. A file that is too big is refused before it uploads, with a toast such as `File is 7.2 MB — image limit is 5 MB.`
- Voice notes stop by themselves at 5:00 and cannot be over 16 MB. The browser must be allowed to use the microphone, or you see `Microphone access denied or unavailable.`
- Captions can be up to 1,024 characters. Voice notes have no caption, and Instagram has no captions at all.
- Send or remove an attachment before you open another chat.
- Greyed out for viewers and when the 24-hour window has closed. Hidden in Note mode.
- This guide has no picture of the **Send a location** dialog.

**Test cases for this feature (7):** [INB-COMP-05](#inb-comp-05), [INB-COMP-06](#inb-comp-06), [INB-COMP-07](#inb-comp-07), [INB-COMP-08](#inb-comp-08), [INB-COMP-09](#inb-comp-09), [INB-COMP-15](#inb-comp-15), [INB-COMP-18](#inb-comp-18)

[Back to the feature list](#part-3)

<a id="f-plus-menu"></a>

#### F34. More (+) menu

**Where on the screen:** Composer toolbar, the **+** button (tooltip **More**), right after the paperclip.

**Who can use it:** Agents, admins and owners.

![More (+) menu](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-plus-menu.webp)

*More (+) menu.* Send, Compose, Follow-up and Create groups.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **More (+) button** | Opens this menu. |

**What it does**

- `SEND`: **Interactive message**, **Send form**, **Send payment link**, **Send products** and **Send storefront link**. Each sends something to the customer, so each needs an open 24-hour window.
- `COMPOSE`: **Send template**, **Khaga, suggest replies** (it reads **Ask Khaga to draft** when suggested replies are off) and **Translate ›** (only when an admin has turned translation on).
- `FOLLOW-UP`: **Schedule send** sends the text in the box later, at a time you pick. `CREATE`: four tiles, **Order**, **Quote**, **Lead** and **Booking**, open a new record with this customer already filled in. They send nothing.
- The old separate Templates, AI and Schedule icons are gone from the toolbar. They now live in this menu, and the AI help is also in the **Khaga AI** chip.

**Use cases**

- **A customer wants to pay now.** **+** → **Send payment link**, type the amount and click **Create and send**.
- **The window has closed.** **+** → **Send template** still works, and so do the **Order**, **Quote**, **Lead** and **Booking** tiles. The `SEND` items are greyed out.
- **The customer asks you to write again in two hours.** Type the message, then **+** → **Schedule send** and pick the time. The message waits in a list above the box. On WhatsApp it is skipped if the 24-hour window has closed by then.
- **The customer is ready to buy.** **+** → **Order** opens a new order with the customer filled in. Save it, then send a payment link.

**How to use it**

1. Click **+** in the toolbar.
2. Click the item you need.
3. Fill in the window that opens and send or save it.

**Good to know**

- When the 24-hour window has closed, the `SEND` items, **Khaga, suggest replies** and **Schedule send** are greyed out. **Send template**, **Translate** and the `CREATE` tiles stay available.
- **Schedule send** is also greyed out when the message box is empty, for viewers, and for Instagram text over 1,000 bytes. Scheduled replies show in a list above the box, each with **Cancel schedule**.
- On Instagram the menu has no **Interactive message**, **Send form** or **Send products**. **Send template** opens Instagram templates, which also need an open window.
- On a narrow phone screen, **Quick replies** is in this menu instead of the ⚡ button.
- Viewers cannot open the menu. It is hidden in Note mode. The `CREATE` tiles need a saved contact on the chat.
- This guide does not yet describe the **Send products** window.

**Test cases for this feature (12):** [INB-COMP-14](#inb-comp-14), [INB-RICH-10](#inb-rich-10), [INB-RICH-11](#inb-rich-11), [INB-RICH-12](#inb-rich-12), [INB-RICH-13](#inb-rich-13), [INB-RICH-14](#inb-rich-14), [INB-FUP-06](#inb-fup-06), [INB-FUP-07](#inb-fup-07), [INB-FUP-08](#inb-fup-08), [INB-FUP-09](#inb-fup-09), [INB-FUP-10](#inb-fup-10), [INB-FUP-11](#inb-fup-11)

[Back to the feature list](#part-3)

<a id="f-templates"></a>

#### F35. Send template

**Where on the screen:** Composer toolbar → **+** → `COMPOSE` → **Send template**. When a WhatsApp window has closed, the **Use template** button (where **Send** normally is) opens it too.

**Who can use it:** Agents, admins and owners.

![Send template](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-template-picker.webp)

*Send template.* Approved WhatsApp templates with a phone preview.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Search templates** | Find a template by name. |
| 2 | **Category tabs** | All, Utility, Marketing and Authentication. |
| 3 | **A template** | Click it to see it in the phone preview. |
| 4 | **Cancel** | Closes without sending. |

**What it does**

- Lists the WhatsApp templates Meta has approved, newest first, each with a category pill and its language (for example `EN-US`). Search by name or text, or use the tabs `All` · `Utility` · `Marketing` · `Authentication`. Point at a template to see it in the phone preview on the right.
- A template with no blanks is **sent as soon as you click it**. A template with blanks opens a second step with one field per blank (for example `Body {{1}}`, `Header {{1}}`, a link value or a one-time code). The preview fills in as you type. **Send template** stays greyed out until every field has a value; **Back** returns to the list.
- Templates are the only way to reach a WhatsApp customer after the 24-hour window has closed. When the customer answers, the window opens again for 24 hours.

**Use cases**

- **Following up after two days of silence.** The chip reads `Window closed`. Click **Use template**, pick a follow-up template, fill in the customer's name and send.
- **Sending a login code.** Pick the Authentication template and type the code in **One-time code**. The code goes to the customer but is not saved in the chat.
- **An order update.** Use the `Utility` tab to find the order update template quickly.

**How to use it**

1. Click **+** → **Send template** (or **Use template**).
2. Find the template with the search box or the tabs.
3. Check the phone preview before you click.
4. Click the template. If it has blanks, fill every field.
5. Click **Send template**.

**Good to know**

- **Careful:** clicking a template that has no blanks sends it at once, with no confirm step.
- Only approved templates appear. `No approved templates` means none is approved yet: approve one in Meta WhatsApp Manager, then sync it in **Settings → Templates**.
- Authentication templates ask for a **One-time code**. It is sent to this contact only and is not saved in the conversation.
- A failed send shows the toast `Failed to send template: …`.
- For a customer who opted out, the banner above the box says templates are blocked.
- On Instagram, **Send template** opens **Instagram templates** instead: saved card galleries and button messages. Meta does not approve them, so they only send while the window is open.
- The phone preview is hidden on narrow screens.

**Test cases for this feature (5):** [INB-NEW-02](#inb-new-02), [INB-RICH-01](#inb-rich-01), [INB-RICH-02](#inb-rich-02), [INB-RICH-03](#inb-rich-03), [INB-RICH-14](#inb-rich-14)

[Back to the feature list](#part-3)

<a id="f-interactive"></a>

#### F36. Interactive message (buttons or list)

**Where on the screen:** Composer toolbar → **+** → `SEND` → **Interactive message**. WhatsApp only.

**Who can use it:** Agents, admins and owners.

![Interactive message](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-interactive-builder.webp)

*Interactive message.* Build a message with reply buttons or a list, with a live preview.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Reply buttons / List** | The kind of interactive message. |
| 2 | **Body** | The text the customer reads above the options. |
| 3 | **Add button** | Adds a reply button (up to 3). |
| 4 | **Save as quick reply** | Keeps the message for reuse. |
| 5 | **Send** | Sends it to the customer. |

**What it does**

- Builds a WhatsApp message the customer answers with a tap. The tab **Reply buttons** gives up to three buttons. The tab **List** gives one button that opens a list of choices.
- Fields: `BODY` (the main text, required, up to 1,024 characters), **Header, footer and media ›** (optional), and `BUTTONS (1/3)` with a `Button label` (up to 20 characters) and **+ Add button**. The switch **Advanced: reply IDs and button actions** shows extra settings for each button. The phone preview shows what the customer will see.
- **Send** sends it. **Save as quick reply** asks for a name and saves the message, so anyone can reuse it from ⚡.
- When the customer taps a button, their answer appears in the chat marked `↩ Button reply`.

**Use cases**

- **Offering a callback.** Body `Do you want a callback?`, buttons `Yes` and `No`. The customer taps instead of typing.
- **Choosing a service.** Use the **List** tab: body `Choose a service`, then one row per service.
- **A question you ask every day.** Build it once, click **Save as quick reply** and name it `Callback`. Next time, pick it from ⚡.

**How to use it**

1. Click **+** → **Interactive message**.
2. Pick **Reply buttons** or **List**.
3. Type the body and the button labels.
4. Check the phone preview.
5. Click **Send**.

**Good to know**

- Until you type a body, the window shows `Interactive message body text is required.`
- Not available on Instagram. Greyed out when the 24-hour window has closed.
- If you chose **Reply** on a customer message first, the interactive message is sent as an answer to that message.

**Test cases for this feature (3):** [INB-RICH-04](#inb-rich-04), [INB-RICH-05](#inb-rich-05), [INB-RICH-06](#inb-rich-06)

[Back to the feature list](#part-3)

<a id="f-send-form"></a>

#### F37. Send a form

**Where on the screen:** Composer toolbar → **+** → `SEND` → **Send form**. WhatsApp only.

**Who can use it:** Agents, admins and owners.

![Send a form](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-send-form-dialog.webp)

*Send a form.* Pick a published form and write the message that carries its button.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Form** | Pick a published form. |
| 2 | **Message** | The text that carries the form button. |
| 3 | **Send form** | Sends the form. |

**What it does**

- Sends a published WhatsApp Form (made in the Forms module) inside a message with a button. The customer taps the button and fills in the form inside WhatsApp.
- Pick the form under `FORM` (`Pick a published form`). Then write the `MESSAGE`: a Header (optional, up to 60 characters), the body (required, up to 1,024), a Footer (optional, up to 60) and the Button text (required, up to 30, for example `Fill in the form`). The phone preview shows the result.
- Click **Send form**. The toast `Form sent.` confirms it; `The form couldn't be sent.` means it did not go.

**Use cases**

- **Collecting a delivery address.** Send the address form with the button `Add address`. The answers come back without typing back and forth.
- **Feedback after a visit.** Send the feedback form with the body `How was your visit today?`.

**How to use it**

1. Click **+** → **Send form**.
2. Pick a form.
3. Write the body and the button text.
4. Check the preview and click **Send form**.

**Good to know**

- The window says: `Forms can only be sent within 24 hours of the customer's last message.`
- If no form is published you see `No published forms yet. Create and publish one under Forms.`
- The customer's answers may show under **Flow answers** in the contact panel, or in the form's responses in the Forms module.

**Test cases for this feature (1):** [INB-RICH-08](#inb-rich-08)

[Back to the feature list](#part-3)

<a id="f-payment-link"></a>

#### F38. Send a payment link

**Where on the screen:** Composer toolbar → **+** → `SEND` → **Send payment link**. WhatsApp and Instagram.

**Who can use it:** Agents, admins and owners.

![Send a payment link](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-payment-link-dialog.webp)

*Send a payment link.* Amount, description, expiry and the message that carries the link.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Amount** | How much the customer pays, with the currency. |
| 2 | **Link expires** | Never, in 1 hour, in 24 hours or in 7 days. |
| 3 | **Message** | Your text; the link goes below it. |
| 4 | **Create and send** | Creates the link and sends it. |

**What it does**

- Creates a Razorpay payment link and sends it to the customer in one step.
- Fill in `AMOUNT` (for example `499.00`) and the currency (`INR` unless your workspace uses another), the `DESCRIPTION (OPTIONAL, SHOWN ON THE PAYMENT PAGE)` (up to 200 characters), `LINK EXPIRES` (**Never**, **In 1 hour**, **In 24 hours** or **In 7 days**; **In 24 hours** is the default) and the `MESSAGE` (up to 900 characters, starting as `Here is your payment link:`; the link goes below it).
- Click **Create and send**. The toast `Payment link sent.` confirms it. The link should then appear in the contact panel under **Payments** (amount, status and date); use the panel's refresh icon if it is not there yet.

**Use cases**

- **Advance for an order.** Type the advance amount, description `Advance for order 1043`, and send.
- **A deposit that should not stay open.** Pick **In 24 hours** under `LINK EXPIRES`, so an unpaid link stops working the next day.
- **The customer lost the link.** Check **Payments** in the contact panel first. If the old link has expired, send a new one.

**How to use it**

1. Click **+** → **Send payment link**.
2. Type the amount and, if useful, a description.
3. Pick when the link expires.
4. Check the message.
5. Click **Create and send** once.

**Good to know**

- The window says: `Links can only be sent within 24 hours of the customer's last message.`
- If the link was created but the message did not go, the window says `The payment link is created.` and the button becomes **Send again**. Check the chat first, so the customer does not get the link twice.
- `Could not create the payment link.` means no link was made. Ask your admin to check the Razorpay connection.
- `Razorpay has not confirmed the link yet. Check its status on the Payments page.` means you should check before you send another one.

**Test cases for this feature (1):** [INB-RICH-09](#inb-rich-09)

[Back to the feature list](#part-3)

<a id="f-quick-replies"></a>

#### F39. Quick replies (⚡ and /)

**Where on the screen:** Composer toolbar, the ⚡ button right after **+**. Or type `/` at the start of an empty message box. On a narrow phone screen: **+** → **Quick replies**.

**Who can use it:** Agents, admins and owners. Viewers do not see the star.

![Quick replies](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-quick-replies.webp)

*Quick replies.* Search, use ↑ ↓ to move and Enter to insert. The star marks a favourite.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Search quick replies** | Type to filter the list. |
| 2 | **A quick reply** | Enter or a click inserts it. |

![Composer](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer.webp)

*Composer.* The message box at the bottom of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 7 | **Quick replies (⚡)** | Opens your saved quick replies. |

**What it does**

- Quick replies are saved answers your team keeps in **Settings → Quick replies**. ⚡ opens a window with `Search quick replies` and the list: each reply shows its name and first line. A speech-bubble icon means a text reply; a ⚡ icon means an interactive message.
- Use ↑ ↓ to move and Enter to insert, or click a reply. `Esc` closes. A text reply is added to the box for you to edit. An interactive one opens the **Interactive message** window, filled in. Nothing is sent until you press Send.
- Click the star on a reply to make it a favourite. Favourites are your own (teammates have their own) and are listed first under `Favourites`, then `All replies`.
- Typing `/` and a few letters (for example `/ho`) shows up to 8 matching replies just above the box. ↑ ↓ move, **Enter** or **Tab** inserts, **Esc** closes. The chosen reply replaces the `/ho` you typed.

**Use cases**

- **Customers ask your opening hours all day.** Type `/ho`, press **Enter**, and the saved hours text is in the box. Check it and send.
- **The replies you use most.** Star them in the ⚡ window. They then sit at the top every time you open it.
- **A menu with buttons.** Pick an interactive quick reply (⚡ icon). The **Interactive message** window opens filled in; click **Send**.

**How to use it**

1. Click ⚡ (or type `/` and a few letters).
2. Find the reply.
3. Press **Enter** or click it.
4. Edit the text if needed, then send.

**Good to know**

- **Careful:** if the `/` list shows `No quick reply matches “/…”.` (or is still loading) and you press Enter, the text you typed, for example `/zzz`, is sent to the customer. Press **Esc** and clear the box instead.
- The `/` list does not put favourites first.
- With no saved replies the window says `No quick replies yet. Add some in Settings → Quick replies.`
- Interactive quick replies cannot be used on Instagram (`Not available on Instagram`).
- Greyed out for viewers and when the 24-hour window has closed. Hidden in Note mode.

**Test cases for this feature (2):** [INB-COMP-10](#inb-comp-10), [INB-RICH-07](#inb-rich-07)

[Back to the feature list](#part-3)

<a id="f-khaga-assist"></a>

#### F40. Khaga AI help: suggest, catch up, translate

**Where on the screen:** Right end of the composer toolbar: the **Khaga AI** chip, just before **Send**. Press **Ctrl+J** (**⌘J** on a Mac) anywhere in the chat to open it. The same writing help is in **+** → `COMPOSE`.

**Who can use it:** Agents, admins and owners whose role may use AI help. Viewers do not get these tools.

![Khaga AI chip](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-khaga-chip.webp)

*Khaga AI chip.* The chip's menu. Its status line says what Khaga is doing in this chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Khaga AI chip** | Opens this menu (Ctrl+J). |

![Composer](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer.webp)

*Composer.* The message box at the bottom of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 8 | **Khaga AI chip** | Shows what Khaga AI is doing in this chat and lets you ask it for help. |

**What it does**

- The chip shows what Khaga AI is doing in this chat. Its menu starts with `KHAGA AI` and `CTRL J`, then a status such as `LISTENING` (the others are Replying for you and Stepped back) and one sentence, for example `A teammate has this chat, so I'm staying quiet.`
- **Suggest a reply**: Khaga reads the chat and shows up to three replies in a **Suggested replies** panel above the box. **Use** puts one in the box for you to edit. **Dismiss** removes it. The panel says `Review and edit before you send. Nothing is sent automatically.` When suggested replies are switched off, **+** shows **Ask Khaga to draft** instead, which writes one draft straight into the box.
- **Catch me up**: a short summary of the chat and a `Next:` step, for your team only (`Only your team sees this.`). **Translate their message**: shows the customer's messages in your language in a panel above the box. **+** → **Translate ›** also has **Translate my reply**, which rewrites your draft in the customer's language.
- The last item, **Hand back to Khaga** (or **I'll take it from here** while Khaga is replying), turns Khaga's automatic replies on or off for this chat. See the feature on Khaga AI, flows and human takeover.

**Use cases**

- **You do not know the answer.** Open the chip → **Suggest a reply**. Read the three ideas, click **Use** on the best one, fix the details and send.
- **You pick up a long chat from a colleague.** Press **Ctrl+J** → **Catch me up**. Read the summary and the next step before you write.
- **The customer writes in Hindi.** Open the chip → **Translate their message** to read it in English. Write your answer in English, then **+** → **Translate ›** → **Translate my reply**, check it and send.

**How to use it**

1. Click the **Khaga AI** chip, or press **Ctrl+J**.
2. Pick **Suggest a reply**, **Catch me up** or **Translate their message**.
3. Read the result. Use it, edit it, or close it.
4. Press Send yourself if you want to send anything.

**Good to know**

- The chip only shows when Khaga AI auto-reply is set up and switched on for this channel. Without the chip, use **+** → `COMPOSE`.
- These tools never send anything. You still press Send.
- Suggestions and drafts are not offered when the window has closed, in Note mode, or to viewers. **Translate** only shows when an admin has turned translation on.
- For a health or other sensitive question no reply is suggested: the panel says `Route to qualified staff`.
- Messages you may see: `This AI feature is turned off for your workspace.`, `Your role cannot use this AI feature.`, `Khaga has used this month's limit.`, `AI isn't set up yet — enable it in Settings → AI Assistant.`
- **Hand back to Khaga** also removes the person assigned to the chat. Only click it when you mean to give the chat back to Khaga.
- The suggestions panel closes when you open another chat.

**Test cases for this feature (7):** [INB-AI-01](#inb-ai-01), [INB-AI-02](#inb-ai-02), [INB-AI-03](#inb-ai-03), [INB-AI-04](#inb-ai-04), [INB-AI-05](#inb-ai-05), [INB-AI-07](#inb-ai-07), [INB-ACC-06](#inb-acc-06)

[Back to the feature list](#part-3)

### Contact panel

<a id="f-contact-profile"></a>

#### F41. Profile and View contact

**Where on the screen:** Right-hand column of an open chat, at the very top. The **›** at its top-left hides the panel; the round arrow at its top-right refreshes it.

**Who can use it:** Everyone who can open the chat.

![Contact panel](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-panel.webp)

*Contact panel.* The right-hand panel of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Profile** | Name, number, channel, last message time and View contact. |

**What it does**

- The profile shows who you are talking to: a big avatar with a small WhatsApp or Instagram badge, the name, the phone number, a channel pill (`WhatsApp` or `Instagram`) and `Last message …` (for example `Last message 11 hours ago`; hover it for the exact time).
- Click the number to copy it. A tick shows when it is copied. **View contact** opens the full contact page in **Contacts**.
- The refresh button (**Refresh contact**) reads everything in the panel again: details, tags, orders, Khaga AI and chat history. New messages alone do not refresh the panel.
- To hide the panel click **›**. To show it again click the panel button in the thread header, or click the contact's name there.

**Use cases**

- **A customer asks you to call them back.** Click the number in the profile to copy it, then paste it into your phone or dialler. No typing mistakes.
- **You need the full customer record.** Click **View contact**. The contact page opens with every field, all notes, orders and history.
- **A teammate just changed a tag or a field.** Click the refresh arrow at the top-right of the panel to see the latest values without reloading the page.
- **You need more room to read a long chat.** Click **›** to hide the panel. On a wide screen the app remembers this on your computer until you open it again.

**How to use it**

1. Open a chat.
2. If the panel is hidden, click the panel button in the thread header (just left of **…**).
3. Click the number to copy it, or click **View contact** to open the contact page.
4. Click **›** to hide the panel again.

**Good to know**

- On a wide screen (about 1366 px or more) the panel is a column beside the chat. Whether it is shown or hidden is remembered on that computer.
- On a smaller screen the panel slides over the chat. It starts closed, closes when you click outside it or press Esc, and is not remembered.
- A teammate with phone masking sees a masked number such as `+91 98•••••210` and cannot copy it.
- Instagram contacts have no phone number line.
- If the panel cannot load it shows `Could not load contact details.` with **Retry**.

**Test cases for this feature (5):** [INB-PNL-01](#inb-pnl-01), [INB-PNL-02](#inb-pnl-02), [INB-PNL-12](#inb-pnl-12), [INB-ACC-04](#inb-acc-04), [INB-ACC-07](#inb-acc-07)

[Back to the feature list](#part-3)

<a id="f-consent-automation"></a>

#### F42. Consent and the Automation switch

**Where on the screen:** Contact panel, the card just under the profile. **Consent** is the top row, **Automation** the row below it.

**Who can use it:** Agents, admins and owners can change both. Viewers see the state but cannot click.

![Contact panel](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-panel.webp)

*Contact panel.* The right-hand panel of an open chat.

| Marker | Name | What it is |
| --- | --- | --- |
| 2 | **Consent and Automation** | Opt-in state and the switch for flows and AI replies. |

**What it does**

- **Consent** (WhatsApp chats only) shows whether the customer agreed to get templates and broadcasts. The chip on the right reads `Opted in` (green), `Opted out` (red) or `No opt-in` (grey). The line under it says since when and how, for example `Since 3 Dec · customer replied START`, or `No opt-in recorded for WhatsApp yet.`
- Click the chip (for example `No opt-in ▾`) to change it. **Record opt-in** asks `Only record an opt-in if this customer agreed to receive WhatsApp messages from your business.` with **Yes, they agreed** and **Cancel**. **Opt out** works at once, with no question. A toast confirms: `Consent updated: Opted in`.
- **Automation** turns flows and Khaga AI replies on or off for this chat. When on it reads `Flows and AI replies are on`. Switch it off to open **PAUSE AUTOMATIONS**: `30 minutes` · `1 hour` · `3 hours` · `6 hours` · `12 hours` · `1 day` · `Until I resume`. Tick **All of this contact's conversations** first to pause every chat of this customer.
- While paused the row reads `Paused · until 5:30 PM` (or `Paused · until resumed`); hover it to see who paused it. The thread shows `Automation paused for this chat.` Click the switch once to turn automation back on.

**Use cases**

- **A customer says on the phone that they want offers on WhatsApp.** Click `No opt-in ▾` → **Record opt-in** → **Yes, they agreed**. Templates and broadcasts to them are now allowed.
- **A customer asks you to stop marketing messages.** Click the consent chip → **Opt out**. Broadcasts skip them. You can still answer them inside the 24-hour window.
- **You want to handle a sensitive chat yourself.** Switch **Automation** off and pick `Until I resume`. Khaga AI and flows stay quiet until you switch it back on.
- **The bot keeps answering while you work on an order.** Switch **Automation** off and pick `1 hour`. It comes back on by itself after an hour.

**How to use it**

1. Open the chat and the contact panel.
2. To change consent, click the chip next to **Consent** and pick **Record opt-in** or **Opt out**.
3. To pause automation, click the **Automation** switch and pick how long.
4. To resume, click the switch again.

**Good to know**

- Only record an opt-in when the customer really agreed. It allows templates and broadcasts.
- A customer can also change consent themselves: `STOP` opts out, `START` opts in.
- When a customer is opted out a red line shows above the message box: `Opted out on … Templates and broadcasts are blocked; you can still reply within the 24-hour window.`
- When you reply in a chat, automation usually pauses by itself (see Settings → Inbox → **Automations after an agent replies**). Check the switch if the bot should take over again.
- A timed pause ends by itself; no reload is needed. If you flip the switch during a test, switch it back at the end.
- Instagram chats show no Consent row.

**Test cases for this feature (9):** [INB-ROW-09](#inb-row-09), [INB-AUTO-13](#inb-auto-13), [INB-PNL-03](#inb-pnl-03), [INB-PNL-04](#inb-pnl-04), [INB-PNL-06](#inb-pnl-06), [INB-RULE-03](#inb-rule-03), [INB-RULE-12](#inb-rule-12), [INB-RULE-14](#inb-rule-14), [INB-ACC-01](#inb-acc-01)

[Back to the feature list](#part-3)

<a id="f-khaga-panel"></a>

#### F43. Khaga AI lead score and summary

**Where on the screen:** Contact panel, the **Khaga AI** section under the Consent/Automation card. Click the row to open it.

**Who can use it:** Agents, admins and owners. Viewers do not see this section.

![Khaga AI, Tags and Labels opened](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-khaga.webp)

*Khaga AI, Tags and Labels opened.* Sections open when you click their title.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Khaga AI** | Lead score with how sure Khaga is, refresh, and Ask Khaga to summarise. |

**What it does**

- Khaga AI rates how likely this chat is to turn into a sale. The card shows a score ring, a line such as `Hot lead · Pricing` (the intent: Pricing, Wants to buy, Booking, Support, Order status, Complaint, Other…), and `82/100 · 70% confidence`. Without a real score it reads `Not scored (keyword match only)`, for example `Not scored (keyword match only) · 30% confidence`.
- The round arrow (**Refresh assessment**) asks Khaga to score the chat again. The toast says `Assessment queued. Check back in a minute.`
- **Ask Khaga to summarise** writes a short summary of the chat. The summary appears above the message box, not in the panel; the panel then says `The summary is below the conversation.` The summary card has the summary, open questions and next steps, and an X to close it.
- All of this is advice only: `Advisory only. Check before acting; nothing is changed or sent automatically.`

**Use cases**

- **You take over a long chat from a teammate.** Open **Khaga AI** and click **Ask Khaga to summarise**. Read the summary above the message box before you reply.
- **Deciding which chat to answer first.** Open **Khaga AI** and look at the score. A `Hot lead · Wants to buy` chat may need a quick reply.
- **The score looks old.** Click the refresh arrow in the Khaga AI section and check back after a minute.
- **A health question comes in.** If Khaga shows the red `Health topic` alert, assign the chat to a qualified teammate and do not reply with AI.

**How to use it**

1. Open the chat and the contact panel.
2. Click **Khaga AI** to open the section.
3. Read the score, or click **Ask Khaga to summarise**.
4. Read the summary above the message box. Click its X to close it.

**Good to know**

- Closed, the row may show a small chip such as `Hot 82`.
- No score yet: `No assessment yet. One is made after the customer's next message.`
- Possible refresh errors: `Too many requests. Try again in a minute.`, `AI assessment is turned off for this workspace.`, `Your role cannot refresh assessments.`
- The summary is kept only in this browser tab. It is gone after a reload.
- The section is hidden when the workspace has Khaga AI off for this, or the member's role may not use it.

**Test cases for this feature (4):** [INB-AI-05](#inb-ai-05), [INB-AI-06](#inb-ai-06), [INB-PNL-13](#inb-pnl-13), [INB-ACC-06](#inb-acc-06)

[Back to the feature list](#part-3)

<a id="f-tags-labels"></a>

#### F44. Tags and Labels

**Where on the screen:** Contact panel, the **Tags** and **Labels** sections under **Khaga AI**. Each has a **+** on the right.

**Who can use it:** Agents, admins and owners add and remove. Only owners and admins delete labels. Viewers see the chips only.

![Khaga AI, Tags and Labels opened](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-khaga.webp)

*Khaga AI, Tags and Labels opened.* Sections open when you click their title.

| Marker | Name | What it is |
| --- | --- | --- |
| 2 | **Tags** | Tags on this contact; + adds one. |
| 3 | **Labels** | Labels on this chat; + or Add adds one. |

**What it does**

- **Tags** belong to the contact. They follow the customer into every chat and are used by segments, broadcasts and routing rules. The count shows how many the contact has; chips show each tag (for example `WFH`). **+** (**Manage tags**) shows every workspace tag; click one to add it or take it off at once.
- **Labels** belong to this conversation only. They also appear as folders in the folder rail. **+** (**Add label**) shows every label; click one to put it on or take it off. Empty: `No labels yet · Add`.
- **Manage labels** (inside the label picker) creates a new label: a **Label name**, one of nine colours, then **Add label**. The new label is also put on this chat. Up to 20 labels per workspace.

**Use cases**

- **A customer tells you they are a wholesale buyer.** Open **Tags** → **+** and click the `Wholesale` tag. Routing rules and broadcasts can now use it.
- **A chat needs follow-up by the billing team.** Open **Labels** → **+** and click `Billing`. The chat now shows under that label in the folder rail.
- **The label you need does not exist.** Open **Labels** → **+** → **Manage labels**, type the name, pick a colour and click **Add label**.

**How to use it**

1. Open the chat and the contact panel.
2. Click **+** next to **Tags** or **Labels**.
3. Click a chip to add it; click it again to remove it.

**Good to know**

- Tags cannot be created here. With no tags in the workspace it says `Create tags in Settings → Fields & tags first.`
- Label errors: `A label with this name already exists.`, `Up to 20 labels per workspace.`, `Could not update labels. Try again.`
- Only owners and admins can delete a label. Deleting asks `Delete the label "…"? It is removed from every conversation.`
- Labels can also be set from **…** → **Label ›** in the thread header and from the bulk bar in select mode.

**Test cases for this feature (2):** [INB-PNL-07](#inb-pnl-07), [INB-PNL-08](#inb-pnl-08)

[Back to the feature list](#part-3)

<a id="f-details-notes"></a>

#### F45. Details and contact notes

**Where on the screen:** Contact panel, the **Details** section (pencil on the right) and the **Notes** section (**+** on the right) below it.

**Who can use it:** Agents, admins and owners edit and add notes. Viewers read only.

![Details and Notes opened](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-details.webp)

*Details and Notes opened.* Contact fields and the note box.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Details** | Saved fields. The pencil edits them; more fields open with the link. |
| 2 | **Notes** | Write a note about this contact and press the arrow to save it. |

**What it does**

- **Details** lists the saved fields of the contact: Phone, Email, Company, your workspace's own fields (for example `Phone Number`), and First seen. Only filled fields show at first; the link `11 more fields ›` shows the rest. Empty fields read `Not set`.
- The pencil (**Edit details**) opens a form: Name, Email, Company and each custom field. Click **Save** or **Cancel**. The phone number cannot be changed here.
- **Notes** are notes about the contact. Type in `Add a note...` and click the arrow (or press Ctrl+Enter) to save. They are kept on the contact and show in every chat with this customer and on the contact page. Newest first, with `You ·` and the time.
- Contact notes are not the same as internal notes in the chat (the yellow **Note** mode of the message box). Those belong to one conversation.

**Use cases**

- **A customer sends their email address.** Click the pencil next to **Details**, type the email, click **Save**.
- **Something every teammate should know about this customer.** Open **Notes** → **+**, type `Prefers calls after 6 pm`, click the arrow. Anyone who opens any chat with this customer sees it.
- **You need the delivery address.** Open **Details** and click `… more fields ›` to see every saved field.

**How to use it**

1. Open the chat and the contact panel.
2. To edit fields: click the pencil next to **Details**, change the values, click **Save**.
3. To add a note: click **+** next to **Notes**, type, click the arrow.

**Good to know**

- A wrong email is refused with `Invalid email address`. A failed save shows `Could not save changes.`; nothing is changed.
- Contact notes cannot be edited or deleted in the panel.
- Hover Phone or Email to copy them. The copy button is hidden for masked numbers.
- The **more fields** choice is not remembered.

**Test cases for this feature (2):** [INB-PNL-05](#inb-pnl-05), [INB-PNL-09](#inb-pnl-09)

[Back to the feature list](#part-3)

<a id="f-business"></a>

#### F46. Orders, Payments, Leads and Bookings

**Where on the screen:** Contact panel, below **Notes**: the **Orders**, **Payments**, **Leads** and **Bookings** sections, each with a count.

**Who can use it:** Everyone sees Leads. Orders and Payments are hidden from viewers.

![Business sections and Chat history](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-history.webp)

*Business sections and Chat history.* The lower part of the panel.

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Orders** | Orders for this contact. |
| 2 | **Payments** | Payment links and payments. |
| 3 | **Leads** | Leads linked to this contact. |
| 4 | **Bookings** | Bookings; + creates one. |

**What it does**

- **Orders** lists the newest orders of this customer: `Order …`, amount, a status pill and the date. Click one to open it in the Store. `See all …` opens the full list on the contact page.
- **Payments** lists payment links and payments with amount, status pill (green paid, amber pending, red failed, grey refunded) and date.
- **Leads** lists the customer's leads (deals) with value and a pill: `Won`, `Lost` or the stage name. Open leads also show their stage at the top under `LEAD STAGE`; agents can pick a new stage there (toast `Moved to …`).
- **Bookings** shows this customer's bookings; **+** creates one.

**Use cases**

- **"Where is my order?".** Open **Orders**, read the status pill, click the order for the full details.
- **"I paid but you say I didn't".** Open **Payments** and check whether the link shows paid, pending or failed.
- **A lead is ready to buy.** Open **Leads** and move it to the next stage from `LEAD STAGE`. The pipeline board shows the change too.

**How to use it**

1. Open the chat and the contact panel.
2. Scroll down and click **Orders**, **Payments**, **Leads** or **Bookings** to open it.
3. Click a row to open the record, or `See all …` for the full list.

**Good to know**

- Empty sections say `No orders yet`, `No payments yet`, `No leads yet`.
- Orders and Payments are not shown to viewers.
- An order, quote, lead or booking made from the message box (**+** → CREATE) shows here without a reload.

**Test cases for this feature (4):** [INB-RICH-09](#inb-rich-09), [INB-RICH-11](#inb-rich-11), [INB-PNL-11](#inb-pnl-11), [INB-ACC-01](#inb-acc-01)

[Back to the feature list](#part-3)

<a id="f-chat-history"></a>

#### F47. Chat history and Flow answers

**Where on the screen:** Contact panel, near the bottom: **Chat history** (with a count) and **Flow answers** under it.

![Business sections and Chat history](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-history.webp)

*Business sections and Chat history.* The lower part of the panel.

| Marker | Name | What it is |
| --- | --- | --- |
| 5 | **Chat history** | Who assigned, resolved and reopened this chat, and when. |
| 6 | **Flow answers** | Answers the customer gave in flows. |

**What it does**

- **Chat history** shows who handled this chat and when, newest first. Lines such as `Assigned to Nisha Thomas by Farhan Ali`, `Assigned to … automatically`, `… took this chat`, `… unassigned …`, `Resolved by …`, `Resolved automatically`, `Reopened by …`, `Reopened when the customer wrote`.
- The newest five show first. `Show all 34` shows every line; `Show less` folds it again.
- **Flow answers** shows answers the customer gave inside flows (for example a name or an order number typed into a flow), per flow run. These answers do not change the contact's details.

**Use cases**

- **A customer says nobody helped them.** Open **Chat history** to see who was assigned and when the chat was resolved.
- **A chat closed by itself.** `Resolved automatically` in **Chat history** means the auto-resolve rule in Settings → Inbox closed it.
- **A customer filled in a flow but the details look empty.** Open **Flow answers**. The answers are kept there, not in **Details**.

**How to use it**

1. Open the chat and the contact panel.
2. Scroll down and click **Chat history** or **Flow answers**.
3. Click `Show all …` to see older lines.

**Good to know**

- Empty: `No assignments yet.` and `No saved flow answers for this contact.`
- Teammates who left show as `a former member`.
- Read-only for everyone.

**Test cases for this feature (5):** [INB-RICH-08](#inb-rich-08), [INB-PNL-10](#inb-pnl-10), [INB-RULE-06](#inb-rule-06), [INB-RULE-08](#inb-rule-08), [INB-RULE-14](#inb-rule-14)

[Back to the feature list](#part-3)

### Rules behind the Inbox

<a id="f-inbox-settings"></a>

#### F48. Settings → Inbox: hours, away reply, reply time, routing, assignment

**Where on the screen:** App sidebar → **Settings** (near the bottom) → **Inbox**. The page title is `Inbox` — "Hours, away reply, reply time and who gets each chat." Jump pills at the top: **Hours** · **Away reply** · **Reply time** · **Routing** · **Assignment**.

**Who can use it:** Owners and admins. Other roles cannot change these settings.

![Settings → Inbox](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-settings-hours.webp)

*Settings → Inbox.* Working hours and away message (admins).

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Section tabs** | Jump to Hours, Away reply, Reply time, Routing or Assignment. |
| 2 | **Time zone** | The zone your working hours use. |
| 3 | **A day** | Turn the day on and set its hours. |

![Settings → Inbox: reply time, routing and assignment](https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-settings-reply-time.webp)

*Settings → Inbox: reply time, routing and assignment.* Reply target, routing rules, when automations resume after an agent replies, automatic assignment and the open-chat limit per agent (admins).

| Marker | Name | What it is |
| --- | --- | --- |
| 1 | **Reply target** | A separate workspace reply target, 1 to 1440 minutes. |
| 2 | **Add rule** | Adds a routing rule. |
| 3 | **Resume automations** | When automations start again after an agent replies. |
| 4 | **Automatic assignment** | For example Evenly across online agents. |
| 5 | **Most open conversations per agent** | A cap per agent; No limit means none. |

**What it does**

- **Working hours and away message**: the **Time zone**, then one row per weekday with an on/off switch and from–to times (**+ Add hours** adds another range, up to 4 a day). Leave every day closed to treat the inbox as always open. **Away message** is a text sent once per closed period to a customer who writes outside working hours, unless a bot or flow already answered. **Send the away message on Instagram** does the same on Instagram.
- **First reply target (minutes)** is how long a customer may wait for the first reply from a person. When it is missed the row shows a red `Overdue …` chip and the assignee, owners and admins get a `First reply overdue` notification. **Auto-resolve after (hours)** closes chats where your team spoke last and nothing happened since. Under `REPLY TIME`, **Reply target (minutes)** (1–1440, **Save target**) is a separate workspace target.
- `ROUTING RULES` assigns new chats automatically. **+ Add rule** creates a rule: conditions (message words, contact tags, number, channel, time) and who gets the chat (one member, round robin, or a team). The first enabled rule from the top that matches wins. Empty: `No rules yet. Conversations stay unassigned until someone picks them up.`
- `AUTOMATIONS AFTER AN AGENT REPLIES`: **Resume automations** sets how long flows and AI stay paused after a teammate replies (default `Only when someone resumes them`). `AUTOMATIC ASSIGNMENT`: `Off: leave new conversations unassigned` · `Evenly: spread new conversations across online agents` · `By rules: use your routing rules`. `MOST OPEN CONVERSATIONS PER AGENT`: a limit per teammate (`No limit` box, **Save**); an agent at the limit gets no new chats.

**Use cases**

- **Customers write at night and get no answer.** Set working hours and turn on **Away message**, so night writers hear when you open.
- **Chats wait too long for a first reply.** Set **First reply target (minutes)** to 10. Late chats show `Overdue …` and you get a notification.
- **Hindi-speaking customers should go to one teammate.** **+ Add rule** with words such as `namaste` and assign to that teammate.
- **One agent gets too many chats.** Set a number in **MOST OPEN CONVERSATIONS PER AGENT** for that agent and click **Save**.

**How to use it**

1. Click **Settings** in the app sidebar, then **Inbox**.
2. Click a jump pill (**Hours**, **Away reply**, **Reply time**, **Routing**, **Assignment**) to go to that part.
3. Change the value and click that card's **Save**.
4. Write down the old value first if you are only testing, and put it back afterwards.

**Good to know**

- Each card saves only its own fields; saving one never undoes another.
- The time zone here is the workspace time zone for the whole app.
- The away message is not sent when automation is paused in that chat or the 24-hour window is closed. It does not count as a reply for the first-reply target or auto-resolve.
- A customer who is waiting for a reply is never auto-resolved. A new customer message reopens a resolved chat (`Reopened when the customer wrote`).
- Settings change the whole workspace. Never test them on a live workspace without agreeing it with your admin.

**Test cases for this feature (14):** [INB-RULE-01](#inb-rule-01), [INB-RULE-02](#inb-rule-02), [INB-RULE-03](#inb-rule-03), [INB-RULE-04](#inb-rule-04), [INB-RULE-06](#inb-rule-06), [INB-RULE-07](#inb-rule-07), [INB-RULE-08](#inb-rule-08), [INB-RULE-09](#inb-rule-09), [INB-RULE-12](#inb-rule-12), [INB-RULE-13](#inb-rule-13), [INB-RULE-14](#inb-rule-14), [INB-RULE-11](#inb-rule-11), [INB-ACC-02](#inb-acc-02), [INB-ACC-03](#inb-acc-03)

[Back to the feature list](#part-3)

<a id="f-roles-access"></a>

#### F49. Roles, visibility and small screens

**Where on the screen:** No single button. It depends on who is signed in (Settings → Team members) and on the size of the screen.

**What it does**

- There are four roles. **Owner** and **Admin** can do everything, including Settings → Inbox, routing rules and deleting labels. **Agent** can do everything in the Inbox (reply, assign, resolve, notes, labels, consent, automation) but cannot change Inbox settings. **Viewer** can read chats and the contact panel but cannot reply or change anything; the message box reads `Read-only — viewers can browse but not reply`.
- Roles also change what you see outside the Inbox. For example, a teammate account without Analytics access does not see **Analytics** in the app sidebar.
- Visibility: an admin can set **What agents can see** to `Only their own, their team's and unassigned conversations`. Agents and viewers then do not see chats assigned to others. Owners and admins always see everything. An admin can also limit a member to some WhatsApp numbers or Instagram accounts.
- Phone masking: an admin can hide customer numbers from one agent or viewer. They see `+91 98•••••210`, cannot copy it and can search a number only by its last 1–4 digits. Replies still work.

**Use cases**

- **A new trainee should only watch.** Give them the **Viewer** role. They can read every chat they are allowed to see but cannot send.
- **Agents should not see each other's customers.** An admin sets **What agents can see** to the restricted option.
- **A temp worker must not see phone numbers.** An admin turns on phone masking for that member.
- **Working from a phone.** The Inbox shows one column at a time: the list, then the chat with a back arrow. Tap the contact's name to open the contact panel.

**How to use it**

1. To check your role, open the account menu (your photo at the top-right).
2. To change a teammate's role, masking or access, an owner or admin goes to **Settings** → **Team members**.
3. To use the Inbox on a phone, open the same address in the phone's browser.

**Good to know**

- A viewer opening a chat does not mark it read. An agent opening a chat marks it read for the whole team.
- Viewers do not see Orders, Payments or Khaga AI in the contact panel.
- Below about 1024 px wide: one column at a time, a back arrow (**Back to conversations**) in the thread header, and the contact panel slides over the chat.
- On touch screens Enter adds a new line in the message box; tap Send to send.
- Owners and admins are never masked.

**Test cases for this feature (12):** [INB-COMP-14](#inb-comp-14), [INB-AI-02](#inb-ai-02), [INB-PNL-12](#inb-pnl-12), [INB-RULE-10](#inb-rule-10), [INB-RULE-11](#inb-rule-11), [INB-ACC-01](#inb-acc-01), [INB-ACC-02](#inb-acc-02), [INB-ACC-03](#inb-acc-03), [INB-ACC-04](#inb-acc-04), [INB-ACC-05](#inb-acc-05), [INB-ACC-07](#inb-acc-07), [INB-ACC-06](#inb-acc-06)

[Back to the feature list](#part-3)

<a id="part-4"></a>

## Part 4. Test case index

How to run the tests:

- Use your own phone as the customer and only your own test chat. Never run a test in a real customer's conversation.
- **Sends a message = Yes** means the test sends a real WhatsApp or Instagram message from the live number.
- Record **Pass**, **Fail** or **Blocked** for each test id. On a fail, write what you saw and attach a screenshot.
- **Severity**: critical (the team cannot work without it), major, or minor. **Level**: basic or complex steps.

| Area | Tests |
| --- | --- |
| [Header bar, folders and filters](#area-views) | 19 |
| [Conversation rows, row menu and quick chats](#area-rows) | 9 |
| [Search conversations and Search in messages](#area-search) | 6 |
| [Select mode and bulk actions](#area-bulk) | 7 |
| [New message](#area-new-message) | 6 |
| [Thread header: contact, assignee, reply window, Resolve and More actions](#area-header) | 15 |
| [Khaga AI, flows and human takeover](#area-automation) | 13 |
| [Composer: writing and sending replies](#area-composer) | 19 |
| [Templates, interactive messages and the + menu](#area-rich) | 14 |
| [AI help for agents: Khaga suggestions, catch up, translate and lead score](#area-assist) | 7 |
| [Reminders, snooze and scheduled replies](#area-followup) | 12 |
| [Messages: bubbles, reactions, media and internal notes](#area-messages) | 12 |
| [Contact panel (right column)](#area-panel) | 13 |
| [Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications](#area-rules) | 13 |
| [Roles, phone masking and small screens](#area-access) | 7 |
| **Total** | **172** |

By severity: critical 44, high 53, medium 60, low 15.

| Test id | Title | Area | Severity | Level | Roles | Sends a message | Features checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [INB-VIEW-01](#inb-view-01) | Unread switch shows only unread chats | Header bar, folders and filters | critical | complex | Agent | Yes | F01, F04, F17 |
| [INB-VIEW-02](#inb-view-02) | Waiting view follows who wrote last | Header bar, folders and filters | critical | complex | Agent | Yes | F03 |
| [INB-VIEW-03](#inb-view-03) | Unassigned and Assigned to me follow the owner | Header bar, folders and filters | high | complex | Agent | No | F11, F19 |
| [INB-VIEW-04](#inb-view-04) | Open chats and Closed chats follow Resolve / Reopen | Header bar, folders and filters | medium | simple | Agent | No | F03, F23 |
| [INB-VIEW-05](#inb-view-05) | Expired filter combines with a Status view | Header bar, folders and filters | medium | simple | Any | No | F06, F03 |
| [INB-VIEW-06](#inb-view-06) | Expiring soon lists waiting chats with under 2 hours left | Header bar, folders and filters | critical | complex | Agent | Yes | F03, F17 |
| [INB-VIEW-07](#inb-view-07) | Active, Requesting and Intervened views | Header bar, folders and filters | critical | complex | Agent | Yes | F03, F06 |
| [INB-VIEW-08](#inb-view-08) | Channel menu filters by channel and keeps the view | Header bar, folders and filters | medium | simple | Any | No | F05 |
| [INB-VIEW-09](#inb-view-09) | Filter picker: Consent, Agent, Company and rail Tags | Header bar, folders and filters | high | complex | Any | No | F06, F12 |
| [INB-VIEW-10](#inb-view-10) | Agent filter: Handled by, any time | Header bar, folders and filters | medium | simple | Admin | No | F06 |
| [INB-VIEW-11](#inb-view-11) | Save, reopen and delete a saved view | Header bar, folders and filters | critical | complex | Any | No | F07 |
| [INB-VIEW-12](#inb-view-12) | Status view is kept in the link; other filters reset on reload | Header bar, folders and filters | medium | simple | Any | No | F03, F05, F15 |
| [INB-VIEW-13](#inb-view-13) | Favourites, Labels and Failed views | Header bar, folders and filters | critical | complex | Agent | No | F03, F12, F24 |
| [INB-VIEW-14](#inb-view-14) | Empty list and Clear filters | Header bar, folders and filters | low | simple | Any | No | F15, F06 |
| [INB-VIEW-15](#inb-view-15) | Folded or open rail is remembered after a reload | Header bar, folders and filters | low | simple | Any | No | F14, F11 |
| [INB-VIEW-16](#inb-view-16) | Team folder shows a teammate's chats | Header bar, folders and filters | medium | simple | Any | No | F13 |
| [INB-VIEW-17](#inb-view-17) | Add and delete a label from the rail | Header bar, folders and filters | high | complex | Admin | No | F12 |
| [INB-VIEW-18](#inb-view-18) | Notifications, theme and account menu | Header bar, folders and filters | low | simple | Any | No | F10 |
| [INB-VIEW-19](#inb-view-19) | Reminders folder lists your reminder | Header bar, folders and filters | medium | complex | Agent | No | F11, F25 |
| [INB-ROW-01](#inb-row-01) | New customer message updates the row live | Conversation rows, row menu and quick chats | critical | complex | Agent | Yes | F17 |
| [INB-ROW-02](#inb-row-02) | Row menu: mark unread, assign to me, resolve | Conversation rows, row menu and quick chats | medium | simple | Agent | No | F19, F18 |
| [INB-ROW-03](#inb-row-03) | Reply-time chip counts down and turns Overdue | Conversation rows, row menu and quick chats | critical | complex | Agent | Yes | F18, F10 |
| [INB-ROW-04](#inb-row-04) | Quick chats strip opens the right chat | Conversation rows, row menu and quick chats | medium | simple | Any | No | F08 |
| [INB-ROW-05](#inb-row-05) | Viewer cannot assign or resolve from the list | Conversation rows, row menu and quick chats | high | simple | Viewer | No | F19, F17 |
| [INB-ROW-06](#inb-row-06) | Scrolling loads older conversations | Conversation rows, row menu and quick chats | medium | simple | Any | No | F17 |
| [INB-ROW-07](#inb-row-07) | Pin to top puts the chat first in quick chats | Conversation rows, row menu and quick chats | medium | simple | Agent | No | F08, F19 |
| [INB-ROW-08](#inb-row-08) | Quick chats mode is saved and shows an empty message | Conversation rows, row menu and quick chats | low | simple | Any | No | F08 |
| [INB-ROW-09](#inb-row-09) | Opted-out mark follows the contact's consent | Conversation rows, row menu and quick chats | medium | simple | Agent | No | F18, F42 |
| [INB-SRCH-01](#inb-srch-01) | List search by name, number and last message | Search conversations and Search in messages | medium | simple | Any | No | F15 |
| [INB-SRCH-02](#inb-srch-02) | List search finds a word in an older message | Search conversations and Search in messages | critical | complex | Agent | Yes | F15, F17 |
| [INB-SRCH-03](#inb-srch-03) | Search in messages jumps to the message | Search conversations and Search in messages | high | complex | Any | No | F16 |
| [INB-SRCH-04](#inb-srch-04) | Search in messages filters: status, owner, date | Search conversations and Search in messages | medium | simple | Any | No | F16 |
| [INB-SRCH-05](#inb-srch-05) | Search by phone number | Search conversations and Search in messages | low | simple | Owner | No | F16 |
| [INB-SRCH-06](#inb-srch-06) | Masked member cannot search by full number | Search conversations and Search in messages | high | complex | Agent | No | F16, F15 |
| [INB-BULK-01](#inb-bulk-01) | Mark several chats read | Select mode and bulk actions | medium | simple | Agent | No | F02 |
| [INB-BULK-02](#inb-bulk-02) | Bulk assign and unassign | Select mode and bulk actions | medium | simple | Agent | No | F02, F11 |
| [INB-BULK-03](#inb-bulk-03) | Bulk resolve asks for confirmation | Select mode and bulk actions | medium | simple | Agent | No | F02 |
| [INB-BULK-04](#inb-bulk-04) | Bulk label | Select mode and bulk actions | low | simple | Agent | No | F02, F12 |
| [INB-BULK-05](#inb-bulk-05) | Select all matching the filter (on a narrow, safe filter) | Select mode and bulk actions | high | complex | Admin | No | F02 |
| [INB-BULK-06](#inb-bulk-06) | Viewer cannot use select mode or New message | Select mode and bulk actions | high | simple | Viewer | No | F02, F09 |
| [INB-BULK-07](#inb-bulk-07) | Shift-click ticks a range; a filter change clears the ticks | Select mode and bulk actions | low | simple | Agent | No | F02 |
| [INB-NEW-01](#inb-new-01) | Existing chat opens instead of a duplicate | New message | medium | simple | Agent | No | F09 |
| [INB-NEW-02](#inb-new-02) | First message to a new contact goes out as a template | New message | critical | complex | Agent | Yes | F09, F35 |
| [INB-NEW-03](#inb-new-03) | Contact without a phone number | New message | low | simple | Agent | No | F09 |
| [INB-NEW-04](#inb-new-04) | Instagram cannot be started by the business | New message | high | simple | Agent | No | F09 |
| [INB-NEW-05](#inb-new-05) | Start without choosing a contact | New message | medium | simple | Agent | No | F09 |
| [INB-NEW-06](#inb-new-06) | Search finds contacts by name, not by number | New message | low | simple | Agent | No | F09 |
| [INB-HEAD-01](#inb-head-01) | Reply-window chip counts down from the customer's last message | Thread header: contact, assignee, reply window, Resolve and More actions | critical | complex | Agent | Yes | F22 |
| [INB-HEAD-02](#inb-head-02) | Assign to a teammate and unassign | Thread header: contact, assignee, reply window, Resolve and More actions | high | complex | Agent | No | F21, F26 |
| [INB-HEAD-03](#inb-head-03) | Assigning yourself creates no notification | Thread header: contact, assignee, reply window, Resolve and More actions | medium | simple | Agent | No | F21 |
| [INB-HEAD-04](#inb-head-04) | Resolve and Reopen | Thread header: contact, assignee, reply window, Resolve and More actions | medium | simple | Agent | No | F23 |
| [INB-HEAD-05](#inb-head-05) | Customer message reopens a resolved chat | Thread header: contact, assignee, reply window, Resolve and More actions | critical | complex | Agent | Yes | F23 |
| [INB-HEAD-06](#inb-head-06) | Mark as unread from More actions | Thread header: contact, assignee, reply window, Resolve and More actions | medium | simple | Agent | No | F24 |
| [INB-HEAD-07](#inb-head-07) | Export chat downloads a CSV | Thread header: contact, assignee, reply window, Resolve and More actions | medium | simple | Agent | No | F24 |
| [INB-HEAD-08](#inb-head-08) | Block and unblock a contact (test contact only) | Thread header: contact, assignee, reply window, Resolve and More actions | critical | complex | Agent | Yes | F24 |
| [INB-HEAD-11](#inb-head-11) | Load older messages | Thread header: contact, assignee, reply window, Resolve and More actions | medium | simple | Any | No | F26 |
| [INB-HEAD-12](#inb-head-12) | Viewer sees the header but cannot change the chat | Thread header: contact, assignee, reply window, Resolve and More actions | high | simple | Viewer | No | F23, F24, F21 |
| [INB-HEAD-13](#inb-head-13) | Contact name and panel button show and hide the contact panel; the choice is remembered | Thread header: contact, assignee, reply window, Resolve and More actions | medium | simple | Any | No | F20 |
| [INB-HEAD-14](#inb-head-14) | Header on a small screen | Thread header: contact, assignee, reply window, Resolve and More actions | low | simple | Any | No | F20, F22 |
| [INB-HEAD-15](#inb-head-15) | Star a chat from More actions | Thread header: contact, assignee, reply window, Resolve and More actions | low | simple | Any | No | F24 |
| [INB-HEAD-16](#inb-head-16) | Add and remove a label from More actions | Thread header: contact, assignee, reply window, Resolve and More actions | medium | simple | Agent | No | F24, F12 |
| [INB-HEAD-17](#inb-head-17) | Hide system events is remembered after a reload | Thread header: contact, assignee, reply window, Resolve and More actions | low | simple | Any | No | F24, F26 |
| [INB-AUTO-01](#inb-auto-01) | Khaga AI answers a single text message | Khaga AI, flows and human takeover | critical | complex | Agent | Yes | F29, F26 |
| [INB-AUTO-02](#inb-auto-02) | A burst of messages gets one Khaga AI reply | Khaga AI, flows and human takeover | critical | complex | Agent | Yes | F29 |
| [INB-AUTO-03](#inb-auto-03) | Khaga AI formatting looks right on the phone | Khaga AI, flows and human takeover | high | simple | Agent | Yes | F29 |
| [INB-AUTO-04](#inb-auto-04) | Khaga AI stays silent on a photo | Khaga AI, flows and human takeover | high | simple | Agent | Yes | F29 |
| [INB-AUTO-05](#inb-auto-05) | Taking over from the Khaga AI chip stops Khaga and assigns the chat | Khaga AI, flows and human takeover | critical | complex | Agent | Yes | F29, F21 |
| [INB-AUTO-06](#inb-auto-06) | Hand back to Khaga gives the chat back | Khaga AI, flows and human takeover | critical | complex | Agent | Yes | F29, F21 |
| [INB-AUTO-07](#inb-auto-07) | A manual reply pauses automation and claims the chat | Khaga AI, flows and human takeover | critical | complex | Agent | Yes | F29, F21 |
| [INB-AUTO-08](#inb-auto-08) | Pause from More actions, then Resume | Khaga AI, flows and human takeover | high | simple | Agent | Yes | F29, F24 |
| [INB-AUTO-09](#inb-auto-09) | Handoff keyword passes the chat to the team | Khaga AI, flows and human takeover | critical | complex | Agent | Yes | F29, F18 |
| [INB-AUTO-10](#inb-auto-10) | Khaga AI stays quiet while a teammate is assigned | Khaga AI, flows and human takeover | medium | simple | Agent | No | F29, F21 |
| [INB-AUTO-11](#inb-auto-11) | Holding message when Khaga AI fails (staging or planned test only) | Khaga AI, flows and human takeover | critical | complex | Owner | Yes | F29 |
| [INB-AUTO-12](#inb-auto-12) | Viewer cannot take over | Khaga AI, flows and human takeover | high | simple | Viewer | No | F29 |
| [INB-AUTO-13](#inb-auto-13) | Resume later sets a timed pause | Khaga AI, flows and human takeover | medium | simple | Agent | No | F29, F42 |
| [INB-COMP-01](#inb-comp-01) | Send a text reply inside the window | Composer: writing and sending replies | critical | complex | Agent | Yes | F30 |
| [INB-COMP-02](#inb-comp-02) | Shift+Enter makes a new line | Composer: writing and sending replies | high | simple | Agent | Yes | F30 |
| [INB-COMP-03](#inb-comp-03) | Composer when the window is closed | Composer: writing and sending replies | high | simple | Agent | No | F30, F22, F31 |
| [INB-COMP-04](#inb-comp-04) | Internal note from the composer is never sent | Composer: writing and sending replies | medium | simple | Agent | No | F31, F28 |
| [INB-COMP-05](#inb-comp-05) | Send a photo with a caption | Composer: writing and sending replies | critical | complex | Agent | Yes | F33 |
| [INB-COMP-06](#inb-comp-06) | Oversized file is refused before upload | Composer: writing and sending replies | high | simple | Agent | No | F33 |
| [INB-COMP-07](#inb-comp-07) | Send a document | Composer: writing and sending replies | high | simple | Agent | Yes | F33 |
| [INB-COMP-08](#inb-comp-08) | Record and send a voice note | Composer: writing and sending replies | critical | complex | Agent | Yes | F33 |
| [INB-COMP-09](#inb-comp-09) | Send a location | Composer: writing and sending replies | high | simple | Agent | Yes | F33 |
| [INB-COMP-10](#inb-comp-10) | Slash quick reply | Composer: writing and sending replies | medium | simple | Agent | No | F39 |
| [INB-COMP-11](#inb-comp-11) | Reply to a specific message (quote) | Composer: writing and sending replies | high | simple | Agent | Yes | F27, F30 |
| [INB-COMP-12](#inb-comp-12) | Failed send is clearly marked | Composer: writing and sending replies | critical | complex | Agent | Yes | F30, F26 |
| [INB-COMP-13](#inb-comp-13) | Draft is cleared when switching conversations | Composer: writing and sending replies | medium | simple | Agent | No | F30 |
| [INB-COMP-14](#inb-comp-14) | Viewer cannot send | Composer: writing and sending replies | high | simple | Viewer | No | F30, F34, F49 |
| [INB-COMP-15](#inb-comp-15) | Instagram reply and byte counter | Composer: writing and sending replies | critical | complex | Agent | Yes | F30, F33 |
| [INB-COMP-16](#inb-comp-16) | Reply and Note share one box | Composer: writing and sending replies | high | simple | Agent | No | F31 |
| [INB-COMP-17](#inb-comp-17) | Emoji picker inserts at the cursor | Composer: writing and sending replies | low | simple | Agent | No | F32 |
| [INB-COMP-18](#inb-comp-18) | Send a file from the Media library | Composer: writing and sending replies | medium | simple | Agent | Yes | F33 |
| [INB-COMP-19](#inb-comp-19) | WhatsApp 4,096-character limit | Composer: writing and sending replies | medium | simple | Agent | No | F30 |
| [INB-RICH-01](#inb-rich-01) | Re-engage after 24 hours with a template | Templates, interactive messages and the + menu | critical | complex | Agent | Yes | F35, F22 |
| [INB-RICH-02](#inb-rich-02) | Template list shows only approved templates | Templates, interactive messages and the + menu | medium | simple | Agent | No | F35 |
| [INB-RICH-03](#inb-rich-03) | Authentication template with a one-time code | Templates, interactive messages and the + menu | high | simple | Agent | Yes | F35 |
| [INB-RICH-04](#inb-rich-04) | Reply buttons and the customer's tap | Templates, interactive messages and the + menu | critical | complex | Agent | Yes | F36 |
| [INB-RICH-05](#inb-rich-05) | Interactive limits are enforced | Templates, interactive messages and the + menu | high | simple | Agent | No | F36 |
| [INB-RICH-06](#inb-rich-06) | List message | Templates, interactive messages and the + menu | high | simple | Agent | Yes | F36 |
| [INB-RICH-07](#inb-rich-07) | Quick replies window and favourites | Templates, interactive messages and the + menu | medium | simple | Agent | No | F39 |
| [INB-RICH-08](#inb-rich-08) | Send a form | Templates, interactive messages and the + menu | critical | complex | Agent | Yes | F37, F47 |
| [INB-RICH-09](#inb-rich-09) | Payment link (test amount) | Templates, interactive messages and the + menu | critical | complex | Agent | Yes | F38, F46 |
| [INB-RICH-10](#inb-rich-10) | Storefront link | Templates, interactive messages and the + menu | high | simple | Agent | Yes | F34 |
| [INB-RICH-11](#inb-rich-11) | Order, Quote, Lead and Booking open pre-filled | Templates, interactive messages and the + menu | high | complex | Agent | No | F34, F46 |
| [INB-RICH-12](#inb-rich-12) | + menu when the window is closed | Templates, interactive messages and the + menu | medium | simple | Agent | No | F34, F22 |
| [INB-RICH-13](#inb-rich-13) | + menu groups on an open WhatsApp chat | Templates, interactive messages and the + menu | medium | simple | Agent | No | F34 |
| [INB-RICH-14](#inb-rich-14) | Instagram: + menu and Instagram templates | Templates, interactive messages and the + menu | medium | simple | Agent | No | F34, F35 |
| [INB-AI-01](#inb-ai-01) | Suggested replies: Use and Dismiss | AI help for agents: Khaga suggestions, catch up, translate and lead score | critical | complex | Agent | No | F40 |
| [INB-AI-02](#inb-ai-02) | AI off or not allowed shows a clear message | AI help for agents: Khaga suggestions, catch up, translate and lead score | high | simple | Agent | No | F40, F49 |
| [INB-AI-03](#inb-ai-03) | Translate the customer's messages | AI help for agents: Khaga suggestions, catch up, translate and lead score | high | simple | Agent | Yes | F40 |
| [INB-AI-04](#inb-ai-04) | Translate my reply | AI help for agents: Khaga suggestions, catch up, translate and lead score | medium | simple | Agent | No | F40 |
| [INB-AI-05](#inb-ai-05) | Staff summary: Catch me up and Ask Khaga to summarise | AI help for agents: Khaga suggestions, catch up, translate and lead score | medium | simple | Agent | No | F40, F43 |
| [INB-AI-06](#inb-ai-06) | Lead score appears after a customer message | AI help for agents: Khaga suggestions, catch up, translate and lead score | high | complex | Agent | Yes | F43 |
| [INB-AI-07](#inb-ai-07) | Khaga AI chip menu and Ctrl+J | AI help for agents: Khaga suggestions, catch up, translate and lead score | medium | simple | Agent | No | F40, F29 |
| [INB-FUP-01](#inb-fup-01) | Set a reminder and receive it | Reminders, snooze and scheduled replies | critical | complex | Agent | No | F25, F11 |
| [INB-FUP-02](#inb-fup-02) | Change and clear a reminder | Reminders, snooze and scheduled replies | medium | simple | Agent | No | F25 |
| [INB-FUP-03](#inb-fup-03) | Reminder time validation | Reminders, snooze and scheduled replies | medium | simple | Agent | No | F25 |
| [INB-FUP-04](#inb-fup-04) | Snooze hides the chat only for you | Reminders, snooze and scheduled replies | high | complex | Agent | No | F25, F11 |
| [INB-FUP-05](#inb-fup-05) | Wake now | Reminders, snooze and scheduled replies | medium | simple | Agent | No | F25 |
| [INB-FUP-06](#inb-fup-06) | Schedule a reply and see it sent | Reminders, snooze and scheduled replies | critical | complex | Agent | Yes | F34, F29 |
| [INB-FUP-07](#inb-fup-07) | Cancel a scheduled reply | Reminders, snooze and scheduled replies | medium | simple | Agent | No | F34 |
| [INB-FUP-08](#inb-fup-08) | Schedule send needs text, a future time and an open window | Reminders, snooze and scheduled replies | medium | simple | Agent | No | F34, F22 |
| [INB-FUP-09](#inb-fup-09) | Scheduled reply is skipped when the chat is resolved first | Reminders, snooze and scheduled replies | critical | complex | Agent | No | F34, F23 |
| [INB-FUP-10](#inb-fup-10) | Scheduled reply is skipped when the window closes first | Reminders, snooze and scheduled replies | critical | complex | Agent | No | F34, F22 |
| [INB-FUP-11](#inb-fup-11) | Viewer cannot set reminders or schedule | Reminders, snooze and scheduled replies | high | simple | Viewer | No | F25, F34 |
| [INB-FUP-12](#inb-fup-12) | Reminders are personal | Reminders, snooze and scheduled replies | medium | simple | Agent | No | F25 |
| [INB-MSG-01](#inb-msg-01) | React to a customer message and remove the reaction | Messages: bubbles, reactions, media and internal notes | high | simple | Agent | Yes | F27 |
| [INB-MSG-02](#inb-msg-02) | Customer reaction appears in the thread | Messages: bubbles, reactions, media and internal notes | high | simple | Agent | Yes | F27, F26 |
| [INB-MSG-03](#inb-msg-03) | Copy text | Messages: bubbles, reactions, media and internal notes | low | simple | Any | No | F27 |
| [INB-MSG-04](#inb-msg-04) | Incoming media types display correctly | Messages: bubbles, reactions, media and internal notes | critical | complex | Agent | Yes | F26 |
| [INB-MSG-05](#inb-msg-05) | Media viewer controls | Messages: bubbles, reactions, media and internal notes | high | simple | Any | No | F26 |
| [INB-MSG-06](#inb-msg-06) | Notes panel: add, mention, edit, delete | Messages: bubbles, reactions, media and internal notes | critical | complex | Agent | No | F28, F24 |
| [INB-MSG-07](#inb-msg-07) | Note length limit | Messages: bubbles, reactions, media and internal notes | medium | simple | Agent | No | F28 |
| [INB-MSG-08](#inb-msg-08) | Messages arrive live while the chat is open | Messages: bubbles, reactions, media and internal notes | high | simple | Agent | Yes | F26 |
| [INB-MSG-09](#inb-msg-09) | Reply to a message with a quote | Messages: bubbles, reactions, media and internal notes | medium | simple | Agent | Yes | F27 |
| [INB-MSG-10](#inb-msg-10) | Write a note from the composer | Messages: bubbles, reactions, media and internal notes | high | simple | Agent | No | F28, F31 |
| [INB-MSG-11](#inb-msg-11) | Replying in a teammate's chat shows the stepped-in line | Messages: bubbles, reactions, media and internal notes | medium | complex | Agent | Yes | F26, F21 |
| [INB-MSG-12](#inb-msg-12) | Viewer can read but not write notes, and opening a chat does not mark it read | Messages: bubbles, reactions, media and internal notes | high | simple | Viewer | No | F28, F26 |
| [INB-PNL-01](#inb-pnl-01) | Show, hide and refresh the panel; sections open on click | Contact panel (right column) | medium | simple | Any | No | F41 |
| [INB-PNL-02](#inb-pnl-02) | Copy number and View contact | Contact panel (right column) | low | simple | Agent | No | F41 |
| [INB-PNL-03](#inb-pnl-03) | Record opt-in and opt out | Contact panel (right column) | high | complex | Agent | No | F42 |
| [INB-PNL-04](#inb-pnl-04) | STOP and START from the phone change consent | Contact panel (right column) | critical | complex | Agent | Yes | F42 |
| [INB-PNL-05](#inb-pnl-05) | Edit details | Contact panel (right column) | medium | simple | Agent | No | F45 |
| [INB-PNL-06](#inb-pnl-06) | Timed pause with the Automation switch | Contact panel (right column) | critical | complex | Agent | Yes | F42 |
| [INB-PNL-07](#inb-pnl-07) | Labels: create, apply, delete | Contact panel (right column) | high | complex | Admin | No | F44 |
| [INB-PNL-08](#inb-pnl-08) | Tags follow the contact | Contact panel (right column) | medium | simple | Agent | No | F44 |
| [INB-PNL-09](#inb-pnl-09) | Contact note is separate from internal notes | Contact panel (right column) | medium | simple | Agent | No | F45 |
| [INB-PNL-10](#inb-pnl-10) | Chat history records handling; Flow answers shown | Contact panel (right column) | medium | simple | Agent | No | F47 |
| [INB-PNL-11](#inb-pnl-11) | Orders, payments, leads and bookings link out | Contact panel (right column) | medium | simple | Agent | No | F46 |
| [INB-PNL-12](#inb-pnl-12) | Masked member sees a masked number | Contact panel (right column) | critical | complex | Agent | Yes | F41, F49 |
| [INB-PNL-13](#inb-pnl-13) | Khaga AI lead score and summary | Contact panel (right column) | medium | simple | Agent | No | F43 |
| [INB-RULE-01](#inb-rule-01) | Away message is sent once outside working hours | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | critical | complex | Owner | Yes | F48 |
| [INB-RULE-02](#inb-rule-02) | No away message inside working hours | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | high | simple | Owner | Yes | F48 |
| [INB-RULE-03](#inb-rule-03) | No away message when Khaga AI answered | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | high | simple | Owner | Yes | F48, F42 |
| [INB-RULE-04](#inb-rule-04) | First reply overdue: chip, alert, and a reply clears it | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | critical | complex | Owner | Yes | F48, F18 |
| [INB-RULE-06](#inb-rule-06) | Auto-resolve after the idle period | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | critical | complex | Owner | Yes | F48, F47 |
| [INB-RULE-07](#inb-rule-07) | A waiting customer is never auto-resolved | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | high | simple | Owner | Yes | F48 |
| [INB-RULE-08](#inb-rule-08) | Routing rule assigns a new chat | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | critical | complex | Admin | Yes | F48, F47 |
| [INB-RULE-09](#inb-rule-09) | Notification for a new message in my chat | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | high | simple | Agent | Yes | F10, F48 |
| [INB-RULE-10](#inb-rule-10) | Unread is shared by the team | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | high | simple | Agent | Yes | F17, F49 |
| [INB-RULE-12](#inb-rule-12) | No reply-time chip while a bot handles the chat | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | high | complex | Owner | Yes | F48, F42, F18 |
| [INB-RULE-13](#inb-rule-13) | Settings → Inbox shows every section | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | medium | simple | Admin | No | F48 |
| [INB-RULE-14](#inb-rule-14) | Your reply pauses automation and claims the chat | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | high | complex | Agent | Yes | F42, F48, F47 |
| [INB-RULE-11](#inb-rule-11) | Needs review lists unconfirmed sends | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications | medium | simple | Owner | No | F48, F49 |
| [INB-ACC-01](#inb-acc-01) | Viewer is read-only across the Inbox | Roles, phone masking and small screens | high | complex | Viewer | No | F49, F42, F46 |
| [INB-ACC-02](#inb-acc-02) | Agent cannot change Inbox settings | Roles, phone masking and small screens | high | simple | Agent | No | F48, F49 |
| [INB-ACC-03](#inb-acc-03) | Restricted visibility hides other agents' chats | Roles, phone masking and small screens | critical | complex | Admin | No | F49, F48 |
| [INB-ACC-04](#inb-acc-04) | Phone layout: list, thread and back | Roles, phone masking and small screens | high | simple | Agent | No | F49, F41 |
| [INB-ACC-05](#inb-acc-05) | Phone layout: composer | Roles, phone masking and small screens | high | simple | Agent | Yes | F30, F49 |
| [INB-ACC-07](#inb-acc-07) | Contact panel slides over on a narrower window | Roles, phone masking and small screens | medium | simple | Any | No | F41, F49 |
| [INB-ACC-06](#inb-acc-06) | Feature permission switches Khaga AI help off for agents | Roles, phone masking and small screens | high | simple | Admin | No | F49, F40, F43 |

<a id="part-5"></a>

## Part 5. Test cases in full

<a id="area-views"></a>

### Header bar, folders and filters

The header bar and the folder rail decide which chats the list shows. Several layers combine: a **Status** view or a folder, the **Unread** switch, a channel, **+ Filter** filters, a label or tag, and the search box. When someone says “my chat is missing”, one of these layers is usually hiding it. **Reset** clears them all.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Select** | Header bar, first button | Turns on select mode for bulk actions. Agents and above. |
| **Status ▾** | Header bar, second button | Open chats, Closed chats, All; Needs attention (Waiting, Expiring soon, Failed); More views (Active, Favourites). |
| **Unread** | Header bar, third button | Switch: only chats with unread messages. |
| **All channels ▾** | Header bar, fourth button (with more than one channel) | All channels, WhatsApp or Instagram. Not kept after a reload. |
| **+ Filter** | Header bar, fifth button | Session, Lifecycle, Consent, Agent, Company and more. Each filter shows as a chip with ×. |
| **Reset** | Header bar, after + Filter, only while something narrows the list | Clears every view, filter, channel and search in one click. |
| **Saved views (bookmark)** | Header bar, after + Filter | Save current view… and your private saved views. |
| **Notifications, theme, account** | Far right of the header bar | Bell with unread count, light/dark switch, your account menu. |
| **Folders** | Top of the folder rail | All, Unassigned, Assigned to me, Reminders (and My team if you are in a team). |
| **Labels and Tags** | Folder rail sections | Filter by a chat label or contact tags. + adds one; the bin deletes one. |
| **Team** | Folder rail section | Chats assigned now to one teammate. |
| **Collapse folders / »** | Bottom of the folder rail | Folds or opens the rail. Remembered in this browser. |

</details>

<a id="inb-view-01"></a>

#### INB-VIEW-01: Unread switch shows only unread chats

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-01** | critical | complex | Agent | Yes |

**Learn these features first:** [F01 The Inbox screen and its six parts](#f-screen-layout), [F04 Unread](#f-unread-toggle), [F17 Reading a conversation row](#f-row-anatomy)

**Goal:** Check that the **Unread** switch shows a chat with a new customer message, and that the chat leaves the list once you open it.

**Words in this test**

- **Unread dot**: A small dot on a row: the chat has messages nobody has opened yet.
- **Header bar**: The bar across the top of the Inbox with **Select**, **Status ▾**, **Unread**, **All channels ▾**, **+ Filter** and more.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have a test phone that can message the business WhatsApp number. *How:* Ask your admin for the business WhatsApp number and save it on your own phone. Use only your own test phone and your own test chat, never a real customer's chat.
- Your test phone already has a chat in the Inbox. *How:* From your test phone, send `hi` to the business WhatsApp number once. Your chat appears at the top of the conversation list.

**Test data:** From your test phone to the business WhatsApp number: `unread test 1`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | On your test phone, open WhatsApp and send `unread test 1` to the business number. | Within a few seconds your test chat moves to the top of the list. *Tip:* Do not click the chat in the Inbox yet. Opening it marks it as read. |
| 3 | In the header bar, click **Unread** (the third button, with an envelope). | The button turns blue. Your test chat is listed with a small dot and a darker last-message line reading `unread test 1`. *Picture:* [Header bar: left side][inbox-header-filters], marker 3 |
| 4 | Look at the page address in the bar at the top of your browser. | The address ends with `?filter=unread`. |
| 5 | Click your test chat in the list. | The chat opens in the middle of the screen. |
| 6 | Click **Unread** twice (off, then on again) to refresh the list. | Your test chat is no longer listed. |
| 7 | Click **Unread** once more to switch it off. | The button is no longer blue and every chat is listed. |

**Expected result**

- With **Unread** on, the test chat is listed with an unread dot and the address ends with `?filter=unread`.
- After you opened the chat, it is no longer in the Unread list.
- Switching **Unread** off shows every chat again.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you have no test phone, mark **Blocked** and say so.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-02"></a>

#### INB-VIEW-02: Waiting view follows who wrote last

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-02** | critical | complex | Agent | Yes |

**Learn these features first:** [F03 Status (Open, Closed, All, Needs attention, More views)](#f-status-menu)

**Goal:** Check that **Status ▾ → Waiting** shows a chat while the customer waits for an answer, and drops it once you reply.

**Words in this test**

- **24-hour window**: After a customer writes, the business can send normal replies for 24 hours. After that, only an approved template can be sent until the customer writes again.
- **Waiting**: Not resolved, the customer wrote last, and nobody (person, flow or AI) has replied successfully since. A template or a failed message does not count as a reply.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have a test phone that can message the business WhatsApp number. *How:* Ask your admin for the business WhatsApp number and save it on your own phone. Use only your own test phone and your own test chat, never a real customer's chat.
- Your test chat is open (not resolved). *How:* If its row shows a `Resolved` chip, open it and click **Reopen** at the top-right of the chat.

**Test data:** Customer message `waiting test`. Your reply `Thanks, we are on it`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | On your test phone, open WhatsApp and send `waiting test` to the business number. | Your test chat moves to the top of the list. |
| 3 | In the header bar, click **Status ▾**. | A menu opens: `Open chats`, `Closed chats`, `All`, then `Needs attention` (`Waiting`, `Expiring soon`, `Failed`) and `More views` (`Active`, `Favourites`). *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 4 | Under `Needs attention`, click **Waiting**. | The menu closes and the button reads `Waiting`. Your test chat is listed. |
| 5 | Click your test chat. | The chat opens. Your message `waiting test` is the last bubble. |
| 6 | Click the message box at the bottom of the chat and type `Thanks, we are on it`. | The text appears in the box. *Picture:* [Composer][inbox-composer], marker 1 |
| 7 | Click the round **Send** button at the right of the message box (or press Enter). | Your reply appears on the right with one or two ticks under it. *Picture:* [Composer][inbox-composer], marker 9 |
| 8 | Click **Status ▾** → **Waiting** to turn it off, then **Status ▾** → **Waiting** again to reload the view. | Your test chat is no longer listed. |
| 9 | Click **Status ▾** → **All**. | The button reads `Status` again and every chat is listed. |

**Expected result**

- The chat is in Waiting after the customer message.
- After your reply shows one or two ticks, the chat is no longer in Waiting.
- The reply `Thanks, we are on it` arrives on your test phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If the reply shows a red failure mark instead of ticks, note the error text. If you have no test phone, mark **Blocked**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-03"></a>

#### INB-VIEW-03: Unassigned and Assigned to me follow the owner

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-03** | high | complex | Agent | No |

**Learn these features first:** [F11 Folders: All, Unassigned, Assigned to me, Reminders](#f-rail-folders), [F19 Row menu (right-click)](#f-row-menu)

**Goal:** Check that a chat moves from the **Unassigned** folder to **Assigned to me** when you take it, and back when you unassign it.

**Words in this test**

- **Folder rail**: The narrow column between the app sidebar and the conversation list, with **All**, **Unassigned**, **Assigned to me**, **Reminders**, Labels, Tags and Team.
- **Assign**: Make one teammate the owner of a chat. Unassigned means nobody owns it yet.
- **Right-click**: Press the right mouse button instead of the left one. On a Mac trackpad, click with two fingers.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- You have an open test chat that nobody owns. *How:* Use your own test chat. Open it; under the contact's name the owner is shown. If someone owns it, click that name and choose **Unassign** at the bottom of the menu.

**Test data:** Your own test chat.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the folder rail, click **Unassigned** (the second item). | The page address ends with `?filter=unassigned`. Your test chat is listed. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 2 |
| 3 | Right-click your test chat's row and click **Assign to me**. | A toast reads `Assigned to you`. *Picture:* [Row menu][inbox-row-menu] |
| 4 | Click **Unassigned** in the rail again (or wait a few seconds). | Your test chat is no longer listed. |
| 5 | In the folder rail, click **Assigned to me**. | Your test chat is listed, with an `Assigned` chip under the last message. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 3 |
| 6 | Click your test chat. Under the contact's name at the top, click your own name (the assignee) to open the menu. | A menu headed `ASSIGN` lists teammates, with a tick by your name and `Unassign` at the bottom. *Picture:* [Assign menu][inbox-thread-assign-menu], marker 1 |
| 7 | Click **Unassign**. | Your name is no longer shown as the owner. |
| 8 | In the folder rail, click **Unassigned**. | Your test chat is listed again. |

**Expected result**

- Before you take it, the chat is under Unassigned.
- After **Assign to me**, it is under Assigned to me with an `Assigned` chip, and not under Unassigned.
- After **Unassign**, it is back under Unassigned.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you do not see the folder rail, check the screen width in the preconditions.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-04"></a>

#### INB-VIEW-04: Open chats and Closed chats follow Resolve / Reopen

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-04** | medium | simple | Agent | No |

**Learn these features first:** [F03 Status (Open, Closed, All, Needs attention, More views)](#f-status-menu), [F23 Resolve and Reopen](#f-resolve)

**Goal:** Check that a chat moves to **Closed chats** when you resolve it, and back to **Open chats** when you reopen it.

**Words in this test**

- **Resolve**: Close a chat when the customer's question is done. Nothing is sent to the customer. **Reopen** undoes it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your test chat is open (not resolved). *How:* If its row shows a `Resolved` chip, open it and click **Reopen** at the top-right of the chat.

**Test data:** Your own test chat.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **Status ▾**. | A menu opens: `Open chats`, `Closed chats`, `All`, then `Needs attention` (`Waiting`, `Expiring soon`, `Failed`) and `More views` (`Active`, `Favourites`). *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 3 | Click **Open chats**. | The button reads `Open chats`. Your test chat is listed. |
| 4 | Click your test chat. At the top-right of the chat, click the ✓ button (**Resolve**). | The button now reads **Reopen**. *Picture:* [Thread header][inbox-thread-header], marker 4 |
| 5 | Click **Status ▾** → **Closed chats**. | Your test chat is listed with a grey `Resolved` chip. |
| 6 | Click **Status ▾** → **Open chats**. | Your test chat is not listed. |
| 7 | Click **Status ▾** → **Closed chats**, click your test chat, then click **Reopen** at the top-right. | The button reads **Resolve** again. |
| 8 | Click **Status ▾** → **Open chats**. | Your test chat is listed again. |

**Expected result**

- After Resolve, the chat is under Closed chats with a `Resolved` chip, and not under Open chats.
- After Reopen, the chat is back under Open chats.
- Nothing was sent to your test phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-05"></a>

#### INB-VIEW-05: Expired filter combines with a Status view

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-05** | medium | simple | Any | No |

**Learn these features first:** [F06 + Filter and filter chips](#f-filter-picker), [F03 Status (Open, Closed, All, Needs attention, More views)](#f-status-menu)

**Goal:** Check that **+ Filter → Session → Expired** shows only chats whose 24-hour window has closed, works together with a Status view, and is removed by its chip ×.

**Words in this test**

- **24-hour window**: After a customer writes, the business can send normal replies for 24 hours. After that, only an approved template can be sent until the customer writes again.
- **Filter chip**: A small box under the header bar naming one filter in use. Its × removes that filter.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- At least one resolved chat whose last customer message is older than 24 hours. *How:* Most workspaces have one. If not, mark **Blocked**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **Status ▾**. | A menu opens: `Open chats`, `Closed chats`, `All`, then `Needs attention` (`Waiting`, `Expiring soon`, `Failed`) and `More views` (`Active`, `Favourites`). *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 3 | Click **Closed chats**. | Only chats with a `Resolved` chip are listed. Some may have a coloured ring round the picture. |
| 4 | In the header bar, click **+ Filter**. | A picker opens with a `Search filters` box, kinds of filter on the left and values on the right. *Picture:* [+ Filter picker][inbox-filter-picker], marker 1 |
| 5 | Click **Session** on the left. Read the number next to **Expired** and write it down. | `All sessions` and `Expired` with a count are shown. |
| 6 | Click **Expired**. | The picker closes. A chip `Expired` appears under the header bar. The **+ Filter** button shows a count badge. |
| 7 | Look at the rows. | Every row has a `Resolved` chip and no coloured ring round the picture. *Picture:* [A conversation row][inbox-row-anatomy], marker 1 |
| 8 | Click the × on the `Expired` chip. | The chip disappears. Resolved chats with a ring (if any) are listed again. |
| 9 | Click **Status ▾** → **All**. | Every chat is listed again. |

**Expected result**

- With Closed chats and Expired, only resolved chats with a closed window are listed, none with a coloured ring.
- The `Expired` chip shows while the filter is on; its × removes only that filter.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-06"></a>

#### INB-VIEW-06: Expiring soon lists waiting chats with under 2 hours left

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-06** | critical | complex | Agent | Yes |

**Learn these features first:** [F03 Status (Open, Closed, All, Needs attention, More views)](#f-status-menu), [F17 Reading a conversation row](#f-row-anatomy)

**Goal:** Check that **Status ▾ → Expiring soon** lists waiting chats with less than 2 hours left in the 24-hour window, so they are answered in time.

**Words in this test**

- **24-hour window**: After a customer writes, the business can send normal replies for 24 hours. After that, only an approved template can be sent until the customer writes again.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have a test phone that can message the business WhatsApp number. *How:* Ask your admin for the business WhatsApp number and save it on your own phone. Use only your own test phone and your own test chat, never a real customer's chat.
- A test chat where your phone wrote between 22 and 23 hours ago, and nobody has replied since. *How:* Send `expiry test` from your test phone the day before, about 22 hours before you run this test. Do not reply to it.

**Test data:** Customer message sent 22 to 23 hours earlier. Your reply `ok`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **Status ▾**. | A menu opens: `Open chats`, `Closed chats`, `All`, then `Needs attention` (`Waiting`, `Expiring soon`, `Failed`) and `More views` (`Active`, `Favourites`). *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 3 | Under `Needs attention`, click **Expiring soon**. | The button reads `Expiring soon`. Your test chat is listed. |
| 4 | Look at the ring round the picture on your test chat's row. | The ring is amber (or red when under 30 minutes are left). *Picture:* [A conversation row][inbox-row-anatomy], marker 1 |
| 5 | Click your test chat. Look at the top-right of the chat. | A chip reads `Expires in` and a time under 2 hours. *Picture:* [Thread header][inbox-thread-header], marker 3 |
| 6 | Click the message box at the bottom of the chat and type `ok`. | The text appears in the box. *Picture:* [Composer][inbox-composer], marker 1 |
| 7 | Click the round **Send** button at the right of the message box (or press Enter). | Your reply appears on the right with one or two ticks under it. *Picture:* [Composer][inbox-composer], marker 9 |
| 8 | Click **Status ▾** → **Expiring soon** twice (off, then on again). | Your test chat is no longer listed. |
| 9 | Click **Status ▾** → **All**. | Every chat is listed again. |

**Expected result**

- The chat is listed under Expiring soon with an amber or red ring, and the chat header shows under 2 hours left.
- After your reply the chat leaves Expiring soon, because it is no longer waiting.
- `ok` arrives on your test phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not prepare a chat 22 to 23 hours old, mark **Blocked**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-07"></a>

#### INB-VIEW-07: Active, Requesting and Intervened views

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-07** | critical | complex | Agent | Yes |

**Learn these features first:** [F03 Status (Open, Closed, All, Needs attention, More views)](#f-status-menu), [F06 + Filter and filter chips](#f-filter-picker)

**Goal:** Check that **Status ▾ → Active** lists open windows with the soonest-closing first, and that **+ Filter → Lifecycle** shows Requesting chats and, once you take one, Assigned chats (the Status button then reads `Intervened`).

**Words in this test**

- **24-hour window**: After a customer writes, the business can send normal replies for 24 hours. After that, only an approved template can be sent until the customer writes again.
- **Requesting**: An open chat waiting for a person, with nobody assigned. It has no stage chip on its row.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have a test phone that can message the business WhatsApp number. *How:* Ask your admin for the business WhatsApp number and save it on your own phone. Use only your own test phone and your own test chat, never a real customer's chat.
- Your test chat has no owner, and no flow or AI is answering it. *How:* Open your test chat. If someone owns it, click their name under the contact's name and choose **Unassign**. If the Khaga AI chip says it is replying, ask your admin to switch off **Automation** for your test contact.

**Test data:** Customer message `lifecycle test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | On your test phone, send `lifecycle test` to the business number. | Your test chat moves to the top of the list. |
| 3 | In the header bar, click **Status ▾**. | A menu opens: `Open chats`, `Closed chats`, `All`, then `Needs attention` (`Waiting`, `Expiring soon`, `Failed`) and `More views` (`Active`, `Favourites`). *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 4 | Under `More views`, click **Active**. | The button reads `Active`. Only chats with a coloured ring are listed. The one with the least time left is on top. |
| 5 | Click **Status ▾** → **All**. | The button reads `Status`. |
| 6 | In the header bar, click **+ Filter**. | A picker opens with a `Search filters` box, kinds of filter on the left and values on the right. *Picture:* [+ Filter picker][inbox-filter-picker], marker 1 |
| 7 | Click **Lifecycle** on the left, then **Requesting**. | The **Status** button reads `Requesting`. Your test chat is listed, with no stage chip. |
| 8 | Right-click your test chat's row and click **Assign to me**. | A toast reads `Assigned to you`. Your chat leaves the list. |
| 9 | Click **+ Filter** → **Lifecycle** → **Assigned**. | The **Status** button reads `Intervened`. Your test chat is listed with an `Assigned` chip. |
| 10 | Click **Reset** in the header bar. | The **Status** button reads `Status` and every chat is listed. |
| 11 | Undo: click your test chat, click your name under the contact's name, and click **Unassign**. | The chat has no owner again. |

**Expected result**

- **Active** lists only chats with an open window, soonest-closing first.
- Lifecycle → Requesting lists the test chat while nobody owns it, and the Status button reads `Requesting`. (If the AI or a flow answered first, it shows a `Bot` chip instead.)
- Lifecycle → Assigned lists the chat after you take it, and the Status button reads `Intervened`.
- **Reset** clears both.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-08"></a>

#### INB-VIEW-08: Channel menu filters by channel and keeps the view

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-08** | medium | simple | Any | No |

**Learn these features first:** [F05 All channels (WhatsApp / Instagram)](#f-channel-menu)

**Goal:** Check that **All channels ▾** shows one channel's chats while keeping the Status view, that its counts add up, and that the choice resets after a reload.

**Words in this test**

- **Reload**: Load the page again: press F5, or click the round-arrow button next to the address bar.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- The workspace has both WhatsApp and Instagram chats. *How:* If **All channels ▾** is not in the header bar, only one channel is connected: mark **Blocked**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click **Status ▾** → **Closed chats**. | Only chats with a `Resolved` chip are listed. |
| 3 | In the header bar, click **All channels ▾**. | A menu lists `All channels`, `WhatsApp` and `Instagram`, each with a count. Write down all three counts. *Picture:* [Channel menu][inbox-channel-menu], marker 1 |
| 4 | Click **WhatsApp**. | The button reads `WhatsApp`. Only resolved chats with a green badge on the picture are listed. |
| 5 | Click the button again and choose **Instagram**. | Only resolved chats with a pink badge are listed. |
| 6 | Add the WhatsApp and Instagram counts you wrote down. | The sum equals the `All channels` count. |
| 7 | Reload the page. | The channel button reads `All channels` again. The Status button still reads `Closed chats`. |
| 8 | Click **Status ▾** → **All**. | Every chat is listed. |

**Expected result**

- Each channel shows only resolved chats of that channel.
- The WhatsApp and Instagram counts add up to the All channels count.
- After a reload the channel goes back to All channels, while the Status view stays.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-09"></a>

#### INB-VIEW-09: Filter picker: Consent, Agent, Company and rail Tags

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-09** | high | complex | Any | No |

**Learn these features first:** [F06 + Filter and filter chips](#f-filter-picker), [F12 Labels and Tags folders](#f-rail-labels-tags)

**Goal:** Check that a tag in the rail and **+ Filter** → Company, Agent and Consent narrow the list, and that **Search filters** finds a kind of filter.

**Words in this test**

- **Tag**: A coloured name put on a contact (the person), for example `VIP`.
- **Filter chip**: A small box under the header bar naming one filter in use. Its × removes that filter.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- A test contact with the tag `sop-test` and the company `SOP Test Co`, whose chat is assigned to you and who has opted in. *How:* Ask your admin to set this up on your own test contact.

**Test data:** Tag `sop-test`, company `SOP Test Co`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the folder rail, click the **Tags** heading to open it, then click `sop-test`. | Your test chat stays listed. Chats without that tag drop out. *Picture:* [Folder rail (folded)][inbox-folder-rail], marker 6 |
| 3 | In the header bar, click **+ Filter**. | A picker opens with a `Search filters` box, kinds of filter on the left and values on the right. *Picture:* [+ Filter picker][inbox-filter-picker], marker 1 |
| 4 | Click **Company** on the left and choose `SOP Test Co`. | A `SOP Test Co` chip appears under the header bar. Your test chat stays listed. |
| 5 | Click **+ Filter** → **Agent**, and under `Assigned to now` click your own name. | A chip `Assigned to {your name}` appears. Your test chat stays listed. |
| 6 | Click **+ Filter** → **Consent** → **Opted out**. | An `Opted out` chip appears. Your test chat is no longer listed. |
| 7 | Click **+ Filter** → **Consent** → **Opted in**. | Your test chat is back. No Instagram chats (pink badge) are listed. |
| 8 | Click **+ Filter** and type `comp` in the **Search filters** box. | The picker narrows to the Company options. |
| 9 | Press Esc, then click **Reset** in the header bar. | All chips are gone and the full list is back. |

**Expected result**

- The tag, Company and Agent filters keep the test chat and drop chats that do not match.
- With Consent → Opted out the test chat is gone; with Opted in it is back and no Instagram chats show.
- `comp` in Search filters narrows the picker to Company.
- **Reset** clears every filter.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If the tag or company is missing, mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-10"></a>

#### INB-VIEW-10: Agent filter: Handled by, any time

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-10** | medium | simple | Admin | No |

**Learn these features first:** [F06 + Filter and filter chips](#f-filter-picker)

**Goal:** Check that **Handled by, any time** finds chats a teammate worked on in the past, while **Assigned to now** does not.

**Words in this test**

- **Handled by**: The teammate was assigned at any time, resolved the chat, or sent a message in it.

**Before you start**

- You are signed in as an admin or owner. *How:* Ask your admin if you are not sure of your role.
- The workspace has at least two teammates, A and B. *How:* Ask your admin.
- A test chat that teammate A replied in earlier and that is now assigned to teammate B, or to nobody. *How:* Ask teammate A to send one reply in your test chat, then assign it to B.

**Test data:** Two teammates, A and B.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **+ Filter**. | A picker opens with a `Search filters` box, kinds of filter on the left and values on the right. *Picture:* [+ Filter picker][inbox-filter-picker], marker 1 |
| 3 | Click **Agent** on the left. | Two groups appear on the right: `Assigned to now` and `Handled by, any time`. |
| 4 | Under `Assigned to now`, click teammate A. | A chip `Assigned to {A}` appears. Your test chat is not listed. |
| 5 | Click **+ Filter** → **Agent**, and under `Handled by, any time` click teammate A. | The chip reads `Handled by {A}`. Your test chat is listed. |
| 6 | Click the × on the chip. | The chip disappears and the full list is back. |

**Expected result**

- With Assigned to now → A, the chat is not listed.
- With Handled by, any time → A, the chat is listed, because A sent a message in it.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-11"></a>

#### INB-VIEW-11: Save, reopen and delete a saved view

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-11** | critical | complex | Any | No |

**Learn these features first:** [F07 Saved views (bookmark)](#f-saved-views)

**Goal:** Check that you can save a view under a name, get it back in one click after a reload, delete it, and that other members never see it.

**Words in this test**

- **Toast**: A small message that pops up for a few seconds to confirm what happened.
- **Reload**: Load the page again: press F5, or click the round-arrow button next to the address bar.
- **Saved view**: Your own bookmark of the current filters under a name. Only you can see your saved views.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- At least one tag exists. *How:* Ask your admin to add a tag to any test contact if none exist.
- You can sign in as a second member. *How:* Ask your admin for a second test account, or ask a teammate to check for you.

**Test data:** View name `SOP unassigned tagged`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click the bookmark icon at the end of the left part of the header bar. | A menu shows `No saved views yet` (or your views) and **Save current view…** greyed out. *Picture:* [Saved views menu][inbox-views-menu], marker 1 |
| 3 | Press Esc. In the folder rail, click **Unassigned**. Then open **Tags** in the rail and click any tag. | The list shows only unassigned chats whose contact has that tag. |
| 4 | Click the bookmark icon, then **Save current view…**. | A `Saved views` window opens with a name box. |
| 5 | Type `SOP unassigned tagged` and click **Save**. | A toast reads `Saved view “SOP unassigned tagged”`. Click **Close**. |
| 6 | Reload the page. | The tag is no longer picked. The list still shows Unassigned. |
| 7 | Click the bookmark icon and click `SOP unassigned tagged`. | The tag is picked again. The bookmark icon turns blue with a tick. |
| 8 | Click the bookmark icon, then **Manage views…**. Click the bin icon next to `SOP unassigned tagged`. | The view disappears at once, with no question. |
| 9 | Click **Close**. Sign out (account menu, far right). Sign in as a different member, open the Inbox and click the bookmark icon. | `SOP unassigned tagged` is not in the list. |

**Expected result**

- After Save, the toast reads `Saved view “SOP unassigned tagged”`.
- After a reload the tag is gone; clicking the view brings back Unassigned and the tag.
- Deleting removes the view at once.
- The other member never sees the view.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If no tags exist or you have no second member, mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-12"></a>

#### INB-VIEW-12: Status view is kept in the link; other filters reset on reload

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-12** | medium | simple | Any | No |

**Learn these features first:** [F03 Status (Open, Closed, All, Needs attention, More views)](#f-status-menu), [F05 All channels (WhatsApp / Instagram)](#f-channel-menu), [F15 Search conversations](#f-list-search)

**Goal:** Check that the Status view is kept in the page link, while the channel and search reset, and that an old `pending` link opens Open chats.

**Words in this test**

- **Page address**: The web address in the bar at the top of your browser.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- The workspace has more than one channel, so **All channels ▾** is shown. *How:* If it is not shown, skip step 4 and note it.

**Test data:** Search text `test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click **Status ▾** → **Waiting**. | The button reads `Waiting`. |
| 3 | Click **All channels ▾** → **WhatsApp**. | Only WhatsApp chats are listed. |
| 4 | Click `Search conversations...` at the top of the list and type `test`. | The list narrows to chats matching `test`. *Picture:* [Search box][inbox-list-search], marker 1 |
| 5 | Click the page address, copy it (Ctrl+C, or Cmd+C on a Mac), open a new browser tab (Ctrl+T), paste it (Ctrl+V) and press Enter. | The address ends with `?filter=waiting`. The Inbox opens with the Status button reading `Waiting`. |
| 6 | Look at the channel button and the search box in the new tab. | The channel button reads `All channels` and the search box is empty. |
| 7 | In the address bar, open [https://app.bodhinoxconnect.in/inbox?filter=pending](https://app.bodhinoxconnect.in/inbox?filter=pending). | The Status button reads `Open chats`. |

**Expected result**

- The new tab opens on Waiting, with All channels and an empty search box.
- The `pending` link opens Open chats (Pending is no longer a separate status).

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-13"></a>

#### INB-VIEW-13: Favourites, Labels and Failed views

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-13** | critical | complex | Agent | No |

**Learn these features first:** [F03 Status (Open, Closed, All, Needs attention, More views)](#f-status-menu), [F12 Labels and Tags folders](#f-rail-labels-tags), [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions)

**Goal:** Check that favourites are personal, labels are shared, and **Failed** lists only chats whose last send failed.

**Words in this test**

- **Label**: A coloured name put on a chat, shared by the whole workspace, for example `Refund`.
- **Favourite**: A chat you starred. Each member has their own favourites.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- A label named `sop-label` exists. *How:* Ask your admin to create it, or see INB-VIEW-17.
- You can sign in as a second member. *How:* Ask your admin for a second test account, or ask a teammate to check for you.

**Test data:** Label `sop-label`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click your test chat. At the top-right of the chat, click **…** (More actions). | A menu opens with `Star`, `Unread`, `Remind`, `Pause` and `Label ›`. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 3 | Click **Star**. | A star appears after the contact's name on the row. |
| 4 | Click **…** again, point at **Label ›** and click `sop-label`. | The row shows a `sop-label` chip. |
| 5 | Click **Status ▾** → **Favourites**. | Your test chat is listed with a star. |
| 6 | In the folder rail, open **Labels** and click `sop-label`. | Your test chat is listed with the `sop-label` chip. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 6 |
| 7 | Sign out. Sign in as a different member and open the Inbox. | The Inbox opens. |
| 8 | Click **Status ▾** → **Favourites**. | Your test chat is not listed. |
| 9 | In the folder rail, click `sop-label`. | Your test chat is listed. |
| 10 | Click **Status ▾** → **Failed**. | Only chats whose latest outgoing message shows a red failure mark are listed. If nothing failed in the last 30 days, the list is empty. |
| 11 | Undo: sign in as yourself again, open your test chat, and in **…** click **Star** and **Label ›** → `sop-label` to remove both. | The star and the label chip are gone. |

**Expected result**

- The test chat is in Favourites (with a star) and under the label in the rail.
- The other member sees the chat under the label but not under Favourites.
- Failed lists only chats whose latest outgoing message failed; empty if none failed in 30 days.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-14"></a>

#### INB-VIEW-14: Empty list and Clear filters

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-14** | low | simple | Any | No |

**Learn these features first:** [F15 Search conversations](#f-list-search), [F06 + Filter and filter chips](#f-filter-picker)

**Goal:** Check that a search with no match shows a clear empty message, and that **Clear filters** brings the full list back.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.

**Test data:** Search text `zzzz-no-such-chat`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click **Status ▾** → **Open chats**. | The button reads `Open chats`. |
| 3 | Click `Search conversations...` and type `zzzz-no-such-chat`. | After a short pause the list shows `No conversations found` and a **Clear filters** button. *Picture:* [Search box][inbox-list-search], marker 1 |
| 4 | Click **Clear filters**. | The search box is empty, the Status button reads `Status` and the full list is back. |

**Expected result**

- The list shows `No conversations found` with **Clear filters**.
- **Clear filters** empties the search, resets the Status view and brings the full list back.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-15"></a>

#### INB-VIEW-15: Folded or open rail is remembered after a reload

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-15** | low | simple | Any | No |

**Learn these features first:** [F14 Fold or open the rail](#f-rail-fold), [F11 Folders: All, Unassigned, Assigned to me, Reminders](#f-rail-folders)

**Goal:** Check that folding the folder rail keeps the icons working, and that the choice survives a reload.

**Words in this test**

- **Folder rail**: The narrow column between the app sidebar and the conversation list, with **All**, **Unassigned**, **Assigned to me**, **Reminders**, Labels, Tags and Team.
- **Reload**: Load the page again: press F5, or click the round-arrow button next to the address bar.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | If the rail shows names, click **Collapse folders** at its bottom. If it shows only icons, skip to the next step. | The rail becomes a thin column of icons. *Picture:* [Fold or open the rail][inbox-folder-rail-toggle], marker 1 |
| 3 | Point at the second icon from the top. | A tooltip reads `Unassigned` (with a count if there are any). *Picture:* [Folder rail (folded)][inbox-folder-rail], marker 2 |
| 4 | Click it. | The list shows unassigned chats. |
| 5 | Reload the page. | The rail is still folded. |
| 6 | Click `»` at the bottom of the rail. | The rail opens with names, counts and the Labels, Tags and Team sections. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded] |
| 7 | Reload the page. | The rail is still open. |
| 8 | Click **All** at the top of the rail. | Every chat is listed. |

**Expected result**

- Folded icons work and show their name on hover.
- Folded and open both survive a reload.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. Note your screen width; the default differs between 1366 and 1535 pixels.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-16"></a>

#### INB-VIEW-16: Team folder shows a teammate's chats

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-16** | medium | simple | Any | No |

**Learn these features first:** [F13 Team folder (chats per teammate)](#f-rail-team)

**Goal:** Check that clicking a teammate under **Team** shows the chats assigned to them now, and that clicking again clears it.

**Words in this test**

- **Folder rail**: The narrow column between the app sidebar and the conversation list, with **All**, **Unassigned**, **Assigned to me**, **Reminders**, Labels, Tags and Team.
- **Filter chip**: A small box under the header bar naming one filter in use. Its × removes that filter.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- Your test chat is assigned to you, and the workspace has more than one member. *How:* Right-click your test chat's row and click **Assign to me**.

**Test data:** Your own name.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the folder rail, click the **Team** heading. | The section opens and lists every member of the workspace. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 8 |
| 3 | Click your own name. | A chip `Assigned to {your name}` appears under the header bar. Your test chat is listed, with an `Assigned` chip. |
| 4 | Click a teammate's name instead. | The chip changes to their name. Your test chat is not listed. |
| 5 | Click the same teammate's name again. | The chip disappears and the full list is back. |

**Expected result**

- Your name lists your test chat; a teammate's name does not.
- Clicking the selected name again clears the filter.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-17"></a>

#### INB-VIEW-17: Add and delete a label from the rail

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-17** | high | complex | Admin | No |

**Learn these features first:** [F12 Labels and Tags folders](#f-rail-labels-tags)

**Goal:** Check that an admin can add a label from the rail, that a duplicate name is refused, and that deleting asks first and removes it from chats.

**Words in this test**

- **Label**: A coloured name put on a chat, shared by the whole workspace, for example `Refund`.

**Before you start**

- You are signed in as an admin or owner. *How:* Ask your admin if you are not sure of your role.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- There are fewer than 20 labels, and no label named `sop-rail-test`. *How:* Open **Labels** in the rail and count them.

**Test data:** Label name `sop-rail-test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the folder rail, point at the **Labels** heading and click its **+** (**Add label**). | A small window opens with a `Label name` box, colours (blue is picked) and **Cancel** / **Add label**. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 5 |
| 3 | Type `sop-rail-test`, pick any colour and click **Add label**. | The window closes. `sop-rail-test` is listed under Labels with its colour dot and a count of 0. |
| 4 | Click **+** again, type `SOP-RAIL-TEST` and click **Add label**. | The window stays open and says `A label with this name already exists.` |
| 5 | Click **Cancel**. | The window closes. |
| 6 | Point at `sop-rail-test` in the rail and click its bin icon. | A question asks: `Delete the label "sop-rail-test"? It is removed from every conversation.` |
| 7 | Click **Delete**. | `sop-rail-test` is gone from the rail. |

**Expected result**

- The new label shows in the rail with its colour.
- A name that differs only in capital letters is refused with `A label with this name already exists.`
- Deleting asks first, then removes the label.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you are an agent and see a **+**, note it: agents may be allowed to add labels.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-18"></a>

#### INB-VIEW-18: Notifications, theme and account menu

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-18** | low | simple | Any | No |

**Learn these features first:** [F10 Notifications, theme and account menu](#f-app-header)

**Goal:** Check that the bell, the theme switch and the account menu at the far right of the header bar work.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | At the far right of the header bar, click the bell. | Your notifications open. The number on the bell matches the unread ones. *Picture:* [Header bar: right side][inbox-header-right], marker 6 |
| 3 | Press Esc. Click the sun icon next to the bell. | The app switches to the dark theme. *Picture:* [Header bar: right side][inbox-header-right], marker 7 |
| 4 | Click the same icon again. | The app is light again. |
| 5 | Click your photo and name. | Your account menu opens, with a way to sign out. *Picture:* [Header bar: right side][inbox-header-right], marker 8 |
| 6 | Press Esc. | The menu closes. You are still signed in. |

**Expected result**

- The bell opens notifications; the theme icon switches dark and light; the account menu opens with sign out.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-view-19"></a>

#### INB-VIEW-19: Reminders folder lists your reminder

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-VIEW-19** | medium | complex | Agent | No |

**Learn these features first:** [F11 Folders: All, Unassigned, Assigned to me, Reminders](#f-rail-folders), [F25 Reminders and Snooze](#f-reminders)

**Goal:** Check that a reminder you set puts the chat in the **Reminders** folder with a `Due` line on the row, and that clearing it takes the chat out.

**Words in this test**

- **Folder rail**: The narrow column between the app sidebar and the conversation list, with **All**, **Unassigned**, **Assigned to me**, **Reminders**, Labels, Tags and Team.
- **Reminder**: A note to yourself to come back to a chat at a set time. Only you see it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- Your test chat is open (not resolved). *How:* If its row shows a `Resolved` chip, open it and click **Reopen** at the top-right of the chat.

**Test data:** Your own test chat.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click your test chat. Click **…** (More actions) at the top-right, then **Remind**. | The `Reminders` window opens with `In 1 hour`, `In 3 hours`, `Tomorrow morning` and `Next week`. *Picture:* [Reminders][inbox-reminders-dialog] |
| 3 | Click **Tomorrow morning**, then **Set reminder**. | The window closes. A bar above the messages reads `Follow up` and the date. |
| 4 | In the folder rail, click **Reminders**. | Your test chat is listed. Its row has a red bell line starting `Due`. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 4 |
| 5 | Open your test chat and click **Done** on the reminder bar. | A toast reads `Reminder cleared`. |
| 6 | Click **Reminders** in the rail again. | Your test chat is no longer listed. |
| 7 | Click **All** in the rail. | Every chat is listed. |

**Expected result**

- After Set reminder, the chat is under Reminders with a red `Due …` line.
- After Done, the toast reads `Reminder cleared` and the chat leaves Reminders.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-rows"></a>

### Conversation rows, row menu and quick chats

Each row is one chat: one customer on one channel. The ring, marks and chips on a row tell you who is waiting and how urgent it is. Right-click a row for quick actions. The quick chats strip in the header bar keeps up to 10 chats one click away; pinned chats come first.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Window ring** | Round the row's picture | Time left in the 24-hour window: green, amber under 2 h, red under 30 min, none when closed. |
| **Channel badge** | On the picture | Green WhatsApp or pink Instagram. |
| **Marks after the name** | Top line | Pin, star, crossed bell (opted out), red clock with minutes left in the last hour. |
| **Unread dot** | On the row | Messages nobody opened yet. |
| **Chips** | Under the last message | Labels, Bot / Assigned / Resolved, Reply in … / Overdue … |
| **Row menu** | Right-click a row, or Shift+F10 | Pin to top, Mark as unread / read, Assign to me, Resolve / Reopen. |
| **Quick chats strip** | Middle of the header bar | Up to 10 avatars; pinned first, then the chosen mode. |
| **Show in quick chats** | Round button left of the avatars | Expiring soon, Most recent, Unread, Assigned to me, Pinned only. |

</details>

<a id="inb-row-01"></a>

#### INB-ROW-01: New customer message updates the row live

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-01** | critical | complex | Agent | Yes |

**Learn these features first:** [F17 Reading a conversation row](#f-row-anatomy)

**Goal:** Check that a new customer message updates the chat's row at once, without reloading the page.

**Words in this test**

- **24-hour window**: After a customer writes, the business can send normal replies for 24 hours. After that, only an approved template can be sent until the customer writes again.
- **Unread dot**: A small dot on a row: the chat has messages nobody has opened yet.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have a test phone that can message the business WhatsApp number. *How:* Ask your admin for the business WhatsApp number and save it on your own phone. Use only your own test phone and your own test chat, never a real customer's chat.
- Your test phone already has a chat in the Inbox. *How:* From your test phone, send `hi` to the business WhatsApp number once. Your chat appears at the top of the conversation list.
- Your test chat is not open in the Inbox. *How:* Click any other chat, or reload the page.

**Test data:** Customer message `row test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | On your test phone, open WhatsApp and send `row test` to the business number. | Nothing to check on the phone. |
| 3 | Watch the conversation list. Do not reload the page. | Within a few seconds your test chat moves to the top. |
| 4 | Look at your test chat's row. | The last-message line reads `row test`, in darker text, with an unread dot. *Picture:* [A conversation row][inbox-row-anatomy], marker 3, 5 |
| 5 | Look at the picture on the row. | A full green ring is round it, and a green WhatsApp badge sits on it. *Picture:* [A conversation row][inbox-row-anatomy], marker 1, 2 |

**Expected result**

- Within a few seconds, without a reload, the test chat moves to the top, the preview reads `row test` and an unread dot shows.
- A full green ring shows a fresh 24-hour window.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If the row only changes after a reload, say how long you waited.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-row-02"></a>

#### INB-ROW-02: Row menu: mark unread, assign to me, resolve

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-02** | medium | simple | Agent | No |

**Learn these features first:** [F19 Row menu (right-click)](#f-row-menu), [F18 Row chips: Bot, Assigned, Resolved, Opted out, Overdue](#f-row-chips)

**Goal:** Check that the right-click row menu can mark a chat unread, assign it to you, resolve it and reopen it, with a toast each time.

**Words in this test**

- **Right-click**: Press the right mouse button instead of the left one. On a Mac trackpad, click with two fingers.
- **Toast**: A small message that pops up for a few seconds to confirm what happened.
- **Assign**: Make one teammate the owner of a chat. Unassigned means nobody owns it yet.
- **Resolve**: Close a chat when the customer's question is done. Nothing is sent to the customer. **Reopen** undoes it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have an open, read, unassigned test chat. *How:* Use your own test chat. Click it once so it is read. If someone owns it, click their name under the contact's name and choose **Unassign**. If it is resolved, click **Reopen** at the top-right.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click a different chat, so your test chat is not open. Then right-click your test chat's row. | A menu opens with **Pin to top**, **Mark as unread**, **Assign to me** and **Resolve**. *Picture:* [Row menu][inbox-row-menu] |
| 3 | Click **Mark as unread**. | A toast reads `Marked as unread`. An unread dot appears on the row. |
| 4 | Right-click the row again and click **Assign to me**. | A toast reads `Assigned to you`. An `Assigned` chip appears on the row. *Picture:* [Row chips][inbox-row-chips], marker 2 |
| 5 | Right-click the row again and click **Resolve**. | A toast reads `Conversation resolved`. The chip becomes `Resolved`. *Picture:* [Row chips][inbox-row-chips], marker 3 |
| 6 | Right-click the row again and click **Reopen**. | A toast reads `Conversation reopened`. |
| 7 | Right-click the row again and click **Mark as read**. | A toast reads `Marked as read`. The unread dot is gone. |

**Expected result**

- Toasts appear in order: `Marked as unread`, `Assigned to you`, `Conversation resolved`, `Conversation reopened`, `Marked as read`.
- The row changes each time: unread dot, `Assigned` chip, `Resolved` chip, then no unread dot.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If no menu opens on right-click, check that you are not signed in as a viewer.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-row-03"></a>

#### INB-ROW-03: Reply-time chip counts down and turns Overdue

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-03** | critical | complex | Agent | Yes |

**Learn these features first:** [F18 Row chips: Bot, Assigned, Resolved, Opted out, Overdue](#f-row-chips), [F10 Notifications, theme and account menu](#f-app-header)

**Goal:** Check that the reply-time chip counts down while nobody has answered, turns red when the target is missed, and disappears after the first reply.

**Words in this test**

- **First-reply target**: How many minutes the team has to answer a new customer. Your admin sets it in Settings → Inbox.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have a test phone that can message the business WhatsApp number. *How:* Ask your admin for the business WhatsApp number and save it on your own phone. Use only your own test phone and your own test chat, never a real customer's chat.
- A first-reply target is set (for example 10 minutes). *How:* Ask your admin what **First reply target (minutes)** says in Settings → Inbox.
- Your test chat is resolved, has no owner, and no flow or AI answers it. *How:* Resolve it with the ✓ button at the top-right. Ask your admin to switch off **Automation** for your test contact if Khaga AI replies.

**Test data:** Customer message `sla test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | On your test phone, send `sla test` to the business number. | Your test chat moves to the top of the list and is open again (no `Resolved` chip). |
| 3 | Look at the chips under your test chat's row straight away. | A grey chip reads `Reply in 10m` (or your target, or less). |
| 4 | Point at the chip. | A tooltip shows `First reply due` and a time. |
| 5 | Wait until the target time passes. Do not reply. | The chip turns red and reads `Overdue 1m` (or more), with a warning triangle. *Picture:* [Row chips][inbox-row-chips], marker 5 |
| 6 | Ask an owner or admin to click the bell at the far right of the header bar. | They have a `First reply overdue` notification. *Picture:* [Header bar: right side][inbox-header-right], marker 6 |
| 7 | Click your test chat. Type a short reply in the message box and click **Send**. | Your reply appears with one or two ticks. |
| 8 | Look at the row again. | The reply-time chip is gone. |

**Expected result**

- Right after the customer message, a grey `Reply in …` chip shows.
- After the target passes, the chip turns red `Overdue …`, and owners and admins get a `First reply overdue` notification.
- After your reply, the chip disappears.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If no target is set, mark **Blocked**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-row-04"></a>

#### INB-ROW-04: Quick chats strip opens the right chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-04** | medium | simple | Any | No |

**Learn these features first:** [F08 Quick chats strip and Pin to top](#f-quick-chats)

**Goal:** Check that an avatar in the quick chats strip shows the name and time left, and opens that chat on click.

**Words in this test**

- **24-hour window**: After a customer writes, the business can send normal replies for 24 hours. After that, only an approved template can be sent until the customer writes again.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- At least one chat has an open 24-hour window. *How:* Send `hi` from your test phone to the business number.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Find the row of round avatars in the middle of the header bar. | Each avatar has a coloured ring and a small channel badge. *Picture:* [Header bar: right side][inbox-header-right], marker 3 |
| 3 | Point at one avatar. | A tooltip shows the name and the time left, for example `3h left in the 24-hour window`. |
| 4 | Click that avatar. | That chat opens in the middle. The name at the top matches the tooltip. The avatar is highlighted. |
| 5 | If ‹ and › arrows show beside the avatars, click ›. | The next avatars show. ‹ brings the first ones back. *Picture:* [Header bar: right side][inbox-header-right], marker 2, 4 |

**Expected result**

- The tooltip shows the contact's name and the time left.
- Clicking an avatar opens that chat.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-row-05"></a>

#### INB-ROW-05: Viewer cannot assign or resolve from the list

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-05** | high | simple | Viewer | No |

**Learn these features first:** [F19 Row menu (right-click)](#f-row-menu), [F17 Reading a conversation row](#f-row-anatomy)

**Goal:** Check that a viewer cannot assign or resolve from the row menu, and that opening a chat as a viewer does not clear its unread dot.

**Words in this test**

- **Right-click**: Press the right mouse button instead of the left one. On a Mac trackpad, click with two fingers.
- **Unread dot**: A small dot on a row: the chat has messages nobody has opened yet.

**Before you start**

- You are signed in as a viewer. *How:* Ask your admin for a viewer test account.
- One chat has an unread dot. *How:* Ask a teammate to send a message from their test phone, or to mark your test chat unread.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Right-click any row in the list. | Either the browser's own menu opens, or a menu with no **Assign to me** and no **Resolve**. |
| 3 | Press Esc. Click the chat with the unread dot. | The chat opens in the middle. |
| 4 | Look at that chat's row in the list. | The unread dot is still there. |

**Expected result**

- The viewer has no **Assign to me** or **Resolve** in the row menu.
- The unread dot stays after the viewer opened the chat.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-row-06"></a>

#### INB-ROW-06: Scrolling loads older conversations

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-06** | medium | simple | Any | No |

**Learn these features first:** [F17 Reading a conversation row](#f-row-anatomy)

**Goal:** Check that scrolling to the bottom loads older chats, with no row shown twice.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- The workspace has more than 50 chats. *How:* Look at the count next to **All** in the folder rail.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click **All** in the folder rail (or **Reset** if it shows). | Every chat is listed. |
| 3 | Put the mouse over the conversation list and scroll to the bottom. | A small spinner shows briefly at the bottom and older chats are added below. |
| 4 | Look through the rows near where the new ones were added. | No chat appears twice. |

**Expected result**

- A spinner shows briefly and older chats are added below. No row appears twice.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-row-07"></a>

#### INB-ROW-07: Pin to top puts the chat first in quick chats

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-07** | medium | simple | Agent | No |

**Learn these features first:** [F08 Quick chats strip and Pin to top](#f-quick-chats), [F19 Row menu (right-click)](#f-row-menu)

**Goal:** Check that **Pin to top** puts the chat first in the quick chats strip (not at the top of the list), that it survives a reload, and that **Unpin** removes it.

**Words in this test**

- **Right-click**: Press the right mouse button instead of the left one. On a Mac trackpad, click with two fingers.
- **Reload**: Load the page again: press F5, or click the round-arrow button next to the address bar.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your test chat is not pinned and is not the newest chat. *How:* If you see a small pin after its name, right-click it and click **Unpin**.

**Test data:** Your own test chat.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Right-click your test chat's row and click **Pin to top**. | A small pin shows after the name on the row. The row stays where it was in the list. *Picture:* [Row menu][inbox-row-menu] |
| 3 | Look at the quick chats strip in the header bar. | Your test chat's avatar is the first one, with a small pin on it. *Picture:* [Header bar: right side][inbox-header-right], marker 3 |
| 4 | Reload the page. | Your test chat is still first in the strip, with the pin. |
| 5 | Right-click your test chat's row and click **Unpin**. | The pin goes from the row, and the avatar is no longer first (or leaves the strip). |

**Expected result**

- Pin to top puts the chat first in the strip and adds a pin mark, without moving the list row.
- The pin survives a reload.
- Unpin removes it.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-row-08"></a>

#### INB-ROW-08: Quick chats mode is saved and shows an empty message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-08** | low | simple | Any | No |

**Learn these features first:** [F08 Quick chats strip and Pin to top](#f-quick-chats)

**Goal:** Check that the **Show in quick chats** mode changes the strip, survives a reload, and shows a short message when nothing fits.

**Words in this test**

- **Reload**: Load the page again: press F5, or click the round-arrow button next to the address bar.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- You have no pinned chats. *How:* Right-click any row with a small pin and click **Unpin**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click the small round button just left of the avatars in the header bar. | A menu `Show in quick chats` lists `Expiring soon`, `Most recent`, `Unread`, `Assigned to me` and `Pinned only`, with the note `Pinned chats always come first. Up to 10.` *Picture:* [Show in quick chats][inbox-quick-chats-menu], marker 1 |
| 3 | Click **Pinned only**. | The strip shows `No pinned chats` instead of avatars. |
| 4 | Reload the page. | The strip still shows `No pinned chats`. |
| 5 | Open the menu again and click **Most recent**. | The strip shows avatars of the newest chats. |
| 6 | Open the menu again and click **Expiring soon** (the usual mode). | The strip shows chats waiting for a reply, or `No chats are about to expire`. |

**Expected result**

- Pinned only with no pins shows `No pinned chats`.
- The chosen mode survives a reload.
- Most recent shows the newest chats.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-row-09"></a>

#### INB-ROW-09: Opted-out mark follows the contact's consent

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ROW-09** | medium | simple | Agent | No |

**Learn these features first:** [F18 Row chips: Bot, Assigned, Resolved, Opted out, Overdue](#f-row-chips), [F42 Consent and the Automation switch](#f-consent-automation)

**Goal:** Check that the crossed-bell mark shows on the row when your test contact is opted out, and goes away when consent is set back.

**Words in this test**

- **Opted out**: The contact asked not to get marketing messages on WhatsApp. Templates and broadcasts are blocked; normal replies inside 24 hours still work.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your own WhatsApp test contact has `No opt-in` or `Opted in`. Write down which one. *How:* Open your test chat and look at **Consent** in the contact panel on the right.

**Test data:** Your own test contact only.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click your test chat. In the contact panel, click the consent chip (for example `No opt-in ▾`). | A menu offers **Opt out** (and **Record opt-in** if not opted in). *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 3 | Click **Opt out**. | A toast starting `Consent updated` shows, and the chip reads `Opted out`. |
| 4 | Look at your test chat's row in the list. | A crossed bell shows after the name. *Picture:* [Row chips][inbox-row-chips], marker 4 |
| 5 | Undo: if it was `Opted in` before, click the chip → **Record opt-in** → **Yes, they agreed**. If it was `No opt-in`, ask your admin to clear the opt-out. | The chip is back to what you wrote down. The crossed bell is gone from the row. |

**Expected result**

- After Opt out, the row shows the crossed-bell mark.
- After undoing, the mark is gone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. Never change consent on a real customer.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-search"></a>

### Search conversations and Search in messages

There are two searches. The `Search conversations...` box narrows the list. The button at its right end searches the text of every message and opens the results in the middle of the screen; click a result to jump to that message.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Search conversations...** | Top of the conversation list | Narrows the list by name, number, last message and (3+ characters) older messages. |
| **Search in messages** | Button at the right end of the search box | Searches message text everywhere you may see and opens results in the middle. |
| **Any status / Anyone / Any time / All accounts** | Pills above the message results | Narrow results by status, owner, date and Instagram account. Clear filters resets them. |
| **A result** | Results list | Opens the chat scrolled to the message, with a short highlight. |
| **Load more** | Bottom of the results | Gets the next 20 results. |

</details>

<a id="inb-srch-01"></a>

#### INB-SRCH-01: List search by name, number and last message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-SRCH-01** | medium | simple | Any | No |

**Learn these features first:** [F15 Search conversations](#f-list-search)

**Goal:** Check that the list search finds a chat by contact name, by phone digits and by a word in the last message.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- A test contact named `SOP Test` whose last message contains the word `pineapple`. *How:* Name your own test contact `SOP Test` and send `pineapple` from your test phone.

**Test data:** Name `SOP Test`; word `pineapple`; the last 4 digits of your test phone number.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click `Search conversations...` at the top of the list and type `SOP`. | After a short pause, your test chat is listed and chats that do not match are gone. *Picture:* [Search box][inbox-list-search], marker 1 |
| 3 | Clear the box (select the text and press Backspace). | The full list is back. |
| 4 | Type the last 4 digits of your test phone number. | Your test chat is listed. |
| 5 | Clear the box and type `pineapple`. | Your test chat is listed. |
| 6 | Clear the box. | The full list is back. |

**Expected result**

- Each search keeps the test chat and removes chats that do not match.
- Clearing the box brings the full list back.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-srch-02"></a>

#### INB-SRCH-02: List search finds a word in an older message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-SRCH-02** | critical | complex | Agent | Yes |

**Learn these features first:** [F15 Search conversations](#f-list-search), [F17 Reading a conversation row](#f-row-anatomy)

**Goal:** Check that the list search also finds a word in an older message, not only the last one, and shows it highlighted on the row.

**Words in this test**

- **24-hour window**: After a customer writes, the business can send normal replies for 24 hours. After that, only an approved template can be sent until the customer writes again.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have a test phone that can message the business WhatsApp number. *How:* Ask your admin for the business WhatsApp number and save it on your own phone. Use only your own test phone and your own test chat, never a real customer's chat.
- Your test phone already has a chat in the Inbox. *How:* From your test phone, send `hi` to the business WhatsApp number once. Your chat appears at the top of the conversation list.

**Test data:** Unique word `zebracrossing`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | On your test phone, send `my code word is zebracrossing` to the business number. | Your test chat moves to the top of the list. |
| 3 | On your test phone, send `ok thanks`. | In the Inbox, the row's last-message line now reads `ok thanks`. |
| 4 | Click `Search conversations...` and type `zebracrossing`. | Your test chat is listed. *Picture:* [Search box][inbox-list-search], marker 1 |
| 5 | Look at the last-message line of your test chat's row. | It shows the older message with `zebracrossing` highlighted, instead of `ok thanks`. *Picture:* [A conversation row][inbox-row-anatomy], marker 5 |

**Expected result**

- The test chat is listed and its preview shows the older message with `zebracrossing` highlighted.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-srch-03"></a>

#### INB-SRCH-03: Search in messages jumps to the message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-SRCH-03** | high | complex | Any | No |

**Learn these features first:** [F16 Search in messages](#f-search-messages)

**Goal:** Check that Search in messages finds one message anywhere and opens its chat scrolled to that message.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- Test INB-SRCH-02 is done, so the word `zebracrossing` is in a message. *How:* Run INB-SRCH-02 first.

**Test data:** `zebracrossing`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click `Search conversations...` and type `zebracrossing`. | Your test chat is listed. |
| 3 | Click the button at the right end of the search box (tooltip `Search in messages`). | Message results open in the middle of the screen, with `zebracrossing` already in the search box. *Picture:* [Search box][inbox-list-search], marker 2 |
| 4 | Look at the results. | One result shows your test contact, a date and time, and the text with `zebracrossing` highlighted. Pills `Any status`, `Anyone` and `Any time` are above it. *Picture:* [Message search results][inbox-search-messages], marker 1, 2 |
| 5 | Click the result. | The results close and your test chat opens. |
| 6 | Look at the messages. | The `zebracrossing` message is scrolled into view with a coloured ring round it for a moment. |

**Expected result**

- The search text is carried over from the list search.
- The result shows the contact, date and highlighted text.
- Clicking it opens the chat with the message in view and briefly ringed.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-srch-04"></a>

#### INB-SRCH-04: Search in messages filters: status, owner, date

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-SRCH-04** | medium | simple | Any | No |

**Learn these features first:** [F16 Search in messages](#f-search-messages)

**Goal:** Check that the status, owner and date pills narrow the results, and that **Clear filters** resets them.

**Before you start**

- You are signed in. Any role works. *How:* Ask your admin for a test account if you do not have one.
- Test INB-SRCH-02 is done, and the test chat is open (not resolved) and assigned to you. *How:* Right-click the row → **Assign to me**. If it is resolved, right-click → **Reopen**.

**Test data:** `zebracrossing`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click the button at the right end of `Search conversations...` and type `zebracrossing`. | The result is listed. *Picture:* [Message search results][inbox-search-messages], marker 1 |
| 3 | Click **Any status** and choose **Resolved**. | The pill is tinted and the results read `No messages match your search.` *Picture:* [Message search results][inbox-search-messages], marker 2 |
| 4 | Click the pill again and choose **Open**. | The result is back. |
| 5 | Click **Anyone** and choose **Assigned to me**. | The result is still listed. |
| 6 | Click **Any time** and choose **Today** (or **Last 7 days** if you sent the message earlier). | The result is still listed. |
| 7 | Click **Clear filters**. | All pills go back to `Any status`, `Anyone` and `Any time`. The result is listed. |

**Expected result**

- With Resolved: `No messages match your search.`
- With Open, Assigned to me and a matching date: the result is listed.
- Clear filters resets every pill.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-srch-05"></a>

#### INB-SRCH-05: Search by phone number

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-SRCH-05** | low | simple | Owner | No |

**Learn these features first:** [F16 Search in messages](#f-search-messages)

**Goal:** Check that an owner or admin can find a contact's chat by typing the full phone number in Search in messages.

**Before you start**

- You are signed in as an owner or admin (these roles never see masked numbers). *How:* Ask your admin.
- You know your test phone number, and it has messages in the Inbox. *How:* Send `hi` from your test phone.

**Test data:** Your test phone number, digits only.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click the button at the right end of `Search conversations...`. | Message results open with the hint `Search message text, or a phone number.` *Picture:* [Search box][inbox-list-search], marker 2 |
| 3 | Type your full test phone number, digits only (no spaces, no + sign). | A result from your test contact's chat is listed. |

**Expected result**

- A result from the test contact's chat is listed.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-srch-06"></a>

#### INB-SRCH-06: Masked member cannot search by full number

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-SRCH-06** | high | complex | Agent | No |

**Learn these features first:** [F16 Search in messages](#f-search-messages), [F15 Search conversations](#f-list-search)

**Goal:** Check that a member with masked phone numbers cannot find a contact by its full number, but can still search words and the last 4 digits.

**Words in this test**

- **Masked number**: A phone number shown with dots in the middle, for example `+91 98•••••210`. Admins can turn this on for agents and viewers.

**Before you start**

- You are signed in as an agent with **Mask phone numbers** switched on. *How:* Ask your admin to switch it on for your test account, and off again after the test.
- You know your test phone number, and it has messages in the Inbox. *How:* Send `zebracrossing` from your test phone if needed.

**Test data:** Your test phone number; the word `zebracrossing`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Click the button at the right end of `Search conversations...` and type your full test phone number. | No result appears because of the contact's number. |
| 3 | Clear the box and type `zebracrossing`. | A result appears. If the contact has no name, it shows as a masked number. |
| 4 | Press Esc. Click `Search conversations...` and type the last 4 digits of your test number. | Your test chat is found. *Picture:* [Search box][inbox-list-search], marker 1 |

**Expected result**

- The full number finds nothing through the contact's number.
- A word search works, and an unnamed contact shows as a masked number.
- The list search finds the chat by its last 4 digits.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. Ask your admin to switch masking off again afterwards.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-bulk"></a>

### Select mode and bulk actions

Bulk actions change many chats at once. Click **Select** in the header bar, tick chats, then use the bar at the bottom of the list. They are for agents and above; viewers do not see **Select**.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Select** | Header bar, first button | Turns on select mode. |
| **Select all / count / Done** | Select bar under the header | Tick every loaded row, see how many are ticked, leave select mode. |
| **Tick circle** | On each row's picture | Ticks one row. Shift-click ticks a range. |
| **Select all {count}** | Bulk bar, when every loaded row is ticked and more match | Targets every chat matching the filter, up to 5,000. |
| **Assign / Resolve / Label / Mark read** | Bulk bar at the bottom of the list | Act on every ticked chat. Resolve always asks first. |

</details>

<a id="inb-bulk-01"></a>

#### INB-BULK-01: Mark several chats read

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-BULK-01** | medium | simple | Agent | No |

**Learn these features first:** [F02 Select and bulk actions](#f-select-mode)

**Goal:** Check that **Mark read** in select mode clears the unread dot on several chats at once.

**Words in this test**

- **Unread dot**: A small dot on a row: the chat has messages nobody has opened yet.
- **Toast**: A small message that pops up for a few seconds to confirm what happened.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have two test chats (for example yours and a teammate's test phone). *How:* Use only test chats. Never tick real customers' chats.
- Both test chats are unread. *How:* Right-click each row → **Mark as unread**.

**Test data:** Two test chats.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **Select** (the first button). | A tick circle shows on every row. A bar under the header reads `Select all`, `Select conversations` and `Done`. A bar with **Assign**, **Resolve**, **Label** and **Mark read** shows at the bottom of the list. *Picture:* [Header bar: left side][inbox-header-filters], marker 1 |
| 3 | Click the circle on your first test chat, then on your second test chat. | Both circles turn solid blue with a tick. The bar reads `2 selected`. *Picture:* [Select mode][inbox-select-mode], marker 1, 2 |
| 4 | In the bottom bar, click **Mark read**. | A toast reads `2 conversations updated`. Both unread dots disappear. *Picture:* [Select mode][inbox-select-mode], marker 3 |
| 5 | Click **Done** in the select bar. | The bars and tick circles disappear. |

**Expected result**

- The bar reads `2 selected`.
- The toast reads `2 conversations updated` and both unread dots disappear.
- Done leaves select mode.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-bulk-02"></a>

#### INB-BULK-02: Bulk assign and unassign

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-BULK-02** | medium | simple | Agent | No |

**Learn these features first:** [F02 Select and bulk actions](#f-select-mode), [F11 Folders: All, Unassigned, Assigned to me, Reminders](#f-rail-folders)

**Goal:** Check that **Assign** in select mode assigns and unassigns several chats at once, and says so when nothing changes.

**Words in this test**

- **Assign**: Make one teammate the owner of a chat. Unassigned means nobody owns it yet.
- **Toast**: A small message that pops up for a few seconds to confirm what happened.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- You have two test chats (for example yours and a teammate's test phone). *How:* Use only test chats. Never tick real customers' chats.
- Both are open and nobody owns them. *How:* Check the **Unassigned** folder in the rail.

**Test data:** Two test chats.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **Select** (the first button). | A tick circle shows on every row. A bar under the header reads `Select all`, `Select conversations` and `Done`. A bar with **Assign**, **Resolve**, **Label** and **Mark read** shows at the bottom of the list. *Picture:* [Header bar: left side][inbox-header-filters], marker 1 |
| 3 | Click the circle on your first test chat, then on your second test chat. | Both circles turn solid blue with a tick. The bar reads `2 selected`. *Picture:* [Select mode][inbox-select-mode], marker 1, 2 |
| 4 | In the bottom bar, click **Assign**. | A menu lists your teammates and **Unassign** at the bottom. |
| 5 | Click your own name. | A toast reads `2 conversations updated`. Select mode ends. Both rows show an `Assigned` chip. *Picture:* [Row chips][inbox-row-chips], marker 2 |
| 6 | In the folder rail, click **Assigned to me**. | Both test chats are listed. |
| 7 | Click **Select**, tick both, click **Assign** and your own name again. | A toast reads `Nothing to change`. |
| 8 | With both still ticked, click **Assign** → **Unassign**. | A toast reads `2 conversations updated`. |
| 9 | In the folder rail, click **Unassigned**. | Both test chats are listed. |

**Expected result**

- After assigning, both rows show `Assigned` and are under Assigned to me.
- Repeating the same assignment gives `Nothing to change`.
- After Unassign, both are back under Unassigned.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-bulk-03"></a>

#### INB-BULK-03: Bulk resolve asks for confirmation

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-BULK-03** | medium | simple | Agent | No |

**Learn these features first:** [F02 Select and bulk actions](#f-select-mode)

**Goal:** Check that **Resolve** in select mode always asks first, changes nothing on Cancel, and resolves both chats on confirm.

**Words in this test**

- **Resolve**: Close a chat when the customer's question is done. Nothing is sent to the customer. **Reopen** undoes it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- You have two test chats (for example yours and a teammate's test phone). *How:* Use only test chats. Never tick real customers' chats.
- Both are open (not resolved). *How:* Right-click a resolved row → **Reopen**.

**Test data:** Two test chats.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **Select** (the first button). | A tick circle shows on every row. A bar under the header reads `Select all`, `Select conversations` and `Done`. A bar with **Assign**, **Resolve**, **Label** and **Mark read** shows at the bottom of the list. *Picture:* [Header bar: left side][inbox-header-filters], marker 1 |
| 3 | Click the circle on your first test chat, then on your second test chat. | Both circles turn solid blue with a tick. The bar reads `2 selected`. *Picture:* [Select mode][inbox-select-mode], marker 1, 2 |
| 4 | In the bottom bar, click **Resolve**. | A window asks `Resolve 2 conversations?` with the note `Resolved conversations move out of the Open view.` |
| 5 | Click **Cancel**. | The window closes. Both rows keep their chips. |
| 6 | Click **Resolve** in the bottom bar again, then **Resolve** in the window. | A toast reads `2 conversations updated`. Both rows show `Resolved`. *Picture:* [Row chips][inbox-row-chips], marker 3 |
| 7 | Undo: right-click each test chat's row and click **Reopen**. | A toast reads `Conversation reopened` each time. |

**Expected result**

- The window asks `Resolve 2 conversations?` with the note about the Open view.
- Cancel changes nothing.
- Confirming shows `2 conversations updated` and both rows read `Resolved`.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-bulk-04"></a>

#### INB-BULK-04: Bulk label

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-BULK-04** | low | simple | Agent | No |

**Learn these features first:** [F02 Select and bulk actions](#f-select-mode), [F12 Labels and Tags folders](#f-rail-labels-tags)

**Goal:** Check that **Label** in select mode adds one label to several chats at once.

**Words in this test**

- **Label**: A coloured name put on a chat, shared by the whole workspace, for example `Refund`.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your screen is at least 1280 pixels wide, so the folder rail shows. *How:* Look for a narrow column of icons between the app sidebar and the conversation list. If it is missing, make the browser window full screen, or zoom out with Ctrl and - (Cmd and - on a Mac).
- The label `sop-label` exists. *How:* Ask your admin to create it.
- You have two test chats (for example yours and a teammate's test phone). *How:* Use only test chats. Never tick real customers' chats.

**Test data:** Label `sop-label`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **Select** (the first button). | A tick circle shows on every row. A bar under the header reads `Select all`, `Select conversations` and `Done`. A bar with **Assign**, **Resolve**, **Label** and **Mark read** shows at the bottom of the list. *Picture:* [Header bar: left side][inbox-header-filters], marker 1 |
| 3 | Click the circle on your first test chat, then on your second test chat. | Both circles turn solid blue with a tick. The bar reads `2 selected`. *Picture:* [Select mode][inbox-select-mode], marker 1, 2 |
| 4 | In the bottom bar, click **Label**. | A list of labels with colour dots opens. |
| 5 | Click `sop-label`. | A toast reads `2 conversations updated`. Both rows show a `sop-label` chip. |
| 6 | In the folder rail, open **Labels** and click `sop-label`. | Both test chats are listed. |
| 7 | Undo: open each test chat, click **…** → **Label ›** → `sop-label`. | The label chip is gone from both rows. |

**Expected result**

- Both rows show the `sop-label` chip and are listed under that label in the rail.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-bulk-05"></a>

#### INB-BULK-05: Select all matching the filter (on a narrow, safe filter)

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-BULK-05** | high | complex | Admin | No |

**Learn these features first:** [F02 Select and bulk actions](#f-select-mode)

**Goal:** Check that **Select all {count}** targets every matching chat, including ones not loaded yet, and that a warning shows before anything changes.

**Before you start**

- You are signed in as an admin or owner. *How:* Ask your admin if you are not sure of your role.
- More than 50 chats match a harmless filter, for example a label used only for testing. *How:* Ask your admin. Never run this on a filter that holds real customers' chats.

**Test data:** A test-only filter.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Set up the test-only filter (for example click your test label in the folder rail). | More than 50 chats match. All of them are test chats. |
| 3 | In the header bar, click **Select** (the first button). | A tick circle shows on every row. A bar under the header reads `Select all`, `Select conversations` and `Done`. A bar with **Assign**, **Resolve**, **Label** and **Mark read** shows at the bottom of the list. *Picture:* [Header bar: left side][inbox-header-filters], marker 1 |
| 4 | Look at the bottom bar before ticking anything. | There is no `Select all {count}` button yet. |
| 5 | Click **Select all** in the select bar. | Every loaded row is ticked. A `Select all {count}` button appears in the bottom bar, for example `Select all 73`. *Picture:* [Select mode][inbox-select-mode], marker 1, 3 |
| 6 | Click **Select all {count}**. | The count in the select bar shows the full number. |
| 7 | In the bottom bar, click **Mark read**. | A window warns: `This changes every conversation that matches the filter, including ones not loaded yet.` |
| 8 | Click **Cancel**. Do not confirm. | The window closes. Nothing changed. |
| 9 | Click **Done**. | Select mode ends. |

**Expected result**

- `Select all {count}` appears only after every loaded row is ticked.
- The window warns that every matching chat changes, including ones not loaded yet.
- Cancel changes nothing.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-bulk-06"></a>

#### INB-BULK-06: Viewer cannot use select mode or New message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-BULK-06** | high | simple | Viewer | No |

**Learn these features first:** [F02 Select and bulk actions](#f-select-mode), [F09 New message](#f-new-message)

**Goal:** Check that a viewer has no **Select** and no **New message**, so they cannot change many chats or start chats.

**Before you start**

- You are signed in as a viewer. *How:* Ask your admin for a viewer test account.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | Look at the start of the header bar. | There is no **Select** button. The bar starts with **Status ▾**. *Picture:* [Header bar: left side][inbox-header-filters] |
| 3 | Look right of the quick chats strip. | There is no blue **New message** button. *Picture:* [Header bar: right side][inbox-header-right] |
| 4 | Click a row. | The chat opens. No tick circle shows. |

**Expected result**

- No Select, no tick circles and no New message for a viewer.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-bulk-07"></a>

#### INB-BULK-07: Shift-click ticks a range; a filter change clears the ticks

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-BULK-07** | low | simple | Agent | No |

**Learn these features first:** [F02 Select and bulk actions](#f-select-mode)

**Goal:** Check that Shift-click ticks every row between two rows, and that changing a filter clears the ticks while select mode stays on.

**Words in this test**

- **Shift-click**: Hold the Shift key while you click.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- At least 5 chats are listed. *How:* Click **All** in the folder rail.

**Test data:** None. Nothing is changed in this test.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click **Select** (the first button). | A tick circle shows on every row. A bar under the header reads `Select all`, `Select conversations` and `Done`. A bar with **Assign**, **Resolve**, **Label** and **Mark read** shows at the bottom of the list. *Picture:* [Header bar: left side][inbox-header-filters], marker 1 |
| 3 | Click the circle on the first row. | The bar reads `1 selected`. |
| 4 | Hold Shift and click the circle on the fifth row. | Rows 1 to 5 are ticked. The bar reads `5 selected`. *Picture:* [Select mode][inbox-select-mode], marker 1, 2 |
| 5 | Click **Unread** in the header bar. | The ticks are cleared. Tick circles still show; the bar reads `Select conversations`. |
| 6 | Click **Unread** again to switch it off, then click **Done**. | Select mode ends. |

**Expected result**

- Shift-click ticks the whole range.
- Changing a filter clears the ticks; select mode stays until Done.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-new-message"></a>

### New message

Starts or reopens a chat with a saved contact. On WhatsApp a brand-new chat must begin with an approved template, because the customer has not written in the last 24 hours. On Instagram only the customer can start a chat.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **New message** | Header bar, blue pencil button right of the quick chats strip | Opens the New message window. Agents and above. |
| **Search contacts by name** | Top of the window | Finds saved contacts by name only. |
| **WhatsApp / Instagram** | Under the search box, when both channels are connected | Which channel to use. |
| **Start conversation** | Bottom right of the window | Opens the existing chat, or the template window for a new WhatsApp chat. |
| **Cancel** | Bottom of the window | Closes without doing anything. |

</details>

<a id="inb-new-01"></a>

#### INB-NEW-01: Existing chat opens instead of a duplicate

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-NEW-01** | medium | simple | Agent | No |

**Learn these features first:** [F09 New message](#f-new-message)

**Goal:** Check that starting a WhatsApp message to a contact who already has a chat opens that chat instead of making a second one.

**Words in this test**

- **Toast**: A small message that pops up for a few seconds to confirm what happened.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your test contact `SOP Test` already has a WhatsApp chat. *How:* Name your own test contact `SOP Test`.

**Test data:** Contact `SOP Test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click the blue **New message** button (pencil). | The New message window opens with a `Search contacts by name` box, **Cancel** and **Start conversation**. *Picture:* [Header bar: right side][inbox-header-right], marker 5 |
| 3 | Type `SOP Test` in the search box. | Your test contact is listed. *Picture:* [New message][inbox-new-message] |
| 4 | Click your test contact. | A tick shows on it. The hint reads `Sends to {number}. A new WhatsApp chat starts with an approved template.` |
| 5 | Keep **WhatsApp** (if a channel choice shows) and click **Start conversation**. | A toast reads `Opened the existing conversation`. The existing chat opens. No template window opens. |
| 6 | Search `SOP Test` in `Search conversations...`. | There is still only one WhatsApp row for `SOP Test`. |

**Expected result**

- The toast reads `Opened the existing conversation`, the existing chat opens, and no second chat appears.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-new-02"></a>

#### INB-NEW-02: First message to a new contact goes out as a template

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-NEW-02** | critical | complex | Agent | Yes |

**Learn these features first:** [F09 New message](#f-new-message), [F35 Send template](#f-templates)

**Goal:** Check that the first WhatsApp message to a contact who never chatted goes out as an approved template and creates the chat.

**Words in this test**

- **24-hour window**: After a customer writes, the business can send normal replies for 24 hours. After that, only an approved template can be sent until the customer writes again.
- **Template**: A message approved by Meta in advance. It is the only kind of message that can start a WhatsApp chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- A second test phone, saved as a contact, that has never chatted with the business. *How:* Ask your admin to add a teammate's test phone to Contacts. Never use a real customer.
- At least one approved template with one placeholder. *How:* Ask your admin which template to use.

**Test data:** A template with one placeholder; value `Asha`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click the blue **New message** button (pencil). | The New message window opens with a `Search contacts by name` box, **Cancel** and **Start conversation**. *Picture:* [Header bar: right side][inbox-header-right], marker 5 |
| 3 | Type your second test contact's name and click the contact. | The hint reads `Sends to {number}. A new WhatsApp chat starts with an approved template.` *Picture:* [New message][inbox-new-message] |
| 4 | Click **Start conversation**. | The **Send template** window opens with a list of approved templates and a phone preview. *Picture:* [Send template][inbox-template-picker] |
| 5 | Click the template with one placeholder. | Boxes appear for each placeholder. |
| 6 | Type `Asha` in the placeholder box. Fill every box if there are more. | The preview shows `Asha`. |
| 7 | Click **Send template**. | A toast reads `Conversation with {name} started`. The new chat opens with the template message on the right. |
| 8 | Pick up your second test phone and open WhatsApp. | The template message has arrived. |
| 9 | Back in the Inbox, look at the top-right of the chat. | There is no green `Expires in` chip yet. The reply window opens only when the phone replies. *Picture:* [Thread header][inbox-thread-header], marker 3 |

**Expected result**

- The toast reads `Conversation with {name} started` and the new chat opens with the template message.
- The template arrives on the second test phone.
- No open reply window is shown until the phone replies.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If the toast reads `The template was not sent: …`, write down the reason.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-new-03"></a>

#### INB-NEW-03: Contact without a phone number

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-NEW-03** | low | simple | Agent | No |

**Learn these features first:** [F09 New message](#f-new-message)

**Goal:** Check that a contact with no phone number cannot get a WhatsApp message: the channel switches to Instagram, or an error explains why.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- A contact with no phone number, for example an Instagram-only contact. *How:* Ask your admin for a test contact like this.

**Test data:** Instagram-only test contact.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click the blue **New message** button (pencil). | The New message window opens with a `Search contacts by name` box, **Cancel** and **Start conversation**. *Picture:* [Header bar: right side][inbox-header-right], marker 5 |
| 3 | Type the contact's name and click the contact. | The channel switches to **Instagram** by itself. *Picture:* [New message][inbox-new-message] |
| 4 | If **WhatsApp** is offered, click it, then click **Start conversation**. | The error `{name} has no WhatsApp number.` shows. Nothing is sent. |
| 5 | Click **Cancel**. | The window closes. |

**Expected result**

- The channel switches to Instagram by itself; with WhatsApp chosen anyway, the error `{name} has no WhatsApp number.` shows. Nothing is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-new-04"></a>

#### INB-NEW-04: Instagram cannot be started by the business

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-NEW-04** | high | simple | Agent | No |

**Learn these features first:** [F09 New message](#f-new-message)

**Goal:** Check that the business cannot start an Instagram chat, because Instagram only lets the customer start one.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- A contact with no Instagram chat (any WhatsApp-only test contact). *How:* Use your own WhatsApp test contact.
- Instagram is connected, so **WhatsApp** / **Instagram** tabs show in the window. *How:* If they do not show, mark **Blocked**.

**Test data:** Your WhatsApp-only test contact.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click the blue **New message** button (pencil). | The New message window opens with a `Search contacts by name` box, **Cancel** and **Start conversation**. *Picture:* [Header bar: right side][inbox-header-right], marker 5 |
| 3 | Type the contact's name and click the contact. | The contact is ticked. *Picture:* [New message][inbox-new-message] |
| 4 | Click **Instagram**. | The hint reads `Opens your Instagram chat with them. Instagram chats start when the customer messages you.` |
| 5 | Click **Start conversation**. | The message `There is no Instagram chat with this contact yet. Instagram only lets the customer start one.` shows. Nothing is sent. |
| 6 | Click **Cancel**. | The window closes. |

**Expected result**

- The message reads `There is no Instagram chat with this contact yet. Instagram only lets the customer start one.`

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-new-05"></a>

#### INB-NEW-05: Start without choosing a contact

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-NEW-05** | medium | simple | Agent | No |

**Learn these features first:** [F09 New message](#f-new-message)

**Goal:** Check that New message will not start without a contact, and says so when a search finds nobody.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.

**Test data:** Search text `zzzz`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click the blue **New message** button (pencil). | The New message window opens with a `Search contacts by name` box, **Cancel** and **Start conversation**. *Picture:* [Header bar: right side][inbox-header-right], marker 5 |
| 3 | Look at **Start conversation** before choosing anyone. | It is greyed out. The hint reads `Pick who you want to message.` *Picture:* [New message][inbox-new-message] |
| 4 | Type `zzzz` in the search box. | The list shows `No contacts match.` |
| 5 | Click **Cancel**. | The window closes. Nothing was sent. |

**Expected result**

- Start conversation cannot be used without a contact.
- The search shows `No contacts match.`

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-new-06"></a>

#### INB-NEW-06: Search finds contacts by name, not by number

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-NEW-06** | low | simple | Agent | No |

**Learn these features first:** [F09 New message](#f-new-message)

**Goal:** Check that the contact search works by name and does not find a contact by phone number, so testers know to look up the name first.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If the message box in a chat says `Read-only`, you are a viewer. Ask your admin to make you an agent for testing.
- Your test contact `SOP Test` exists, and you know its phone number. *How:* See INB-NEW-01.

**Test data:** Name `SOP`; the last 4 digits of your test phone.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The header bar runs across the top and the conversation list is on the left. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 2, 5 |
| 2 | In the header bar, click the blue **New message** button (pencil). | The New message window opens with a `Search contacts by name` box, **Cancel** and **Start conversation**. *Picture:* [Header bar: right side][inbox-header-right], marker 5 |
| 3 | Type `SOP`. | `SOP Test` is listed, with its phone number under the name. *Picture:* [New message][inbox-new-message] |
| 4 | Clear the box and type the last 4 digits of your test phone. | `SOP Test` is not found (`No contacts match.`). |
| 5 | Press Esc. | The window closes, and opening it again shows an empty search box. |

**Expected result**

- Name search finds the contact; number search does not.
- Closing the window clears it.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-header"></a>

### Thread header: contact, assignee, reply window, Resolve and More actions

The header is the top row of an open chat. On the left: the avatar, the contact name (click it to show or hide the contact panel) and, under the name, who handles the chat. On the right: the reply-window chip, the ✓ Resolve button, the contact panel button and **…** (More actions). Reminders, Pause, labels, export and block are inside **…**.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Back to conversations (←)** | Far left of the header, only below 1024 px wide | Goes back to the conversation list. |
| **Avatar and contact name** | Left | Who the customer is. Click to show or hide the contact panel. |
| **Assignee (name ▾ or `Unassigned`)** | Under the contact name | Opens the **ASSIGN** menu: pick a teammate or **Unassign**. |
| **Reply-window chip** | Right, first item | `Expires in {time}` while you can reply freely; amber `Window closed` on WhatsApp when the 24 hours have passed. |
| **Resolve / Reopen (✓)** | Right, after the chip. Agents and above. | Closes the chat, or opens a resolved one again. Nothing is sent to the customer. |
| **Contact panel button** | Right, before **…**. Hidden on a narrow chat area. | Shows or hides the contact panel. |
| **… (More actions)** | Top-right corner | **Star**, **Unread**, **Remind**, **Pause**, **Label ›**; **VIEW**: **Hide system events**, **Show internal notes**; **CONTACT**: **View contact**, **Export chat**, **Block contact**. |
| **Blocked banner `Contact blocked.`** | Top of the chat, on a blocked contact | **Unblock** brings the message box back. |
| **Load older messages** | Top of the messages, when there is more history | Loads the previous 50 messages. |

</details>

<a id="inb-head-01"></a>

#### INB-HEAD-01: Reply-window chip counts down from the customer's last message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-01** | critical | complex | Agent | Yes |

**Learn these features first:** [F22 Reply window (24-hour rule)](#f-reply-window)

**Goal:** Check that the chip shows the time left to reply, restarts only when the customer writes, and that the message box locks when the window has closed.

**Words in this test**

- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent.
- **Chip**: A small rounded label with a short text, like `Assigned` or `Expires in 12h`.
- **Template**: A message written in advance and approved by Meta (the company behind WhatsApp). It is the only kind of message you can send after the 24-hour window has closed.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window has closed (the last message from your test phone is more than 24 hours old). *How:* Send `hi` from your test phone, then send nothing from that phone for more than 24 hours. Plan this a day ahead.

**Test data:** Message from your test phone: `window test`. Your reply: `hello`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat (the one with the closed window). | The chat opens on the right of the list. |
| 3 | Look at the chip at the top-right of the chat, before the ✓ button. | It reads `Window closed` (amber). *Tip:* Point at the chip: the tooltip explains that only an approved template can reach the customer now. *Picture:* [Thread header][inbox-thread-header], marker 3 |
| 4 | Look at the message box at the bottom. | The box is locked and reads `Window closed: send a template to reach them`. The round Send button is replaced by **Use template**. |
| 5 | On your test phone, send `window test` to the business number. | Within a few seconds `window test` appears in the chat. |
| 6 | Look at the chip again. | It is green and reads `Expires in 23h` or `Expires in 24h`. *Picture:* [Thread header][inbox-thread-header], marker 3 |
| 7 | Look at the message box again. | The box reads `Type a message, or / for quick replies` and the round Send button is back. *Picture:* [Composer][inbox-composer], marker 1, 9 |
| 8 | Click in the message box, type `hello` and press **Enter**. | `hello` appears on the right side of the chat. Your phone receives it. |
| 9 | Look at the chip one more time. | The time left is the same or a little less. It did not jump back up because of your own reply. |

**Expected result**

- Before the phone message: amber `Window closed` chip, the box reads `Window closed: send a template to reach them` and **Use template** replaces Send.
- After `window test` arrives: green `Expires in 23h` or `Expires in 24h`, and the box is unlocked.
- After your own `hello`: the time left does not go up. Only a customer message restarts the 24 hours.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone, or no chat older than 24 hours), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-02"></a>

#### INB-HEAD-02: Assign to a teammate and unassign

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-02** | high | complex | Agent | No |

**Learn these features first:** [F21 Assign and unassign](#f-assign), [F26 Messages, media and system events](#f-messages)

**Goal:** Check that you can give a chat to a teammate, that the teammate sees it in their own folder, and that Unassign puts it back.

**Words in this test**

- **Assign**: Make one teammate responsible for a chat.
- **System event line**: A thin grey line in the middle of the chat that records a change, such as `Assigned to … by …`.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- A second member (teammate B, an agent) can sign in at the same time. *How:* Ask your admin for a second test login, or ask a colleague. Use a different browser or a private window for teammate B so both of you stay signed in.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- Nobody is assigned to your test chat. *How:* Open the chat. If the line under the contact name shows a name, click it and choose **Unassign**.

**Test data:** Teammate B.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the contact name at the top, the messages in the middle and the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | Under the contact name at the top-left, click `Unassigned`. | The **ASSIGN** menu opens. It lists teammates with an avatar, a presence dot and a line such as `Away — idle`. Your own row ends with `(me)`. *Picture:* [Assign menu][inbox-thread-assign-menu], marker 1 |
| 4 | Click teammate B's name. | The line under the contact name now shows B's name. A grey line `Assigned to {B} by {you}` appears in the chat. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 5 | Look at the chat's row in the conversation list. | The row shows the **Assigned** chip. *Picture:* [Row chips][inbox-row-chips], marker 2 |
| 6 | In teammate B's browser, open the Inbox and click **Assigned to me** in the folder rail on the left. | Your test chat is in B's list. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 3 |
| 7 | Back in your own browser, click B's name under the contact name. | The menu opens. A tick marks B, and **Unassign** is at the bottom. *Picture:* [Assign menu][inbox-thread-assign-menu], marker 1 |
| 8 | Click **Unassign**. | The line under the contact name reads `Unassigned` again. A grey line `{you} unassigned {B}` appears. The **Assigned** chip leaves the row. |
| 9 | If the contact panel is closed, click the contact name at the top of the chat. In the panel, scroll down and click **Chat history**. | The latest lines are `{you} unassigned {B}` and `Assigned to {B} by {you}` (with real names). *Picture:* [Business sections and Chat history][inbox-contact-history], marker 5 |

**Expected result**

- After assigning: B's name shows under the contact name, the row shows **Assigned**, and the chat is in B's **Assigned to me** folder.
- After Unassign: `Unassigned` shows, the **Assigned** chip is gone.
- The chat and **Chat history** both record `Assigned to {B} by {you}` and `{you} unassigned {B}`.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no second login for teammate B), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-03"></a>

#### INB-HEAD-03: Assigning yourself creates no notification

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-03** | medium | simple | Agent | No |

**Learn these features first:** [F21 Assign and unassign](#f-assign)

**Goal:** Check that assigning a chat to yourself does not send you a notification, because you already know.

**Words in this test**

- **Assign**: Make one teammate responsible for a chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- Nobody is assigned to your test chat. *How:* Open the chat. If the line under the contact name shows a name, click it and choose **Unassign**.
- You know your current number of notifications. *How:* Look at the bell at the top-right of the screen and note the number on it (or that there is none).

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Under the contact name, click `Unassigned`. | The **ASSIGN** menu opens. Your own name has `(me)` after it. *Picture:* [Assign menu][inbox-thread-assign-menu], marker 1 |
| 4 | Click your own name. | Your name shows under the contact name. The chat is assigned to you. |
| 5 | Wait 30 seconds, then look at the bell (**Notifications**) at the top-right of the screen. | The number is the same as before. *Picture:* [Header bar: right side][inbox-header-right], marker 6 |
| 6 | Click the bell. | There is no new notification about this chat. |
| 7 | Undo: click your name under the contact name and choose **Unassign**. | It reads `Unassigned` again. |

**Expected result**

- The chat is assigned to you.
- No new notification appears for you.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-04"></a>

#### INB-HEAD-04: Resolve and Reopen

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-04** | medium | simple | Agent | No |

**Learn these features first:** [F23 Resolve and Reopen](#f-resolve)

**Goal:** Check that Resolve closes a chat and Reopen opens it again, that both are recorded, and that nothing is sent to the customer.

**Words in this test**

- **Resolve**: Close a chat when the customer's question is done. Nothing is sent to the customer.
- **System event line**: A thin grey line in the middle of the chat that records a change, such as `Assigned to … by …`.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat is open (not resolved). *How:* Open the chat. If the ✓ button at the top-right reads **Reopen**, click it.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right of the chat, click the ✓ button (**Resolve**). | The button changes to a circular arrow and reads **Reopen** (point at it to see the word on a narrow screen). A grey line `Resolved by {you}` appears in the chat. *Picture:* [Thread header][inbox-thread-header], marker 4 |
| 4 | Look at the chat's row in the conversation list. | The row shows the grey **Resolved** chip. *Picture:* [Row chips][inbox-row-chips], marker 3 |
| 5 | Click **Status ▾** in the header bar and choose `Closed chats`. | Your test chat is in the list. *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 6 | If the contact panel is closed, click the contact name at the top of the chat. In the panel, scroll down and click **Chat history**. | A new line `Resolved by {you}` (with your name). *Picture:* [Business sections and Chat history][inbox-contact-history], marker 5 |
| 7 | At the top-right of the chat, click **Reopen**. | The button reads **Resolve** again. A grey line `Reopened by {you}` appears and the **Resolved** chip leaves the row. |
| 8 | Click **Status ▾** and choose `Open chats`. | Your test chat is back in the list. |
| 9 | Check your test phone. | No new message arrived. |

**Expected result**

- After Resolve: the button reads **Reopen**, the row shows **Resolved**, the chat is in `Closed chats`, and the chat and Chat history show `Resolved by {you}`.
- After Reopen: the button reads **Resolve**, the chat is in `Open chats`, and `Reopened by {you}` is recorded.
- Nothing is sent to the customer.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-05"></a>

#### INB-HEAD-05: Customer message reopens a resolved chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-05** | critical | complex | Agent | Yes |

**Learn these features first:** [F23 Resolve and Reopen](#f-resolve)

**Goal:** Check that when a customer writes into a resolved chat, the chat opens again by itself so the team sees it.

**Words in this test**

- **Resolve**: Close a chat when the customer's question is done. Nothing is sent to the customer.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat is resolved. *How:* Open your test chat and click the ✓ button (**Resolve**) at the top-right. It should now read **Reopen**.

**Test data:** Message from your test phone: `reopen test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | Click **Status ▾** in the header bar and choose `Closed chats`. | Your test chat is in the list with the **Resolved** chip. *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 3 | On your test phone, send `reopen test` to the business number. | Within a few seconds the chat leaves the `Closed chats` list. |
| 4 | Click **Status ▾** and choose `Open chats`. | Your test chat is at the top with `reopen test` as the last message and no **Resolved** chip. |
| 5 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 6 | Look at the top-right of the chat. | The ✓ button reads **Resolve** (not **Reopen**). *Picture:* [Thread header][inbox-thread-header], marker 4 |
| 7 | Look at the grey lines in the chat just above `reopen test`. | A line `Reopened when the customer wrote`. |

**Expected result**

- The chat leaves `Closed chats`, is back in `Open chats`, and the **Resolved** chip is gone.
- The thread (and Chat history) shows `Reopened when the customer wrote`.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-06"></a>

#### INB-HEAD-06: Mark as unread from More actions

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-06** | medium | simple | Agent | No |

**Learn these features first:** [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions)

**Goal:** Check that the Unread tile puts the unread mark back and closes the chat, so you remember to come back to it.

**Words in this test**

- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- A test chat that you have already read (no unread dot on its row). *How:* Send `hi` from your test phone, then click the chat once so it is read.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Click the **Unread** tile. | A toast `Marked as unread` appears. |
| 5 | Look at the thread area. | The chat has closed. The thread area shows `Select a conversation`. |
| 6 | Look at the chat's row in the list. | The row has the small unread dot again. *Picture:* [A conversation row][inbox-row-anatomy], marker 3 |
| 7 | Click **Unread** in the header bar to turn the filter on. | Your test chat is in the list. Click **Unread** again to turn the filter off. |

**Expected result**

- Toast `Marked as unread`.
- The chat closes and the thread area shows `Select a conversation`.
- The row has the unread dot and shows under the **Unread** filter.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-07"></a>

#### INB-HEAD-07: Export chat downloads a CSV

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-07** | medium | simple | Agent | No |

**Learn these features first:** [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions)

**Goal:** Check that Export chat downloads the conversation as a table file with the right columns, oldest message first.

**Words in this test**

- **CSV file**: A simple table file that opens in Excel, Google Sheets or any spreadsheet program.
- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- A test chat with at least one customer message and one reply from you. *How:* Send `hi` from your test phone and reply `hello` from the Inbox.
- A spreadsheet program on your computer. *How:* Excel, Google Sheets or LibreOffice all work.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | In the **CONTACT** group, click **Export chat**. | A toast `Chat exported as {name}` appears and a `.csv` file named after the contact downloads. |
| 5 | Open the file from your Downloads folder in your spreadsheet program. | A table with one row per message. |
| 6 | Read the first row (the column titles). | `Time`, `From`, `Sender`, `Type`, `Text`, `Attachment`, `Status`. |
| 7 | Compare the first and last message rows with the chat. | The oldest message is at the top. In `From`, your test phone's messages read `Customer` and your reply reads `Team`. |

**Expected result**

- Toast `Chat exported as {name}`; a `.csv` named after the contact downloads.
- Columns are Time, From, Sender, Type, Text, Attachment, Status; the oldest message is first; `From` is Customer, Team or Automation.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-08"></a>

#### INB-HEAD-08: Block and unblock a contact (test contact only)

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-08** | critical | complex | Agent | Yes |

**Learn these features first:** [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions)

**Goal:** Check that blocking a contact stops all automated replies and resolves the chat, and that unblocking brings the message box back.

**Words in this test**

- **Toast**: A small message that pops up for a few seconds and then disappears.
- **Resolve**: Close a chat when the customer's question is done. Nothing is sent to the customer.
- **Automation**: Anything that replies without a person: flows, automation rules and Khaga AI.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Use only your own test contact. Never block a real customer. *How:* Check that the name at the top of the chat and the number in the contact panel are your own test phone.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat has an open 24-hour window. *How:* Send `hi` from your test phone. The chip at the top-right of the chat then reads `Expires in 23h` or `Expires in 24h`.

**Test data:** Message from your test phone: `am I blocked`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | In the **CONTACT** group, click **Block contact**. | A window asks `Block {name}?` and says no automated messages, flows or AI replies will reach them and the chat will be resolved. |
| 5 | Click **Block**. | A toast `{name} blocked` appears. A red banner `Contact blocked.` shows at the top of the chat, the message box is gone and the button at the top-right reads **Reopen**. |
| 6 | On your test phone, send `am I blocked` to the business number. Wait 30 seconds. | Your phone receives no Khaga AI reply, no flow message and no away message. |
| 7 | Undo: on the red banner in the Inbox, click **Unblock**. | A toast `{name} unblocked` appears and the message box comes back. |
| 8 | Read the button at the top-right of the chat. | It still reads **Reopen**: the chat stays resolved. *Picture:* [Thread header][inbox-thread-header], marker 4 |
| 9 | Click **Reopen**. | The button reads **Resolve** again. |

**Expected result**

- The window `Block {name}?` explains what will happen.
- After Block: toast `{name} blocked`, red banner `Contact blocked.`, no message box, chat resolved.
- No automated reply reaches the phone while blocked.
- After Unblock: toast `{name} unblocked`, the message box returns, and the chat stays resolved until you click **Reopen**.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you blocked the wrong contact, unblock it at once and tell your admin. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-11"></a>

#### INB-HEAD-11: Load older messages

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-11** | medium | simple | Any | No |

**Learn these features first:** [F26 Messages, media and system events](#f-messages)

**Goal:** Check that older messages load on request and that the screen does not jump while they load.

**Before you start**

- A conversation with a long history (more than 50 messages). *How:* Any role works. Pick the oldest busy chat you can see. If no chat shows **Load older messages** at the top, mark this test **Blocked**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click the conversation with a long history. | The chat opens on the right of the list. |
| 3 | Scroll up inside the messages until you reach the top. | A **Load older messages** link is at the top. |
| 4 | Note the message you are looking at, then click **Load older messages**. | `Loading older messages…` shows briefly. Older messages are added above, and the message you noted stays in about the same place. |

**Expected result**

- `Loading older messages…` shows briefly.
- Older messages are added above.
- The reading position does not jump.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If no chat has the **Load older messages** link, mark **Blocked**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-12"></a>

#### INB-HEAD-12: Viewer sees the header but cannot change the chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-12** | high | simple | Viewer | No |

**Learn these features first:** [F23 Resolve and Reopen](#f-resolve), [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions), [F21 Assign and unassign](#f-assign)

**Goal:** Check that a viewer can read a chat but cannot resolve it, change its assignee, set reminders, pause automation or reply.

**Words in this test**

- **Assign**: Make one teammate responsible for a chat.

**Before you start**

- You are signed in as a viewer. *How:* Ask your admin for a viewer test login, or ask them to change your role to Viewer for this test and back afterwards.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click any conversation. | The chat opens on the right of the list. |
| 3 | Look at the top-right of the chat. | The reply-window chip, the contact panel button and **…** are there. There is no ✓ (**Resolve** / **Reopen**) button. *Picture:* [Thread header][inbox-thread-header], marker 3, 5, 6 |
| 4 | Look at the message box at the bottom. | It reads `Read-only — viewers can browse but not reply`. |
| 5 | At the top-right corner of the chat, click **…** (**More actions**). | The menu shows **Star**, the **VIEW** group (**Hide system events**, **Show internal notes**) and **View contact** only. There is no **Unread**, **Remind**, **Pause**, **Label ›**, **Export chat** or **Block contact**. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 6 | Press **Esc**. Write down the name (or `Unassigned`) under the contact name. Click it and pick a teammate. | Note what happens. |
| 7 | Reload the page (F5) and open the same chat. | The line under the contact name is the same as you wrote down. |

**Expected result**

- No **Resolve** / **Reopen** button; the message box is read-only.
- **More actions** shows only Star, the VIEW group and View contact.
- The assignee does not change. If a viewer's change is still there after the reload, record it as a defect.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no viewer login), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-13"></a>

#### INB-HEAD-13: Contact name and panel button show and hide the contact panel; the choice is remembered

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-13** | medium | simple | Any | No |

**Learn these features first:** [F20 Contact name and the contact panel button](#f-thread-header)

**Goal:** Check that the contact name and the panel button both toggle the contact panel, and that on a wide screen the choice survives a reload.

**Before you start**

- A screen at least 1366 px wide with the browser maximised. *How:* Most desktop monitors and large laptops are wide enough. If the panel slides over the chat instead of sitting beside it, your screen is too narrow: mark **Blocked**.
- You can open any chat. *How:* Any role works.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click any chat. | The chat opens: the contact name at the top, the messages in the middle and the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If the contact panel on the right is closed, click the contact name at the top-left of the chat. | The contact panel is open beside the chat (not over it). *Picture:* [Thread header][inbox-thread-header], marker 1 |
| 4 | Click the **contact panel** button at the top-right (just before **…**). | The panel closes and the messages get the full width. Pointing at the button shows `Show contact`. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 5 | Reload the page (F5) and open the same chat. | The contact panel is still closed. |
| 6 | Click the contact name. | The panel opens again. |
| 7 | Reload the page and open the same chat. | The panel is open. |

**Expected result**

- The contact name and the panel button both show and hide the panel.
- On a 1366 px or wider screen the open or closed state is the same after a reload.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (screen narrower than 1366 px), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-14"></a>

#### INB-HEAD-14: Header on a small screen

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-14** | low | simple | Any | No |

**Learn these features first:** [F20 Contact name and the contact panel button](#f-thread-header), [F22 Reply window (24-hour rule)](#f-reply-window)

**Goal:** Check that on a narrow window the list and chat take turns, the back arrow works, and the contact panel opens from the name as a slide-over.

**Words in this test**

- **Chip**: A small rounded label with a short text, like `Assigned` or `Expires in 12h`.

**Before you start**

- You can open any WhatsApp chat with an open window. *How:* Any role works.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | If your browser is full screen, make it a normal window (double-click its title bar). Drag its right edge to the left until the window is about half a laptop screen wide (under 1024 px). | The Inbox fits the narrow window. |
| 3 | In the conversation list, click a WhatsApp chat. | The chat opens on the right of the list. |
| 4 | Look at the screen. | The chat fills the window and the conversation list is hidden. An arrow (`Back to conversations`) is at the far left of the header. The reply-window chip shows only the time, for example `12h`. |
| 5 | Click the contact name. | The contact panel slides over the chat from the right, with the rest of the screen dimmed. |
| 6 | Press **Esc**. | The panel closes. |
| 7 | Click the back arrow at the far left of the header. | The conversation list comes back. |
| 8 | Drag the window edge back until the window is wide again. | The list and the chat show side by side again. |

**Expected result**

- Under 1024 px the list and the chat take turns; the back arrow returns to the list.
- The contact name opens the panel as a slide-over that **Esc** closes.
- The chip shows only the time on a narrow chat area.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-15"></a>

#### INB-HEAD-15: Star a chat from More actions

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-15** | low | simple | Any | No |

**Learn these features first:** [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions)

**Goal:** Check that Star adds the chat to your own Favourites and that a second click removes it.

**Before you start**

- You can open a test chat. *How:* Any role works, viewers included.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Click the **Star** tile. | The star fills in amber. The chat's row shows a small amber star. |
| 5 | Click **Status ▾** in the header bar and, under **More views**, choose `Favourites`. | Your test chat is in the list. *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 6 | Undo: open the chat, click **…** and click **Star** again. | The star is empty and the chat leaves `Favourites`. |
| 7 | Click **Status ▾** and choose `Open chats`. | The normal list shows again. |

**Expected result**

- Star adds the chat to your `Favourites` and the row shows a star.
- A second click removes it.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-16"></a>

#### INB-HEAD-16: Add and remove a label from More actions

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-16** | medium | simple | Agent | No |

**Learn these features first:** [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions), [F12 Labels and Tags folders](#f-rail-labels-tags)

**Goal:** Check that the Label submenu adds a label to the chat, shows it on the row and in the label folder, and removes it again.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- The workspace has at least one label. *How:* Open the folder rail on the left (click `»` at its bottom). If the Labels section is empty, ask your admin to add a label such as `Test`.

**Test data:** Any label, for example `Test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Point at **Label ›**. | A list of workspace labels opens, each with a coloured dot. |
| 5 | Click the label `Test`. | A tick appears next to it. The chat's row shows the label (coloured dot and name). |
| 6 | Open the folder rail and click the `Test` label. | Your test chat is in the list. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 6 |
| 7 | Undo: open the chat, click **…** → **Label ›** → `Test` again. | The tick goes away and the label leaves the row. |

**Expected result**

- The label is added: ticked in the submenu, shown on the row, listed in its folder.
- Clicking it again removes it.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no label in the workspace), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-head-17"></a>

#### INB-HEAD-17: Hide system events is remembered after a reload

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-HEAD-17** | low | simple | Any | No |

**Learn these features first:** [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions), [F26 Messages, media and system events](#f-messages)

**Goal:** Check that Hide system events hides the grey event lines, stays that way after a reload in the same browser, and can be undone.

**Words in this test**

- **System event line**: A thin grey line in the middle of the chat that records a change, such as `Assigned to … by …`.

**Before you start**

- A chat with at least one grey event line, such as `Assigned to … by …` or `Resolved by …`. *How:* Any role works. If needed, ask an agent to assign and unassign your test chat once.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click the chat with an event line. | The chat opens on the right of the list. |
| 3 | Find a grey event line in the middle of the chat. | For example `Assigned to Nisha Thomas by Farhan Ali · 11:30 AM`. *Picture:* [An open chat][inbox-thread-overview], marker 2 |
| 4 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 5 | Under **VIEW**, click **Hide system events**. | The grey event lines disappear. Messages and notes stay. |
| 6 | Reload the page (F5) and open the same chat. | The event lines are still hidden. |
| 7 | Undo: click **…** → **Show system events**. | The grey event lines are back. |

**Expected result**

- Hide system events hides the grey lines only.
- The choice survives a reload in the same browser.
- Show system events brings them back.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no chat with an event line), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-automation"></a>

### Khaga AI, flows and human takeover

A chat is answered by automation (flows, automation rules and Khaga AI) or by a person, never both at once. The **Khaga AI** chip at the right end of the composer toolbar shows who is in charge and lets you take over or hand back. **Pause** in **…** (More actions) stops flows and Khaga until someone resumes them. This is the area with the most support questions, usually "why did the bot stop" or "why did the bot answer while my agent was talking". There is no full-width "Take over / Resume AI" banner any more.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Khaga AI chip** | Composer toolbar, right end, before Send. Only when Khaga AI auto-reply is on for this channel. | Status `Replying for you`, `Stepped back` or `Listening`. **Ctrl+J** opens it. |
| **I'll take it from here** | Khaga AI menu, while Khaga is replying | Stops Khaga in this chat and assigns the chat to you. |
| **Hand back to Khaga** | Khaga AI menu, after a takeover or while a person is assigned | Turns Khaga back on here and removes the assignee. |
| **Suggest a reply / Catch me up / Translate their message** | Khaga AI menu | Help for you only; nothing is sent. See **Khaga AI help**. |
| **Pause / Resume (tile)** | **…** More actions. Agents and above. | Pauses flows and Khaga in this chat until resumed. |
| **Banner `Automation paused for this chat.`** | Top of the chat | **Resume** turns automation back on; **Resume later ▾** sets a timer. |
| **Automatic pause on a manual reply** | No control | Any reply you send by hand pauses automation and, if nobody had the chat, assigns it to you. |
| **`Khaga AI` sender label and `Khaga` badge** | Above and on Khaga's messages | Shows a message was written by Khaga AI. |
| **Automation switch** | Contact panel, status card | Same pause, with a timer and an option for all of the contact's chats. |

</details>

<a id="inb-auto-01"></a>

#### INB-AUTO-01: Khaga AI answers a single text message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-01** | critical | complex | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff), [F26 Messages, media and system events](#f-messages)

**Goal:** Check that Khaga AI answers a single customer text with one clearly labelled reply.

**Words in this test**

- **Khaga AI chip**: The small `Khaga AI` button at the right end of the composer toolbar. It shows whether Khaga AI is answering this chat and lets you take over or hand back.
- **Bot chip**: The violet `Bot` chip on a conversation row: automation (a flow or Khaga AI) is handling the chat.
- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- In your test chat nobody is assigned, automation is not paused and Khaga AI is on. *How:* Open your test chat. If a banner `Automation paused for this chat.` shows, click **Resume** on it. Click the **Khaga AI** chip: if the status is not `Replying for you`, click **Hand back to Khaga**. The line under the contact name should read `Unassigned`.

**Test data:** Message from your test phone: `What are your opening hours?`

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the contact name at the top, the messages in the middle and the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The menu shows the status `Replying for you` and `I'm answering new messages in this chat.` Press **Esc** to close it. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 4 | On your test phone, send `What are your opening hours?` to the business number. | The message appears in the chat in the Inbox. |
| 5 | Watch the chat and the phone for up to 30 seconds. | One reply arrives, both in the Inbox and on the phone. *Tip:* Khaga waits a few seconds on purpose, in case the customer sends more. |
| 6 | Look at the reply in the Inbox. | It is on the right, with the sender label `Khaga AI` above it and a small `Khaga` badge. |
| 7 | Look at the chat's row in the conversation list. | The row shows the violet **Bot** chip and no `Overdue` chip. *Picture:* [Row chips][inbox-row-chips], marker 1, 5 |

**Expected result**

- One reply arrives within about 30 seconds, labelled `Khaga AI` with a `Khaga` badge.
- The row shows **Bot** and no first-reply timer.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-02"></a>

#### INB-AUTO-02: A burst of messages gets one Khaga AI reply

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-02** | critical | complex | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff)

**Goal:** Check that several quick messages from the customer get one combined answer, not one answer each.

**Words in this test**

- **Automation**: Anything that replies without a person: flows, automation rules and Khaga AI.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- In your test chat nobody is assigned, automation is not paused and Khaga AI is on. *How:* Open your test chat. If a banner `Automation paused for this chat.` shows, click **Resume** on it. Click the **Khaga AI** chip: if the status is not `Replying for you`, click **Hand back to Khaga**. The line under the contact name should read `Unassigned`.

**Test data:** Three quick messages: `hi`, `I want to know the price`, `and do you deliver?`

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is `Replying for you`. Press **Esc**. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 4 | On your test phone, send `hi`, `I want to know the price` and `and do you deliver?` as three separate messages, all within 5 seconds. | All three appear in the chat in the Inbox. *Tip:* Type the next one right after sending the previous one. |
| 5 | Wait 30 seconds while watching the chat. | Exactly one reply labelled `Khaga AI` arrives. |
| 6 | Read the reply. | It answers the price and the delivery questions together. |
| 7 | Keep watching for another 30 seconds. | No second or third Khaga reply arrives. |

**Expected result**

- Exactly one Khaga reply arrives, covering the questions together.
- No further reply follows for the same burst.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-03"></a>

#### INB-AUTO-03: Khaga AI formatting looks right on the phone

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-03** | high | simple | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff)

**Goal:** Check that Khaga AI replies look clean on WhatsApp, with real bold text and no leftover formatting symbols.

**Words in this test**

- **Automation**: Anything that replies without a person: flows, automation rules and Khaga AI.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- In your test chat nobody is assigned, automation is not paused and Khaga AI is on. *How:* Open your test chat. If a banner `Automation paused for this chat.` shows, click **Resume** on it. Click the **Khaga AI** chip: if the status is not `Replying for you`, click **Hand back to Khaga**. The line under the contact name should read `Unassigned`.

**Test data:** Message from your test phone: `Please list your services with a short heading for each`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | On your test phone, send `Please list your services with a short heading for each` to the business number. | The message appears in the Inbox chat. |
| 4 | Wait until the reply arrives on the phone (up to 30 seconds). | One reply arrives. |
| 5 | Read the reply on the phone carefully. | Headings or important words show as **bold**. There are no `**`, `#` or `[text](link)` marks. Links are written out in full. |
| 6 | Check whether any part of the answer is repeated. | The same answer is not written twice in one message. |

**Expected result**

- Bold text shows as bold on WhatsApp; no raw `**`, `#` or `[text](link)` marks.
- No part of the answer is repeated.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and a photo of the phone screen, and press **Report bug**. If you could not do a step because something was missing (Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-04"></a>

#### INB-AUTO-04: Khaga AI stays silent on a photo

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-04** | high | simple | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff)

**Goal:** Check that Khaga AI does not answer a photo without text, so a person can answer it.

**Words in this test**

- **Bot chip**: The violet `Bot` chip on a conversation row: automation (a flow or Khaga AI) is handling the chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- In your test chat nobody is assigned, automation is not paused and Khaga AI is on. *How:* Open your test chat. If a banner `Automation paused for this chat.` shows, click **Resume** on it. Click the **Khaga AI** chip: if the status is not `Replying for you`, click **Hand back to Khaga**. The line under the contact name should read `Unassigned`.

**Test data:** Any photo from your phone, with no caption.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | On your test phone, send a photo to the business number. Do not type a caption. | The photo appears in the Inbox chat as a thumbnail. |
| 4 | Wait 30 seconds. | No Khaga reply arrives, in the Inbox or on the phone. |

**Expected result**

- The photo appears in the chat.
- No Khaga reply is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-05"></a>

#### INB-AUTO-05: Taking over from the Khaga AI chip stops Khaga and assigns the chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-05** | critical | complex | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff), [F21 Assign and unassign](#f-assign)

**Goal:** Check that **I'll take it from here** stops Khaga AI in this chat and makes you the person in charge.

**Words in this test**

- **Khaga AI chip**: The small `Khaga AI` button at the right end of the composer toolbar. It shows whether Khaga AI is answering this chat and lets you take over or hand back.
- **Toast**: A small message that pops up for a few seconds and then disappears.
- **Assign**: Make one teammate responsible for a chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- In your test chat nobody is assigned, automation is not paused and Khaga AI is on. *How:* Open your test chat. If a banner `Automation paused for this chat.` shows, click **Resume** on it. Click the **Khaga AI** chip: if the status is not `Replying for you`, click **Hand back to Khaga**. The line under the contact name should read `Unassigned`.

**Test data:** Message from your test phone: `are you a bot?`

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the contact name at the top, the messages in the middle and the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is `Replying for you`. **I'll take it from here** is at the bottom of the menu. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 4 | Click **I'll take it from here**. | A toast `You’ve taken over this chat.` appears. |
| 5 | Look at the line under the contact name. | It shows your name: the chat is assigned to you. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 6 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is no longer `Replying for you` (it reads `Stepped back` or `Listening`), and the bottom item is **Hand back to Khaga**. Press **Esc**. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 7 | On your test phone, send `are you a bot?`. Wait 30 seconds. | The message appears in the Inbox. No Khaga reply arrives. |

**Expected result**

- Toast `You’ve taken over this chat.`; the chat is assigned to you.
- The chip no longer reads `Replying for you` and offers **Hand back to Khaga**.
- No Khaga reply is sent to the phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-06"></a>

#### INB-AUTO-06: Hand back to Khaga gives the chat back

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-06** | critical | complex | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff), [F21 Assign and unassign](#f-assign)

**Goal:** Check that **Hand back to Khaga** gives the chat fully back to Khaga AI: no assignee, and Khaga answers the next message.

**Words in this test**

- **Khaga AI chip**: The small `Khaga AI` button at the right end of the composer toolbar. It shows whether Khaga AI is answering this chat and lets you take over or hand back.
- **Toast**: A small message that pops up for a few seconds and then disappears.
- **Assign**: Make one teammate responsible for a chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Test INB-AUTO-05 is done: you took over your test chat and it is assigned to you. *How:* Run INB-AUTO-05 first. The **Khaga AI** chip should offer **Hand back to Khaga**.

**Test data:** Message from your test phone: `what do you sell?`

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The bottom item of the menu is **Hand back to Khaga**. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 4 | Click **Hand back to Khaga**. | A toast `AI resumed.` appears. |
| 5 | Look at the line under the contact name. | It reads `Unassigned`. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 6 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is `Replying for you`. Press **Esc**. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 7 | On your test phone, send `what do you sell?`. Wait up to 30 seconds. | One reply labelled `Khaga AI` arrives in the Inbox and on the phone. |

**Expected result**

- Toast `AI resumed.`; nobody is assigned; the chip reads `Replying for you`.
- Khaga answers the new message.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (INB-AUTO-05 not done, Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-07"></a>

#### INB-AUTO-07: A manual reply pauses automation and claims the chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-07** | critical | complex | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff), [F21 Assign and unassign](#f-assign)

**Goal:** Check that when a person replies by hand, automation stops in that chat and the chat is given to that person.

**Words in this test**

- **Automation**: Anything that replies without a person: flows, automation rules and Khaga AI.
- **Assign**: Make one teammate responsible for a chat.
- **Khaga AI chip**: The small `Khaga AI` button at the right end of the composer toolbar. It shows whether Khaga AI is answering this chat and lets you take over or hand back.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- In your test chat nobody is assigned, automation is not paused and Khaga AI is on. *How:* Open your test chat. If a banner `Automation paused for this chat.` shows, click **Resume** on it. Click the **Khaga AI** chip: if the status is not `Replying for you`, click **Hand back to Khaga**. The line under the contact name should read `Unassigned`.

**Test data:** Your reply: `Hi, this is {your first name}, I will help you from here`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | On your test phone, send `hello`. Wait for Khaga to answer (up to 30 seconds). | A reply labelled `Khaga AI` arrives. |
| 4 | In the Inbox, click in the message box and type `Hi, this is {your first name}, I will help you from here`. | The text is in the box. *Picture:* [Composer][inbox-composer], marker 1 |
| 5 | Press **Enter**. | Your message appears on the right under your name, and your phone receives it. |
| 6 | Look at the line under the contact name. | It shows your name: the chat is assigned to you. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 7 | Look at the top of the chat, under the header. | A banner `Automation paused for this chat.` with **Resume later ▾** and **Resume**. (If your admin set a time in Settings → Inbox, it also says `Automation turns back on {time}.`) |
| 8 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is `Listening`: `A teammate has this chat, so I'm staying quiet.` Press **Esc**. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 9 | On your test phone, send `thanks, what next?`. Wait 30 seconds. | No Khaga reply arrives. |
| 10 | Undo: on the pause banner click **Resume**. Then click **Khaga AI** → **Hand back to Khaga**. | The pause banner is gone, the toast `AI resumed.` appears and the line under the name reads `Unassigned`. |

**Expected result**

- After your reply the chat is assigned to you and the banner `Automation paused for this chat.` appears.
- The Khaga AI chip reads `Listening`.
- The customer's next message gets no Khaga reply.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-08"></a>

#### INB-AUTO-08: Pause from More actions, then Resume

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-08** | high | simple | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff), [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions)

**Goal:** Check that the Pause tile stops Khaga AI and flows in one chat and Resume switches them back on.

**Words in this test**

- **Automation**: Anything that replies without a person: flows, automation rules and Khaga AI.
- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- In your test chat nobody is assigned, automation is not paused and Khaga AI is on. *How:* Open your test chat. If a banner `Automation paused for this chat.` shows, click **Resume** on it. Click the **Khaga AI** chip: if the status is not `Replying for you`, click **Hand back to Khaga**. The line under the contact name should read `Unassigned`.

**Test data:** Two messages from your test phone: `test while paused` and `test after resume`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Click the **Pause** tile. | A toast `Automation paused for this chat` appears and a banner `Automation paused for this chat.` shows at the top of the chat. |
| 5 | On your test phone, send `test while paused`. Wait 30 seconds. | No Khaga reply arrives. |
| 6 | On the banner, click **Resume**. | A toast `Automation resumed` appears and the banner goes away. |
| 7 | On your test phone, send `test after resume`. Wait up to 30 seconds. | A reply labelled `Khaga AI` arrives. The line under the contact name still reads `Unassigned`. |

**Expected result**

- Toast `Automation paused for this chat`; the banner shows; no Khaga reply to the first message.
- Toast `Automation resumed`; Khaga answers the second message.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-09"></a>

#### INB-AUTO-09: Handoff keyword passes the chat to the team

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-09** | critical | complex | Agent | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff), [F18 Row chips: Bot, Assigned, Resolved, Opted out, Overdue](#f-row-chips)

**Goal:** Check that a handoff word from the customer makes Khaga AI step aside and pass the chat to a person, in every configured language.

**Words in this test**

- **Handoff**: Khaga AI stops answering and passes the chat to a person on the team.
- **Khaga AI chip**: The small `Khaga AI` button at the right end of the composer toolbar. It shows whether Khaga AI is answering this chat and lets you take over or hand back.
- **Bot chip**: The violet `Bot` chip on a conversation row: automation (a flow or Khaga AI) is handling the chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- In your test chat nobody is assigned, automation is not paused and Khaga AI is on. *How:* Open your test chat. If a banner `Automation paused for this chat.` shows, click **Resume** on it. Click the **Khaga AI** chip: if the status is not `Replying for you`, click **Hand back to Khaga**. The line under the contact name should read `Unassigned`.
- You know the handoff keywords set on the Khaga AI agent, including one Hindi and one Telugu word. *How:* Ask your admin to read them from the Khaga AI handoff settings. Note one, for example `agent`.

**Test data:** A message with the handoff keyword, for example `I want to talk to an agent`. Repeat with one Hindi and one Telugu keyword.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | On your test phone, send `I want to talk to an agent` (or a sentence with your noted keyword). | The message appears in the Inbox chat. |
| 4 | Wait 30 seconds. | No normal Khaga answer is sent to the phone. |
| 5 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is `Stepped back` (amber). The text may say `I handed this over: …`. The bottom item is **Hand back to Khaga**. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 6 | Look at the chat's row in the conversation list. | The violet **Bot** chip is gone (or **Assigned** shows, if your workspace routes handoffs to someone). *Picture:* [Row chips][inbox-row-chips], marker 1, 2 |
| 7 | To repeat with Hindi: click **Khaga AI** → **Hand back to Khaga**, then send a sentence with the Hindi keyword. Check the same things. | Same result as above. |
| 8 | Hand back again, then send a sentence with the Telugu keyword. Check the same things. | Same result as above. |
| 9 | Undo: click **Khaga AI** → **Hand back to Khaga**. | The status is `Replying for you` again. |

**Expected result**

- No normal Khaga answer is sent.
- The chip reads `Stepped back` and offers **Hand back to Khaga**; the **Bot** chip leaves the row.
- The same happens for the Hindi and the Telugu keyword.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. Write which keyword failed. If you could not do a step because something was missing (no keyword list, Khaga AI not switched on, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-10"></a>

#### INB-AUTO-10: Khaga AI stays quiet while a teammate is assigned

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-10** | medium | simple | Agent | No |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff), [F21 Assign and unassign](#f-assign)

**Goal:** Check that the Khaga AI chip tells you clearly when a person owns the chat and Khaga is staying quiet.

**Words in this test**

- **Assign**: Make one teammate responsible for a chat.
- **Khaga AI chip**: The small `Khaga AI` button at the right end of the composer toolbar. It shows whether Khaga AI is answering this chat and lets you take over or hand back.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Khaga AI auto-reply is on for WhatsApp. *How:* Open your test chat. At the right end of the composer toolbar you should see the **Khaga AI** chip. If it is missing, ask your admin to switch on Khaga AI auto-reply for WhatsApp.
- Your test chat is assigned to a teammate. *How:* Open your test chat, click the line under the contact name and pick a teammate.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Look at the line under the contact name. | It shows the teammate's name. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 4 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is `Listening` (grey dot) with `A teammate has this chat, so I'm staying quiet.` The bottom item is **Hand back to Khaga**. It does not say `Replying for you`. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 5 | Press **Esc**. Undo: click the teammate's name under the contact name and choose **Unassign**. | The line reads `Unassigned`. |

**Expected result**

- While a teammate is assigned the chip reads `Listening` with `A teammate has this chat, so I'm staying quiet.` and offers **Hand back to Khaga**.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not switched on, or no teammate to assign), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-11"></a>

#### INB-AUTO-11: Holding message when Khaga AI fails (staging or planned test only)

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-11** | critical | complex | Owner | Yes |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff)

**Goal:** Check that when Khaga AI cannot answer, the customer gets one polite holding message and the chat goes to the team.

**Words in this test**

- **Handoff**: Khaga AI stops answering and passes the chat to a person on the team.
- **Khaga AI chip**: The small `Khaga AI` button at the right end of the composer toolbar. It shows whether Khaga AI is answering this chat and lets you take over or hand back.

**Before you start**

- You are signed in as the owner of a test workspace. *How:* Ask your admin. This test is for staging or a planned test only.
- Khaga AI is made to fail on purpose (for example an invalid key on a test workspace). Do not break the live setup to run it. *How:* Ask your admin to arrange this. If it cannot be arranged, mark **Blocked**.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.

**Test data:** Message from your test phone: `hello`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | On your test phone, send `hello` to the business number. | The message appears in the Inbox. |
| 3 | Wait about 30 seconds and read the reply on the phone. | One short holding message says your message was passed to the team, for example `Sorry, I couldn't answer that just now. I've passed your message to our team and they'll reply here shortly.` |
| 4 | In the conversation list, click the test chat. | The chat opens on the right of the list. |
| 5 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is `Stepped back`: Khaga has handed the chat over. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 6 | On your test phone, send `still there?`. Wait 30 seconds. | No second holding message arrives. |

**Expected result**

- The phone receives exactly one holding message.
- The chip reads `Stepped back`.
- The customer's next message does not trigger another holding message.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If Khaga's failure could not be arranged safely, mark **Blocked**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-12"></a>

#### INB-AUTO-12: Viewer cannot take over

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-12** | high | simple | Viewer | No |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff)

**Goal:** Check that a viewer cannot take a chat away from Khaga AI.

**Words in this test**

- **Khaga AI chip**: The small `Khaga AI` button at the right end of the composer toolbar. It shows whether Khaga AI is answering this chat and lets you take over or hand back.
- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as a viewer. *How:* Ask your admin for a viewer test login, or ask them to change your role to Viewer for this test and back afterwards.
- A chat where the Khaga AI chip reads `Replying for you`. *How:* Ask an agent to make sure your test chat has Khaga on and nobody assigned.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the right end of the composer toolbar, click the **Khaga AI** chip. | The status is `Replying for you`. Note which items the menu offers. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 4 | If **I'll take it from here** is shown, click it. | An error toast appears, or nothing happens. |
| 5 | Reload the page (F5), open the same chat and click the **Khaga AI** chip again. | The status is still `Replying for you`. The line under the contact name still reads `Unassigned`. *Picture:* [Thread header][inbox-thread-header], marker 2 |

**Expected result**

- The takeover is refused: after the reload Khaga is still `Replying for you` and nobody is assigned.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no viewer login, or no chat with Khaga on), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-auto-13"></a>

#### INB-AUTO-13: Resume later sets a timed pause

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AUTO-13** | medium | simple | Agent | No |

**Learn these features first:** [F29 Khaga AI, flows and human takeover](#f-automation-handoff), [F42 Consent and the Automation switch](#f-consent-automation)

**Goal:** Check that **Resume later ▾** on the pause banner sets a timer, that the banner and the contact panel show it, and that Resume ends it.

**Words in this test**

- **Automation**: Anything that replies without a person: flows, automation rules and Khaga AI.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- Automation is paused in your test chat. *How:* Open the chat, click **…** → **Pause**. The banner `Automation paused for this chat.` shows.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | On the banner `Automation paused for this chat.`, click **Resume later ▾**. | A menu `TURN AUTOMATION BACK ON AFTER` shows `30 minutes`, `1 hour`, `3 hours`, `6 hours`, `12 hours`, `1 day`, `Until I resume`, and `Set the default for all chats`. |
| 4 | Click `30 minutes`. | The banner adds `Automation turns back on {time}.`, about 30 minutes from now. |
| 5 | Open the contact panel (click the contact name) and look at the **Automation** row. | It reads `Paused · until {time}`, the same time. *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 6 | Undo: on the banner click **Resume**. | A toast `Automation resumed` appears, the banner goes away and the Automation row reads `Flows and AI replies are on`. |

**Expected result**

- The banner shows `Automation turns back on {time}.` about 30 minutes ahead.
- The contact panel shows the same pause end time.
- **Resume** ends the pause at once.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-composer"></a>

### Composer: writing and sending replies

The box at the bottom of an open chat, and its toolbar. Free replies work only while the 24-hour window is open; after that the box locks and **Use template** replaces Send. Notes for your team work at any time.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Message box** | Bottom of the chat | Type here. **Enter** sends, **Shift+Enter** adds a line, `/` finds quick replies. |
| **Reply \| Note** | Left end of the toolbar | Reply goes to the customer; Note stays in the team (yellow box). |
| **Emoji** | Toolbar, after Reply \| Note | Grid of 24 emoji, inserted at the cursor. |
| **Attach media (paperclip)** | Toolbar | Photo, Video, Document, Voice note, Media library, Location. |
| **+ (More)** | Toolbar | Send, Compose, Follow-up and Create items. See the next part. |
| **⚡ Quick replies** | Toolbar, after + | Opens saved replies. Hidden on narrow phones. |
| **Counter** | Right of the toolbar, once you type | `used/4096` on WhatsApp, `used / 1000 bytes` on Instagram. Red over the limit. |
| **Khaga AI chip** | Right end, before Send | Khaga status and AI help. See AI help for agents. |
| **Send / Add note / Use template** | Round button at the right end | Sends, saves a note, or opens templates when the window has closed. |
| **Quote bar** | Above the box after **Reply** on a message | Shows the message you are answering; × (**Cancel reply**) removes it. |

</details>

<a id="inb-comp-01"></a>

#### INB-COMP-01: Send a text reply inside the window

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-01** | critical | complex | Agent | Yes |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer)

**Goal:** Check that a typed reply reaches the customer and that its ticks show sent, delivered and read.

**Words in this test**

- **Ticks**: Small marks on your message: a clock means sending, one tick means sent, two grey ticks mean delivered, two blue ticks mean read, a red ✕ means failed.
- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent. The chip at the top right of the chat shows the time left.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** Your reply: `Hello, this is a test reply`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Click in the message box at the bottom. | The box reads `Type a message, or / for quick replies`. *Picture:* [Composer][inbox-composer], marker 1 |
| 4 | Type `Hello, this is a test reply`. | The text is in the box, a counter such as `27/4096` shows at the right, and the round **Send** button is no longer greyed out. *Picture:* [Composer][inbox-composer], marker 9 |
| 5 | Press **Enter** on your keyboard. | The message appears on the right at once with a clock, then one tick, then two grey ticks. Your name shows above it. The box is empty again. |
| 6 | Look at your test phone, without opening the chat yet. | The message arrives within a few seconds. |
| 7 | On the phone, open the chat with the business. | In the Inbox, the two ticks on your message turn blue. |

**Expected result**

- The message appears at once with a clock, then one tick, then two grey ticks.
- The phone receives the message within a few seconds.
- After the phone opens the chat the ticks turn blue.
- Your name shows above the message.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-02"></a>

#### INB-COMP-02: Shift+Enter makes a new line

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-02** | high | simple | Agent | Yes |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer)

**Goal:** Check that Shift+Enter starts a new line instead of sending.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** A two-line message: `Line one` / `Line two`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Click in the message box and type `Line one`. | The text is in the box. |
| 4 | Hold the **Shift** key and press **Enter**. | The cursor moves to a new line. Nothing is sent. |
| 5 | Type `Line two`. | The box shows two lines. |
| 6 | Press **Enter** (without Shift). | One message with two lines appears in the chat. |
| 7 | Look at your test phone. | One message with two lines arrives. |

**Expected result**

- Shift+Enter adds a new line and sends nothing.
- One message with two lines is sent, on screen and on the phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-03"></a>

#### INB-COMP-03: Composer when the window is closed

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-03** | high | simple | Agent | No |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer), [F22 Reply window (24-hour rule)](#f-reply-window), [F31 Reply or Note](#f-note-mode)

**Goal:** Check that after 24 hours you cannot type a free reply, that Use template replaces Send, and that you can still write an internal note.

**Words in this test**

- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent. The chip at the top right of the chat shows the time left.
- **Template**: A message written in advance and approved by Meta (the company behind WhatsApp). It is the only kind of message you can send after the 24-hour window has closed.
- **Internal note**: A yellow message for your team only. The customer never sees it.
- **Greyed out**: Pale and cannot be clicked.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat whose 24-hour window has closed (the last message from your test phone is more than 24 hours old). *How:* Send `hi` from your test phone, then send nothing from that phone for more than 24 hours. Plan this a day ahead. The chat header then shows the chip `Window closed`.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click the test chat whose window has closed. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Look at the chip at the top right of the chat. | It reads `Window closed`. |
| 4 | Click in the message box and try to type. | The box reads `Window closed: send a template to reach them` and you cannot type in it. *Tip:* This guide has no picture of a closed-window chat. Compare with the words, not with the pictures. |
| 5 | Look at the toolbar under the box. | The smiley, the paperclip (**Attach media**) and ⚡ are greyed out. Where the round **Send** button usually is, there is a button **Use template**. |
| 6 | Click **Use template**. | The **Send template** window opens with the list of approved templates. *Tip:* Do not click any template: a template without blanks is sent as soon as you click it. *Picture:* [Send template][inbox-template-picker] |
| 7 | Click **Cancel**. | The window closes. Nothing is sent. |
| 8 | At the bottom left of the composer, click **Note**. | The box turns yellow, reads `Write a note for your team (the customer never sees it)` and accepts text. *Picture:* [Note mode][inbox-composer-note-mode], marker 1 |
| 9 | Type `test note`, then select it (**Ctrl+A**) and press **Delete**. Click **Reply**. | The box is empty and white again. You did not need to save the note. |

**Expected result**

- The header chip reads `Window closed`.
- The box reads `Window closed: send a template to reach them` and cannot be typed in.
- Emoji, Attach media and ⚡ are greyed out; **Use template** replaces Send and opens the template list.
- In Note mode the box turns yellow and accepts text.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no chat older than 24 hours), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-04"></a>

#### INB-COMP-04: Internal note from the composer is never sent

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-04** | medium | simple | Agent | No |

**Learn these features first:** [F31 Reply or Note](#f-note-mode), [F28 Internal notes in the chat](#f-internal-notes)

**Goal:** Check that a note written in Note mode stays inside the team and never reaches the customer.

**Words in this test**

- **Internal note**: A yellow message for your team only. The customer never sees it.
- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.

**Test data:** Note text: `Customer prefers calls after 6pm`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | At the bottom left of the composer, click **Note**. | The box turns yellow and reads `Write a note for your team (the customer never sees it)`. The toolbar now shows only the smiley, the **Khaga AI** chip (if your workspace has it) and the round button. *Picture:* [Note mode][inbox-composer-note-mode], marker 1 |
| 4 | **Hover** the round button at the right. | Its tooltip reads **Add note**. |
| 5 | Type `Customer prefers calls after 6pm` and press **Enter**. | A toast `Note added` appears. A yellow bubble labelled **Internal note** appears in the chat, with `You` and the time under it. |
| 6 | Check your test phone. | Nothing arrived. |
| 7 | Click **Reply** at the bottom left of the composer to switch back. | The box is white again and reads `Type a message, or / for quick replies`. *Picture:* [Composer][inbox-composer], marker 2 |

**Expected result**

- Toast `Note added`; a yellow bubble labelled **Internal note** appears in the chat, with `You` and the time under it.
- Nothing arrives on the phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-05"></a>

#### INB-COMP-05: Send a photo with a caption

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-05** | critical | complex | Agent | Yes |

**Learn these features first:** [F33 Attach media (photo, video, document, voice note, media library, location)](#f-attach)

**Goal:** Check that you can send a photo with a caption and open it full size in the chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- A JPG photo under 5 MB on your computer. *How:* Any small photo works. Right-click the file and choose **Properties** to see its size.

**Test data:** A small JPG; caption `Here is the brochure`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click the paperclip (**Attach media**). | A menu opens: **Photo**, **Video**, **Document**, **Voice note**, **Media library**, **Location**. *Picture:* [Attach media][inbox-composer-attach-menu], marker 1 |
| 4 | Click **Photo**. | Your computer's file window opens. |
| 5 | Choose the JPG and click **Open**. | A preview of the photo with a caption box `Add a caption…` appears above the toolbar. Nothing has been sent yet. |
| 6 | Click in `Add a caption…` and type `Here is the brochure`. | The caption is in the box. |
| 7 | Click **Send**. | The photo with the caption appears in the chat. |
| 8 | Look at your test phone. | The photo arrives with the caption `Here is the brochure`. |
| 9 | In the Inbox, click the photo in the chat. | A viewer opens with **Open original** and **Download**, and a zoom button. |
| 10 | Press **Esc**. | The viewer closes. |

**Expected result**

- A preview with the caption box appears before sending.
- The phone receives the photo with the caption.
- Clicking the photo opens the viewer with Open original, Download and zoom.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone, or no small JPG), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-06"></a>

#### INB-COMP-06: Oversized file is refused before upload

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-06** | high | simple | Agent | No |

**Learn these features first:** [F33 Attach media (photo, video, document, voice note, media library, location)](#f-attach)

**Goal:** Check that a photo over the 5 MB limit is refused before it is uploaded or sent.

**Words in this test**

- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- An image larger than 5 MB on your computer (JPG or PNG). *How:* A photo from a modern phone camera is often over 5 MB. Right-click the file and choose **Properties** to check.

**Test data:** An image over 5 MB.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click the paperclip (**Attach media**). | A menu opens: **Photo**, **Video**, **Document**, **Voice note**, **Media library**, **Location**. *Picture:* [Attach media][inbox-composer-attach-menu], marker 1 |
| 4 | Click **Photo**. | Your computer's file window opens. |
| 5 | Choose the large image and click **Open**. | A toast such as `File is 7.2 MB — image limit is 5 MB.` appears (the number is your file's size). |
| 6 | Look above the message box and at your phone. | No preview appears and nothing is sent. |

**Expected result**

- Toast `File is X MB — image limit is 5 MB.`
- No preview appears and nothing is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no image over 5 MB), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-07"></a>

#### INB-COMP-07: Send a document

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-07** | high | simple | Agent | Yes |

**Learn these features first:** [F33 Attach media (photo, video, document, voice note, media library, location)](#f-attach)

**Goal:** Check that you can send a PDF document and the customer can open it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- A small PDF file (under 5 MB) on your computer. *How:* Any short PDF works, for example a one-page price list.

**Test data:** A PDF file.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click the paperclip (**Attach media**). | A menu opens: **Photo**, **Video**, **Document**, **Voice note**, **Media library**, **Location**. *Picture:* [Attach media][inbox-composer-attach-menu], marker 1 |
| 4 | Click **Document**. | Your computer's file window opens. |
| 5 | Choose the PDF and click **Open**. | A preview of the document with a caption box appears above the toolbar. |
| 6 | Click **Send**. | A document message with the file name appears in the chat. |
| 7 | On your test phone, open the PDF that arrived. | The PDF opens and is readable. |

**Expected result**

- The document message shows the file name (or your caption).
- The phone receives the PDF and can open it.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone, or no PDF), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-08"></a>

#### INB-COMP-08: Record and send a voice note

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-08** | critical | complex | Agent | Yes |

**Learn these features first:** [F33 Attach media (photo, video, document, voice note, media library, location)](#f-attach)

**Goal:** Check that you can record and send a voice note, and that Cancel throws the recording away.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- Your computer has a microphone and you use Chrome or Edge. *How:* Most laptops have one built in.

**Test data:** A 5-second recording.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click the paperclip (**Attach media**). | A menu opens: **Photo**, **Video**, **Document**, **Voice note**, **Media library**, **Location**. *Picture:* [Attach media][inbox-composer-attach-menu], marker 1 |
| 4 | Click **Voice note**. | The browser may ask to use your microphone. |
| 5 | If the browser asks, click **Allow**. | A bar replaces the message box: a red dot, `Recording… 0:00 / 5:00`, **Cancel** and a round stop button. *Tip:* If you click Block by mistake, the app shows `Microphone access denied or unavailable.` Note that, then allow the microphone from the browser's address bar and try again. |
| 6 | Speak for 5 seconds. | The bar shows `Recording… 0:05 / 5:00`. |
| 7 | Click the round stop button (tooltip **Stop and attach**). | The voice note is attached above the toolbar with a player. |
| 8 | Click **Send**. | A voice note message appears in the chat. |
| 9 | On your test phone, play the voice message. | It plays and you hear your voice. |
| 10 | In the Inbox, open **Attach media → Voice note** again and speak for a few seconds. | The recording bar shows. |
| 11 | Click **Cancel**. | The bar closes and nothing is attached. Nothing is sent to the phone. |

**Expected result**

- The bar shows `Recording… 0:05 / 5:00`.
- The phone receives a playable voice message.
- Cancel discards the recording and sends nothing.
- If the microphone is blocked: `Microphone access denied or unavailable.`

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone, or no microphone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-09"></a>

#### INB-COMP-09: Send a location

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-09** | high | simple | Agent | Yes |

**Learn these features first:** [F33 Attach media (photo, video, document, voice note, media library, location)](#f-attach)

**Goal:** Check that you can send a map location, and that a wrong latitude is caught before sending.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** Place name `Test store`, latitude `17.4126`, longitude `78.4482`. Wrong latitude `120`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click the paperclip (**Attach media**). | A menu opens: **Photo**, **Video**, **Document**, **Voice note**, **Media library**, **Location**. *Picture:* [Attach media][inbox-composer-attach-menu], marker 1 |
| 4 | Click **Location**. | A window **Send a location** opens with place name, address, latitude and longitude fields and **Use my current location**. *Tip:* This guide has no picture of this window. |
| 5 | Type `Test store` as the place name, `120` as the latitude and `78.4482` as the longitude. | The fields are filled. |
| 6 | Click **Send location**. | The message `Enter a latitude between -90 and 90.` shows. Nothing is sent. |
| 7 | Change the latitude to `17.4126`. | The error goes away. |
| 8 | Click **Send location**. | A location message (pin icon with `Test store`) appears in the chat. |
| 9 | Look at your test phone. | A map pin named `Test store` arrives. |

**Expected result**

- Latitude 120 shows `Enter a latitude between -90 and 90.` and nothing is sent.
- With valid values the phone receives a map pin named `Test store`; the chat shows a location message.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-10"></a>

#### INB-COMP-10: Slash quick reply

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-10** | medium | simple | Agent | No |

**Learn these features first:** [F39 Quick replies (⚡ and /)](#f-quick-replies)

**Goal:** Check that typing / finds a saved quick reply and puts it in the box without sending it.

**Words in this test**

- **Quick reply**: A saved answer your team can put in the message box in one click. Admins manage them in Settings → Quick replies.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- A quick reply named `hours` exists. *How:* Ask your admin to add one in **Settings → Quick replies**, or use any quick reply and type the first letters of its name instead of `ho`.

**Test data:** Quick reply `hours`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Click in the empty message box and type `/ho`. | A small list above the box shows `/hours` with a one-line preview, highlighted. *Picture:* [Composer][inbox-composer], marker 1 |
| 4 | Press **Enter**. | `/ho` is replaced by the saved text of `hours`. Nothing is sent. |
| 5 | Select all the text in the box (press **Ctrl+A**) and press **Delete**. | The box is empty. |
| 6 | Type `/zzzz`. Do **not** press Enter. | The list shows `No quick reply matches “/zzzz”.` *Tip:* Pressing Enter now would send the text `/zzzz` to the customer. |
| 7 | Press **Esc**, then select all (**Ctrl+A**) and press **Delete**. | The list closes and the box is empty. |

**Expected result**

- A list shows `/hours`; Enter replaces `/ho` with the saved text and does not send it.
- `/zzzz` shows `No quick reply matches “/zzzz”.`

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no quick reply saved), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-11"></a>

#### INB-COMP-11: Reply to a specific message (quote)

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-11** | high | simple | Agent | Yes |

**Learn these features first:** [F27 Message actions: Reply, React, Copy text](#f-message-actions), [F30 Writing and sending a reply](#f-composer)

**Goal:** Check that you can answer one specific customer message as a quoted reply, and cancel the quote.

**Words in this test**

- **Hover**: Move the mouse over something without clicking.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- A message from your test phone is in the chat. *How:* Send `Question one` from your test phone.

**Test data:** Your reply: `Answering this one`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | **Hover** the customer's message in the chat. | Small round buttons appear beside it: **Reply**, **React** and **Copy text**. |
| 4 | Click **Reply**. | A bar above the message box shows the customer's name and the quoted message, with an ×. |
| 5 | Type `Answering this one` and press **Enter**. | Your message shows the quoted message inside it. The quote bar above the box disappears. |
| 6 | Look at your test phone. | The message shows as a reply to that customer message. |
| 7 | **Hover** the customer's message again and click **Reply**. | The quote bar shows again. |
| 8 | In the quote bar, click the × (**Cancel reply**). | The quote bar disappears. |
| 9 | Type `normal message` and press **Enter**. | The message is sent as a normal one, with no quote, in the Inbox and on the phone. |

**Expected result**

- The quoted message shows above the box, then inside your message; the phone shows it as a reply to that message.
- Cancel reply removes the quote and the next message is sent as a normal one.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-12"></a>

#### INB-COMP-12: Failed send is clearly marked

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-12** | critical | complex | Agent | Yes |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer), [F26 Messages, media and system events](#f-messages)

**Goal:** Check that a message that cannot go out is clearly marked as failed, with the reason, and is not retried by itself.

**Words in this test**

- **Toast**: A small message that pops up for a few seconds and then disappears.
- **Ticks**: Small marks on your message: a clock means sending, one tick means sent, two grey ticks mean delivered, two blue ticks mean read, a red ✕ means failed.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- You can switch your computer's internet off and on again. *How:* Turn Wi-Fi off from the taskbar, or unplug the network cable. Do this only on your own computer.

**Test data:** Text `this should fail`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Turn off your computer's internet (Wi-Fi off or cable out). Do not reload the page. | The Inbox stays on screen. |
| 4 | Type `this should fail` and press **Enter**. | The message appears for a moment, then a toast `Failed to send: network error` appears and the message is marked with a red ✕. |
| 5 | Look at the message box. | It is empty: the text is only in the failed message now. |
| 6 | Look around the failed message for a retry button. Wait one minute. | There is no retry button. |
| 7 | Turn your internet back on. Wait one minute, then look at your test phone. | The text `this should fail` has not arrived: it is not sent again by itself. |
| 8 | Type `this should fail` again and press **Enter**. | This time it goes out with normal ticks and arrives on the phone. |

**Expected result**

- Toast `Failed to send: network error`; the message is marked with a red ✕.
- There is no retry button and nothing is re-sent by itself after the internet returns.
- Typing and sending again works.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (could not turn the internet off), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-13"></a>

#### INB-COMP-13: Draft is cleared when switching conversations

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-13** | medium | simple | Agent | No |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer)

**Goal:** Check the known behaviour that a half-written reply is cleared when you switch to another chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Two test chats with open windows (chat A and chat B). *How:* Use two test phones, or your own test chat and a teammate's test chat. Never a real customer's chat. Opening a chat marks it read.

**Test data:** Draft text `half written`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click chat A. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Click in the message box and type `half written`. Do not press Enter. | The text is in the box. |
| 4 | Click chat B in the list. | Chat B opens with an empty box. |
| 5 | Click chat A again. | The message box in chat A is empty. |

**Expected result**

- The box in chat A is empty (known behaviour: drafts are not saved).
- Nothing was sent to chat A or chat B.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no second test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-14"></a>

#### INB-COMP-14: Viewer cannot send

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-14** | high | simple | Viewer | No |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer), [F34 More (+) menu](#f-plus-menu), [F49 Roles, visibility and small screens](#f-roles-access)

**Goal:** Check that a viewer cannot type, attach or open the + menu, and is told why.

**Words in this test**

- **Greyed out**: Pale and cannot be clicked.
- **Hover**: Move the mouse over something without clicking.

**Before you start**

- You are signed in as a viewer. *How:* Ask your admin for a viewer test account.
- Your test chat (window open or closed). *How:* Use only your own test chat.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Look at the message box at the bottom. | It reads `Read-only — viewers can browse but not reply` and you cannot type in it. *Picture:* [Composer][inbox-composer], marker 1 |
| 4 | **Hover** the message box. | A tooltip reads `Read-only — your role can't send messages`. |
| 5 | Look at the toolbar icons under the box. | The smiley, paperclip, **+** and ⚡ are greyed out. |
| 6 | Click **+**. | No menu opens. |

**Expected result**

- The box reads `Read-only — viewers can browse but not reply`, with the tooltip `Read-only — your role can't send messages`.
- Emoji, Attach media, + and ⚡ are greyed out; + does not open.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no viewer account), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-15"></a>

#### INB-COMP-15: Instagram reply and byte counter

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-15** | critical | complex | Agent | Yes |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer), [F33 Attach media (photo, video, document, voice note, media library, location)](#f-attach)

**Goal:** Check Instagram replies: the window chip, Sent / Seen status, the 1,000-byte limit and the shorter attach menu.

**Words in this test**

- **Byte counter**: Instagram limits a message to 1,000 bytes. Most English letters are 1 byte each; emoji and some other characters use more.
- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent. The chip at the top right of the chat shows the time left.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- An Instagram test account that messaged the business in the last 24 hours. Use only your own test account. *How:* Ask your admin for the business Instagram account. From your own test Instagram account, send it a direct message `hi`.
- A long text over 1,000 characters ready to paste. *How:* Copy any long paragraph and paste it a few times into Notepad until it is clearly longer than 1,000 characters. Copy it.

**Test data:** Short reply `Thanks for your message`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the header bar, click **All channels ▾**, then **Instagram**. | Only Instagram chats are listed. *Picture:* [Channel menu][inbox-channel-menu], marker 1 |
| 3 | In the conversation list, click your Instagram test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 4 | Look at the chip at the top right of the chat. | A green chip `Expires in …` shows the time left. **Hover** it: the tooltip starts `Reply window closes in …`. *Picture:* [Thread header][inbox-thread-header], marker 3 |
| 5 | Type `Thanks for your message` and press **Enter**. | The reply appears. Under the newest message it says `Sent` (Instagram has no ticks). |
| 6 | On your test Instagram account, open the chat to read the reply. | In the Inbox, the line under the newest message changes to `Seen`. |
| 7 | Click in the message box and paste the long text (press **Ctrl+V**). | The counter `… / 1000 bytes` turns red and **Send** is greyed out. |
| 8 | Clear the box (press **Ctrl+A**, then **Delete**). | The box is empty. |
| 9 | In the toolbar, click the paperclip (**Attach media**). | Only **Photo**, **Video** and **Document** are offered. |
| 10 | Press **Esc**. In the header bar, click **All channels ▾** → **All channels**. | All chats are listed again. |

**Expected result**

- The header chip shows `Expires in …`.
- The reply shows `Sent` and later `Seen` under the newest message (Instagram has no ticks).
- With the long text the byte counter turns red and Send is greyed out.
- Only Photo, Video and Document are offered in Attach media.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no Instagram test account), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-16"></a>

#### INB-COMP-16: Reply and Note share one box

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-16** | high | simple | Agent | No |

**Learn these features first:** [F31 Reply or Note](#f-note-mode)

**Goal:** Check the known behaviour that text stays in the box when you switch between Reply and Note, so you know which mode will send it.

**Words in this test**

- **Internal note**: A yellow message for your team only. The customer never sees it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** Text `only for the team`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Click **Note** at the bottom left of the composer. | The box turns yellow. *Picture:* [Note mode][inbox-composer-note-mode], marker 1 |
| 4 | Type `only for the team`. Do not press Enter. | The text is in the yellow box. |
| 5 | Click **Reply**. | The box turns white, and `only for the team` is still in it. Pressing Enter now would send it to the customer. *Picture:* [Composer][inbox-composer], marker 2 |
| 6 | Do not press Enter. Select all (**Ctrl+A**) and press **Delete**. | The box is empty. |
| 7 | Look at your test phone. | Nothing arrived. |

**Expected result**

- Switching from Note to Reply keeps the text in the box (known behaviour).
- The box colour shows the mode: yellow = note, white = reply.
- Nothing is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-17"></a>

#### INB-COMP-17: Emoji picker inserts at the cursor

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-17** | low | simple | Agent | No |

**Learn these features first:** [F32 Emoji](#f-emoji)

**Goal:** Check that the emoji picker puts the chosen emoji where the cursor is, and works in Note mode.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** Text `Thank you`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Click in the message box and type `Thank you`. | The text is in the box. |
| 4 | Click just before `Thank` so the cursor is at the start. | The cursor blinks at the start. |
| 5 | Click the smiley in the toolbar. | A grid of 24 emoji opens. *Picture:* [Emoji picker][inbox-composer-emoji], marker 1 |
| 6 | Click 🙏. | The grid closes and the box reads `🙏Thank you`. |
| 7 | Click **Note**, then the smiley again. | The grid opens in Note mode too. *Picture:* [Note mode][inbox-composer-note-mode], marker 1 |
| 8 | Press **Esc**. Select all (**Ctrl+A**), press **Delete**, and click **Reply**. | The box is empty and white. Nothing was sent. |

**Expected result**

- The emoji is inserted where the cursor was, not at the end.
- The picker also opens in Note mode.
- Nothing is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-18"></a>

#### INB-COMP-18: Send a file from the Media library

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-18** | medium | simple | Agent | Yes |

**Learn these features first:** [F33 Attach media (photo, video, document, voice note, media library, location)](#f-attach)

**Goal:** Check that a file saved in the Media library can be attached and sent, and that removing the attachment sends nothing.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- The Media library has at least one image. *How:* Ask your admin, or use **Upload** in the library window with a small JPG of your own.

**Test data:** Any image in the library.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click the paperclip (**Attach media**). | A menu opens: **Photo**, **Video**, **Document**, **Voice note**, **Media library**, **Location**. *Picture:* [Attach media][inbox-composer-attach-menu], marker 1 |
| 4 | Click **Media library**. | A window **Media library** opens: `Choose a saved file or upload a new one.`, a search box, the filters **All**, **Images**, **Videos**, **Audio**, **Documents**, and the saved files. |
| 5 | Click **Images**, then click one image. | The window closes. The image is attached above the toolbar with a caption box and an ×. |
| 6 | Click the × (**Remove attachment**). | The attachment disappears. Nothing is sent. |
| 7 | Open **Attach media → Media library** again and pick the same image. | It is attached again. |
| 8 | Click **Send**. | The image appears in the chat. |
| 9 | Look at your test phone. | The image arrives once. |

**Expected result**

- The library lists saved files with type filters.
- Removing the attachment sends nothing.
- The picked image is sent and arrives once on the phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no file in the Media library), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-comp-19"></a>

#### INB-COMP-19: WhatsApp 4,096-character limit

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-COMP-19** | medium | simple | Agent | No |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer)

**Goal:** Check that the character counter turns red and Send is blocked over 4,096 characters on WhatsApp.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- A text over 4,096 characters ready to paste. *How:* Copy any long paragraph and paste it into Notepad many times until it is clearly longer than 4,096 characters (about two pages). Copy it.

**Test data:** The long text.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Type `hello` in the message box. | A counter `5/4096` shows at the right of the toolbar. |
| 4 | Select all (**Ctrl+A**) and paste the long text (**Ctrl+V**). | The counter shows a number over 4096 in red. The round **Send** button is greyed out. *Picture:* [Composer][inbox-composer], marker 9 |
| 5 | Press **Enter**. | Nothing is sent. |
| 6 | Select all (**Ctrl+A**) and press **Delete**. | The box is empty and the counter disappears. |

**Expected result**

- The counter shows `used/4096`.
- Over 4,096 characters the counter is red, Send is greyed out and Enter sends nothing.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no long text), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-rich"></a>

### Templates, interactive messages and the + menu

The **+** (More) menu holds structured messages and shortcuts to other modules. **Send template** works at any time on WhatsApp; the other `SEND` items need an open 24-hour window. The `CREATE` tiles send nothing and always work.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Send template** | + → COMPOSE, or **Use template** | Approved WhatsApp templates. A template without blanks sends on click. |
| **Interactive message** | + → SEND (WhatsApp) | Reply buttons (up to 3) or a List, with a phone preview. |
| **Send form** | + → SEND (WhatsApp) | Sends a published WhatsApp Form with a button. |
| **Send payment link** | + → SEND | Creates a Razorpay link and sends it. |
| **Send products** | + → SEND (WhatsApp) | Sends products from the catalogue. |
| **Send storefront link** | + → SEND | A secure link to the store or the customer's latest order. |
| **Schedule send** | + → FOLLOW-UP | Sends the typed text later. |
| **Order, Quote, Lead, Booking** | + → CREATE | Open a new record with this customer filled in. |
| **Quick replies window** | ⚡ in the toolbar | Search, star favourites, insert a saved reply. |
| **Instagram templates** | + → Send template on an Instagram chat | Saved card and button messages; only while the window is open. |

</details>

<a id="inb-rich-01"></a>

#### INB-RICH-01: Re-engage after 24 hours with a template

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-01** | critical | complex | Agent | Yes |

**Learn these features first:** [F35 Send template](#f-templates), [F22 Reply window (24-hour rule)](#f-reply-window)

**Goal:** Check that after 24 hours you can reach the customer again with a template, that every blank must be filled, and that the customer's answer reopens the window.

**Words in this test**

- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent. The chip at the top right of the chat shows the time left.
- **Template**: A message written in advance and approved by Meta (the company behind WhatsApp). It is the only kind of message you can send after the 24-hour window has closed.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- You have a test chat whose 24-hour window has closed (the last message from your test phone is more than 24 hours old). *How:* Send `hi` from your test phone, then send nothing from that phone for more than 24 hours. Plan this a day ahead. The chat header then shows the chip `Window closed`.
- An approved Utility or Marketing template with at least one blank, which your admin names for you. *How:* Ask your admin which template is safe to send to your own test phone.
- The test contact may receive templates (it is your own phone and has not opted out). *How:* If a banner above the box says the contact opted out, mark **Blocked**.

**Test data:** Blank value `Asha`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click the test chat whose window has closed. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Look at the chip at the top right and the toolbar. | The chip reads `Window closed`. Where **Send** usually is, there is a button **Use template**. |
| 4 | Click **Use template**. | The **Send template** window lists approved templates with a category pill and language, and a phone preview on the right. *Tip:* Careful: a template that has no blanks is sent as soon as you click it. Only click the template your admin named. *Picture:* [Send template][inbox-template-picker] |
| 5 | Click the template your admin named. | A second step opens with one field per blank, a preview, **Back** and **Send template**. |
| 6 | Leave one field empty and look at **Send template**. | It is greyed out: sending is not possible until every blank has a value. |
| 7 | Type `Asha` in every empty field. | All fields are filled. The preview shows `Asha` in place. |
| 8 | Click **Send template**. | A message marked **Template** appears in the chat. |
| 9 | Look at your test phone. | The template message arrives with `Asha` in place. |
| 10 | On your test phone, reply `ok` to the template. | The reply appears in the Inbox. |
| 11 | In the Inbox, look at the chip at the top right and at the message box. | The chip reads `Expires in 23h` (or similar), the box reads `Type a message, or / for quick replies`, and the round **Send** button is back. *Picture:* [Thread header][inbox-thread-header], marker 3 |

**Expected result**

- **Use template** opens the template list.
- Send template stays greyed out until every blank has a value.
- After sending: a message marked **Template** appears and the phone receives it with the values in place.
- After the phone replies: the chip shows `Expires in …` again and the box unlocks.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no chat older than 24 hours, or no template with blanks), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-02"></a>

#### INB-RICH-02: Template list shows only approved templates

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-02** | medium | simple | Agent | No |

**Learn these features first:** [F35 Send template](#f-templates)

**Goal:** Check that the template list shows only templates Meta has approved, with their category and language.

**Words in this test**

- **Template**: A message written in advance and approved by Meta (the company behind WhatsApp). It is the only kind of message you can send after the 24-hour window has closed.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- The workspace has at least one approved and one not-approved (pending or rejected) template. *How:* Ask your admin to check on the Templates page.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/templates](https://app.bodhinoxconnect.in/templates). Sign in if it asks. | The list of templates with their status. |
| 2 | Write down the names of the approved templates and of one not-approved template. | You have both lists. |
| 3 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 4 | In the conversation list, click your WhatsApp test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 5 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 6 | Under `COMPOSE`, click **Send template**. | The **Send template** window opens. *Tip:* In this test do not click any template: a template without blanks is sent as soon as you click it. *Picture:* [Send template][inbox-template-picker] |
| 7 | Compare the list with your notes. Use the search box to look for the not-approved one. | Only the approved templates are listed, each with a category pill and a language such as `EN-US`. The not-approved one is missing. |
| 8 | **Hover** one template. | The phone preview on the right shows it. |
| 9 | Click **Cancel**. | The window closes. Nothing is sent. |

**Expected result**

- Only approved templates are listed, each with category and language.
- Hovering shows the phone preview.
- Cancel closes the window and sends nothing.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no not-approved template to compare), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-03"></a>

#### INB-RICH-03: Authentication template with a one-time code

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-03** | high | simple | Agent | Yes |

**Learn these features first:** [F35 Send template](#f-templates)

**Goal:** Check that an authentication template delivers the one-time code to the customer but does not show it in the Inbox.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- An approved Authentication template. *How:* Ask your admin. It shows in the `Authentication` tab of the template window.

**Test data:** Code `482913`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Under `COMPOSE`, click **Send template**, then click the `Authentication` tab. | The Authentication templates are listed. *Tip:* Only click the Authentication template; others may send on click. *Picture:* [Send template][inbox-template-picker] |
| 5 | Click the Authentication template. | A form asks for a **One-time code**, with the hint that it is sent to this contact only and is not saved in the conversation. |
| 6 | Type `482913` in **One-time code**. | The code is in the field. |
| 7 | Click **Send template**. | A template message appears in the chat. |
| 8 | Look at your test phone. | The verification message arrives with the code `482913`. |
| 9 | In the Inbox, read the template message. | It does not show `482913`. |

**Expected result**

- The phone receives the verification message with the code.
- The message in the chat does not show the code.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no Authentication template), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-04"></a>

#### INB-RICH-04: Reply buttons and the customer's tap

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-04** | critical | complex | Agent | Yes |

**Learn these features first:** [F36 Interactive message (buttons or list)](#f-interactive)

**Goal:** Check that you can send a message with reply buttons and that the customer's tap shows up in the chat.

**Words in this test**

- **Interactive message**: A WhatsApp message with buttons or a menu list. The customer answers with a tap.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** Body `Do you want a callback?`; buttons `Yes` and `No`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Under `SEND`, click **Interactive message**. | The **Interactive message** window opens on **Reply buttons**, with a phone preview. Under the form it says `Interactive message body text is required.` *Picture:* [Interactive message][inbox-interactive-builder] |
| 5 | In `BODY`, type `Do you want a callback?`. | The preview shows the text and the error goes away. |
| 6 | In `Button label`, type `Yes`. Click **+ Add button** and type `No`. | The heading reads `BUTTONS (2/3)` and the preview shows both buttons. |
| 7 | Check the preview, then click **Send**. | The window closes and the message with buttons appears in the chat. |
| 8 | Look at your test phone. | The message shows with two buttons, `Yes` and `No`. |
| 9 | On your test phone, tap **Yes**. | In the Inbox, a customer message marked `↩ Button reply` with `Yes` appears. |

**Expected result**

- The phone shows the message with two buttons.
- The tap arrives in the chat as a customer message marked `↩ Button reply` with `Yes`.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-05"></a>

#### INB-RICH-05: Interactive limits are enforced

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-05** | high | simple | Agent | No |

**Learn these features first:** [F36 Interactive message (buttons or list)](#f-interactive)

**Goal:** Check that the builder needs a body, stops at three buttons and limits a button label to 20 characters.

**Words in this test**

- **Interactive message**: A WhatsApp message with buttons or a menu list. The customer answers with a tap.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** Label `This label is far too long`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Under `SEND`, click **Interactive message**. | The window opens. `Interactive message body text is required.` shows because the body is empty. *Picture:* [Interactive message][inbox-interactive-builder] |
| 5 | Click **Send** without typing anything. | Nothing is sent. A message says the body is required. |
| 6 | Click **+ Add button** until you cannot add more. | The heading stops at `BUTTONS (3/3)` and no fourth button can be added. |
| 7 | In the first `Button label`, type `This label is far too long`. | The label counter reaches `20/20`; the label cannot be longer than 20 characters. *Tip:* If the box lets you type more but the counter turns red and **Send** is refused, that also passes. Write what you saw in Notes. |
| 8 | Close the window without sending (press **Esc**). | Nothing is sent. |

**Expected result**

- Without a body, nothing is sent and `Interactive message body text is required.` shows.
- The heading stops at `BUTTONS (3/3)`.
- A button label holds at most 20 characters.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-06"></a>

#### INB-RICH-06: List message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-06** | high | simple | Agent | Yes |

**Learn these features first:** [F36 Interactive message (buttons or list)](#f-interactive)

**Goal:** Check that you can send a list menu and that the customer's choice shows up in the chat.

**Words in this test**

- **Interactive message**: A WhatsApp message with buttons or a menu list. The customer answers with a tap.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** Body `Choose a service`, list button `Menu`, rows `Haircut`, `Facial`, `Massage`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Under `SEND`, click **Interactive message**, then click the **List** tab. | Fields for the body, the list button text and the rows, with the phone preview. *Tip:* This guide has no picture of the List tab; the field names may differ slightly. *Picture:* [Interactive message][inbox-interactive-builder] |
| 5 | In `BODY`, type `Choose a service`. As the list button text, type `Menu`. | The preview shows them. |
| 6 | Add three rows: `Haircut`, `Facial`, `Massage`. | The preview lists the three rows. |
| 7 | Click **Send**. | The list message appears in the chat. |
| 8 | On your test phone, tap the `Menu` button. | The three rows open. |
| 9 | On your test phone, pick `Facial` and send it. | In the Inbox, the customer's reply `Facial` appears. |

**Expected result**

- The phone shows a `Menu` button that opens the three rows.
- The choice arrives in the chat as the customer's reply `Facial`.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-07"></a>

#### INB-RICH-07: Quick replies window and favourites

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-07** | medium | simple | Agent | No |

**Learn these features first:** [F39 Quick replies (⚡ and /)](#f-quick-replies)

**Goal:** Check that ⚡ opens the quick replies window, that favourites come first and that clicking a reply only fills the box.

**Words in this test**

- **Quick reply**: A saved answer your team can put in the message box in one click. Admins manage them in Settings → Quick replies.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- At least two text quick replies exist. *How:* Ask your admin to add them in **Settings → Quick replies**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click ⚡ (**Quick replies**). | A window opens with `Search quick replies` and the saved replies, each with a name and first line. The footer reads `↑ ↓ Move` and `↵ Insert`. *Picture:* [Quick replies][inbox-composer-quick-replies] |
| 4 | Click the star next to the second reply in the list. | The star fills in. The list now has the headings `Favourites` and `All replies`, with your starred reply under `Favourites`. |
| 5 | Press **Esc**, then click ⚡ again. | The reply you starred is still first. |
| 6 | Click a text reply (one with the speech-bubble icon). | The window closes and its text is in the message box. Nothing is sent. |
| 7 | Clear the box (press **Ctrl+A**, then **Delete**). Open ⚡ again and click the star to remove the favourite. | The box is empty and the star is no longer filled. |

**Expected result**

- ⚡ opens the quick replies window.
- The starred reply is listed first under `Favourites`.
- Clicking a text reply puts its text in the box without sending.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (fewer than two quick replies), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-08"></a>

#### INB-RICH-08: Send a form

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-08** | critical | complex | Agent | Yes |

**Learn these features first:** [F37 Send a form](#f-send-form), [F47 Chat history and Flow answers](#f-chat-history)

**Goal:** Check that you can send a WhatsApp Form and that the customer's answers come back.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- A published WhatsApp Form exists. *How:* Ask your admin which test form you may use.

**Test data:** The published test form. Message `Please fill this in`, button text `Open form`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Under `SEND`, click **Send form**. | The **Send a form** window opens with `Forms can only be sent within 24 hours of the customer's last message.`, a `FORM` picker and the `MESSAGE` fields. *Picture:* [Send a form][inbox-send-form-dialog] |
| 5 | In `FORM`, pick the published test form. | The form name shows in the picker. |
| 6 | Type `Please fill this in` as the body and `Open form` as the Button text. | The phone preview shows the message with an `Open form` button. |
| 7 | Click **Send form**. | A toast `Form sent.` appears. |
| 8 | Look at your test phone. | A message with an `Open form` button arrives. |
| 9 | On your test phone, tap **Open form**, fill it in and submit it. | The form closes on the phone. |
| 10 | In the Inbox, open the contact panel (click the customer name at the top if it is closed), click the refresh icon at its top, then click **Flow answers**. | The answers you gave are listed. If they are not there, check the form's responses in the Forms module and write in Notes where you found them. *Picture:* [Business sections and Chat history][inbox-contact-history], marker 6 |

**Expected result**

- Toast `Form sent.`; the phone receives a message with the `Open form` button.
- After submitting, the answers can be found under **Flow answers** or in the form's responses.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no published form), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-09"></a>

#### INB-RICH-09: Payment link (test amount)

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-09** | critical | complex | Agent | Yes |

**Learn these features first:** [F38 Send a payment link](#f-payment-link), [F46 Orders, Payments, Leads and Bookings](#f-business)

**Goal:** Check that you can create and send a payment link and that it is recorded.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- Razorpay is connected for the workspace. *How:* Ask your admin.
- You will not pay the link (or only in Razorpay test mode). *How:* Use the smallest amount and do not pay.

**Test data:** Amount `1`, description `SOP test`, expires **In 1 hour**.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Under `SEND`, click **Send payment link**. | The **Send a payment link** window opens with `AMOUNT`, the currency, `DESCRIPTION`, `LINK EXPIRES` and `MESSAGE`. *Picture:* [Send a payment link][inbox-payment-link-dialog] |
| 5 | Type `1` as the amount and `SOP test` as the description. | The fields are filled. |
| 6 | Under `LINK EXPIRES`, click **In 1 hour**. | **In 1 hour** is selected. |
| 7 | Check that the message starts `Here is your payment link:`. Click **Create and send** once. | A toast `Payment link sent.` appears and the message with the link shows in the chat. *Tip:* If the window says `The payment link is created.` and offers **Send again**, check the chat first so the customer does not get it twice. |
| 8 | Look at your test phone. Do not pay. | The message arrives with the link below it. |
| 9 | In the contact panel, click the refresh icon at its top, then click **Payments**. | A new row shows the amount 1, a status pill and today's date. *Tip:* If it is not there, open [https://app.bodhinoxconnect.in/commerce/payments](https://app.bodhinoxconnect.in/commerce/payments) and look for `SOP test`. Write in Notes where you found it. *Picture:* [Business sections and Chat history][inbox-contact-history], marker 2 |

**Expected result**

- Toast `Payment link sent.`; the phone receives the message with the link below it.
- The new link appears under **Payments** in the contact panel (or on the Payments page).

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Razorpay not connected), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-10"></a>

#### INB-RICH-10: Storefront link

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-10** | high | simple | Agent | Yes |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu)

**Goal:** Check that the storefront link reaches the customer and opens the shop.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- The online store is set up. *How:* Ask your admin.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Under `SEND`, click **Send storefront link**. | A window **Send storefront link** opens: `Link opens` (**The store**), `Valid for (hours)` (24) and the message `Here is your secure link to our store:`. *Tip:* This guide has no picture of this window. |
| 5 | Leave the defaults and click **Send link**. | A toast `Storefront link sent.` appears and the message shows in the chat. |
| 6 | Look at your test phone. | The message `Here is your secure link to our store:` arrives, followed by a link. |
| 7 | On your test phone, tap the link. | The shop opens. |

**Expected result**

- Toast `Storefront link sent.`
- The phone receives `Here is your secure link to our store:` followed by a link that opens the shop.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no online store), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-11"></a>

#### INB-RICH-11: Order, Quote, Lead and Booking open pre-filled

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-11** | high | complex | Agent | No |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu), [F46 Orders, Payments, Leads and Bookings](#f-business)

**Goal:** Check that the four CREATE tiles open their forms with this customer already filled in, even after the 24-hour window has closed.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat, linked to a saved contact. The window may be closed; a closed one also checks the second expected result. *How:* Use only your own test chat.

**Test data:** None. You cancel every form, so nothing is saved.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Look at the `CREATE` row at the bottom of the menu. | Four tiles: **Order**, **Quote**, **Lead** and **Booking**. They can be clicked, even if the window is closed. |
| 5 | Click **Order**. | The new order form opens on top of the Inbox with this customer already selected. |
| 6 | Cancel the form. | You are back in the chat. Nothing was sent. |
| 7 | Click **+** again, then **Quote**. | The same form opens in quote mode with this customer selected. |
| 8 | Cancel the form. | You are back in the chat. |
| 9 | Click **+** again, then **Lead**. | The new lead form opens with this contact filled in. |
| 10 | Cancel the form. | You are back in the chat. |
| 11 | Click **+** again, then **Booking**. | The booking window opens with this customer already selected. |
| 12 | Cancel the window. | You are back in the chat. Nothing reached the test phone. |

**Expected result**

- Each form opens on top of the Inbox with this customer already selected.
- The four tiles are available even when the 24-hour window is closed.
- Nothing is sent to the customer.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat with a saved contact), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-12"></a>

#### INB-RICH-12: + menu when the window is closed

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-12** | medium | simple | Agent | No |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu), [F22 Reply window (24-hour rule)](#f-reply-window)

**Goal:** Check that after 24 hours the + menu greys out everything that sends a free message, but keeps Send template and the CREATE tiles.

**Words in this test**

- **Greyed out**: Pale and cannot be clicked.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat whose 24-hour window has closed (the last message from your test phone is more than 24 hours old). *How:* Send `hi` from your test phone, then send nothing from that phone for more than 24 hours. Plan this a day ahead. The chat header then shows the chip `Window closed`.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click the test chat whose window has closed. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Look at the chip at the top right. | It reads `Window closed`. |
| 4 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 5 | Read every item in the menu. Do not click any. | Under `SEND`, **Interactive message**, **Send form**, **Send payment link**, **Send products** and **Send storefront link** are greyed out. Under `COMPOSE`, **Send template** can be clicked; **Khaga, suggest replies** (or **Ask Khaga to draft**) is greyed out. Under `FOLLOW-UP`, **Schedule send** is greyed out. The `CREATE` tiles can be clicked. |
| 6 | Press **Esc** to close the menu. | The menu closes. |

**Expected result**

- The five `SEND` items, the Khaga reply item and Schedule send are greyed out.
- **Send template** and **Order**, **Quote**, **Lead**, **Booking** stay available.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no chat older than 24 hours), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-13"></a>

#### INB-RICH-13: + menu groups on an open WhatsApp chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-13** | medium | simple | Agent | No |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu)

**Goal:** Check that the + menu shows its four groups with the right items, and that it is hidden in Note mode.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your WhatsApp test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Make sure the message box is empty. Click **+** (**More**) in the toolbar. | The menu opens. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Read the items. Do not click any. | `SEND`: **Interactive message**, **Send form**, **Send payment link**, **Send products**, **Send storefront link**. `COMPOSE`: **Send template**, **Khaga, suggest replies** (or **Ask Khaga to draft**), and **Translate ›** if your admin turned translation on. `FOLLOW-UP`: **Schedule send**, greyed out because the box is empty. `CREATE`: **Order**, **Quote**, **Lead**, **Booking**. |
| 5 | Press **Esc**. Click **Note** at the bottom left of the composer. | The box turns yellow and the **+** button is gone from the toolbar. *Picture:* [Note mode][inbox-composer-note-mode], marker 1 |
| 6 | Click **Reply**. | **+** is back. |

**Expected result**

- The menu shows the four groups and their items as listed.
- Schedule send is greyed out while the box is empty.
- In Note mode the + button is hidden.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test chat), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rich-14"></a>

#### INB-RICH-14: Instagram: + menu and Instagram templates

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RICH-14** | medium | simple | Agent | No |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu), [F35 Send template](#f-templates)

**Goal:** Check that on an Instagram chat the + menu leaves out WhatsApp-only items and Send template opens Instagram templates.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- An Instagram test account that messaged the business in the last 24 hours. Use only your own test account. *How:* From your own test Instagram account, send the business a direct message `hi`.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the header bar, click **All channels ▾**, then **Instagram**. | Only Instagram chats are listed. *Picture:* [Channel menu][inbox-channel-menu], marker 1 |
| 3 | In the conversation list, click your Instagram test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 4 | Click **+** (**More**) in the toolbar and read the items. | There is no **Interactive message**, **Send form** or **Send products**. **Send payment link**, **Send storefront link** and **Send template** are there. |
| 5 | Click **Send template**. | A window **Instagram templates** opens: `Saved card and button messages for Instagram. Meta approves templates for WhatsApp only, so these send like any message inside the 24-hour window.` It lists saved templates (or says there are none yet). |
| 6 | Close the window without clicking any **Send** button. Then click **All channels ▾** → **All channels**. | Nothing is sent. All chats are listed again. |

**Expected result**

- On Instagram the + menu has no Interactive message, Send form or Send products.
- **Send template** opens **Instagram templates**.
- Nothing is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no Instagram test account), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-assist"></a>

### AI help for agents: Khaga suggestions, catch up, translate and lead score

Khaga AI helps the person replying. It never sends anything when you ask it for help. The help sits in the **Khaga AI** chip (when auto-reply is set up) and in **+** → `COMPOSE`; the lead score and summary button are in the contact panel. Admins decide who may use AI help. Viewers do not have it.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Khaga AI chip** | Right end of the composer toolbar; **Ctrl+J** | Status, Suggest a reply, Catch me up, Translate their message. |
| **Khaga, suggest replies / Ask Khaga to draft** | + → COMPOSE | Up to three suggestions (Use / Dismiss), or one draft in the box. |
| **Translate ›** | + → COMPOSE, when an admin turned it on | Translate the customer's messages; Translate my reply. |
| **Catch me up** | Khaga AI chip | Short summary and next step, for your team only. |
| **Khaga AI section** | Contact panel | Lead score, Refresh assessment and **Ask Khaga to summarise**. |

</details>

<a id="inb-ai-01"></a>

#### INB-AI-01: Suggested replies: Use and Dismiss

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AI-01** | critical | complex | Agent | No |

**Learn these features first:** [F40 Khaga AI help: suggest, catch up, translate](#f-khaga-assist)

**Goal:** Check that Khaga reply suggestions only fill the message box and never send anything by themselves.

**Words in this test**

- **Khaga AI**: The app's AI helper. It can answer customers by itself, and it can help you write replies. It never sends anything when you only ask it for help.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- Suggested replies are switched on for the workspace. *How:* In **+** → `COMPOSE` the item reads **Khaga, suggest replies**. If it reads **Ask Khaga to draft**, they are off: mark **Blocked**.

**Test data:** Customer question from your test phone: `Do you deliver on Sundays?`

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | On your test phone, send `Do you deliver on Sundays?` to the business number. | The message shows as sent on your phone. |
| 2 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 3 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 4 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 5 | Under `COMPOSE`, click **Khaga, suggest replies**. | A panel **Suggested replies** opens above the box. It shows `Finding replies…`, then up to three suggestions, each with **Use** and **Dismiss**, and the line `Review and edit before you send. Nothing is sent automatically.` *Tip:* If the **Khaga AI** chip is shown, its item **Suggest a reply** does the same. |
| 6 | Click **Use** on one suggestion. | The suggestion text is now in the message box. No new message appears in the chat. |
| 7 | Look at your test phone. | No new message from the business has arrived. *Tip:* If Khaga AI answers your question on the phone by itself, that is automatic reply, a separate feature. It is not the suggestion you clicked. |
| 8 | Click in the message box and change a few words. Do not press Enter. | Your edited text stays in the box. |
| 9 | Select all (**Ctrl+A**) and press **Delete**. | The message box is empty again. |
| 10 | Open **+** → **Khaga, suggest replies** again. In the panel, click **Dismiss** on each suggestion. | Each suggestion disappears; the panel closes when none are left. The message box stays empty. |

**Expected result**

- A panel shows up to three suggestions and `Review and edit before you send. Nothing is sent automatically.`
- **Use** copies the text into the box. Nothing reaches the phone until you press Send.
- **Dismiss** removes suggestions; the panel closes when none are left.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (suggested replies switched off), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-ai-02"></a>

#### INB-AI-02: AI off or not allowed shows a clear message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AI-02** | high | simple | Agent | No |

**Learn these features first:** [F40 Khaga AI help: suggest, catch up, translate](#f-khaga-assist), [F49 Roles, visibility and small screens](#f-roles-access)

**Goal:** Check that an agent who may not use AI help gets a clear message and no AI text.

**Before you start**

- You are signed in as an agent whose role may not use AI help, or the workspace has no AI set up. *How:* Ask your admin which test account has AI help turned off.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 4 | Under `COMPOSE`, click **Khaga, suggest replies** or **Ask Khaga to draft** (whichever is there). | A message explains that AI cannot be used, for example `Your role cannot use this AI feature.`, `This AI feature is turned off for your workspace.` or `AI isn't set up yet — enable it in Settings → AI Assistant.` |
| 5 | Look at the message box. | It is empty. No draft was written and nothing was sent. |
| 6 | Open the contact panel (click the customer name at the top if it is closed) and look for **Khaga AI**. If it is there, click it. | Either there is no **Khaga AI** section, or it has no **Ask Khaga to summarise** button, or clicking it gives a message that the feature is off for you. No summary appears. *Picture:* [Contact panel][inbox-contact-panel], marker 3 |

**Expected result**

- A message explains that AI is not set up or is turned off for your role.
- No draft or summary is produced and nothing is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no account without AI help), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-ai-03"></a>

#### INB-AI-03: Translate the customer's messages

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AI-03** | high | simple | Agent | Yes |

**Learn these features first:** [F40 Khaga AI help: suggest, catch up, translate](#f-khaga-assist)

**Goal:** Check that you can read a customer's message in your own language, and that the customer sees nothing.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Translation is turned on by an admin. *How:* In **+** → `COMPOSE` there is a **Translate ›** item. If not, mark **Blocked**.

**Test data:** A short message in Hindi or Telugu, for example `आप कब खुलते हैं?`

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | On your test phone, send a short message in Hindi or Telugu to the business number. | The message shows as sent on your phone. |
| 2 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 3 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 4 | In the toolbar under the message box, click **+** (**More**). | A menu opens with the headings `SEND`, `COMPOSE`, `FOLLOW-UP` and `CREATE`. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 5 | Under `COMPOSE`, point at **Translate ›**. | A small menu opens with **Translate the customer's messages** and **Translate my reply**. |
| 6 | Click **Translate the customer's messages**. | A panel opens just above the message box, headed `In …` with your language, showing the customer's recent messages translated. *Tip:* If the **Khaga AI** chip is shown, its item **Translate their message** does the same. |
| 7 | Look at your test phone. | Nothing new has arrived from the business. |
| 8 | Close the panel with its × (**Close translation**). | The panel closes. |

**Expected result**

- A panel above the message box shows the customer's message in your language.
- The customer sees nothing: no message reaches the phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (translation not turned on), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-ai-04"></a>

#### INB-AI-04: Translate my reply

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AI-04** | medium | simple | Agent | No |

**Learn these features first:** [F40 Khaga AI help: suggest, catch up, translate](#f-khaga-assist)

**Goal:** Check that Translate my reply rewrites your draft in the customer's language without sending it.

**Words in this test**

- **Toast**: A small message that pops up for a few seconds and then disappears.
- **Greyed out**: Pale and cannot be clicked.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- The customer wrote in another language and translation is turned on. *How:* Do INB-AI-03 first, or send a Hindi message from your test phone.

**Test data:** Draft text `We are open from 9am to 9pm every day`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Make sure the message box is empty. Click **+**, then point at **Translate ›**. | A small menu opens. |
| 4 | Look at **Translate my reply**. Do not click anything yet. | **Translate my reply** is greyed out because the box is empty. |
| 5 | Press **Esc**. Click in the message box and type `We are open from 9am to 9pm every day`. | Your text is in the box. |
| 6 | Click **+** → **Translate ›** → **Translate my reply**. | Your text in the box is replaced by the translation. A toast says `Reply translated. Check it, then send.` |
| 7 | Look at the chat and at your test phone. Do not press Enter. | No new message appears in the chat or on the phone. |
| 8 | Clear the box (**Ctrl+A**, then **Delete**). | The message box is empty. |

**Expected result**

- With an empty box, **Translate my reply** is greyed out.
- The draft is replaced by the translation and a toast says `Reply translated. Check it, then send.`
- Nothing is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (translation not turned on), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-ai-05"></a>

#### INB-AI-05: Staff summary: Catch me up and Ask Khaga to summarise

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AI-05** | medium | simple | Agent | No |

**Learn these features first:** [F40 Khaga AI help: suggest, catch up, translate](#f-khaga-assist), [F43 Khaga AI lead score and summary](#f-khaga-panel)

**Goal:** Check that Khaga's summary for staff appears only on your screen and is never added to the chat or sent.

**Words in this test**

- **Khaga AI**: The app's AI helper. It can answer customers by itself, and it can help you write replies. It never sends anything when you only ask it for help.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Khaga AI auto-reply is set up for WhatsApp, so the **Khaga AI** chip shows in the composer. *How:* Look at the right end of the toolbar, just before Send. If there is no **Khaga AI** chip, use **+** → `COMPOSE` where the test allows it, or mark **Blocked**.
- Your test chat has at least six messages. *How:* Send a few messages back and forth with your test phone.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Click the **Khaga AI** chip at the right end of the toolbar. | Its menu opens with **Suggest a reply**, **Catch me up** and **Translate their message**. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 4 | Click **Catch me up**. | `Reading the chat…`, then a short summary, a `Next:` step and `Only your team sees this.` |
| 5 | Press **Esc**. Open the contact panel if it is closed (click the customer name) and click **Khaga AI**. | The section opens with the lead score and the button **Ask Khaga to summarise**. *Picture:* [Khaga AI, Tags and Labels opened][inbox-contact-khaga], marker 1 |
| 6 | Click **Ask Khaga to summarise**. | It reads `Khaga is reading the chat…`, then a **Khaga summary** card shows above the message box with `Open questions` and `Next steps`, and the panel says `The summary is below the conversation.` |
| 7 | Look at the chat and at your test phone. | No message or note was added to the chat. Nothing has arrived on the phone. |
| 8 | Close the summary card with its ×. | The card closes. |

**Expected result**

- **Catch me up** shows a summary, a `Next:` step and `Only your team sees this.`
- **Ask Khaga to summarise** shows a **Khaga summary** card above the box with Open questions and Next steps.
- Nothing is added to the chat or sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no Khaga AI chip, or AI summary not available), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-ai-06"></a>

#### INB-AI-06: Lead score appears after a customer message

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AI-06** | high | complex | Agent | Yes |

**Learn these features first:** [F43 Khaga AI lead score and summary](#f-khaga-panel)

**Goal:** Check that Khaga reads what the customer wants after their message and shows it in the contact panel, without changing or sending anything.

**Words in this test**

- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- AI assessment is on for the workspace. *How:* Ask your admin. The **Khaga AI** section of the contact panel has a refresh button when it is on.

**Test data:** Customer message `How much is the premium plan and can I buy today?`

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | On your test phone, send `How much is the premium plan and can I buy today?` to the business number. | The message shows as sent on your phone. |
| 2 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 3 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 4 | Wait one minute. Open the contact panel if it is closed (click the customer name) and click **Khaga AI**. | It shows a line such as `Lead score · Other` or `Hot lead · Wants to buy`, then a score with a confidence %, or `Not scored (keyword match only)` with a confidence %. *Tip:* If it says `No assessment yet. One is made after the customer's next message.`, wait one more minute and click the panel's refresh icon at the top. *Picture:* [Khaga AI, Tags and Labels opened][inbox-contact-khaga], marker 1 |
| 5 | **Hover** the small info icon next to the score. | It says the reading is advisory only: `Check before acting; nothing is changed or sent automatically.` |
| 6 | Click the circular arrow (**Refresh assessment**). | A toast says `Assessment queued. Check back in a minute.` |
| 7 | Look at the chat and at your test phone. | Nothing was sent because of the assessment. |

**Expected result**

- The panel shows an intent such as `Pricing` or `Wants to buy` with a score and confidence, or `Not scored (keyword match only)`.
- Refresh shows `Assessment queued. Check back in a minute.`
- Nothing is sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (AI assessment not on), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-ai-07"></a>

#### INB-AI-07: Khaga AI chip menu and Ctrl+J

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-AI-07** | medium | simple | Agent | No |

**Learn these features first:** [F40 Khaga AI help: suggest, catch up, translate](#f-khaga-assist), [F29 Khaga AI, flows and human takeover](#f-automation-handoff)

**Goal:** Check that the Khaga AI chip shows a status and its help items, and that Ctrl+J opens it from anywhere in the chat.

**Words in this test**

- **Khaga AI**: The app's AI helper. It can answer customers by itself, and it can help you write replies. It never sends anything when you only ask it for help.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open your own test chat. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- Your test chat's 24-hour window is open. *How:* From your test phone, send `hi` to the business WhatsApp number. In the Inbox, the green chip `Expires in …` at the top right of the chat shows the time left.
- Khaga AI auto-reply is set up for WhatsApp, so the **Khaga AI** chip shows in the composer. *How:* Look at the right end of the toolbar, just before Send. If there is no **Khaga AI** chip, use **+** → `COMPOSE` where the test allows it, or mark **Blocked**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left, with the search box at its top. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens. The customer name is at the top, the messages are in the middle and the message box is at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 3 |
| 3 | Look at the right end of the composer toolbar. | A chip **Khaga AI** with a coloured dot sits just before the round **Send** button. *Picture:* [Composer][inbox-composer], marker 8 |
| 4 | Click the chip. | A menu opens: `KHAGA AI` with `CTRL J`, a status such as `LISTENING`, one sentence about what Khaga is doing, then **Suggest a reply**, **Catch me up**, **Translate their message** (if translation is on), and at the bottom **Hand back to Khaga** or **I'll take it from here**. *Tip:* Do not click **Hand back to Khaga** or **I'll take it from here** in this test: they change who handles the chat. *Picture:* [Khaga AI chip][inbox-composer-khaga-chip], marker 1 |
| 5 | Press **Esc**. Click on an empty part of the messages area, then press **Ctrl+J** (**⌘J** on a Mac). | The same menu opens. |
| 6 | Press **Esc**. Click **Note** at the bottom left of the composer, then click the chip. | The chip is still there in Note mode. **Suggest a reply** is not in the menu. |
| 7 | Press **Esc** and click **Reply**. | The box is white again. |

**Expected result**

- The chip shows a status and the items Suggest a reply, Catch me up and (if on) Translate their message.
- Ctrl+J opens the same menu.
- In Note mode **Suggest a reply** is not offered.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no Khaga AI chip), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-followup"></a>

### Reminders, snooze and scheduled replies

Three ways to come back to a chat later. A **reminder** sends you a notification at a time. A **snooze** hides the chat from your lists until that time. A **scheduled reply** sends a text to the customer at that time. Reminders and snoozes are set in **…** (More actions) → **Remind**; there is no separate bell or snooze button. They are personal: teammates do not see yours. Scheduled replies are set in the composer: **+** → **FOLLOW-UP** → **Schedule send**.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Remind (tile)** | **…** More actions. Agents and above. | Opens the **Reminders** window. |
| **Reminders window** | Middle of the screen | `In 1 hour`, `In 3 hours`, `Tomorrow morning`, `Next week`, **Remind me at**, **Note (optional)**, **Snooze**, **Set reminder**. |
| **Banner `Follow up {time} · {note}`** | Top of the chat | **Done** clears the reminder; **Change** opens `Change reminder`. |
| **Banner `Due now`** | Top of the chat | The reminder time has come. **Dismiss** clears it. |
| **Banner `Snoozed until {time}`** | Top of the chat | **Wake now** ends the snooze. |
| **Row reminder line** | Conversation row | Red bell `Due {time}` for your next reminder (not snoozes). |
| **Reminders folder** | Folder rail | Every chat where you have a pending reminder or snooze. The only place snoozed chats are listed. |
| **Schedule send** | Composer **+** → **FOLLOW-UP**. Needs text in the box and an open window. | Queues the text to be sent at a set time (up to 30 days ahead on WhatsApp, 7 on Instagram). |
| **Scheduled replies list** | Above the message box | `{status} · {time} · {text}` with **Cancel schedule**. Statuses: Scheduled, Sending, Sent, Failed, Needs a check, Cancelled, Skipped. |

</details>

<a id="inb-fup-01"></a>

#### INB-FUP-01: Set a reminder and receive it

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-01** | critical | complex | Agent | No |

**Learn these features first:** [F25 Reminders and Snooze](#f-reminders), [F11 Folders: All, Unassigned, Assigned to me, Reminders](#f-rail-folders)

**Goal:** Check that a reminder shows on the chat and its row, is listed under Reminders, and notifies you at the time you set.

**Words in this test**

- **Reminder**: A personal note-to-self: at the time you pick, the app sends you a notification about the chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.

**Test data:** Note `Call back about invoice`. Time: 3 minutes from now.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Click the **Remind** tile. | The **Reminders** window opens with `In 1 hour`, `In 3 hours`, `Tomorrow morning`, `Next week`, **Remind me at** (date and time), **Note (optional)** and the buttons **Snooze** and **Set reminder**. *Picture:* [Reminders][inbox-reminders-dialog] |
| 5 | Under **Remind me at**, click the time and set it to 3 minutes from now. | The new time shows under the title of the window. |
| 6 | In **Note (optional)**, type `Call back about invoice`. | Your note is in the box. |
| 7 | Click **Set reminder**. | The window closes. A banner at the top of the chat reads `Follow up {time} · Call back about invoice` with **Done** and **Change**. |
| 8 | Look at the chat's row in the conversation list. | Under the preview a red bell reads `Due {time}`. |
| 9 | In the folder rail on the left, click **Reminders**. | Your test chat is in the list. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 4 |
| 10 | Wait until the time passes (allow one extra minute). Then click the bell (**Notifications**) at the top-right of the screen. | A **Reminder** notification says `Time to follow up on a conversation.` *Picture:* [Header bar: right side][inbox-header-right], marker 6 |
| 11 | Open the test chat again. | The banner now reads `Due now` with **Dismiss**. |
| 12 | Undo: click **Dismiss**. | The banner goes away. |

**Expected result**

- Banner `Follow up {time} · Call back about invoice` with **Done** and **Change**; the row shows a red bell `Due {time}`.
- The chat is listed in the **Reminders** folder.
- At the time a **Reminder** notification arrives and the banner changes to `Due now` with **Dismiss**.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-02"></a>

#### INB-FUP-02: Change and clear a reminder

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-02** | medium | simple | Agent | No |

**Learn these features first:** [F25 Reminders and Snooze](#f-reminders)

**Goal:** Check that you can move a reminder to another time and clear it.

**Words in this test**

- **Reminder**: A personal note-to-self: at the time you pick, the app sends you a notification about the chat.
- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- Your test chat has a pending reminder. *How:* Open the chat, click **…** → **Remind** → `In 1 hour` → **Set reminder**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Look at the top of the chat. | A banner `Follow up {time}` with **Done** and **Change**. |
| 4 | On the banner, click **Change**. | A window titled `Change reminder` opens with the time already set. There is no **Snooze** button. *Picture:* [Reminders][inbox-reminders-dialog] |
| 5 | Click `Tomorrow morning`, then **Set reminder**. | The window closes. The banner shows tomorrow's date at 9:00. |
| 6 | On the banner, click **Done**. | A toast `Reminder cleared` appears and the banner disappears. |
| 7 | Look at the chat's row. | The red bell `Due …` line is gone. |
| 8 | In the folder rail, click **Reminders**. | Your test chat is no longer listed. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 4 |

**Expected result**

- After **Change**, the banner shows the new time.
- After **Done**: toast `Reminder cleared`; the banner and the row's bell line disappear and the chat leaves the Reminders folder.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-03"></a>

#### INB-FUP-03: Reminder time validation

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-03** | medium | simple | Agent | No |

**Learn these features first:** [F25 Reminders and Snooze](#f-reminders)

**Goal:** Check that a reminder cannot be set in the past or more than a year ahead.

**Words in this test**

- **Reminder**: A personal note-to-self: at the time you pick, the app sends you a notification about the chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.

**Test data:** A time earlier today; a date more than a year ahead.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Click the **Remind** tile. | The **Reminders** window opens with `In 1 hour`, `In 3 hours`, `Tomorrow morning`, `Next week`, **Remind me at** (date and time), **Note (optional)** and the buttons **Snooze** and **Set reminder**. *Picture:* [Reminders][inbox-reminders-dialog] |
| 5 | Under **Remind me at**, keep today's date and set the time to one hour ago. | The earlier time shows. *Tip:* Past days are greyed out in the calendar, so use an earlier time today. |
| 6 | Click **Set reminder**. | The message `Pick a time in the future.` appears. No reminder is saved. |
| 7 | Click the date and move forward until you reach a date more than a year from today. Pick it. | If the calendar lets you pick it, the date shows. |
| 8 | Click **Set reminder**. | The message `A reminder can be set up to a year ahead.` appears. No reminder is saved. (If the calendar did not let you pick such a date, that also passes.) |
| 9 | Close the window (press **Esc**). | No reminder banner is on the chat. |

**Expected result**

- A past time shows `Pick a time in the future.`
- A date more than a year ahead shows `A reminder can be set up to a year ahead.` or cannot be picked.
- No reminder is saved.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-04"></a>

#### INB-FUP-04: Snooze hides the chat only for you

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-04** | high | complex | Agent | No |

**Learn these features first:** [F25 Reminders and Snooze](#f-reminders), [F11 Folders: All, Unassigned, Assigned to me, Reminders](#f-rail-folders)

**Goal:** Check that Snooze hides a chat from your own lists only, and brings it back by itself.

**Words in this test**

- **Snooze**: Hide a chat from your own lists until a time you pick. Teammates still see it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- A second member (teammate B, an agent) can sign in at the same time. *How:* Ask your admin for a second test login, or ask a colleague. Use a different browser or a private window for teammate B so both of you stay signed in.

**Test data:** Snooze time: 5 minutes from now.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Click the **Remind** tile. | The **Reminders** window opens with `In 1 hour`, `In 3 hours`, `Tomorrow morning`, `Next week`, **Remind me at** (date and time), **Note (optional)** and the buttons **Snooze** and **Set reminder**. *Picture:* [Reminders][inbox-reminders-dialog] |
| 5 | Under **Remind me at**, set a time 5 minutes from now. | The new time shows. |
| 6 | Click **Snooze**. | The window closes. A banner `Snoozed until {time}` with **Wake now** shows. |
| 7 | In the conversation list, click a different conversation. Then click **All** in the folder rail. | Your test chat is not in the list. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 1 |
| 8 | Click **Status ▾** and choose `Open chats`. | Your test chat is not in the list. *Picture:* [Status menu][inbox-status-menu], marker 1 |
| 9 | Click **Reminders** in the folder rail. | Your test chat is listed here. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 4 |
| 10 | In teammate B's window, open the Inbox and click **All**. | B still sees your test chat. |
| 11 | Back in your own window, click **All** and wait until the 5 minutes pass. Do not reload. | Within about a minute after the time, your test chat is back in the list. |

**Expected result**

- Your test chat is gone from your **All** and `Open chats` lists and is listed under **Reminders**.
- Teammate B still sees it.
- After the time it comes back without a reload.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no second login), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-05"></a>

#### INB-FUP-05: Wake now

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-05** | medium | simple | Agent | No |

**Learn these features first:** [F25 Reminders and Snooze](#f-reminders)

**Goal:** Check that Wake now ends a snooze at once.

**Words in this test**

- **Snooze**: Hide a chat from your own lists until a time you pick. Teammates still see it.
- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- Your test chat is snoozed. *How:* Open the chat, click **…** → **Remind** → `In 1 hour` → **Snooze**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the folder rail, click **Reminders**. | Your snoozed test chat is listed. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 4 |
| 3 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 4 | Look at the top of the chat. | A banner `Snoozed until {time}` with **Wake now**. |
| 5 | Click **Wake now**. | A toast `Conversation woken` appears and the banner disappears. |
| 6 | Click **All** in the folder rail. | Your test chat is in the list again. |

**Expected result**

- Toast `Conversation woken`; the banner disappears and the chat is back in **All**.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-06"></a>

#### INB-FUP-06: Schedule a reply and see it sent

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-06** | critical | complex | Agent | Yes |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu), [F29 Khaga AI, flows and human takeover](#f-automation-handoff)

**Goal:** Check that a scheduled reply is sent at the chosen time, under your name.

**Words in this test**

- **Scheduled reply**: A text reply you write now that the app sends to the customer at a time you pick.
- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- The 24-hour window of your test chat has more than 10 minutes left. *How:* Send `hi` from your test phone just before the test.

**Test data:** Text `Scheduled hello from SOP test`. Time: 3 minutes from now.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Click in the message box and type `Scheduled hello from SOP test`. | Your text is in the box. |
| 4 | In the composer toolbar, click **+** (**More**). | A menu opens with the groups **SEND**, **COMPOSE**, **FOLLOW-UP** and **CREATE**. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 5 | Under **FOLLOW-UP**, click **Schedule send**. | A window **Schedule send** opens. It shows your text, **Send at** (set to one hour from now), `Times are in workspace time (…)`, the WhatsApp rule about the 24-hour window, and a **Schedule** button. |
| 6 | In **Send at**, change the time to 3 minutes from now. | The new time shows. |
| 7 | Click **Schedule**. | The window closes and the message box is empty. A line above the box reads `Scheduled · {time} · Scheduled hello…` with **Cancel schedule**. |
| 8 | Wait until the time passes (allow one extra minute). Do not reload. | The message appears on the right side of the chat under your name. |
| 9 | Look at your test phone. | `Scheduled hello from SOP test` has arrived. |
| 10 | Look at the top of the chat. | A banner `Automation paused for this chat.`, as after any message you send by hand. |
| 11 | Undo: on the banner click **Resume**. | The banner goes away. |

**Expected result**

- The box is cleared and a line `Scheduled · {time} · …` appears with **Cancel schedule**.
- At the time the message is sent under your name and arrives on the phone.
- Automation is paused in the chat, as with any manual send.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone, or window closed), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-07"></a>

#### INB-FUP-07: Cancel a scheduled reply

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-07** | medium | simple | Agent | No |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu)

**Goal:** Check that a cancelled scheduled reply is never sent.

**Words in this test**

- **Scheduled reply**: A text reply you write now that the app sends to the customer at a time you pick.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat has an open 24-hour window. *How:* Send `hi` from your test phone. The chip at the top-right of the chat then reads `Expires in 23h` or `Expires in 24h`.

**Test data:** Text `cancel me`. Time: 10 minutes from now.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Click in the message box and type `cancel me`. | Your text is in the box. |
| 4 | In the composer toolbar, click **+** (**More**). | A menu opens with the groups **SEND**, **COMPOSE**, **FOLLOW-UP** and **CREATE**. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 5 | Under **FOLLOW-UP**, click **Schedule send**. | A window **Schedule send** opens. It shows your text, **Send at** (set to one hour from now), `Times are in workspace time (…)`, the WhatsApp rule about the 24-hour window, and a **Schedule** button. |
| 6 | In **Send at**, change the time to 10 minutes from now and click **Schedule**. | A line above the message box reads `Scheduled · {time} · cancel me` with **Cancel schedule**. |
| 7 | Click **Cancel schedule** on that line. | The line leaves the list (or shows **Cancelled**). |
| 8 | Wait until the original time has passed (11 minutes after you scheduled it). | No `cancel me` message appears in the chat. |
| 9 | Look at your test phone. | No `cancel me` message has arrived. |

**Expected result**

- The scheduled line is cancelled; nothing is sent to the phone.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-08"></a>

#### INB-FUP-08: Schedule send needs text, a future time and an open window

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-08** | medium | simple | Agent | No |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu), [F22 Reply window (24-hour rule)](#f-reply-window)

**Goal:** Check that Schedule send refuses an empty box, a past time, a time too far ahead and a closed window.

**Words in this test**

- **Scheduled reply**: A text reply you write now that the app sends to the customer at a time you pick.
- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- Your test chat has an open 24-hour window. *How:* Send `hi` from your test phone. The chip at the top-right of the chat then reads `Expires in 23h` or `Expires in 24h`.
- You also know a test chat whose 24-hour window has closed. *How:* Its chip at the top-right reads `Window closed`.

**Test data:** Text `schedule check`. A past time; a date 40 days ahead.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Make sure the message box is empty. | The box shows `Type a message, or / for quick replies`. |
| 4 | In the composer toolbar, click **+** (**More**). | Under **FOLLOW-UP**, **Schedule send** is greyed out. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 5 | Press **Esc**. Type `schedule check` in the message box, click **+** again and click **Schedule send**. | The **Schedule send** window opens. |
| 6 | In **Send at**, set a time in the past and click **Schedule**. | The message `Pick a time in the future.` appears. |
| 7 | In **Send at**, set a date 40 days from today and click **Schedule**. | The message `Replies can be scheduled up to 30 days ahead.` appears. |
| 8 | Close the window (press **Esc**) and clear the message box (Ctrl+A, then Delete). | Nothing was scheduled: no line appears above the message box. |
| 9 | Open the chat whose window has closed and click **+**. | **Schedule send** is greyed out. The chip at the top-right reads `Window closed`. *Picture:* [Thread header][inbox-thread-header], marker 3 |

**Expected result**

- Empty box: **Schedule send** greyed out.
- Past time: `Pick a time in the future.`
- 40 days: `Replies can be scheduled up to 30 days ahead.`
- Closed window: **Schedule send** greyed out.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no chat with a closed window), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-09"></a>

#### INB-FUP-09: Scheduled reply is skipped when the chat is resolved first

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-09** | critical | complex | Agent | No |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu), [F23 Resolve and Reopen](#f-resolve)

**Goal:** Check that a scheduled reply is not sent if the chat is resolved before its time.

**Words in this test**

- **Scheduled reply**: A text reply you write now that the app sends to the customer at a time you pick.
- **Resolve**: Close a chat when the customer's question is done. Nothing is sent to the customer.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat has an open 24-hour window. *How:* Send `hi` from your test phone. The chip at the top-right of the chat then reads `Expires in 23h` or `Expires in 24h`.

**Test data:** Text `should be skipped`. Time: 3 minutes from now.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Click in the message box and type `should be skipped`. | Your text is in the box. |
| 4 | In the composer toolbar, click **+** (**More**). | A menu opens with the groups **SEND**, **COMPOSE**, **FOLLOW-UP** and **CREATE**. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 5 | Under **FOLLOW-UP**, click **Schedule send**. | A window **Schedule send** opens. It shows your text, **Send at** (set to one hour from now), `Times are in workspace time (…)`, the WhatsApp rule about the 24-hour window, and a **Schedule** button. |
| 6 | In **Send at**, change the time to 3 minutes from now and click **Schedule**. | A line above the box reads `Scheduled · {time} · should be skipped`. |
| 7 | At the top-right of the chat, click the ✓ button (**Resolve**). | The button now reads **Reopen**. *Picture:* [Thread header][inbox-thread-header], marker 4 |
| 8 | Wait until the scheduled time has passed (allow one extra minute). | Nothing new appears in the chat. |
| 9 | Look at your test phone. | No `should be skipped` message has arrived. |
| 10 | Open the chat (from **Status ▾ → Closed chats** if it left your list) and look at the line above the message box. | It shows `Skipped` with `The conversation was resolved.` |
| 11 | Undo: click **Reopen**. | The button reads **Resolve** again. |

**Expected result**

- Nothing is sent to the phone.
- The line shows `Skipped` with `The conversation was resolved.`

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-10"></a>

#### INB-FUP-10: Scheduled reply is skipped when the window closes first

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-10** | critical | complex | Agent | No |

**Learn these features first:** [F34 More (+) menu](#f-plus-menu), [F22 Reply window (24-hour rule)](#f-reply-window)

**Goal:** Check that a scheduled WhatsApp reply is not sent once the 24-hour window has closed.

**Words in this test**

- **Scheduled reply**: A text reply you write now that the app sends to the customer at a time you pick.
- **24-hour window**: After a customer writes to you on WhatsApp, you can reply freely for 24 hours. After that, only an approved template can be sent.
- **Template**: A message written in advance and approved by Meta (the company behind WhatsApp). It is the only kind of message you can send after the 24-hour window has closed.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat whose 24-hour window closes within the next hour. *How:* Its chip at the top-right is amber and shows minutes, for example `Expires in 40m`. Use only your own test phone's chat.

**Test data:** Text `too late`. Time: 15 minutes after the window closes.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, find your test chat and read the red time on its row. | Less than one hour is left. *Picture:* [A conversation row][inbox-row-anatomy], marker 4 |
| 3 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 4 | Click in the message box and type `too late`. | Your text is in the box. |
| 5 | In the composer toolbar, click **+** (**More**). | A menu opens with the groups **SEND**, **COMPOSE**, **FOLLOW-UP** and **CREATE**. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 6 | Under **FOLLOW-UP**, click **Schedule send**. | A window **Schedule send** opens. It shows your text, **Send at** (set to one hour from now), `Times are in workspace time (…)`, the WhatsApp rule about the 24-hour window, and a **Schedule** button. |
| 7 | In **Send at**, set a time 15 minutes after the window closes and click **Schedule**. | A line above the box reads `Scheduled · {time} · too late`. |
| 8 | Come back after that time and open the chat. | The chip at the top-right reads `Window closed`. *Picture:* [Thread header][inbox-thread-header], marker 3 |
| 9 | Look at your test phone. | No `too late` message has arrived. |
| 10 | Look at the line above the message box. | It shows `Skipped` with `The messaging window had closed.` |
| 11 | Look at the message box. | It is locked with `Window closed: send a template to reach them` and a **Use template** button. A template is the right way to reach this customer now. *Tip:* Do not send a template in this test. |

**Expected result**

- The message is not sent; the line shows `Skipped` with `The messaging window had closed.`
- The composer offers **Use template**.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no chat close to the end of its window), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-11"></a>

#### INB-FUP-11: Viewer cannot set reminders or schedule

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-11** | high | simple | Viewer | No |

**Learn these features first:** [F25 Reminders and Snooze](#f-reminders), [F34 More (+) menu](#f-plus-menu)

**Goal:** Check that a viewer cannot set reminders, snooze or schedule replies.

**Before you start**

- You are signed in as a viewer. *How:* Ask your admin for a viewer test login, or ask them to change your role to Viewer for this test and back afterwards.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click any conversation. | The chat opens on the right of the list. |
| 3 | Look at the message box. | It reads `Read-only — viewers can browse but not reply`. |
| 4 | At the top-right corner of the chat, click **…** (**More actions**). | There is no **Remind** tile. Only **Star**, the **VIEW** group and **View contact** are shown. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 5 | Press **Esc**. In the composer toolbar, try to click **+** (**More**). | The **+** button is greyed out and no menu opens. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |

**Expected result**

- No **Remind** tile in More actions.
- The **+** menu (and so **Schedule send**) cannot be opened.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no viewer login), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-fup-12"></a>

#### INB-FUP-12: Reminders are personal

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-FUP-12** | medium | simple | Agent | No |

**Learn these features first:** [F25 Reminders and Snooze](#f-reminders)

**Goal:** Check that a teammate does not see your reminder banner or your reminder on the row.

**Words in this test**

- **Reminder**: A personal note-to-self: at the time you pick, the app sends you a notification about the chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- A second member (teammate B, an agent) can sign in at the same time. *How:* Ask your admin for a second test login, or ask a colleague. Use a different browser or a private window for teammate B so both of you stay signed in.

**Test data:** Reminder `In 1 hour`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Click the **Remind** tile. | The **Reminders** window opens with `In 1 hour`, `In 3 hours`, `Tomorrow morning`, `Next week`, **Remind me at** (date and time), **Note (optional)** and the buttons **Snooze** and **Set reminder**. *Picture:* [Reminders][inbox-reminders-dialog] |
| 5 | Click `In 1 hour`, then **Set reminder**. | The banner `Follow up {time}` shows on your chat. |
| 6 | In teammate B's window, open the Inbox and open the same test chat. | B sees no `Follow up` banner. B's row for the chat has no red bell line. |
| 7 | In B's window, click **Reminders** in the folder rail. | Your test chat is not in B's Reminders list. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 4 |
| 8 | Undo: in your own window, click **Done** on the banner. | Toast `Reminder cleared`. |

**Expected result**

- Only you see the banner, the row bell line and the chat in **Reminders**.
- Teammate B sees none of them.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no second login), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-messages"></a>

### Messages: bubbles, reactions, media and internal notes

The middle of the chat. Customer messages are on the left, everything your side sent is on the right, grey lines record events, and internal notes are yellow. Hovering a message shows **Reply**, **React** and **Copy text**. Notes are written with **Note** in the composer or in the **Notes** panel (**…** → **Show internal notes**).

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Customer bubble (left) / your side (right)** | Thread | Text or content, time (24-hour), and a sender label above your side's messages (teammate, `Khaga AI`, `Automation`, `Broadcast`, `Your team`, `Former member`). |
| **Ticks (WhatsApp)** | Under your messages | Clock sending, one tick sent, two grey delivered, two blue read, red ✕ failed (`Not delivered: {reason}`). |
| **`Sending…` / `Sent` / `Seen` (Instagram)** | Under your newest message | Instagram has no ticks. |
| **Media, templates, button replies, location** | Thread | Photo thumbnails open the viewer; `Template` badge; `↩ Button reply`; `Location shared`; `[Unsupported message type]`. |
| **System event lines** | Centred grey lines | `Assigned to … by …`, `Resolved by …`, `Reopened when the customer wrote`. Hidden with **Hide system events**. |
| **`You stepped in · {name} is handling this chat`** | Yellow line above a reply | Someone replied in a chat another person is handling. |
| **Reply / React / Copy text** | Hover or focus a message | Quote it, react with an emoji, or copy its text. |
| **Media viewer** | Click a photo | `2 of 5`, **Previous** / **Next**, **Zoom to full size** / **Fit to screen**, **Open original**, **Download**. |
| **Internal note (yellow `Internal note` bubble)** | In the thread | Team-only message. Delete (bin) for the author or an admin. |
| **Notes panel** | **…** → **Show internal notes** | All notes, `@` mentions that notify, edit own notes, Ctrl+Enter saves. |

</details>

<a id="inb-msg-01"></a>

#### INB-MSG-01: React to a customer message and remove the reaction

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-01** | high | simple | Agent | Yes |

**Learn these features first:** [F27 Message actions: Reply, React, Copy text](#f-message-actions)

**Goal:** Check that a reaction you add shows on the customer's phone, and that removing it removes it there too.

**Words in this test**

- **Hover**: Move the mouse over something without clicking.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your WhatsApp test chat has a recent `hi` from your test phone and an open window. *How:* Send `hi` from your test phone just before the test.

**Test data:** Reaction 👍.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Hover (move the mouse over it without clicking) your `hi` message on the left. | Small round buttons appear beside the message: **Reply**, **React** and **Copy text**. |
| 4 | Click **React**. | A row of reactions opens: 👍 ❤️ 😂 😮 😢 🙏. |
| 5 | Click 👍. | A small 👍 pill appears under the message in the Inbox. |
| 6 | Look at your test phone. | Your `hi` message shows a 👍 reaction from the business. |
| 7 | In the Inbox, click the 👍 pill under the message. | The 👍 disappears from the Inbox. |
| 8 | Look at your test phone again. | The 👍 is gone from your message. |

**Expected result**

- The reaction shows under the message in the Inbox and on the phone.
- Clicking it again removes it in both places.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-02"></a>

#### INB-MSG-02: Customer reaction appears in the thread

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-02** | high | simple | Agent | Yes |

**Learn these features first:** [F27 Message actions: Reply, React, Copy text](#f-message-actions), [F26 Messages, media and system events](#f-messages)

**Goal:** Check that a customer's reaction shows in the Inbox live.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat has a message from the business. *How:* Reply `hello` to your test chat from the Inbox.

**Test data:** Reaction ❤️.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | On your test phone, open WhatsApp, press and hold the business message and choose ❤️. | The ❤️ shows on the message on your phone. |
| 4 | Look at the Inbox. Do not reload the page. | A ❤️ pill appears under that message within a few seconds. |

**Expected result**

- The ❤️ appears under that message in the Inbox without reloading.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-03"></a>

#### INB-MSG-03: Copy text

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-03** | low | simple | Any | No |

**Learn these features first:** [F27 Message actions: Reply, React, Copy text](#f-message-actions)

**Goal:** Check that Copy text copies a message, and says when there is nothing to copy.

**Words in this test**

- **Hover**: Move the mouse over something without clicking.
- **Toast**: A small message that pops up for a few seconds and then disappears.

**Before you start**

- Your test chat has a text message `copy me` and a photo without a caption. *How:* Any role works. Send both from your test phone.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Hover (move the mouse over it without clicking) the `copy me` message. | Small round buttons appear beside the message: **Reply**, **React** and **Copy text**. |
| 4 | Click **Copy text**. | A toast `Copied` appears. |
| 5 | Open Notepad (or any empty text box outside the Inbox) and press Ctrl+V. | The pasted text is exactly `copy me`. *Tip:* Do not paste into the Inbox message box, so nothing is sent by mistake. |
| 6 | Hover (move the mouse over it without clicking) the photo. | Small round buttons appear beside the message: **Reply**, **React** and **Copy text**. |
| 7 | Click **Copy text**. | A toast `Nothing to copy` appears. |

**Expected result**

- Toast `Copied` and the pasted text matches.
- The photo gives `Nothing to copy`.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-04"></a>

#### INB-MSG-04: Incoming media types display correctly

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-04** | critical | complex | Agent | Yes |

**Learn these features first:** [F26 Messages, media and system events](#f-messages)

**Goal:** Check that photos, videos, voice messages, documents and locations from customers show correctly.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.

**Test data:** Five customer messages: a photo with caption `pic`, a short video, a voice message, a PDF, your location.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the contact name at the top, the messages in the middle and the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | On your test phone, send a photo with the caption `pic` to the business number. | In the Inbox the photo shows as a thumbnail with `pic` under it. |
| 4 | On your test phone, send a short video. | A video player appears in the Inbox. |
| 5 | On your test phone, record and send a short voice message. | An audio player appears in the Inbox. |
| 6 | On your test phone, send a PDF file. | The file name appears with **Download**. |
| 7 | On your test phone, share your location. | A pin with the place name, or `Location shared`, appears. |
| 8 | In the Inbox, click the photo. | The photo opens in the viewer. Press **Esc** to close it. |
| 9 | Play the video, then the voice message. | Both play. |
| 10 | Look at your chat's row in the conversation list. | The preview names the latest message (the location). *Picture:* [A conversation row][inbox-row-anatomy], marker 5 |

**Expected result**

- The photo shows with its caption and opens in the viewer; the video and voice message play; the PDF shows its name with **Download**; the location shows a pin.
- The row preview names the latest message.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-05"></a>

#### INB-MSG-05: Media viewer controls

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-05** | high | simple | Any | No |

**Learn these features first:** [F26 Messages, media and system events](#f-messages)

**Goal:** Check every control of the photo viewer.

**Before you start**

- Your test chat has at least two photos. *How:* Any role works. Send two photos from your test phone if needed.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Click the first photo in the chat. | The viewer opens with the author, the date and a counter such as `1 of 2`. |
| 4 | Click **Next**. | The second photo shows. The counter reads `2 of 2`. |
| 5 | Press the left arrow key. | The first photo shows again. |
| 6 | Click **Zoom to full size**. | The photo shows at full size. The button now reads **Fit to screen**. |
| 7 | Click **Fit to screen**. | The photo fits the screen again. |
| 8 | Click **Open original**. | The photo opens in a new browser tab. Close that tab and come back. |
| 9 | Click **Download**. | The photo file downloads to your computer. |
| 10 | Press **Esc**. | The viewer closes. |

**Expected result**

- The counter, Previous/Next and arrow keys move between photos; zoom switches between full size and fit; the original opens in a new tab; Download saves the file; Esc closes the viewer.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (fewer than two photos), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-06"></a>

#### INB-MSG-06: Notes panel: add, mention, edit, delete

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-06** | critical | complex | Agent | No |

**Learn these features first:** [F28 Internal notes in the chat](#f-internal-notes), [F24 More actions (Star, Unread, Pause, Label, view options, contact actions)](#f-more-actions)

**Goal:** Check internal notes in the Notes panel: mentions notify, edits are marked, and only the right people can delete.

**Words in this test**

- **Internal note**: A yellow message for your team only. The customer never sees it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- A second member (teammate B, an agent) can sign in at the same time. *How:* Ask your admin for a second test login, or ask a colleague. Use a different browser or a private window for teammate B so both of you stay signed in.

**Test data:** Note text `Please check the refund @B` (pick B from the list).

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Under **VIEW**, click **Show internal notes**. | A **Notes** panel opens at the right of the messages, headed `Only your team can see these`, with the box `Add an internal note. Type @ to mention a teammate.` |
| 5 | In the note box, type `Please check the refund @`. | A list of teammates opens. |
| 6 | Click teammate B in the list. | B's name is added to the note. |
| 7 | Press **Ctrl+Enter**. | The note appears in the panel and as a yellow `Internal note` bubble in the chat, without reloading. |
| 8 | In B's window, open the same chat. Do not reload. | B also sees the note. |
| 9 | In B's window, click the bell (**Notifications**) at the top-right. | B has a notification that you mentioned them in a note. *Picture:* [Header bar: right side][inbox-header-right], marker 6 |
| 10 | In your window, in the Notes panel, click **Edit note** on your note, change the text and click **Save**. | The note shows the new text and `(edited)`. |
| 11 | In B's window, open the Notes panel and look at your note. | B has no **Edit note** and no **Delete note** on your note. |
| 12 | Undo: in your window, click **Delete note** on your note and confirm. | A toast `Note deleted` appears. The note is gone from the panel and the chat, in both windows. |

**Expected result**

- The note shows in the panel and as a yellow bubble for both members, without reloading.
- B gets a mention notification.
- The edited note shows `(edited)`.
- B, as an agent, cannot edit or delete someone else's note (an admin could delete it).
- After delete: toast `Note deleted` and the note is gone everywhere.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no second agent login), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-07"></a>

#### INB-MSG-07: Note length limit

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-07** | medium | simple | Agent | No |

**Learn these features first:** [F28 Internal notes in the chat](#f-internal-notes)

**Goal:** Check that a note longer than 4,000 characters is refused.

**Words in this test**

- **Internal note**: A yellow message for your team only. The customer never sees it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own test phone. Use only this chat, never a real customer's chat. *How:* Send `hi` from your test phone to the business WhatsApp number, so the chat appears in the Inbox.
- You have a text of about 4,100 characters ready to paste. *How:* Copy a long article or repeat a paragraph in Notepad until it is about 4,100 characters.

**Test data:** 4,100 characters of text.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 4 | Under **VIEW**, click **Show internal notes**. | A **Notes** panel opens at the right of the messages, headed `Only your team can see these`, with the box `Add an internal note. Type @ to mention a teammate.` |
| 5 | Click in the note box and paste the long text (Ctrl+V). | The long text is in the box. |
| 6 | Press **Ctrl+Enter**. | The message `Notes can be up to 4000 characters.` appears. |
| 7 | Look at the Notes panel and the chat. | No new note was added. |

**Expected result**

- `Notes can be up to 4000 characters.` and the note is not saved.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-08"></a>

#### INB-MSG-08: Messages arrive live while the chat is open

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-08** | high | simple | Agent | Yes |

**Learn these features first:** [F26 Messages, media and system events](#f-messages)

**Goal:** Check that customer messages appear by themselves while you have the chat open, and that the chat stays read.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.

**Test data:** Two customer messages: `live 1` and `live 2`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | On your test phone, send `live 1` to the business number. | Within a few seconds `live 1` appears at the bottom of the open chat, without reloading. |
| 4 | On your test phone, send `live 2`. | `live 2` appears below it. |
| 5 | Look at your chat's row in the conversation list. | The row has no unread dot while the chat is open. *Picture:* [A conversation row][inbox-row-anatomy], marker 3 |

**Expected result**

- Both messages appear within a few seconds without reloading.
- No unread dot builds up on the row while the chat is open.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-09"></a>

#### INB-MSG-09: Reply to a message with a quote

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-09** | medium | simple | Agent | Yes |

**Learn these features first:** [F27 Message actions: Reply, React, Copy text](#f-message-actions)

**Goal:** Check that Reply quotes the chosen message above your reply, and that the quote can be cancelled.

**Words in this test**

- **Hover**: Move the mouse over something without clicking.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat has an open window and two recent messages from your test phone: `question one` and `question two`. *How:* Send both from your test phone just before the test.

**Test data:** Your reply: `answer to one`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Hover (move the mouse over it without clicking) `question two`. | Small round buttons appear beside the message: **Reply**, **React** and **Copy text**. |
| 4 | Click **Reply**. | A quote chip appears above the message box with the contact name and `question two`. |
| 5 | Click the ✕ (**Cancel reply**) on the chip. | The chip goes away. |
| 6 | Hover (move the mouse over it without clicking) `question one`. | Small round buttons appear beside the message: **Reply**, **React** and **Copy text**. |
| 7 | Click **Reply**. | The quote chip shows `question one`. |
| 8 | Type `answer to one` in the message box and press **Enter**. | Your message appears on the right with a quote of `question one` at the top of the bubble. The chip above the box is gone. |
| 9 | Look at your test phone. | `answer to one` arrives as a reply to `question one`. |

**Expected result**

- **Cancel reply** removes the quote.
- The sent message shows the quote in the Inbox and on the phone.
- The chip clears after sending.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-10"></a>

#### INB-MSG-10: Write a note from the composer

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-10** | high | simple | Agent | No |

**Learn these features first:** [F28 Internal notes in the chat](#f-internal-notes), [F31 Reply or Note](#f-note-mode)

**Goal:** Check that a note written with Note stays inside the team and is never sent to the customer.

**Words in this test**

- **Internal note**: A yellow message for your team only. The customer never sees it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.

**Test data:** Note `Prefers a call after 6 pm`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | In the composer toolbar, click **Note** (next to **Reply**). | The box turns yellow and reads `Write a note for your team (the customer never sees it)`. *Picture:* [Note mode][inbox-composer-note-mode], marker 1 |
| 4 | Type `Prefers a call after 6 pm` and press **Enter**. | A toast `Note added`. A yellow bubble labelled `Internal note` appears on the right with `You · {time}` under it. |
| 5 | Look at your test phone. | Nothing arrived. |
| 6 | In the composer toolbar, click **Reply**. | The box is white again and reads `Type a message, or / for quick replies`. *Picture:* [Composer][inbox-composer], marker 2 |
| 7 | Undo: hover the yellow note and click its bin (**Delete note**), then confirm. | The window asks `Delete this note? This cannot be undone.` After you confirm, a toast `Note deleted` appears and the note is gone. |

**Expected result**

- The note shows as a yellow `Internal note` bubble with `You · {time}`.
- Nothing is sent to the phone.
- Delete asks for confirmation and removes the note.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-11"></a>

#### INB-MSG-11: Replying in a teammate's chat shows the stepped-in line

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-11** | medium | complex | Agent | Yes |

**Learn these features first:** [F26 Messages, media and system events](#f-messages), [F21 Assign and unassign](#f-assign)

**Goal:** Check that when you reply in a chat assigned to someone else, a yellow line shows that you stepped in and who is handling the chat.

**Words in this test**

- **Assign**: Make one teammate responsible for a chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* Open any chat. If the message box reads `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test phone with WhatsApp, saved as a contact in the workspace. Use only this phone and its chat, never a real customer's chat. *How:* Ask your admin for the business WhatsApp number. Save it on your phone and send it `hi` once, so your chat appears in the Inbox.
- Your test chat has an open 24-hour window. *How:* Send `hi` from your test phone. The chip at the top-right of the chat then reads `Expires in 23h` or `Expires in 24h`.
- Your test chat is assigned to a teammate (not you). *How:* Open the chat, click the line under the contact name and pick a teammate.

**Test data:** Your reply: `Quick update from {your first name}`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens on the right of the list. |
| 3 | Look at the line under the contact name. | It shows the teammate's name. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 4 | Type `Quick update from {your first name}` in the message box and press **Enter**. | Your message appears on the right under your name. |
| 5 | Look just above your message. | A yellow line reads `You stepped in · {teammate} is handling this chat`. |
| 6 | Click **…** → **Hide system events**. | The grey event lines go away, but the yellow `You stepped in` line stays. |
| 7 | Undo: click **…** → **Show system events**. Then click the teammate's name under the contact name and choose **Unassign**. | Event lines are back and the chat reads `Unassigned`. |

**Expected result**

- A yellow line `You stepped in · {teammate} is handling this chat` shows above your reply.
- It stays visible when system events are hidden.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no teammate to assign, or no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-msg-12"></a>

#### INB-MSG-12: Viewer can read but not write notes, and opening a chat does not mark it read

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-MSG-12** | high | simple | Viewer | No |

**Learn these features first:** [F28 Internal notes in the chat](#f-internal-notes), [F26 Messages, media and system events](#f-messages)

**Goal:** Check that a viewer can read internal notes but cannot add any, and that a viewer opening a chat does not clear its unread mark.

**Words in this test**

- **Internal note**: A yellow message for your team only. The customer never sees it.

**Before you start**

- You are signed in as a viewer. *How:* Ask your admin for a viewer test login, or ask them to change your role to Viewer for this test and back afterwards.
- A test chat with one internal note and an unread customer message. *How:* Ask an agent to add a note to your test chat. Then send `unread test` from your test phone and do not open the chat as an agent.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | Find the test chat in the list. | Its row has the unread dot. *Picture:* [A conversation row][inbox-row-anatomy], marker 3 |
| 3 | In the conversation list, click the test chat. | The chat opens on the right of the list. |
| 4 | Look at the messages. | The yellow `Internal note` bubble is visible. |
| 5 | At the top-right corner of the chat, click **…** (**More actions**). | A menu opens with the tiles **Star**, **Unread**, **Remind** and **Pause**, then **Label ›**, the **VIEW** group and the **CONTACT** group. *Picture:* [More actions][inbox-thread-more-actions], marker 1 |
| 6 | Under **VIEW**, click **Show internal notes**. | A **Notes** panel opens at the right of the messages, headed `Only your team can see these`, with the box `Add an internal note. Type @ to mention a teammate.` |
| 7 | Look at the bottom of the Notes panel. | There is no note box and no **Add note** button. The notes have no **Edit note** or **Delete note**. |
| 8 | Click another chat, then look at the test chat's row. | The unread dot is still there. |

**Expected result**

- The viewer can read notes but has no way to add, edit or delete them.
- Opening the chat as a viewer does not clear the unread dot.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no viewer login), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-panel"></a>

### Contact panel (right column)

Everything known about the customer, beside the chat. Each section opens and closes on click and starts closed. On wide screens the panel is a column and the app remembers whether you left it open; on smaller screens it slides over the chat.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Hide panel (›) and Refresh contact** | Top-left and top-right of the panel | Hides the panel; reloads everything in it. |
| **Profile and View contact** | Top of the panel | Name, number (click to copy), channel, last message time; opens the contact page. |
| **Consent** | Card under the profile (WhatsApp) | `Opted in` / `Opted out` / `No opt-in`; the chip menu records an opt-in or opts out. |
| **Automation switch** | Same card | Turns flows and AI replies off for a time you pick, or back on. |
| **Khaga AI** | Section under the card | Lead score with confidence and **Ask Khaga to summarise**. Advisory only. |
| **Tags / Labels** | Sections, each with + | Tags on the contact; labels on this chat. |
| **Details / Notes** | Sections, pencil and + | Edit saved fields; add a note about the contact. |
| **Orders, Payments, Leads, Bookings** | Sections lower down | The customer's records, each opening its own page. |
| **Chat history / Flow answers** | Bottom of the panel | Who handled the chat; answers given in flows. |

</details>

<a id="inb-pnl-01"></a>

#### INB-PNL-01: Show, hide and refresh the panel; sections open on click

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-01** | medium | simple | Any | No |

**Learn these features first:** [F41 Profile and View contact](#f-contact-profile)

**Goal:** Check that the contact panel can be shown, hidden and refreshed, that its sections open and close on click, and what is remembered after a reload.

**Words in this test**

- **Contact panel**: The column on the right of an open chat with everything known about the customer.

**Before you start**

- You are signed in (any role). *How:* Any role can run this test.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- Your browser window is wide (a laptop or desktop screen, about 1366 px or wider). *How:* On a narrower window the contact panel slides over the chat instead of sitting beside it. Maximise the browser window.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | In the thread header, click the contact's name. | The contact panel opens or closes on the right. *Picture:* [Thread header][inbox-thread-header], marker 1 |
| 4 | Click the contact's name again. | The panel switches back. |
| 5 | Click the panel button in the thread header (second from the right, just left of **…**). | The panel opens or closes again. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 6 | Make sure the panel is open. At its top-right, click the round arrow (**Refresh contact**). | The arrow spins and the panel reloads with no error. *Picture:* [Contact panel][inbox-contact-panel], marker 1 |
| 7 | In the panel, click the **Tags** row. | The Tags section opens and shows the tag chips, or `No tags yet`. *Picture:* [Contact panel][inbox-contact-panel], marker 4 |
| 8 | Click the **Tags** row again. | The section closes. |
| 9 | Open the **Tags** section once more, then reload the page (press F5). | The chat opens again. The panel is still open, and the Tags section is closed again. |
| 10 | At the top-left of the panel, click **›** (**Hide contact panel**). | The panel closes. |
| 11 | Reload the page (press F5). | The chat opens again and the panel stays closed. |
| 12 | Click the panel button in the thread header to show the panel again. | The panel opens. Leave it open. |

**Expected result**

- The contact name and the panel button both show and hide the panel.
- **Refresh contact** reloads with no error.
- Sections open and close on click; after a reload they start closed.
- On a wide screen the shown/hidden choice of the panel survives a reload.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no wide screen), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-02"></a>

#### INB-PNL-02: Copy number and View contact

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-02** | low | simple | Agent | No |

**Learn these features first:** [F41 Profile and View contact](#f-contact-profile)

**Goal:** Check that the number in the profile copies correctly and **View contact** opens the contact page.

**Words in this test**

- **Contact panel**: The column on the right of an open chat with everything known about the customer.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- Your phone numbers are not masked. *How:* If the number at the top of the panel shows dots (`•••`), masking is on for you. Ask your admin, or run INB-PNL-12 instead.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | At the top of the panel, click the phone number. | A tick shows next to the number: it is copied. *Picture:* [Contact panel][inbox-contact-panel], marker 1 |
| 5 | Open Notepad (or any empty text box outside the Inbox) and press Ctrl+V. | The full number of your test phone is pasted. |
| 6 | In the panel, click **View contact**. | The contact page of your test contact opens in Contacts. |

**Expected result**

- The full number is pasted.
- **View contact** opens the right contact page.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing, mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-03"></a>

#### INB-PNL-03: Record opt-in and opt out

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-03** | high | complex | Agent | No |

**Learn these features first:** [F42 Consent and the Automation switch](#f-consent-automation)

**Goal:** Check that you can record a customer's WhatsApp consent and opt them out from the panel, and that the Inbox shows it.

**Words in this test**

- **Opt-in / opt-out**: Whether the customer agreed to get WhatsApp templates and broadcasts from the business.
- **Toast**: A small message that pops up for a few seconds, usually at the corner of the screen.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- Your test contact shows `No opt-in` next to **Consent**. *How:* Open the contact panel. If it shows `Opted in` or `Opted out`, ask your test lead for a fresh test contact. Use only your own test contact.

**Test data:** Test contact only.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | In the card under the profile, find **Consent**. Read the line under it. | `No opt-in recorded for WhatsApp yet.` and a grey chip `No opt-in ▾`. *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 5 | Click the `No opt-in ▾` chip. | A menu shows **Record opt-in** and **Opt out**. |
| 6 | Click **Record opt-in**. | The question `Only record an opt-in if this customer agreed to receive WhatsApp messages from your business.` appears with **Yes, they agreed** and **Cancel**. |
| 7 | Click **Cancel**. | Nothing changes. Consent still shows `No opt-in`. |
| 8 | Click the chip again, click **Record opt-in**, then click **Yes, they agreed**. | The chip turns green: `Opted in`. The line reads `Since {today} · recorded by a teammate`. A toast says `Consent updated: Opted in`. |
| 9 | Click the `Opted in` chip, then click **Opt out**. | The chip turns red at once: `Opted out`. There is no question. The line reads `Since {today} · set by a teammate`. |
| 10 | Look just above the message box. | A red line reads `Opted out on {today} (set by a teammate). Templates and broadcasts are blocked; you can still reply within the 24-hour window.` |
| 11 | Look at your chat's row in the conversation list. | The row shows the `Opted out` sign (a bell with a line through it) by the name. *Picture:* [Row chips][inbox-row-chips], marker 4 |
| 12 | Undo: click the `Opted out` chip, click **Record opt-in**, then **Yes, they agreed**. | Consent shows `Opted in` again and the red line above the message box is gone. |

**Expected result**

- **Cancel** changes nothing.
- After confirming: `Opted in`, `Since {today} · recorded by a teammate`, toast `Consent updated: Opted in`.
- After **Opt out**: `Opted out` at once, the red opted-out line above the message box and the opted-out sign on the row.
- At the end the contact is `Opted in`. It cannot go back to `No opt-in`, so tell your test lead this contact is used.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no fresh test contact), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-04"></a>

#### INB-PNL-04: STOP and START from the phone change consent

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-04** | critical | complex | Agent | Yes |

**Learn these features first:** [F42 Consent and the Automation switch](#f-consent-automation)

**Goal:** Check that a customer who sends `STOP` is opted out, and `START` opts them back in, and the panel shows it.

**Words in this test**

- **Opt-in / opt-out**: Whether the customer agreed to get WhatsApp templates and broadcasts from the business.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.

**Test data:** Two customer messages: `STOP` and `START`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Note what **Consent** shows now. | One of `Opted in`, `Opted out` or `No opt-in`. *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 5 | On your test phone, send `STOP` to the business number. Wait 30 seconds. | `STOP` appears in the chat. |
| 6 | Click the round arrow at the top-right of the panel (**Refresh contact**). | Consent shows `Opted out` with `Since {today} · customer replied STOP`. A red opted-out line shows above the message box. |
| 7 | On your test phone, send `START`. Wait 30 seconds, then click **Refresh contact** again. | Consent shows `Opted in` with `Since {today} · customer replied START`. The red line is gone. |

**Expected result**

- `STOP` sets `Opted out · customer replied STOP` and shows the red line.
- `START` sets `Opted in · customer replied START` and removes the red line.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-05"></a>

#### INB-PNL-05: Edit details

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-05** | medium | simple | Agent | No |

**Learn these features first:** [F45 Details and contact notes](#f-details-notes)

**Goal:** Check that contact fields can be edited from the panel, a wrong email is refused, and the contact page shows the same values.

**Words in this test**

- **Contact panel**: The column on the right of an open chat with everything known about the customer.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.

**Test data:** Email `sop.test@example.com`, wrong email `sop.test`, Company `SOP Test Co`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Click the **Details** row to open it. | Saved fields show, for example Phone, Email and First seen. A link such as `11 more fields ›` may show at the bottom. *Picture:* [Details and Notes opened][inbox-contact-details], marker 1 |
| 5 | If there is a `… more fields ›` link, click it. | Every field shows. Empty ones read `Not set`. The link now reads **Show fewer**. |
| 6 | Click the pencil next to **Details** (**Edit details**). | A form opens with Name, Email, Company and your workspace's fields, and **Save** / **Cancel**. There is no box for the phone number. |
| 7 | Write down the current Email and Company. Set Email to `sop.test` and click **Save**. | The save is refused with an error such as `Invalid email address`. Nothing is changed. |
| 8 | Set Email to `sop.test@example.com` and Company to `SOP Test Co`. Click **Save**. | The form closes. **Details** shows the new email and company. |
| 9 | At the top of the panel, click **View contact**. | The contact page shows the same email and company. |
| 10 | Undo: go back to the chat, click the pencil again, put back the old Email and Company, click **Save**. | Details shows the old values. |

**Expected result**

- The phone number cannot be edited in the form.
- A wrong email is refused and nothing changes.
- Saved values show in Details and on the contact page.
- The old values are back at the end.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing, mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-06"></a>

#### INB-PNL-06: Timed pause with the Automation switch

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-06** | critical | complex | Agent | Yes |

**Learn these features first:** [F42 Consent and the Automation switch](#f-consent-automation)

**Goal:** Check that switching **Automation** off stops Khaga AI replies in a chat, and switching it back on brings them back.

**Words in this test**

- **Automation**: Things the system sends by itself: flows and Khaga AI replies. The **Automation** switch in the contact panel turns them on or off for one chat.
- **Contact panel**: The column on the right of an open chat with everything known about the customer.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- In your test chat the contact panel shows **Automation** `Flows and AI replies are on`, and nobody is assigned. *How:* If the switch is off, click it once to turn automation back on. If a teammate name shows under the contact name in the thread header, open that menu and click **Unassign**. If Khaga AI does not reply in your workspace at all, ask your admin.

**Test data:** Two customer messages: `paused?` and `resumed?`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | In the card under the profile, find **Automation**. | It reads `Flows and AI replies are on` and the switch is on. *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 5 | Click the **Automation** switch. | A menu **PAUSE AUTOMATIONS** opens: `30 minutes`, `1 hour`, `3 hours`, `6 hours`, `12 hours`, `1 day`, `Until I resume`, and a tick box **All of this contact's conversations**. |
| 6 | Leave the tick box empty and click `30 minutes`. | The row reads `Paused · until {time about 30 minutes from now}` and the switch is off. Just under the thread header a line reads `Automation paused for this chat.` |
| 7 | Hover over the `Paused · until …` line. | It shows `Paused by {your name} · until {date, time}`. |
| 8 | On your test phone, send `paused?` to the business number. Wait 30 seconds. | `paused?` appears in the chat. No AI reply arrives. *Tip:* Khaga AI normally answers typed text within a few seconds. |
| 9 | Click the **Automation** switch again (**Resume**). | The row reads `Flows and AI replies are on`. The `Automation paused for this chat.` line under the thread header is gone. |
| 10 | On your test phone, send `resumed?`. Wait 30 seconds. | An AI reply arrives on your phone and shows in the chat. |
| 11 | Check the **Automation** row once more. | It reads `Flows and AI replies are on`. Leave it on. |

**Expected result**

- Switching off shows the pause lengths and the contact-wide tick box.
- While paused the row reads `Paused · until {time}` and no AI reply is sent.
- After switching back on, Khaga AI answers again.
- Automation is on at the end.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test phone, Khaga AI not active), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-07"></a>

#### INB-PNL-07: Labels: create, apply, delete

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-07** | high | complex | Admin | No |

**Learn these features first:** [F44 Tags and Labels](#f-tags-labels)

**Goal:** Check that a label can be created and applied from the panel, a duplicate name is refused, and deleting it removes it everywhere.

**Words in this test**

- **Label**: A coloured tag on a conversation (not on the contact). Labels also show as folders in the folder rail.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- The workspace has fewer than 20 labels. *How:* Open the folder rail with **»** and count the label rows. If there are 20, ask your admin.

**Test data:** Label name `sop-temp`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Click **+** next to **Labels**. | The label picker opens with every label as a chip, and **Manage labels**. *Picture:* [Khaga AI, Tags and Labels opened][inbox-contact-khaga], marker 3 |
| 5 | Click **Manage labels**. | A form shows a **Label name** box, nine colours and **Add label**. |
| 6 | Type `sop-temp`, choose Green and click **Add label**. | `sop-temp` is created and is now on this chat. It shows under **Labels** in the panel. |
| 7 | Type `SOP-TEMP` as the name and click **Add label**. | The message `A label with this name already exists.` appears. No second label is added. |
| 8 | Look at your chat's row in the conversation list. | The row shows a `sop-temp` chip with a green dot. |
| 9 | Open the folder rail (click **»** at its bottom if it is folded). | `sop-temp` is listed among the labels. *Picture:* [Folder rail (open)][inbox-folder-rail-expanded], marker 6 |
| 10 | In the panel's label picker, click the `sop-temp` chip. | The label is taken off this chat. The row no longer shows it. |
| 11 | Undo: in **Manage labels**, click the bin next to `sop-temp` (**Delete label sop-temp**). | The question `Delete the label "sop-temp"? It is removed from every conversation.` appears. |
| 12 | Click **Delete**. | `sop-temp` disappears from the picker and from the folder rail. |

**Expected result**

- The label is created, applied and listed in the folder rail.
- The duplicate is refused: `A label with this name already exists.`
- Clicking the chip takes the label off.
- After delete the label is gone from the picker and the rail.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (20 labels already exist), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-08"></a>

#### INB-PNL-08: Tags follow the contact

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-08** | medium | simple | Agent | No |

**Learn these features first:** [F44 Tags and Labels](#f-tags-labels)

**Goal:** Check that a tag added in the panel is stored on the contact and can be taken off again.

**Words in this test**

- **Tag**: A word stored on the contact (not on one chat). Segments, broadcasts and routing rules use tags.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- A tag `sop-test` exists in the workspace. *How:* Ask your admin to create it in Settings → Fields & tags.

**Test data:** Tag `sop-test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Click **+** next to **Tags** (**Manage tags**). | Every workspace tag shows as a chip. *Picture:* [Khaga AI, Tags and Labels opened][inbox-contact-khaga], marker 2 |
| 5 | Click `sop-test`. | It gets a tick and shows under **Tags**. The count goes up by one. |
| 6 | In the folder rail, open **Tags** and click `sop-test`. | The list shows your test chat. *Picture:* [Folder rail (folded)][inbox-folder-rail], marker 6 |
| 7 | Click **All** in the folder rail. Open your test chat again, then click **View contact** in the panel. | The contact page shows the `sop-test` tag. |
| 8 | Undo: go back to the chat. Click **+** next to **Tags** and click `sop-test` again. | The tag is gone from the panel. |

**Expected result**

- The tag shows in the panel and on the contact page, and the Tags folder finds the chat.
- Clicking it again takes it off.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no `sop-test` tag), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-09"></a>

#### INB-PNL-09: Contact note is separate from internal notes

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-09** | medium | simple | Agent | No |

**Learn these features first:** [F45 Details and contact notes](#f-details-notes)

**Goal:** Check that a note added in the panel is stored on the contact and does not appear as an internal note in the chat.

**Words in this test**

- **Internal note**: A yellow message inside one chat, written in **Note** mode of the message box. Only the team sees it.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.

**Test data:** Note text `Prefers Telugu`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Click **+** next to **Notes**. | The Notes section opens with the box `Add a note...` and an arrow button. *Picture:* [Details and Notes opened][inbox-contact-details], marker 2 |
| 5 | Type `Prefers Telugu` and click the arrow. | The note is listed on an amber card with `You ·` and the time. |
| 6 | Look at the chat in the middle of the screen. | No yellow `Prefers Telugu` note is in the chat. |
| 7 | In the thread header click **…** (**More actions**), then **Show internal notes**. | The chat's notes panel opens. `Prefers Telugu` is not in it. *Picture:* [Thread header][inbox-thread-header], marker 6 |
| 8 | Close the notes panel. In the contact panel, click **View contact**. | The contact page lists the note `Prefers Telugu`. |

**Expected result**

- The note shows in the panel and on the contact page.
- It does not appear in the chat or the internal notes panel.
- There is no edit or delete for it in the panel. Tell your test lead the note stays on the test contact.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing, mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-10"></a>

#### INB-PNL-10: Chat history records handling; Flow answers shown

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-10** | medium | simple | Agent | No |

**Learn these features first:** [F47 Chat history and Flow answers](#f-chat-history)

**Goal:** Check that **Chat history** lists assign, resolve and reopen events, and that **Flow answers** opens.

**Words in this test**

- **Contact panel**: The column on the right of an open chat with everything known about the customer.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Note who the assignee is now. In the thread header click the assignee name (under the contact name) and pick yourself. | You are the assignee. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 5 | Click the ✓ button (**Resolve**) in the thread header, then click it again (**Reopen**). | The chat is resolved, then reopened. *Picture:* [Thread header][inbox-thread-header], marker 4 |
| 6 | Scroll down the panel and click **Chat history**. | Lines such as `{you} took this chat` or `Assigned to {you} by {you}`, `Resolved by {you}` and `Reopened by {you}`, newest first, each with a time. *Picture:* [Business sections and Chat history][inbox-contact-history], marker 5 |
| 7 | If you see `Show all …`, click it. | Every line shows. The link reads `Show less`. |
| 8 | Click **Flow answers**. | Answers from flows show by flow, or `No saved flow answers for this contact.` *Picture:* [Business sections and Chat history][inbox-contact-history], marker 6 |
| 9 | Undo: open the assignee menu and put back the assignee you noted (or click **Unassign** if there was none). | The chat is back as it was. **Chat history** adds a line for the change. |

**Expected result**

- Assign, resolve and reopen each add a line, newest first.
- `Show all …` shows every line.
- Flow answers shows answers or the empty text.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing, mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-11"></a>

#### INB-PNL-11: Orders, payments, leads and bookings link out

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-11** | medium | simple | Agent | No |

**Learn these features first:** [F46 Orders, Payments, Leads and Bookings](#f-business)

**Goal:** Check that the business sections in the panel show this customer's records and open them.

**Words in this test**

- **Contact panel**: The column on the right of an open chat with everything known about the customer.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You know a test contact with at least one order. *How:* Ask your test lead. Use only a test contact.

**Test data:** Test contact with an order.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click the test contact's chat. | The chat opens. |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Scroll down the panel and click **Orders**. | The newest orders show with `Order …`, amount, status pill and date, then `See all …`. *Picture:* [Business sections and Chat history][inbox-contact-history], marker 1 |
| 5 | Click an order. | The order opens in the Store. |
| 6 | Go back to the chat. In **Orders**, click `See all …`. | The contact page opens at its orders. |
| 7 | Go back to the chat. Click **Payments**, then **Leads**. | Each opens and shows rows with status pills, or `No payments yet` / `No leads yet`. *Picture:* [Business sections and Chat history][inbox-contact-history], marker 2, 3 |
| 8 | Click **Bookings**. | The section opens with the contact's bookings (or none) and a **+**. *Picture:* [Business sections and Chat history][inbox-contact-history], marker 4 |

**Expected result**

- Orders, Payments and Leads show the contact's records with status pills, or the empty text.
- An order opens in the Store; `See all …` opens the contact page.
- Bookings opens.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no test contact with an order), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-12"></a>

#### INB-PNL-12: Masked member sees a masked number

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-12** | critical | complex | Agent | Yes |

**Learn these features first:** [F41 Profile and View contact](#f-contact-profile), [F49 Roles, visibility and small screens](#f-roles-access)

**Goal:** Check that an agent with phone masking sees masked numbers with no copy, can still reply, and can search a number only by its last digits.

**Words in this test**

- **Phone masking**: An admin setting that hides customer numbers from one teammate, for example `+91 98•••••210`.

**Before you start**

- You are signed in as an agent with phone masking on. *How:* Ask your admin to turn on phone masking for your test agent account, and to turn it off again after the test.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- The 24-hour window of your test chat is open. *How:* Send `hi` from your test phone just before the test.

**Test data:** Reply `masked agent test`. The last 4 digits and the last 6 digits of your test number.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | Look at your test chat's row in the conversation list. | If a number shows, it is masked, like `+91 98•••••210`. |
| 3 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 4 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 5 | Look at the number at the top of the panel, then click it. | The number is masked. Clicking it copies nothing (no tick). *Picture:* [Contact panel][inbox-contact-panel], marker 1 |
| 6 | Open **Details**. | Phone is masked and has no copy button. *Picture:* [Details and Notes opened][inbox-contact-details], marker 1 |
| 7 | Click in the message box, type `masked agent test` and press Enter. | The reply shows in the chat and arrives on your test phone. |
| 8 | In the search box `Search conversations...`, type the last 4 digits of your test number. | Your test chat is found. |
| 9 | Clear the box and type the last 6 digits. | No chat is found. |
| 10 | Undo: clear the search box. In the contact panel, if **Automation** reads `Paused …`, click the switch to turn it back on. If you became the assignee, open the assignee menu in the thread header and click **Unassign**. | `Flows and AI replies are on` and the chat is as it was. |

**Expected result**

- The number is masked in the list and the panel, with no copy.
- The reply is delivered normally.
- Search finds the chat by the last 4 digits only.
- Your admin turns masking off after the test.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (masking not set for your account), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-pnl-13"></a>

#### INB-PNL-13: Khaga AI lead score and summary

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-PNL-13** | medium | simple | Agent | No |

**Learn these features first:** [F43 Khaga AI lead score and summary](#f-khaga-panel)

**Goal:** Check that the Khaga AI section shows a lead score marked as advisory, and that **Ask Khaga to summarise** shows a summary above the message box.

**Words in this test**

- **Lead score**: Khaga AI's guess (0–100) of how likely the chat leads to a sale, with how sure it is (confidence).

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- Your test chat has a few customer messages. *How:* Send two or three messages from your test phone first, for example `what is the price?`.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Click the **Khaga AI** row in the panel. | The section opens. It shows a score card such as `Hot lead · Pricing` and `82/100 · 70% confidence`, or `Not scored (keyword match only) · 30% confidence`, or `No assessment yet. One is made after the customer's next message.` *Picture:* [Khaga AI, Tags and Labels opened][inbox-contact-khaga], marker 1 |
| 5 | Hover the small info icon on the score card. | It ends with `Advisory only. Check before acting; nothing is changed or sent automatically.` |
| 6 | Click the round arrow in the section (**Refresh assessment**). | A toast says `Assessment queued. Check back in a minute.` (or a clear error such as `Too many requests. Try again in a minute.`). |
| 7 | Click **Ask Khaga to summarise**. | The button reads `Khaga is reading the chat…`, then a **Khaga summary** card appears above the message box. The panel says `The summary is below the conversation.` |
| 8 | Read the summary card, then click its X (**Close**). | The card closes. Nothing was sent to the customer. |
| 9 | Click the **Khaga AI** row again. | The section closes. A small chip such as `Hot 82` may show on the row. |

**Expected result**

- The section shows a score with confidence (or a clear "not scored" text) and the advisory note.
- The summary appears above the message box, not in the panel.
- Nothing is sent to the customer.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI section missing: the workspace may have it off), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-rules"></a>

### Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications

These rules have no button in the Inbox, but you see their effects all day: away replies, `Overdue` chips, chats closing by themselves, chats assigned automatically, notifications. Owners and admins set them in **Settings → Inbox**. These tests read the current values and wait for them; they do not change them (only INB-RULE-08 adds one test rule and deletes it).

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Working hours** | Settings → Inbox → Hours | Time zone and opening hours per weekday. All days closed = always open. |
| **Away message** | Settings → Inbox → Away reply | Sent once per closed period to a customer who writes outside hours, unless a bot or flow answered. |
| **First reply target (minutes)** | Settings → Inbox | Wait limit for the first reply from a person; late chats show `Overdue …` and notify the assignee, owners and admins. |
| **Auto-resolve after (hours)** | Settings → Inbox | Closes idle chats where your team spoke last. |
| **Reply target (minutes)** | Settings → Inbox → Reply time | A separate workspace reply target, 1–1440 minutes, **Save target**. |
| **Routing rules** | Settings → Inbox → Routing | Assign new chats by words, tags, number, channel or time. First matching rule wins. |
| **Automatic assignment and limits** | Settings → Inbox → Assignment | Off, Evenly or By rules; most open chats per agent. |
| **Automations after an agent replies** | Settings → Inbox | How long automation stays paused after a person replies. |
| **Notifications bell** | Top-right of the screen | New messages in your chats, mentions, first reply overdue, reminders. |

</details>

<a id="inb-rule-01"></a>

#### INB-RULE-01: Away message is sent once outside working hours

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-01** | critical | complex | Owner | Yes |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings)

**Goal:** Check that a customer who writes outside working hours gets the away message once, not once per message.

**Words in this test**

- **Away message**: A fixed text the system sends to a customer who writes outside working hours.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You do not change any setting in this test. *How:* Settings → Inbox works for the whole workspace and every real customer. This test only reads the current values and waits for them. If a value this test needs is Off, mark **Blocked**.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- In your test chat **Automation** reads `Flows and AI replies are on` and nobody is assigned. *How:* Open the contact panel. If the switch is off, click it to turn it on. If a name shows under the contact name in the thread header, open that menu and click **Unassign**. A paused chat gets no away message.
- You run this outside the working hours set in Settings → Inbox, and no away message was sent to your test chat in this closed period yet. *How:* Check the hours in step 2. For example, if today is open 9:00–21:00, run this after 21:00. Use a night when INB-RULE-03 was not run, or another test phone.

**Test data:** Two photos sent from your test phone (Khaga AI does not answer photos, so the away message can be seen).

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the app sidebar on the far left, click **Settings** (near the bottom), then click **Inbox**. | The page `Inbox` opens: "Hours, away reply, reply time and who gets each chat." Jump pills show at the top: **Hours** · **Away reply** · **Reply time** · **Routing** · **Assignment**. *Picture:* [Settings → Inbox][inbox-settings-hours] |
| 3 | Click the **Hours** pill and the **Away reply** pill. Read the hours for today and the **Away message** setting. Do not change anything. | The current time (shown next to **Time zone**) is outside today's hours, and **Away message** is on with a text. If not, stop and mark **Blocked**. |
| 4 | On your test phone, send a photo to the business number. Wait 1 minute. | The away message text arrives on your phone. |
| 5 | Go to [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) so no chat is open. Do not open your test chat. Look at your test chat's row. | The last message preview is the away message. |
| 6 | On your test phone, send a second photo. Wait 2 minutes. | No second away message arrives. |
| 7 | Open your test chat and the contact panel. | The chat shows two photos and one away message. |
| 8 | Clean up: in the contact panel, if **Automation** reads `Paused …`, click the switch to turn it back on. If you became the assignee, open the assignee menu in the thread header and click **Unassign**. | `Flows and AI replies are on` and nobody is assigned. |

**Expected result**

- The away message is sent once for the first message outside hours.
- No second away message in the same closed period.
- No setting was changed.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (away message off, or not outside working hours), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-02"></a>

#### INB-RULE-02: No away message inside working hours

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-02** | high | simple | Owner | Yes |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings)

**Goal:** Check that no away message is sent when the customer writes during working hours.

**Words in this test**

- **Away message**: A fixed text the system sends to a customer who writes outside working hours.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You do not change any setting in this test. *How:* Settings → Inbox works for the whole workspace and every real customer. This test only reads the current values and waits for them. If a value this test needs is Off, mark **Blocked**.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- In your test chat **Automation** reads `Flows and AI replies are on` and nobody is assigned. *How:* Open the contact panel. If the switch is off, click it to turn it on. If a name shows under the contact name in the thread header, open that menu and click **Unassign**. A paused chat gets no away message.
- You run this inside today's working hours, and **Away message** is on. *How:* Check both in Settings → Inbox (step 2).

**Test data:** One photo sent from your test phone.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the app sidebar on the far left, click **Settings** (near the bottom), then click **Inbox**. | The page `Inbox` opens: "Hours, away reply, reply time and who gets each chat." Jump pills show at the top: **Hours** · **Away reply** · **Reply time** · **Routing** · **Assignment**. *Picture:* [Settings → Inbox][inbox-settings-hours] |
| 3 | Click the **Hours** pill and the **Away reply** pill. Read the values. Do not change anything. | The current time is inside today's hours and **Away message** is on. If not, stop and mark **Blocked**. |
| 4 | On your test phone, send a photo to the business number. Wait 2 minutes. | No away message arrives. |
| 5 | Go to [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) so no chat is open. Do not open your test chat. Look at your test chat's row. | The last message preview is your photo, not an away message. |

**Expected result**

- No away message inside working hours.
- No setting was changed.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (away message off), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-03"></a>

#### INB-RULE-03: No away message when Khaga AI answered

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-03** | high | simple | Owner | Yes |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F42 Consent and the Automation switch](#f-consent-automation)

**Goal:** Check that when Khaga AI answers outside hours, the away message is not sent as well.

**Words in this test**

- **Away message**: A fixed text the system sends to a customer who writes outside working hours.
- **Automation**: Things the system sends by itself: flows and Khaga AI replies. The **Automation** switch in the contact panel turns them on or off for one chat.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You do not change any setting in this test. *How:* Settings → Inbox works for the whole workspace and every real customer. This test only reads the current values and waits for them. If a value this test needs is Off, mark **Blocked**.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- In your test chat **Automation** reads `Flows and AI replies are on` and nobody is assigned. *How:* Open the contact panel. If the switch is off, click it to turn it on. If a name shows under the contact name in the thread header, open that menu and click **Unassign**. A paused chat gets no away message.
- You run this outside working hours, with **Away message** on and Khaga AI replying to typed text in your workspace. *How:* Check the hours in Settings → Inbox. Ask your admin whether Khaga AI auto-replies. Use a night when INB-RULE-01 was not run, or another test phone.

**Test data:** Customer message `are you open?`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | On your test phone, send `are you open?` to the business number. Wait 1 minute. | A Khaga AI reply arrives on your phone. No away message arrives. |
| 3 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 4 | Read the chat. | Your question and the AI's answer. No away message. |

**Expected result**

- Only the AI reply is sent; no away message.
- No setting was changed.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not active, away message off, or inside working hours), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-04"></a>

#### INB-RULE-04: First reply overdue: chip, alert, and a reply clears it

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-04** | critical | complex | Owner | Yes |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F18 Row chips: Bot, Assigned, Resolved, Opted out, Overdue](#f-row-chips)

**Goal:** Check that a chat waiting past the first reply target shows `Overdue …`, sends a `First reply overdue` notification, and that a reply from a person clears it.

**Words in this test**

- **First reply target**: The minutes a customer may wait for the first reply from a person. When it is missed the row shows `Overdue …`.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You do not change any setting in this test. *How:* Settings → Inbox works for the whole workspace and every real customer. This test only reads the current values and waits for them. If a value this test needs is Off, mark **Blocked**.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- **First reply target (minutes)** has a value (not Off). Note it, for example 10. *How:* Settings → Inbox → **Away reply** area. If it is empty (Off), mark **Blocked**.
- Your test chat is resolved, nobody is assigned, and its **Automation** is switched off (`Until I resume`). *How:* The clock starts again only when a customer writes in a resolved chat, and it does not run while a bot handles the chat. Open the chat: click **Unassign** in the assignee menu, switch **Automation** off with `Until I resume`, then click ✓ (**Resolve**).

**Test data:** Customer message `sla test`. Reply `on it`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | Go to [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) so no chat is open. Do not open your test chat. On your test phone, send `sla test`. | Your test chat moves to the top. Its row shows a small `Reply in …` chip. |
| 3 | Wait until the target time plus 2 minutes has passed. Do not open the chat. | The row shows a red `Overdue …` chip. *Picture:* [Row chips][inbox-row-chips], marker 5 |
| 4 | Click the bell at the top-right of the screen. | A notification `First reply overdue` is listed: "A conversation has waited more than {N} minutes for a first reply." *Picture:* [Header bar: right side][inbox-header-right], marker 6 |
| 5 | Click the notification. | Your test chat opens. |
| 6 | Type `on it` in the message box and press Enter. | The reply arrives on your phone. The `Overdue` chip disappears from the row. |
| 7 | Clean up: in the contact panel, if **Automation** reads `Paused …`, click the switch to turn it back on. If you became the assignee, open the assignee menu in the thread header and click **Unassign**. | `Flows and AI replies are on` and nobody is assigned. |

**Expected result**

- `Reply in …`, then a red `Overdue …` chip on the row.
- A `First reply overdue` notification for you (owners, admins and the assignee get it).
- A reply from a person clears the chip.
- No setting was changed.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (first reply target is Off), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-06"></a>

#### INB-RULE-06: Auto-resolve after the idle period

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-06** | critical | complex | Owner | Yes |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F47 Chat history and Flow answers](#f-chat-history)

**Goal:** Check that a chat where your team spoke last is resolved by itself after the set hours.

**Words in this test**

- **Auto-resolve**: The system closes a chat by itself when your team spoke last and nothing happened for the set number of hours.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You do not change any setting in this test. *How:* Settings → Inbox works for the whole workspace and every real customer. This test only reads the current values and waits for them. If a value this test needs is Off, mark **Blocked**.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- **Auto-resolve after (hours)** has a value (not Off). Note it, for example 24. *How:* Settings → Inbox. If it is empty (Off), mark **Blocked**. This test takes that many hours.

**Test data:** Reply `Thanks, all done`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | On your test phone, send `hi`. Open your test chat and reply `Thanks, all done`. Write down the time. | Your reply is the last message. |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Switch **Automation** off and pick `Until I resume`, so no flow or AI writes later. | The row reads `Paused · until resumed`. *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 5 | Come back after the auto-resolve time plus 10 minutes. Do not write in the chat in between. Look at the chat's row. | The row shows `Resolved`. *Picture:* [Row chips][inbox-row-chips], marker 3 |
| 6 | Open the chat and the contact panel. Click **Chat history**. | The newest line is `Resolved automatically`. *Picture:* [Business sections and Chat history][inbox-contact-history], marker 5 |
| 7 | On your test phone, send `back again`. | The chat reopens. **Chat history** adds `Reopened when the customer wrote`. |
| 8 | Clean up: in the contact panel, if **Automation** reads `Paused …`, click the switch to turn it back on. If you became the assignee, open the assignee menu in the thread header and click **Unassign**. | `Flows and AI replies are on` and nobody is assigned. |

**Expected result**

- The chat is resolved after the set hours (checked every 5 minutes).
- Chat history shows `Resolved automatically`, then `Reopened when the customer wrote`.
- No setting was changed.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (auto-resolve is Off), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-07"></a>

#### INB-RULE-07: A waiting customer is never auto-resolved

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-07** | high | simple | Owner | Yes |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings)

**Goal:** Check that a chat where the customer spoke last stays open after the auto-resolve time.

**Words in this test**

- **Automation**: Things the system sends by itself: flows and Khaga AI replies. The **Automation** switch in the contact panel turns them on or off for one chat.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You do not change any setting in this test. *How:* Settings → Inbox works for the whole workspace and every real customer. This test only reads the current values and waits for them. If a value this test needs is Off, mark **Blocked**.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- **Auto-resolve after (hours)** has a value (not Off), and your test chat's **Automation** is switched off (`Until I resume`). *How:* With automation off, Khaga AI does not answer, so the customer stays the last to write.

**Test data:** Customer message `still waiting`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | On your test phone, send `still waiting`. Do not reply from the Inbox. | The customer's message is the last one in the chat. |
| 3 | Come back after the auto-resolve time plus 10 minutes. Look at your test chat's row. | The row does not show `Resolved`. The chat is still open. |
| 4 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 5 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 6 | Clean up: in the contact panel, if **Automation** reads `Paused …`, click the switch to turn it back on. If you became the assignee, open the assignee menu in the thread header and click **Unassign**. | `Flows and AI replies are on` and nobody is assigned. |

**Expected result**

- The chat is still open after the auto-resolve time.
- No setting was changed.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (auto-resolve is Off), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-08"></a>

#### INB-RULE-08: Routing rule assigns a new chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-08** | critical | complex | Admin | Yes |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F47 Chat history and Flow answers](#f-chat-history)

**Goal:** Check that a routing rule assigns a matching chat to the chosen member.

**Words in this test**

- **Routing rule**: A rule that gives a new chat to a teammate automatically when its conditions match.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- Your admin agreed that you may add one test routing rule for a few minutes. *How:* The rule only matches the made-up word `sop-route`, so real customers are not affected. You delete it at the end.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- Your test chat is unassigned and its **Automation** is switched off (`Until I resume`). *How:* Rules only run for chats with no assignee and no bot handling them. Unassign in the thread header; switch **Automation** off in the contact panel.

**Test data:** Rule name `SOP route test`, keyword `sop-route`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the app sidebar on the far left, click **Settings** (near the bottom), then click **Inbox**. | The page `Inbox` opens: "Hours, away reply, reply time and who gets each chat." Jump pills show at the top: **Hours** · **Away reply** · **Reply time** · **Routing** · **Assignment**. *Picture:* [Settings → Inbox][inbox-settings-hours] |
| 3 | Click the **Assignment** pill. Check which **AUTOMATIC ASSIGNMENT** option is chosen. Do not change it. | `By rules: use your routing rules` is chosen. If not, stop and mark **Blocked**. *Picture:* [Settings → Inbox: reply time, routing and assignment][inbox-settings-reply-time] |
| 4 | Click the **Routing** pill, then **+ Add rule**. | The **New routing rule** sheet opens. |
| 5 | Name it `SOP route test`. In **Message contains any of** type `sop-route`. Under **Assign to** choose **One member** and pick yourself. Save the rule. | The rule is listed and switched on. |
| 6 | If other rules are listed above it, open its **⋯** menu and click **Move up** until it is first. | Your rule is at the top. |
| 7 | On your test phone, send `sop-route please`. Wait 30 seconds. | Your test chat now shows you as the assignee and the `Assigned` chip. |
| 8 | Open the chat and the contact panel, then **Chat history**. | The newest line is `Assigned to {you} automatically`. *Picture:* [Business sections and Chat history][inbox-contact-history], marker 5 |
| 9 | Undo: in Settings → Inbox → Routing, open the rule's **⋯** → **Delete rule** and confirm. In the chat, unassign yourself and switch **Automation** back on. | The rule is gone and everything is back as before. |

**Expected result**

- The chat is assigned to you automatically.
- Chat history shows `Assigned to {you} automatically`.
- The rule is deleted and the chat is back as before.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no admin agreement), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-09"></a>

#### INB-RULE-09: Notification for a new message in my chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-09** | high | simple | Agent | Yes |

**Learn these features first:** [F10 Notifications, theme and account menu](#f-app-header), [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings)

**Goal:** Check that you get a bell notification when a customer writes in a chat assigned to you.

**Words in this test**

- **Notification bell**: The bell at the top-right of the screen. The number shows unread notifications.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- Your test chat is assigned to you. *How:* In the thread header click the assignee name and pick yourself.

**Test data:** Customer message `bell test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Go to [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) so no chat is open. Do not open your test chat. Note the number on the bell at the top-right. | The bell shows a number, or none. *Picture:* [Header bar: right side][inbox-header-right], marker 6 |
| 2 | On your test phone, send `bell test`. Wait 30 seconds. | The bell number goes up by one. |
| 3 | Click the bell. | A notification about a new message in your test chat is listed. |
| 4 | Click the notification. | Your test chat opens. |

**Expected result**

- A notification arrives for the new message and opens the chat.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (in-app notifications turned off in your notification settings), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-10"></a>

#### INB-RULE-10: Unread is shared by the team

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-10** | high | simple | Agent | Yes |

**Learn these features first:** [F17 Reading a conversation row](#f-row-anatomy), [F49 Roles, visibility and small screens](#f-roles-access)

**Goal:** Check that when one agent opens an unread chat it becomes read for every teammate.

**Words in this test**

- **Unread**: A chat with customer messages nobody has opened yet. Its name is bold in the list.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- A second agent account is signed in on another browser or computer. *How:* Ask a teammate, or your test lead for a second test agent account. It must be an agent, not a viewer: a viewer opening a chat does not mark it read.

**Test data:** Customer message `unread test`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | On both computers: Go to [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) so no chat is open. Do not open your test chat. | Both see the conversation list. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | On your test phone, send `unread test`. | On both computers your test chat shows a bold name. *Picture:* [A conversation row][inbox-row-anatomy], marker 3 |
| 3 | On the first computer, click your test chat. | The chat opens and the name is no longer bold. |
| 4 | Look at the second computer (reload if needed). | The test chat is no longer bold there either. |

**Expected result**

- Opening the chat on one account marks it read for the whole team.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no second agent account), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-12"></a>

#### INB-RULE-12: No reply-time chip while a bot handles the chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-12** | high | complex | Owner | Yes |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F42 Consent and the Automation switch](#f-consent-automation), [F18 Row chips: Bot, Assigned, Resolved, Opted out, Overdue](#f-row-chips)

**Goal:** Check that the first reply clock does not run while Khaga AI handles the chat, and runs once automation is paused and a person is needed.

**Words in this test**

- **First reply target**: The minutes a customer may wait for the first reply from a person. When it is missed the row shows `Overdue …`.
- **Automation**: Things the system sends by itself: flows and Khaga AI replies. The **Automation** switch in the contact panel turns them on or off for one chat.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You do not change any setting in this test. *How:* Settings → Inbox works for the whole workspace and every real customer. This test only reads the current values and waits for them. If a value this test needs is Off, mark **Blocked**.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- In your test chat the contact panel shows **Automation** `Flows and AI replies are on`, and nobody is assigned. *How:* If the switch is off, click it once to turn automation back on. If a teammate name shows under the contact name in the thread header, open that menu and click **Unassign**. If Khaga AI does not reply in your workspace at all, ask your admin.
- **First reply target (minutes)** has a value (not Off). Note it. *How:* Settings → Inbox. If it is Off, mark **Blocked**.
- Your test chat is resolved. *How:* Open it and click ✓ (**Resolve**) in the thread header, so the next customer message starts a new cycle.

**Test data:** Customer messages `price please` and `talk to a person`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | Go to [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) so no chat is open. Do not open your test chat. On your test phone, send `price please`. Wait until the target time plus 2 minutes. | Khaga AI replies. The row shows the `Bot` chip and no `Reply in` or `Overdue` chip. *Picture:* [Row chips][inbox-row-chips], marker 1, 5 |
| 3 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 4 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 5 | Switch **Automation** off and pick `Until I resume`. Then go back to the Inbox with no chat open. | The row of the test chat no longer shows `Bot`. *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 6 | On your test phone, send `talk to a person`. Wait until the target time plus 2 minutes. Do not open the chat. | Your test chat shows a red `Overdue …` chip. |
| 7 | Open the chat and reply `a person is here`. | The `Overdue` chip disappears. |
| 8 | Clean up: in the contact panel, if **Automation** reads `Paused …`, click the switch to turn it back on. If you became the assignee, open the assignee menu in the thread header and click **Unassign**. | `Flows and AI replies are on` and nobody is assigned. |

**Expected result**

- No reply clock while the bot handles the chat.
- Once automation is paused and the customer writes, the clock runs and goes overdue.
- No setting was changed; the chat is back as before.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not active, or first reply target Off), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-13"></a>

#### INB-RULE-13: Settings → Inbox shows every section

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-13** | medium | simple | Admin | No |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings)

**Goal:** Check that an admin can open Settings → Inbox and reach every part from the jump pills. Nothing is changed.

**Words in this test**

- **Jump pill**: A small round button at the top of a settings page that scrolls to one part of it.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- You do not change any setting in this test. *How:* Settings → Inbox works for the whole workspace and every real customer. This test only reads the current values and waits for them. If a value this test needs is Off, mark **Blocked**.

**Test data:** None. Do not save anything.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the app sidebar on the far left, click **Settings** (near the bottom), then click **Inbox**. | The page `Inbox` opens: "Hours, away reply, reply time and who gets each chat." Jump pills show at the top: **Hours** · **Away reply** · **Reply time** · **Routing** · **Assignment**. *Picture:* [Settings → Inbox][inbox-settings-hours] |
| 3 | Click the **Hours** pill. | `WORKING HOURS AND AWAY MESSAGE`: **Time zone** with the local time, and one row per weekday with a switch and times (or `Closed`). *Picture:* [Settings → Inbox][inbox-settings-hours] |
| 4 | Click the **Away reply** pill. | The **Away message** setting and text, **First reply target (minutes)** and **Auto-resolve after (hours)**. If Instagram is connected: **Send the away message on Instagram**. |
| 5 | Click the **Reply time** pill. | `REPLY TIME` with **Reply target (minutes)**, "Enter a whole number from 1 to 1440 minutes." and **Save target**. *Picture:* [Settings → Inbox: reply time, routing and assignment][inbox-settings-reply-time] |
| 6 | Click the **Routing** pill. | `ROUTING RULES` with **+ Add rule** and the rules, or `No rules yet. Conversations stay unassigned until someone picks them up.` Below it, `AUTOMATIONS AFTER AN AGENT REPLIES` with **Resume automations** and **Save**. |
| 7 | Click the **Assignment** pill. | `AUTOMATIC ASSIGNMENT` with `Off: leave new conversations unassigned`, `Evenly: spread new conversations across online agents` and `By rules: use your routing rules`, then `MOST OPEN CONVERSATIONS PER AGENT` with one row per teammate (`… open now`, **No limit**, **Save**). |
| 8 | Leave the page without saving. | Nothing changed. |

**Expected result**

- Every jump pill scrolls to its part.
- All sections listed above are present with their controls.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing, mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-14"></a>

#### INB-RULE-14: Your reply pauses automation and claims the chat

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-14** | high | complex | Agent | Yes |

**Learn these features first:** [F42 Consent and the Automation switch](#f-consent-automation), [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F47 Chat history and Flow answers](#f-chat-history)

**Goal:** Check that when a person replies, automation in that chat pauses as set under **Automations after an agent replies**, and the unassigned chat is given to the person who replied.

**Words in this test**

- **Automation**: Things the system sends by itself: flows and Khaga AI replies. The **Automation** switch in the contact panel turns them on or off for one chat.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- In your test chat the contact panel shows **Automation** `Flows and AI replies are on`, and nobody is assigned. *How:* If the switch is off, click it once to turn automation back on. If a teammate name shows under the contact name in the thread header, open that menu and click **Unassign**. If Khaga AI does not reply in your workspace at all, ask your admin.
- **Resume automations** in Settings → Inbox is `Only when someone resumes them`. *How:* Ask your admin to check it (it is the default). Do not change it.

**Test data:** Reply `human here`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 4 | Check the **Automation** row. | `Flows and AI replies are on`. *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 5 | Type `human here` in the message box and press Enter. | The reply is sent and arrives on your phone. |
| 6 | Look at the **Automation** row again. | It reads `Paused · until resumed`. The thread shows `Automation paused for this chat.` |
| 7 | Look under the contact name in the thread header, then open **Chat history**. | You are the assignee. Chat history shows `{you} took this chat`. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 8 | Undo: click the **Automation** switch to turn it back on. Open the assignee menu and click **Unassign**. | `Flows and AI replies are on` and nobody is assigned. |

**Expected result**

- Your reply pauses automation until resumed.
- You become the assignee: `{you} took this chat`.
- Automation is on and the chat unassigned at the end.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (Khaga AI not active), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-rule-11"></a>

#### INB-RULE-11: Needs review lists unconfirmed sends

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-RULE-11** | medium | simple | Owner | No |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F49 Roles, visibility and small screens](#f-roles-access)

**Goal:** Check that messages with an unconfirmed delivery are listed for review, so nobody sends twice by mistake.

**Words in this test**

- **Needs review**: A list of messages where the system could not confirm whether WhatsApp got them.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. In **Settings**, the **Account** group lists **Needs review**.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | In the left menu, click **Settings**, then **Needs review**. | The Needs review page opens. |
| 2 | Read the page. | Either `Nothing to review` / `Every message has a confirmed outcome.`, or a list of items. |
| 3 | If an item is listed, read it, then click **Open chat**. | The chat opens so you can check whether the message is there. *Tip:* Do not press **Send again** on a real customer's item without checking the chat first. Do not press any action button in this test. |
| 4 | Go back to **Needs review** and look at the buttons on the item. | It offers buttons to confirm the message was sent, to send it again, or to mark it not sent (for example **It was sent** / **It was not sent**). |

**Expected result**

- With nothing pending: `Nothing to review` / `Every message has a confirmed outcome.`
- Each item explains which message is unconfirmed and offers **Open chat** plus buttons to confirm it was sent, send it again or mark it not sent.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="area-access"></a>

### Roles, phone masking and small screens

What changes in the Inbox depending on who is signed in and on the size of the screen. Roles also change things outside the Inbox: for example, a teammate account without Analytics access does not see **Analytics** in the app sidebar.

<details><summary>Controls in this area</summary>

| Control | Where | What it does |
| --- | --- | --- |
| **Viewer** | Whole Inbox | Reads chats and the contact panel. Cannot reply, assign, resolve or change anything. Opening a chat does not mark it read. |
| **Agent** | Whole Inbox | Everything in the Inbox. Cannot change Settings → Inbox or delete labels. |
| **Admin and Owner** | Whole Inbox and Settings | Everything, plus Settings → Inbox, routing and team settings. Always see every chat and full numbers. |
| **What agents can see** | Settings → Inbox (admins) | Every conversation, or only their own, their team's and unassigned ones. |
| **Phone masking** | Set by an admin per member | Shows numbers like `+91 98•••••210`; no copy; replies still work. |
| **Small screens** | Phone or narrow window | One column at a time with a back arrow; the contact panel slides over; on touch screens Enter adds a new line. |

</details>

<a id="inb-acc-01"></a>

#### INB-ACC-01: Viewer is read-only across the Inbox

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ACC-01** | high | complex | Viewer | No |

**Learn these features first:** [F49 Roles, visibility and small screens](#f-roles-access), [F42 Consent and the Automation switch](#f-consent-automation), [F46 Orders, Payments, Leads and Bookings](#f-business)

**Goal:** Check that a viewer can read chats and the contact panel but cannot reply or change anything, and does not see Orders, Payments or Khaga AI.

**Words in this test**

- **Viewer**: A teammate role that can read the Inbox but cannot reply or change anything.

**Before you start**

- You are signed in as a viewer. *How:* Ask your admin for a test viewer account. The message box of any chat reads `Read-only — viewers can browse but not reply`.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | Look at the header bar. | There is no **Select** button and no **New message** button. |
| 3 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 4 | Look at the message box. | It reads `Read-only — viewers can browse but not reply`. You cannot type. |
| 5 | Look at the thread header. | There is no ✓ (**Resolve**) button. *Picture:* [Thread header][inbox-thread-header], marker 4 |
| 6 | Click **…** (**More actions**) in the thread header. | Only items such as `Star` and the `VIEW` options show. `Unread`, `Remind`, `Pause` and `Label ›` are not there. |
| 7 | If you do not see the contact panel on the right, click the panel button in the thread header (second button from the right, just left of **…**). | The contact panel opens on the right with the customer's name and number at the top. *Picture:* [Thread header][inbox-thread-header], marker 5 |
| 8 | Look at **Consent** and **Automation**. | You see the state, but the consent chip opens no menu and the switch does not react to a click. *Picture:* [Contact panel][inbox-contact-panel], marker 2 |
| 9 | Look at **Tags**, **Labels**, **Details** and **Notes**. | There is no **+** and no pencil. Notes shows no `Add a note...` box. |
| 10 | Scroll down the panel. | There is no **Khaga AI**, **Orders** or **Payments** section. **Leads** and **Chat history** show. |

**Expected result**

- No reply, resolve, select, new message or chat actions for a viewer.
- The contact panel is read-only.
- Khaga AI, Orders and Payments are hidden.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no viewer account), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-acc-02"></a>

#### INB-ACC-02: Agent cannot change Inbox settings

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ACC-02** | high | simple | Agent | No |

**Learn these features first:** [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings), [F49 Roles, visibility and small screens](#f-roles-access)

**Goal:** Check that an agent cannot change Settings → Inbox.

**Words in this test**

- **Jump pill**: A small round button at the top of a settings page that scrolls to one part of it.

**Before you start**

- You are signed in as an agent (not admin or owner). *How:* Ask your admin for a test agent account (not admin or owner).

**Test data:** None. Do not try to save real changes.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the app sidebar, click **Settings**. | The Settings page opens. |
| 3 | Look for **Inbox** in the settings list and click it if it is there. | Either there is no **Inbox** item, or the page opens read-only. *Picture:* [Settings → Inbox][inbox-settings-hours] |
| 4 | If the page opened, click the **Routing** pill. | `Only admins and owners can manage routing rules.` There is no **+ Add rule**. |
| 5 | If the page opened, look at the other cards. | Choices are greyed out or a save is refused. Nothing can be changed. |

**Expected result**

- An agent cannot change any Inbox setting or routing rule.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no agent account), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-acc-03"></a>

#### INB-ACC-03: Restricted visibility hides other agents' chats

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ACC-03** | critical | complex | Admin | No |

**Learn these features first:** [F49 Roles, visibility and small screens](#f-roles-access), [F48 Settings → Inbox: hours, away reply, reply time, routing, assignment](#f-inbox-settings)

**Goal:** Check that with **What agents can see** restricted, an agent does not see chats assigned to someone else, but owners and admins still see everything.

**Words in this test**

- **Visibility**: Which chats an agent or viewer can see. Owners and admins always see all chats.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. If you are an agent or viewer, ask your admin to run this test.
- Your admin agreed that you may change **What agents can see** for this test, at a quiet time. *How:* This changes what every agent sees. Put it back at the end.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- A test agent account is signed in on another browser, and it is not in a team with you. *How:* Ask your test lead for a test agent account.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 3 | In the thread header, assign your test chat to yourself (the admin). | You are the assignee. *Picture:* [Thread header][inbox-thread-header], marker 2 |
| 4 | Go to **Settings** → **Inbox** and find **What agents can see**. Write down the choice. Choose `Only their own, their team's and unassigned conversations`. | Toast `Visibility saved.` *Tip:* If you cannot find this card on the page, mark **Blocked** and say so. |
| 5 | On the agent's browser, reload the Inbox and search for your test chat. | The test chat is not listed. |
| 6 | On your admin browser, unassign the test chat. | Nobody is assigned. |
| 7 | On the agent's browser, reload the Inbox. | The test chat is listed (unassigned chats are visible). |
| 8 | Undo: in Settings → Inbox, put back the old **What agents can see** choice. | Toast `Visibility saved.` |

**Expected result**

- With the restricted setting the agent cannot see a chat assigned to someone else.
- Unassigned chats stay visible.
- The setting is back as before.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no second account, or the card is missing), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-acc-04"></a>

#### INB-ACC-04: Phone layout: list, thread and back

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ACC-04** | high | simple | Agent | No |

**Learn these features first:** [F49 Roles, visibility and small screens](#f-roles-access), [F41 Profile and View contact](#f-contact-profile)

**Goal:** Check that on a phone the Inbox shows one column at a time and the back arrow returns to the list.

**Words in this test**

- **Small screen**: A phone, or a browser window narrower than about 1024 px. The Inbox then shows one column at a time.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You have a phone with a browser. *How:* Use your own test phone or any phone. Sign in with your test account.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | On the phone, open https://app.bodhinoxconnect.in/inbox and sign in. | Only the conversation list shows, with a row of folder chips (All, Unassigned, Mine…) at the top. |
| 2 | Tap your test chat. | The chat fills the screen. A back arrow is at the left of the thread header. |
| 3 | Tap the contact's name in the thread header. | The contact panel slides in over the chat. |
| 4 | Tap the dimmed part of the screen beside the panel. | The panel closes. |
| 5 | Tap the back arrow (**Back to conversations**). | The conversation list shows again. |

**Expected result**

- One column at a time on a phone.
- The name opens the contact panel as a slide-over.
- The back arrow returns to the list.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no phone), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-acc-05"></a>

#### INB-ACC-05: Phone layout: composer

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ACC-05** | high | simple | Agent | Yes |

**Learn these features first:** [F30 Writing and sending a reply](#f-composer), [F49 Roles, visibility and small screens](#f-roles-access)

**Goal:** Check that on a touch screen Enter adds a new line and the Send button sends.

**Words in this test**

- **Small screen**: A phone, or a browser window narrower than about 1024 px. The Inbox then shows one column at a time.
- **24-hour window**: After the customer's last message you have 24 hours to send normal replies. After that WhatsApp allows only approved templates.

**Before you start**

- You are signed in as an agent, admin or owner. *How:* If you are not sure of your role, ask your admin. If the message box says `Read-only — viewers can browse but not reply`, you are a viewer: ask your admin to make you an agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.
- You use only your own test phone and test chat. *How:* This test sends real WhatsApp messages. Never run it on a real customer's chat.
- You have a second phone (or tablet) with a browser, signed in to the Inbox. *How:* Your test phone is the customer. Use another touch device to run the Inbox.
- The 24-hour window of your test chat is open. *How:* Send `hi` from your test phone just before the test.

**Test data:** Two lines: `line one` and `line two`.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | On the touch device, open the Inbox and tap your test chat. | The chat opens full screen with the message box at the bottom. |
| 2 | Tap the message box, type `line one`, then press Enter (return) on the keyboard. | The cursor moves to a new line. Nothing is sent. |
| 3 | Type `line two` and tap the round Send button. | One message with two lines is sent and arrives on your test phone. |
| 4 | Undo: open the contact panel (tap the contact name). If **Automation** reads `Paused …`, tap the switch to turn it back on. If you became the assignee, unassign yourself in the thread header. | `Flows and AI replies are on` and the chat is as it was. |

**Expected result**

- Enter adds a new line on a touch screen.
- The Send button sends the message.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (no second touch device), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-acc-07"></a>

#### INB-ACC-07: Contact panel slides over on a narrower window

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ACC-07** | medium | simple | Any | No |

**Learn these features first:** [F41 Profile and View contact](#f-contact-profile), [F49 Roles, visibility and small screens](#f-roles-access)

**Goal:** Check that on a window narrower than about 1366 px the contact panel slides over the chat, closes with Esc or a click outside, and is not remembered after a reload.

**Words in this test**

- **Contact panel**: The column on the right of an open chat with everything known about the customer.

**Before you start**

- You are signed in (any role). *How:* Any role can run this test.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | Open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox) in your browser. Sign in if it asks. | The Inbox opens. The conversation list is in the middle-left of the screen. *Picture:* [The Inbox screen at a glance][inbox-screen-map], marker 5 |
| 2 | Make the browser window narrower: drag its right edge slowly to the left. Stop as soon as the contact panel column disappears, while the list and the chat are still side by side. | The list and chat are side by side; there is no panel column. *Tip:* If the list disappears and only one column shows, the window is too narrow. Make it a little wider again. |
| 3 | In the conversation list, click your test chat. | The chat opens: the thread header at the top, messages in the middle, the message box at the bottom. *Picture:* [An open chat][inbox-thread-overview], marker 1, 2, 3 |
| 4 | Click the contact's name in the thread header. | The contact panel slides in from the right over the chat. The rest of the screen is dimmed. *Picture:* [Thread header][inbox-thread-header], marker 1 |
| 5 | Press Esc. | The panel closes. |
| 6 | Open the panel again, then click the dimmed area outside it. | The panel closes. |
| 7 | Open the panel, then reload the page (press F5). | The chat opens with the panel closed. |
| 8 | Maximise the browser window again. | The panel is a column beside the chat again, as it was before. |

**Expected result**

- On a narrower window the panel slides over the chat.
- Esc and a click outside close it.
- It is closed again after a reload (not remembered).

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing, mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="inb-acc-06"></a>

#### INB-ACC-06: Feature permission switches Khaga AI help off for agents

| Test id | Severity | Level | Roles | Sends a real message |
| --- | --- | --- | --- | --- |
| **INB-ACC-06** | high | simple | Admin | No |

**Learn these features first:** [F49 Roles, visibility and small screens](#f-roles-access), [F40 Khaga AI help: suggest, catch up, translate](#f-khaga-assist), [F43 Khaga AI lead score and summary](#f-khaga-panel)

**Goal:** Check that an admin can switch AI help off for agents, and back on.

**Before you start**

- You are signed in as an owner or admin. *How:* Ask your admin which login is the owner or admin test login. You should see **Settings → Inbox** in the left menu.
- You are allowed to change this setting. *How:* Do this only on a test workspace, or after the owner has agreed. Write down the current value first so you can put it back.
- You also have an agent login. *How:* Ask your test lead. Use a private window (in Chrome: press Ctrl+Shift+N) for the agent.
- You have a test chat with your own phone. *How:* Ask your admin for the business WhatsApp number, save it on your phone, and send it `hi` once so your chat appears in the Inbox. Use only this chat, never a real customer's chat.

**Test data:** None.

**Steps**

| # | Do this | You should see |
| --- | --- | --- |
| 1 | As admin, in the left menu click **Settings**, then look for the feature permissions list (under **Team members** or **Privacy & access**). | A list of features with a switch per role opens. *Tip:* If you cannot find a feature permissions list, mark this test **Blocked** and note where you looked. |
| 2 | Switch off the AI help feature (summaries, suggested replies and drafts) for **Agent**. Save if asked. | The switch is off for Agent. |
| 3 | In the private window, sign in as the agent and open [https://app.bodhinoxconnect.in/inbox](https://app.bodhinoxconnect.in/inbox). | The Inbox opens. |
| 4 | Open your test chat. Click **+** under the message box, then **Khaga, suggest replies**. | A message says the feature is turned off for your role. No AI text is produced. *Picture:* [More (+) menu][inbox-composer-plus-menu], marker 1 |
| 5 | In the contact panel, open **Khaga AI** and click **Ask Khaga to summarise**. | The same kind of message appears, or the button is not offered. No summary is produced. *Picture:* [Khaga AI, Tags and Labels opened][inbox-contact-khaga], marker 1 |
| 6 | Clean up: as admin, switch the AI help feature back on for **Agent**. | The switch is on. |
| 7 | As the agent, reload the page and try **Khaga, suggest replies** and **Ask Khaga to summarise** again. | Both work again. |

**Expected result**

- The agent is told the feature is turned off for their role; no AI text is produced.
- After switching back on, both work again.

**If it does not work:** Mark **Fail**, write what you saw in Notes, attach a screenshot and press **Report bug**. If you could not do a step because something was missing (not allowed to change the permission, no agent login), mark **Blocked** and say what was missing.

**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________

<a id="part-6"></a>

## Part 6. Troubleshooting and questions

### Troubleshooting

| Id | Problem | Area |
| --- | --- | --- |
| [INB-TS-01](#inb-ts-01) | A conversation is missing from the list | Header bar, folders and filters |
| [INB-TS-02](#inb-ts-02) | Customer messages are not arriving in the Inbox | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications |
| [INB-TS-03](#inb-ts-03) | The Inbox does not update until the page is reloaded | Conversation rows, row menu and quick chats |
| [INB-TS-04](#inb-ts-04) | The agent cannot type: the box says `Window closed: send a template to reach them` | Composer: writing and sending replies |
| [INB-TS-05](#inb-ts-05) | `Failed to send: …` saying the 24-hour window is closed, although the box was open | Composer: writing and sending replies |
| [INB-TS-06](#inb-ts-06) | A message shows a red ✕ and `Not delivered` | Messages: bubbles, reactions, media and internal notes |
| [INB-TS-07](#inb-ts-07) | `Failed to send: Meta API error: …` (or `Failed to send template: …`) straight away | Composer: writing and sending replies |
| [INB-TS-08](#inb-ts-08) | "This WhatsApp number was disconnected. Reconnect it in Settings to send from it." | Composer: writing and sending replies |
| [INB-TS-09](#inb-ts-09) | Khaga AI or a flow stopped answering in a conversation | Khaga AI, flows and human takeover |
| [INB-TS-10](#inb-ts-10) | Khaga AI is not answering anyone | Khaga AI, flows and human takeover |
| [INB-TS-11](#inb-ts-11) | Khaga AI answered while an agent was talking to the customer | Khaga AI, flows and human takeover |
| [INB-TS-12](#inb-ts-12) | The customer got several Khaga replies in a row, or raw symbols like ** in a message | Khaga AI, flows and human takeover |
| [INB-TS-13](#inb-ts-13) | The away message was not sent at night | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications |
| [INB-TS-14](#inb-ts-14) | `First reply overdue` alerts for chats Khaga already answered, or too many alerts | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications |
| [INB-TS-15](#inb-ts-15) | A conversation was resolved although nobody pressed Resolve | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications |
| [INB-TS-16](#inb-ts-16) | A scheduled reply was not sent | Reminders, snooze and scheduled replies |
| [INB-TS-17](#inb-ts-17) | A reminder did not arrive | Reminders, snooze and scheduled replies |
| [INB-TS-18](#inb-ts-18) | `No approved templates`, or the template the agent wants is not in **Send template** | Templates, interactive messages and the + menu |
| [INB-TS-19](#inb-ts-19) | Attaching a file fails | Composer: writing and sending replies |
| [INB-TS-20](#inb-ts-20) | `This attachment is no longer available` on an old photo or file | Messages: bubbles, reactions, media and internal notes |
| [INB-TS-21](#inb-ts-21) | Voice note will not record | Composer: writing and sending replies |
| [INB-TS-22](#inb-ts-22) | Khaga AI help is missing, or shows an error | AI help for agents: Khaga suggestions, catch up, translate and lead score |
| [INB-TS-23](#inb-ts-23) | Bulk action fails with `Couldn't update the conversations. Try again.` | Select mode and bulk actions |
| [INB-TS-24](#inb-ts-24) | Search finds nothing, or `Too many searches. Wait a moment and try again.` | Search conversations and Search in messages |
| [INB-TS-25](#inb-ts-25) | The agent sees dots instead of the customer's number (for example `+91 98•••••210`) | Contact panel (right column) |
| [INB-TS-26](#inb-ts-26) | New message cannot find the customer or will not start | New message |
| [INB-TS-27](#inb-ts-27) | A message may have been sent twice, or delivery is not confirmed | Rules behind the Inbox: hours, away reply, reply time, routing, assignment, notifications |
| [INB-TS-28](#inb-ts-28) | `Bodhinox support has paused replies from this workspace. Contact Bodhinox support for details.` | Composer: writing and sending replies |

<a id="inb-ts-01"></a>

#### INB-TS-01: A conversation is missing from the list

**Likely cause:** Almost always a folder, Status view or filter is hiding it. Or the member snoozed it, or it was resolved, or restricted visibility hides chats assigned outside the member's team.

**Check**

1. Look at the header bar: does **Status ▾** show a view name (for example `Waiting` or `Open chats`)? Is **Unread** switched on? Does **All channels ▾** show one channel? Are there filter chips under the bar?
2. Look at the folder rail: is a folder other than `All`, a label, a tag or a teammate picked? Is there text in the `Search conversations...` box?
3. Open the **Reminders** folder in the rail: a snoozed chat is listed only there.
4. Open **Status ▾ → Closed chats**: the chat may have been resolved, for example by auto-resolve.
5. Ask an owner or admin to look. If they can see it and the agent cannot, visibility is restricted (Settings → Inbox → What agents can see) or the agent has no access to that number or Instagram account.

**Fix**

1. Press **Reset** in the header bar (or **Clear filters** under an empty list), choose **Status ▾ → All**, switch **Unread** off and click **All** in the rail.
2. For a snoozed chat, open it and press **Wake now** on the snooze banner.
3. For visibility, assign the chat to the agent or their team, or ask an admin to change the setting or the member's channel access.

**Escalate:** If an owner cannot find the conversation by name, number or by searching message text, collect the customer's number and the time they wrote and escalate: the message may never have arrived (see "Customer messages are not arriving").

<a id="inb-ts-02"></a>

#### INB-TS-02: Customer messages are not arriving in the Inbox

**Likely cause:** The WhatsApp number or Instagram account is disconnected, Meta's webhook is not reaching the app, or the background worker that processes incoming messages is not running.

**Check**

1. Send a message from your own phone to the business number. Does it arrive?
2. Is a banner shown at the very top of the Inbox, such as `WhatsApp® is not connected. Go to Settings to connect your account.` or `Instagram needs reconnecting`?
3. Settings → WhatsApp: is the number connected? Is there a Meta warning on it?
4. Do other things that depend on the worker also lag (scheduled replies not sending, reminders not firing)? Then the worker is the likely cause.
5. Engineering check: `GET /api/health?deep=1` (with the health token) reports the worker heartbeat, queued jobs and unprocessed webhooks.

**Fix**

1. Reconnect the number or Instagram account in Settings if it is disconnected.
2. If the worker or webhook is down, engineering restarts the worker service; queued messages are processed afterwards.

**Escalate:** Escalate immediately if your own test message does not arrive within a minute: this affects every customer.

<a id="inb-ts-03"></a>

#### INB-TS-03: The Inbox does not update until the page is reloaded

**Likely cause:** The live connection to the server dropped (network change, laptop sleep, many open tabs) and has not reconnected yet. The Inbox shows no "connection lost" message, so this is easy to miss.

**Check**

1. Reload the page. Do the new messages appear? Then the data is fine and only live updates are affected.
2. Switch to another browser tab and back: the list catches up when the tab becomes visible again.
3. How many Bodhinox tabs are open? Is the network stable (VPN, proxy, office Wi-Fi)?

**Fix**

1. Close extra Bodhinox tabs and reload the page. The list also catches up by itself when the live connection comes back.

**Escalate:** If several members see it at the same time, escalate with the time it started.

<a id="inb-ts-04"></a>

#### INB-TS-04: The agent cannot type: the box says `Window closed: send a template to reach them`

**Likely cause:** More than 24 hours have passed since the customer's last message. This is WhatsApp's rule, not a fault. On Instagram the composer shows `Can't reply: the window is closed` instead.

**Check**

1. The thread header shows the amber chip `Window closed` instead of `Expires in …`.
2. Check the date of the customer's last message in the thread.

**Fix**

1. WhatsApp: press **Use template** (it replaces the Send button) and send an approved template. When the customer replies, the window opens for 24 hours.
2. If no template fits, create one in Settings → Templates and wait for Meta's approval.
3. Instagram has no templates: wait for the customer to write again. Internal notes still work in both cases.

<a id="inb-ts-05"></a>

#### INB-TS-05: `Failed to send: …` saying the 24-hour window is closed, although the box was open

**Likely cause:** The window closed between opening the chat and pressing Send (the page was left open), so the server refused the message.

**Check**

1. Look at the reply-window chip in the thread header. If it still shows time left, reload the page and check again.

**Fix**

1. Send an approved template with **Use template** or **+ → Send template**.

<a id="inb-ts-06"></a>

#### INB-TS-06: A message shows a red ✕ and `Not delivered`

**Likely cause:** Meta accepted the request but could not deliver it. The reason under the bubble is Meta's own text. Common reasons: the number is not on WhatsApp, the customer blocked the business, the customer must update WhatsApp, Meta's marketing limit for that user was reached, or a payment problem on the WhatsApp Business account.

**Check**

1. Read `Not delivered: …` under the bubble, or hover the red ✕.
2. Is it one customer or many? Open **Status ▾ → Needs attention → Failed** to see the pattern.
3. Settings → WhatsApp: number quality and any Meta warning.

**Fix**

1. One customer: confirm the number with them through another channel; nothing can be forced.
2. Many customers: check the WhatsApp Business account in Meta (payment method, restrictions, quality rating).
3. There is no retry button. Once the cause is fixed, send the message again by hand.

**Escalate:** Escalate when failures affect many customers at once, with two or three example chats and the reason text.

<a id="inb-ts-07"></a>

#### INB-TS-07: `Failed to send: Meta API error: …` (or `Failed to send template: …`) straight away

**Likely cause:** Meta refused the message when it was sent: an invalid template value, a template from another WhatsApp Business account, a media type Meta does not accept, or a temporary Meta problem.

**Check**

1. Read the text after `Failed to send`.
2. If it mentions the template or a parameter, compare the values with the template in Settings → Templates.
3. Try a plain text message (inside the 24-hour window): if that works, the problem is the content, not the connection.

**Fix**

1. Correct the values or choose another template in **+ → Send template**.
2. If the error says the template belongs to a different WhatsApp Business account than the sending number, pick a template from the same account as the conversation's number.
3. For rate-limit or temporary errors, wait a few minutes and send again.

<a id="inb-ts-08"></a>

#### INB-TS-08: "This WhatsApp number was disconnected. Reconnect it in Settings to send from it."

**Likely cause:** The business number this conversation belongs to is no longer connected.

**Check**

1. Settings → WhatsApp: the number's status and any Meta message on it.

**Fix**

1. Reconnect the same number. Conversations and history are kept.

**Escalate:** If Meta shows the account as disabled or restricted, the owner must resolve it in Meta WhatsApp Manager.

<a id="inb-ts-09"></a>

#### INB-TS-09: Khaga AI or a flow stopped answering in a conversation

**Likely cause:** By design, automation stops when a person is involved: someone replied by hand, chose **I'll take it from here**, is assigned, or paused automation. Or Khaga handed the chat to the team by itself.

**Check**

1. Open the `Khaga AI` chip in the composer (or press Ctrl+J). `LISTENING` ("A teammate has this chat, so I'm staying quiet.") means someone is assigned. `Stepped back` means someone took over or Khaga handed off; if Khaga handed off, it says why ("I handed this over: …").
2. Is the banner `Automation paused for this chat.` shown under the thread header? The contact panel's **Automation** row says `Paused · until …`; hover it to see who paused it.
3. Is the window closed, the contact blocked, or the last customer message a photo or voice note? Khaga answers typed text only.

**Fix**

1. To give the chat back to Khaga: open the `Khaga AI` chip and choose **Hand back to Khaga**. It resumes Khaga and removes the assignee, so Khaga answers the customer's next message.
2. To switch flows and Khaga back on but keep the assignee, press **Resume** on the paused banner or switch the contact panel's **Automation** row back on. Khaga stays quiet while someone is assigned.

<a id="inb-ts-10"></a>

#### INB-TS-10: Khaga AI is not answering anyone

**Likely cause:** Auto-reply is switched off for the channel, Khaga is not set up or out of its monthly allowance, the AI provider is failing, or the workspace is suspended.

**Check**

1. Open any unassigned chat inside its 24-hour window: is the `Khaga AI` chip shown in the composer at all? No chip means auto-reply is off for that channel or Khaga is not set up (Khaga AI in the app sidebar).
2. Try **+ → Khaga, suggest replies** in your test chat. Messages such as `Khaga isn't set up for this workspace yet.` or `Khaga has used this month's limit.` point to the cause.
3. Billing: is the workspace suspended or over its AI allowance?

**Fix**

1. Switch auto-reply on for the channel, complete the Khaga AI setup, or resolve billing.
2. Chats where Khaga stepped back meanwhile stay with the team: answer them by hand, or choose **Hand back to Khaga** on each once Khaga works again.

**Escalate:** Escalate at once if customers are receiving error or holding replies from Khaga in many chats.

<a id="inb-ts-11"></a>

#### INB-TS-11: Khaga AI answered while an agent was talking to the customer

**Likely cause:** The agent had not sent a message, taken over or been assigned yet: reading a chat does not stop Khaga. Or someone chose **Hand back to Khaga**.

**Check**

1. Contact panel → **Chat history**: was anyone assigned at that time?
2. Order of messages: did the `Khaga AI` reply come before the agent's first message?

**Fix**

1. Teach agents to open the `Khaga AI` chip (Ctrl+J) and choose **I'll take it from here** before writing a long reply. That stops Khaga and assigns the chat to them. After their first manual reply Khaga also stays quiet while they are assigned.

<a id="inb-ts-12"></a>

#### INB-TS-12: The customer got several Khaga replies in a row, or raw symbols like ** in a message

**Likely cause:** Both were fixed in late November 2026: Khaga now waits a few seconds and answers a quick burst of customer messages once, and converts its formatting to WhatsApp style.

**Check**

1. Date of the messages: before or after the fix?
2. Were the customer's messages more than a few seconds apart? Then separate answers are expected.
3. Was a photo or voice note in between? Media does not join a text burst.

**Fix**

1. Nothing to do for messages before the fix.

**Escalate:** Escalate with the chat link if it happens on recent messages sent within a few seconds of each other.

<a id="inb-ts-13"></a>

#### INB-TS-13: The away message was not sent at night

**Likely cause:** Something automatic already answered (Khaga or a flow), it was already sent once in this closed period, automation is paused in that chat, or the message arrived inside working hours in the workspace's time zone.

**Check**

1. Did Khaga or a flow reply to that message? Then no away message is expected.
2. Scroll up: was the away message sent earlier in the same closed period?
3. Is the banner `Automation paused for this chat.` shown, or is the contact blocked?
4. Settings → Inbox → Hours and Away reply: is the away message on, the time zone right and the working hours as expected? With no working hours set, the inbox counts as always open and no away message is sent. For Instagram, is "Send the away message on Instagram" on?

**Fix**

1. No fix needed in the first three cases. Correct the settings if the hours, the time zone or the switch are wrong.

<a id="inb-ts-14"></a>

#### INB-TS-14: `First reply overdue` alerts for chats Khaga already answered, or too many alerts

**Likely cause:** Only a reply from a person stops the first-reply clock. While Khaga or a flow owns the chat there is no clock; when it hands the chat to the team, the clock starts.

**Check**

1. Does the row show the red `Overdue …` chip? Is the chat unassigned or assigned with no reply from a person since the customer's last message?
2. Settings → Inbox → Reply time: the **First reply target (minutes)** value (live: 5 minutes).

**Fix**

1. Reply as a person, or resolve the chat if no reply is needed.
2. If the alerts are too many, an owner can raise the first reply target or switch it off (leave it empty).

<a id="inb-ts-15"></a>

#### INB-TS-15: A conversation was resolved although nobody pressed Resolve

**Likely cause:** Auto-resolve closed it after the idle period (live: 24 hours) because the team spoke last; or the contact was blocked; or a bulk **Resolve** included it.

**Check**

1. Contact panel → **Chat history**: `Resolved automatically` or `Resolved by {name}`.

**Fix**

1. Nothing is lost. It reopens by itself when the customer writes, or press **Reopen** (the ✓ button in the thread header).

<a id="inb-ts-16"></a>

#### INB-TS-16: A scheduled reply was not sent

**Likely cause:** At the send time the conversation was resolved, the 24-hour window had closed, the contact was blocked or the number disconnected; or the outcome could not be confirmed.

**Check**

1. Open the chat: the list of scheduled replies above the text box shows `Skipped` or `Failed` with the reason (for example `The messaging window had closed.`), or `Needs a check`.

**Fix**

1. Skipped because the window closed: send a template.
2. Needs a check: look at the thread and the customer's phone, then press **It was sent** or **It was not sent**. If not sent, send it again by hand.

<a id="inb-ts-17"></a>

#### INB-TS-17: A reminder did not arrive

**Likely cause:** Reminders are personal and arrive as an in-app notification, so a different member will not get it; the member may have switched off that notification; or the worker is delayed.

**Check**

1. The Notifications bell of the member who set it: look for `Reminder` - "Time to follow up on a conversation."
2. That member's notification preferences: reminders come under **Automation notices**.
3. The member opens the **Reminders** folder in the rail and the chat: is the reminder still pending after its time? Then the worker is delayed.

**Fix**

1. Switch the notification back on. If reminders stay pending past their time for everyone, treat it as a worker problem.

**Escalate:** Worker delay: escalate (see "Customer messages are not arriving").

<a id="inb-ts-18"></a>

#### INB-TS-18: `No approved templates`, or the template the agent wants is not in **Send template**

**Likely cause:** The template is not approved by Meta yet, was rejected or paused, has not been synced, or belongs to another WhatsApp Business account than this chat's number.

**Check**

1. Settings → Templates: the status of the template.
2. Which number is this chat on? Only that number's account templates are listed.

**Fix**

1. Sync the templates in Settings → Templates. If it is pending, wait for Meta; if rejected, edit and resubmit.

<a id="inb-ts-19"></a>

#### INB-TS-19: Attaching a file fails

**Likely cause:** The file is over the size limit, is a type the channel does not accept, or the workspace's storage allowance is full. Instagram accepts fewer types (for example PDF only for documents).

**Check**

1. The toast text: `File is {size} MB — {kind} limit is {max} MB.`, `Not available on Instagram`, `Upload failed.` or a plan-limit message.
2. Settings → Media library: storage used.

**Fix**

1. Compress the file or convert it (JPG/PNG for photos, MP4 for video, PDF for documents). Free storage or upgrade the plan if the allowance is full.

<a id="inb-ts-20"></a>

#### INB-TS-20: `This attachment is no longer available` on an old photo or file

**Likely cause:** Meta deletes received media about 30 days after it arrives, unless the workspace keeps its own copy.

**Check**

1. Age of the message.
2. Settings → WhatsApp: is **Keep inbound attachments** on?

**Fix**

1. Switch it on so new files are kept. Files already removed cannot be recovered; ask the customer to send again.

<a id="inb-ts-21"></a>

#### INB-TS-21: Voice note will not record

**Likely cause:** The browser blocked the microphone, or does not support recording. Voice notes exist on WhatsApp only.

**Check**

1. Is this a WhatsApp chat? On Instagram, **Attach media** has no **Voice note**.
2. The message: `Microphone access denied or unavailable.` or `Voice recording isn't supported in this browser.`

**Fix**

1. Allow the microphone for the site (padlock icon in the address bar), reload, and try **Attach media → Voice note** again in Chrome or Edge.

<a id="inb-ts-22"></a>

#### INB-TS-22: Khaga AI help is missing, or shows an error

**Likely cause:** Khaga is not set up, the feature is off for the workspace or for the member's role, the monthly limit is used up, or the member is a viewer. Some items show only when switched on: **Translate** appears only after an admin turns translation on, and the `Khaga AI` chip only when auto-reply is on for the channel.

**Check**

1. The message text: `Khaga isn't set up for this workspace yet.`, `This AI feature is turned off for your workspace.`, `Your role cannot use this AI feature.` or `Khaga has used this month's limit.`
2. Is the 24-hour window open and the composer in **Reply** mode? Suggest a reply is not offered with the window closed or in Note mode.
3. Settings → Team members → Feature permissions.

**Fix**

1. Set up Khaga, switch the permission on for the role, or wait for the next month's allowance or a plan change.

<a id="inb-ts-23"></a>

#### INB-TS-23: Bulk action fails with `Couldn't update the conversations. Try again.`

**Likely cause:** More than 500 rows were ticked by hand, a viewer or removed member was chosen in **Assign**, or a temporary server problem.

**Check**

1. How many rows are selected (the count in the select bar), and who was picked in **Assign**.

**Fix**

1. For large sets use **Select all {count}** in the bulk bar (up to 5,000; above that you see `At most 5,000 conversations at once. Narrow the filter.`).
2. Choose an agent, admin or owner as assignee.
3. Try again after a minute. Note that with very large sets some chats may already have changed before the error.

<a id="inb-ts-24"></a>

#### INB-TS-24: Search finds nothing, or `Too many searches. Wait a moment and try again.`

**Likely cause:** A folder, Status view, channel or filter is narrowing the list search; the member has phone masking (numbers match only by their last 4 digits); message search matches whole words only; or more than 30 message searches were made in a minute.

**Check**

1. Press **Reset** in the header bar and click **All** in the rail, then search again.
2. Is the member masked? Try the last 4 digits or a word from the message.
3. Use the search-in-messages button at the right of the `Search conversations...` box for text in older messages. Type whole words: `deliv` does not find `delivery`.

**Fix**

1. Wait a minute after `Too many searches`.

<a id="inb-ts-25"></a>

#### INB-TS-25: The agent sees dots instead of the customer's number (for example `+91 98•••••210`)

**Likely cause:** Phone masking is switched on for that member. Owners and admins are never masked.

**Check**

1. Settings → Team members: **Mask phone numbers** for that member.

**Fix**

1. An owner or admin switches it off if the agent needs full numbers. Replies work either way.

<a id="inb-ts-26"></a>

#### INB-TS-26: New message cannot find the customer or will not start

**Likely cause:** The contact does not exist yet, the search used a number (New message searches names only), the contact is blocked (blocked contacts are not listed), has no phone number, or on Instagram the customer has never written.

**Check**

1. Type the contact's name, not the number, in `Search contacts by name`. Search the name in Contacts too.
2. Is the contact blocked?
3. Which message is shown: `{name} has no WhatsApp number.` or `There is no Instagram chat with this contact yet. Instagram only lets the customer start one.`

**Fix**

1. Create the contact with a name and phone number first; unblock it if needed; for Instagram, the customer must message first.

<a id="inb-ts-27"></a>

#### INB-TS-27: A message may have been sent twice, or delivery is not confirmed

**Likely cause:** The connection to Meta dropped while sending, so the result is unknown. The system does not resend by itself, to avoid duplicates. On Instagram the bubble may show `Delivery uncertain; check Instagram before resending`.

**Check**

1. Settings → Needs review: is the message listed?
2. Open the chat and, if possible, confirm with the customer.

**Fix**

1. In Needs review choose **Was sent**, **Send again** or **Mark not sent**, only after checking. Never resend blindly.

<a id="inb-ts-28"></a>

#### INB-TS-28: `Bodhinox support has paused replies from this workspace. Contact Bodhinox support for details.`

**Likely cause:** Manual replies were blocked for the workspace by the platform operator. Scheduled replies are skipped with `The channel was turned off.`

**Check**

1. Billing and plan status; any notice from Bodhinox.

**Fix**

1. Only the platform operator can lift it.

**Escalate:** Escalate to the platform owner with the workspace name.

### Frequently asked questions

**Does my reply keep the 24-hour window open?**

No. Only a message from the customer starts or extends the window. The chip in the thread header (`Expires in …`) shows how long is left.

**Can the customer see internal notes, labels, tags, Khaga's summaries or who is assigned?**

No. They see only the messages sent to them.

**Can a sent message be edited or deleted?**

No. The only actions on a message are Reply, React and Copy text.

**What exactly stops Khaga AI in a conversation?**

A manual reply, **I'll take it from here** in the `Khaga AI` chip, an assignee, an automation pause, blocking the contact, a closed 24-hour window, or Khaga's own handoff to the team. Reading the chat does not stop it.

**What is the difference between Resume and Hand back to Khaga?**

**Resume** (on the `Automation paused for this chat.` banner, the **Automation** switch in the contact panel, or **… → Resume**) switches flows and Khaga back on but keeps the assignee, so Khaga stays quiet while someone is assigned. **Hand back to Khaga** (in the `Khaga AI` chip) also removes the assignee, so Khaga answers the next message.

**Why is a chat waiting for a person when Khaga is switched on?**

Khaga skipped the last message (a photo, voice note or button tap), handed the chat to the team, or was paused. Such a chat has no `Bot` chip on its row; **+ Filter → Lifecycle → Requesting** lists them.

**Is Pending still a status?**

No. A chat is open or closed (resolved). Old links with `filter=pending` open the **Open chats** view.

**Are saved views, favourites, pins, reminders and snoozes shared?**

No, they are personal. Labels, tags, notes and assignments are shared with the team.

**Does Pin to top move the chat to the top of the list?**

No. It puts the chat at the front of the Quick chats strip in the header bar, for you only. You can pin up to 10 chats.

**Does resolving a conversation tell the customer anything?**

No message is sent. If the customer writes again the conversation reopens by itself.

**Can we message an opted-out customer?**

Reply normally if they write to you (inside the 24-hour window). Do not send them templates or broadcasts; broadcasts skip them automatically.

**Where do I see who handled a chat and when?**

Contact panel → **Chat history**, the grey system lines in the thread (for example `Assigned to … by …`), and the sender name above each outgoing message.

**Why does my teammate's screen look different from mine?**

Role and screen width. Viewers do not get Select, New message or the composer tools, and some sidebar items such as Analytics depend on the role. On a narrower screen the folder rail folds or moves into chips and the contact panel slides over the chat.

[inbox-screen-map]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-screen-map.webp
[inbox-header-filters]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-header-filters.webp
[inbox-status-menu]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-status-menu.webp
[inbox-composer]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer.webp
[inbox-folder-rail-expanded]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail-expanded.webp
[inbox-row-menu]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-row-menu.webp
[inbox-thread-assign-menu]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-assign-menu.webp
[inbox-thread-header]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-header.webp
[inbox-filter-picker]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-filter-picker.webp
[inbox-row-anatomy]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-row-anatomy.webp
[inbox-channel-menu]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-channel-menu.webp
[inbox-folder-rail]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail.webp
[inbox-views-menu]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-views-menu.webp
[inbox-list-search]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-list-search.webp
[inbox-thread-more-actions]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-more-actions.webp
[inbox-folder-rail-toggle]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-folder-rail-toggle.webp
[inbox-header-right]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-header-right.webp
[inbox-reminders-dialog]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-reminders-dialog.webp
[inbox-row-chips]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-row-chips.webp
[inbox-quick-chats-menu]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-quick-chats-menu.webp
[inbox-contact-panel]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-panel.webp
[inbox-search-messages]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-search-messages.webp
[inbox-select-mode]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-select-mode.webp
[inbox-new-message]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-new-message.webp
[inbox-template-picker]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-template-picker.webp
[inbox-thread-overview]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-thread-overview.webp
[inbox-contact-history]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-history.webp
[inbox-composer-khaga-chip]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-khaga-chip.webp
[inbox-composer-note-mode]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-note-mode.webp
[inbox-composer-attach-menu]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-attach-menu.webp
[inbox-composer-emoji]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-emoji.webp
[inbox-composer-plus-menu]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-plus-menu.webp
[inbox-interactive-builder]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-interactive-builder.webp
[inbox-composer-quick-replies]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-composer-quick-replies.webp
[inbox-send-form-dialog]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-send-form-dialog.webp
[inbox-payment-link-dialog]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-payment-link-dialog.webp
[inbox-contact-khaga]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-khaga.webp
[inbox-contact-details]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-contact-details.webp
[inbox-settings-hours]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-settings-hours.webp
[inbox-settings-reply-time]: https://raw.githubusercontent.com/bodhinoxtech/bodhinox_connect_test/main/sop-src/shots/inbox/inbox-settings-reply-time.webp