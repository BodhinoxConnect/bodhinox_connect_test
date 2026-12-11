// Writes one module of the guide as a single Markdown file, with an overview of the whole
// Bodhinox Connect app in front. The text comes from sop-src/modules/*.json, so the file always
// matches the HTML guide and its test ids.
//
//   node sop-src/export-md.mjs                 # Inbox -> docs/inbox-module-guide.md
//   node sop-src/export-md.mjs 05-contacts docs/contacts-module-guide.md
//
// Pictures are linked from the public GitHub repository (main branch), so they also show
// in a downloaded copy of the file when the reader is online.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const MODULES = join(HERE, 'modules');
const IMG_BASE = 'https://raw.githubusercontent.com/BodhinoxConnect/bodhinox_connect_test/main/sop-src/shots';
const APP_URL = 'https://app.bodhinoxconnect.in';

const moduleName = process.argv[2] || '04-inbox';
const outFile = join(ROOT, process.argv[3] || 'docs/inbox-module-guide.md');

const read = (f) => JSON.parse(readFileSync(join(MODULES, f), 'utf8'));
const mod = read(moduleName.endsWith('.json') ? moduleName : `${moduleName}.json`);
const all = readdirSync(MODULES)
  .filter((f) => /^\d\d-.+\.json$/.test(f) && !f.startsWith('00-'))
  .sort()
  .map(read);
const start = all.find((m) => m.id === 'getting-started');
const team = all.find((m) => m.id === 'team-roles');

// ---- helpers -------------------------------------------------------------------------------
const cell = (s) => String(s ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|');
const pad2 = (n) => String(n).padStart(2, '0');
const out = [];
const w = (...lines) => out.push(...lines);
const blank = () => out.push('');
const list = (items) => { for (const i of items || []) w(`- ${i}`); };
const numbered = (items) => (items || []).forEach((i, k) => w(`${k + 1}. ${i}`));
const table = (head, rows) => {
  w(`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`);
  for (const r of rows) w(`| ${r.map(cell).join(' | ')} |`);
};
const anchor = (id) => `<a id="${id}"></a>`;

const shots = new Map((mod.shots || []).map((s) => [s.id, s]));
const features = mod.overview?.features || [];
const featureNo = new Map(features.map((f, i) => [f.id, `F${pad2(i + 1)}`]));
const fLink = (id) => {
  const f = features.find((x) => x.id === id);
  return f ? `[${featureNo.get(id)} ${f.name}](#f-${id})` : id;
};
const tests = (mod.areas || []).flatMap((a) => (a.tests || []).map((t) => ({ ...t, area: a })));
const testsFor = (fid) => tests.filter((t) => (t.ref || []).includes(fid));
const tLink = (t) => `[${t.id}](#${t.id.toLowerCase()})`;
const yes = (b) => (b ? 'Yes' : 'No');
const usedRefs = new Set(); // pictures linked from test steps, written once at the end

function picture(shotId, marks, { full = false } = {}) {
  const s = shots.get(shotId);
  if (!s) return;
  w(`![${cell(s.title)}](${IMG_BASE}/${mod.id}/${s.file})`);
  blank();
  w(`*${s.title}.* ${s.caption || ''}`.trim());
  blank();
  const legend = (s.legend || []).filter((l) => full || !marks?.length || marks.includes(l.n));
  if (legend.length) {
    table(['Marker', 'Name', 'What it is'], legend.map((l) => [l.n, `**${l.name}**`, l.what]));
    blank();
  }
}

// ---- title and contents --------------------------------------------------------------------
const testCount = tests.length;
const sendCount = tests.filter((t) => t.sends).length;
w(`# Bodhinox Connect: ${mod.title} module guide and test cases`);
blank();
w(`> Support guide for **Bodhinox Connect** (${APP_URL}). Part 1 is a short overview of the whole application.`,
  `> Parts 2 to 6 cover the **${mod.title}** module in full: every screen area, button and menu, with`,
  `> annotated pictures, use cases, ${testCount} test cases with test case ids, troubleshooting and questions.`);
blank();
table(['', ''], [
  ['Module', `${mod.title} (\`${mod.route}\`)`],
  ['Content checked against the live app', mod.verified || '-'],
  ['Features explained', String(features.length)],
  ['Test cases', `${testCount} (${sendCount} send a real WhatsApp or Instagram message)`],
  ['Troubleshooting entries', String((mod.troubleshooting || []).length)],
  ['Source', `\`sop-src/modules/${moduleName.replace(/\.json$/, '')}.json\`, written by \`node sop-src/export-md.mjs\``],
]);
blank();
w('Names, phone numbers and photos in the pictures are made up. The numbered red markers in each picture match the **Marker** column of the table under it.');
blank();
w('### Using this file with ChatGPT or another AI assistant', '');
w('Upload this file to the chat, then paste the instructions below. After that, ask about any test id, feature, button or problem.', '');
w('```text',
  `You are a support assistant for the Bodhinox Connect ${mod.title} module. Answer only from the attached file.`,
  'When I give a test case id (for example ' + (tests[0]?.id || 'XXX-01') + '), find it in Part 5 and explain: the goal, what to set up first, each step and what I should see, the expected result, and what to do if it fails.',
  'When I ask about a button or screen, answer from Part 3 (features) and name the feature id.',
  'When something does not work, use Part 6 (troubleshooting) and give the entry id.',
  'If the answer is not in the file, say so; do not guess. Keep answers short and in simple words.',
  '```');
blank();
w('Example questions: *"Explain ' + (tests[0]?.id || 'XXX-01') + ' step by step"*, *"Which tests send a real message?"*, *"It does not work as the test says, what should I check?"*');
blank();
w('## Contents', '');
w('1. [Bodhinox Connect at a glance](#part-1)');
w(`2. [${mod.title} overview](#part-2)`);
w(`3. [${mod.title} features, one by one](#part-3)`);
w('4. [Test case index](#part-4)');
w('5. [Test cases in full](#part-5)');
w('6. [Troubleshooting and questions](#part-6)');
blank();

// ---- part 1: the application ---------------------------------------------------------------
w(anchor('part-1'), '', '## Part 1. Bodhinox Connect at a glance', '');
w('**Bodhinox Connect** is a customer messaging platform for businesses on **WhatsApp** and **Instagram**. ' +
  'A team shares one Inbox for every customer chat, gets help from **Khaga AI** (the AI that can answer customers and assist agents), ' +
  'and runs flows, campaigns, forms, appointments, sales pipelines, a store and payments from the same workspace.');
blank();
w('### Main ideas', '');
list([
  '**Workspace**: one business account in the app. A person can belong to several workspaces; each has its own channels, team, contacts and settings.',
  '**Channels**: the connected WhatsApp Business numbers and Instagram professional accounts. Customer messages on any of them arrive in the Inbox.',
  '**Contact**: one customer record. Every conversation belongs to a contact.',
  '**Conversation (chat)**: the messages between one contact and the business on one channel.',
  '**Roles**: every member is an **Owner**, **Admin**, **Agent** or **Viewer**. The role decides what they can see and change.',
  '**Khaga AI**: the built-in AI. It can reply to customers on its own, hand over to a person, and help agents with suggestions, summaries and translation.',
  '**24-hour rule (WhatsApp)**: a business can send free-form messages only within 24 hours of the customer\'s last message. After that, only an approved template can be sent.',
]);
blank();
if (start?.overview?.layout?.length) {
  w('### The app frame', '');
  for (const l of start.overview.layout) w(`- **${l.name}**: ${l.text}`);
  blank();
}
w('### Modules of the application', '');
w(`Each module is a part of the app. Open the page by adding the path to ${APP_URL}.`, '');
table(['#', 'Module', 'Page', 'What it covers'],
  all.map((m) => [m.order, m.id === mod.id ? `**${m.title}** (this guide)` : m.title, `\`${m.route}\``, m.summary]));
blank();
const roleUsers = team?.overview?.users || [];
if (roleUsers.length) {
  w('### Roles', '');
  table(['Role', 'What they do'], roleUsers.map((u) => [`**${u.role}**`, u.uses]));
  blank();
}

// ---- part 2: module overview ---------------------------------------------------------------
const o = mod.overview || {};
w(anchor('part-2'), '', `## Part 2. ${mod.title} overview`, '');
w(mod.summary, '');
w('### What it is for', '');
for (const p of o.purpose || []) w(p, '');
if (o.users?.length) {
  w('### Who uses it', '');
  table(['Role', 'How they use it'], o.users.map((u) => [`**${u.role}**`, u.uses]));
  blank();
}
if (o.layout?.length) {
  w('### The screen and its parts', '');
  const mapShot = (mod.shots || []).find((x) => /-(screen|hub)-map$/.test(x.id));
  if (mapShot) picture(mapShot.id, null, { full: true });
  for (const l of o.layout) w(`- **${l.name}**: ${l.text}`);
  blank();
}
if (mod.roles?.rows?.length) {
  w('### What each role can do', '');
  table(['Action', ...mod.roles.columns, 'Note'], mod.roles.rows.map((r) => [r.action, ...r.values, r.note || '']));
  blank();
}
if (o.glossary?.length) {
  w('### Words used in this guide', '');
  table(['Term', 'Meaning'], o.glossary.map((g) => [`**${g.term}**`, g.meaning]));
  blank();
}
if (o.connections?.length) {
  w('### How it connects to other modules', '');
  table(['Module', 'How'], o.connections.map((c) => [`**${c.module}**`, c.how]));
  blank();
}
if (o.settings?.length) {
  w('### Settings that change how it behaves', '');
  table(['Setting', 'Where', 'Effect', 'Value in the test workspace'],
    o.settings.map((s) => [`**${s.setting}**`, s.where, s.effect, s.live ?? '']));
  blank();
}

// ---- part 3: features ----------------------------------------------------------------------
w(anchor('part-3'), '', `## Part 3. ${mod.title} features, one by one`, '');
w(`Every feature has an id (F01 to F${pad2(features.length)}). Each test case in Part 5 lists the features it checks, and each feature lists its test cases.`, '');
const groups = [...new Set(features.map((f) => f.group))];
w('| Group | Features |', '| --- | --- |');
for (const g of groups) {
  w(`| ${cell(g)} | ${features.filter((f) => f.group === g).map((f) => fLink(f.id)).join(', ')} |`);
}
blank();
for (const g of groups) {
  w(`### ${g}`, '');
  for (const f of features.filter((x) => x.group === g)) {
    w(anchor(`f-${f.id}`), '', `#### ${featureNo.get(f.id)}. ${f.name}`, '');
    w(`**Where on the screen:** ${f.where}`, '');
    if (f.roles) w(`**Who can use it:** ${f.roles}`, '');
    if (f.shot) picture(f.shot, f.marks);
    for (const m of f.more || []) picture(m.shot, m.marks);
    if (f.what?.length) { w('**What it does**', ''); list(f.what); blank(); }
    if (f.uses?.length) {
      w('**Use cases**', '');
      for (const u of f.uses) w(`- **${u.title}.** ${u.text}`);
      blank();
    }
    if (f.how?.length) { w('**How to use it**', ''); numbered(f.how); blank(); }
    if (f.notes?.length) { w('**Good to know**', ''); list(f.notes); blank(); }
    const ts = testsFor(f.id);
    w(`**Test cases for this feature (${ts.length}):** ${ts.length ? ts.map(tLink).join(', ') : 'none'}`, '');
    w('[Back to the feature list](#part-3)', '');
  }
}

// ---- part 4: test index --------------------------------------------------------------------
w(anchor('part-4'), '', '## Part 4. Test case index', '');
w('How to run the tests:', '');
list([
  'Use your own phone as the customer and only your own test chat. Never run a test in a real customer\'s conversation.',
  '**Sends a message = Yes** means the test sends a real WhatsApp or Instagram message from the live number.',
  'Record **Pass**, **Fail** or **Blocked** for each test id. On a fail, write what you saw and attach a screenshot.',
  `**Severity** (how bad a failure is): ${[...new Set(tests.map((t) => t.severity))].join(', ')}. **Level**: ${[...new Set(tests.map((t) => t.level))].join(' or ')} steps.`,
]);
blank();
const bySeverity = tests.reduce((a, t) => ((a[t.severity] = (a[t.severity] || 0) + 1), a), {});
table(['Area', 'Tests'], (mod.areas || []).map((a) => [`[${a.title}](#area-${a.id})`, a.tests.length]).concat([['**Total**', `**${testCount}**`]]));
blank();
w(`By severity: ${Object.entries(bySeverity).map(([k, v]) => `${k} ${v}`).join(', ')}.`, '');
table(['Test id', 'Title', 'Area', 'Severity', 'Level', 'Roles', 'Sends a message', 'Features checked'],
  tests.map((t) => [tLink(t), t.title, t.area.title, t.severity, t.level, (t.roles || []).join(', '), yes(t.sends),
    (t.ref || []).map((r) => featureNo.get(r) || r).join(', ')]));
blank();

// ---- part 5: tests in full -----------------------------------------------------------------
w(anchor('part-5'), '', '## Part 5. Test cases in full', '');
for (const a of mod.areas || []) {
  w(anchor(`area-${a.id}`), '', `### ${a.title}`, '');
  if (a.intro) w(a.intro, '');
  if (a.controls?.length) {
    w('<details><summary>Controls in this area</summary>', '');
    table(['Control', 'Where', 'What it does'], a.controls.map((c) => [`**${c.name}**`, c.where, c.what]));
    w('', '</details>', '');
  }
  for (const t of a.tests || []) {
    w(anchor(t.id.toLowerCase()), '', `#### ${t.id}: ${t.title}`, '');
    table(['Test id', 'Severity', 'Level', 'Roles', 'Sends a real message'],
      [[`**${t.id}**`, t.severity, t.level, (t.roles || []).join(', '), yes(t.sends)]]);
    blank();
    w(`**Learn these features first:** ${(t.ref || []).map(fLink).join(', ')}`, '');
    w(`**Goal:** ${t.goal}`, '');
    if (t.terms?.length) {
      w('**Words in this test**', '');
      for (const x of t.terms) w(`- **${x.term}**: ${x.meaning}`);
      blank();
    }
    if (t.pre?.length) {
      w('**Before you start**', '');
      for (const p of t.pre) w(`- ${p.text}${p.how ? ` *How:* ${p.how}` : ''}`);
      blank();
    }
    if (t.data) w(`**Test data:** ${t.data}`, '');
    if (t.steps?.length) {
      w('**Steps**', '');
      table(['#', 'Do this', 'You should see'], t.steps.map((s, i) => {
        let see = s.see || '';
        if (s.tip) see += ` *Tip:* ${s.tip}`;
        const sh = s.shot && shots.get(s.shot);
        if (sh) { usedRefs.add(sh.id); see += ` *Picture:* [${sh.title}][${sh.id}]${s.marks?.length ? `, marker ${s.marks.join(', ')}` : ''}`; }
        return [i + 1, s.do, see];
      }));
      blank();
    }
    if (t.expected?.length) { w('**Expected result**', ''); list(t.expected); blank(); }
    if (t.ifNot) w(`**If it does not work:** ${t.ifNot}`, '');
    w('**Result:** ☐ Pass   ☐ Fail   ☐ Blocked   Tester: ________   Date: ________   Notes: ________', '');
  }
}

// ---- part 6: troubleshooting and faq -------------------------------------------------------
w(anchor('part-6'), '', '## Part 6. Troubleshooting and questions', '');
if (mod.troubleshooting?.length) {
  w('### Troubleshooting', '');
  table(['Id', 'Problem', 'Area'], mod.troubleshooting.map((x) => [`[${x.id}](#${x.id.toLowerCase()})`, x.symptom,
    (mod.areas.find((a) => a.id === x.area) || {}).title || x.area]));
  blank();
  for (const x of mod.troubleshooting) {
    w(anchor(x.id.toLowerCase()), '', `#### ${x.id}: ${x.symptom}`, '');
    w(`**Likely cause:** ${x.cause}`, '');
    if (x.check?.length) { w('**Check**', ''); numbered(x.check); blank(); }
    if (x.fix?.length) { w('**Fix**', ''); numbered(x.fix); blank(); }
    if (x.escalate) w(`**Escalate:** ${x.escalate}`, '');
  }
}
if (mod.faq?.length) {
  w('### Frequently asked questions', '');
  for (const q of mod.faq) w(`**${q.q}**`, '', q.a, '');
}

if (usedRefs.size) {
  w('');
  for (const id of usedRefs) w(`[${id}]: ${IMG_BASE}/${mod.id}/${shots.get(id).file}`);
}

writeFileSync(outFile, out.join('\n').replace(/\n{3,}/g, '\n\n'));
console.log(`wrote ${outFile.replace(ROOT, '.')}: ${features.length} features, ${testCount} tests, ${out.length} lines`);
