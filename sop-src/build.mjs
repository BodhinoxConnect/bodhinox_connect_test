#!/usr/bin/env node
// Builds ../bodhinox-support-sop.html from template.html and modules/*.json, and the team app's
// static files: ../public/index.html (same page, content embedded), ../public/content.json
// (the content alone) and ../public/admin.html (copied from admin.html; skipped with a warning
// when that file does not exist yet). In template.html and admin.html the tokens __BRAND_MARK_SRC__,
// __BRAND_LOGO_SRC__ and __FAVICON_SRC__ become data: URIs of the images in brand/; a token left
// over after that fails the build.
// Usage: node docs/product-guide/sop-src/build.mjs   (no dependencies, Node 24)
//
// - Reads every modules/*.json (except _planned.json), validates it against the module
//   schema, and sorts by numeric `order`, then file name.
// - Skips the module with id "sample" when any other module file exists.
// - modules/_planned.json (optional): [{ id, title, order }] for modules not written yet;
//   they appear greyed as "Planned" in the navigation.
// - Injects { product, built, modules } into the sop-content script element with "<"
//   escaped as < (and U+2028/2029 escaped), so the data can never close the element.
// - Fails with every problem listed as "<file>: <path>: <message>".
// - Gives every test a `severity` (critical | high | medium | low): an explicit "severity" in the
//   module JSON wins, otherwise testSeverity() below decides. Prints the distribution.

import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const CRITICAL_WORDS = /\b(send|sends|sent|reply|replies|deliver|delivered|receive|received|arrive|arrives|sign in|signs in|log in|login|password|payment|pay|paid|refund|charge|campaign|broadcast|connect|webhook|approve)\b/i;
const CRITICAL_MODULES = new Set(['payments', 'whatsapp-setup', 'campaigns', 'inbox', 'getting-started']);
const HIGH_WORDS = /\b(cannot|can't|refused|refuse|not allowed|forbidden|permission|masked|read-only|only admins?|only the owner|viewer)\b/i;
const LOW_TITLE_WORDS = /\b(layout|narrow|phone|tablet|width|dark mode|light mode|tooltip|empty state|copy|chip|chips|icon|colou?r|label|keyboard|shortcut|scroll|appearance|theme|hover|badge|sort|order)\b/i;

// The default severity of a test; first matching rule wins. An explicit test.severity wins over all.
export function testSeverity(test, moduleId) {
  if (SEVERITIES.includes(test.severity)) return test.severity;
  const list = (v) => (Array.isArray(v) ? v.join(' ') : '');
  const text = [test.title || '', list(test.steps), list(test.expected)].join(' ');
  const complex = test.level === 'complex';
  if (complex && CRITICAL_WORDS.test(text) && (test.sends === true || CRITICAL_MODULES.has(moduleId))) return 'critical';
  if (complex || test.sends === true || HIGH_WORDS.test(text)) return 'high';
  if (test.level === 'simple' && LOW_TITLE_WORDS.test(test.title || '')) return 'low';
  return 'medium';
}

const HERE = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = join(HERE, 'template.html');
const MODULES_DIR = join(HERE, 'modules');
const PLANNED_FILE = '_planned.json';
const OUT = resolve(HERE, '..', 'bodhinox-support-sop.html');
const PUBLIC_DIR = resolve(HERE, '..', 'public');
const ADMIN_SRC = join(HERE, 'admin.html');
const PLACEHOLDER = '/*__SOP_CONTENT__*/';
const PRODUCT = 'Bodhinox Chat';
const BRAND_DIR = join(HERE, 'brand');
// Page tokens replaced with data: URIs of the brand images, so every page stays self-contained.
const BRAND_TOKENS = {
  __BRAND_MARK_SRC__: 'mark-128.png',
  __BRAND_LOGO_SRC__: 'logo-440.png',
  __FAVICON_SRC__: 'favicon-32.png',
};
const LEFTOVER_TOKEN_RE = /__[A-Z0-9_]+_SRC__/g;

// Replaces every brand token in a page; a page without tokens is returned unchanged. Exits when a
// brand image is missing or a token-like name is left over (a typo in the page).
function brandPage(name, html) {
  for (const [token, file] of Object.entries(BRAND_TOKENS)) {
    if (!html.includes(token)) continue;
    const path = join(BRAND_DIR, file);
    if (!existsSync(path)) { console.error(`${name}: uses ${token} but ${path} does not exist`); process.exit(1); }
    html = html.split(token).join(`data:image/png;base64,${readFileSync(path).toString('base64')}`);
  }
  const left = [...new Set(html.match(LEFTOVER_TOKEN_RE) || [])];
  if (left.length) { console.error(`${name}: unknown token${left.length === 1 ? '' : 's'} left after replacement: ${left.join(', ')}`); process.exit(1); }
  return html;
}

const errors = [];
const warnings = [];
const fail = (file, path, msg) => errors.push(`${file}: ${path}: ${msg}`);
const warn = (file, path, msg) => warnings.push(`${file}: ${path}: ${msg}`);

const MODULE_ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const AREA_ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const ITEM_ID_RE = /^[A-Z0-9]+(?:-[A-Z0-9]+)+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const RESERVED_SECTIONS = new Set(['overview', 'roles', 'troubleshooting', 'faq']);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.trim() !== '';

function knownKeys(file, path, obj, allowed) {
  for (const k of Object.keys(obj)) {
    if (!allowed.includes(k)) warn(file, path, `unknown field "${k}" (ignored by the page; typo?)`);
  }
}
function reqStr(file, path, obj, key) {
  if (!isStr(obj[key])) { fail(file, `${path}.${key}`, 'must be a non-empty string'); return false; }
  return true;
}
function optStr(file, path, obj, key) {
  if (obj[key] !== undefined && typeof obj[key] !== 'string') fail(file, `${path}.${key}`, 'must be a string when present');
}
function strArray(file, path, value, { nonEmpty = false, required = true } = {}) {
  if (value === undefined && !required) return;
  if (!Array.isArray(value)) { fail(file, path, `must be an array of strings${nonEmpty ? ' with at least one item' : ''}`); return; }
  if (nonEmpty && value.length === 0) { fail(file, path, 'must have at least one item'); return; }
  value.forEach((s, i) => { if (!isStr(s)) fail(file, `${path}[${i}]`, 'must be a non-empty string'); });
}
function objArray(file, path, value, shape) {
  if (value === undefined) return;
  if (!Array.isArray(value)) { fail(file, path, 'must be an array'); return; }
  value.forEach((item, i) => {
    const p = `${path}[${i}]`;
    if (!isObj(item)) { fail(file, p, 'must be an object'); return; }
    knownKeys(file, p, item, [...shape.required, ...(shape.optional || [])]);
    shape.required.forEach((k) => reqStr(file, p, item, k));
    (shape.optional || []).forEach((k) => optStr(file, p, item, k));
  });
}

const globalItemIds = new Map(); // id -> "file path"
const moduleIds = new Map();

function claimItemId(file, path, id) {
  if (!isStr(id)) { fail(file, `${path}.id`, 'is missing'); return; }
  if (!ITEM_ID_RE.test(id)) fail(file, `${path}.id`, `"${id}" must look like ABC-AREA-01 (capital letters, digits, dashes)`);
  if (globalItemIds.has(id)) fail(file, `${path}.id`, `duplicate id "${id}" (already used at ${globalItemIds.get(id)})`);
  else globalItemIds.set(id, `${file} ${path}`);
}

function validateModule(file, m) {
  if (!isObj(m)) { fail(file, '(root)', 'must be a JSON object'); return null; }
  knownKeys(file, '(root)', m, ['id', 'order', 'title', 'route', 'status', 'verified', 'summary', 'overview', 'roles', 'areas', 'troubleshooting', 'faq']);
  if (!isStr(m.id)) fail(file, 'id', 'is missing');
  else if (!MODULE_ID_RE.test(m.id)) fail(file, 'id', `"${m.id}" must be lowercase letters, digits and dashes`);
  else if (moduleIds.has(m.id)) fail(file, 'id', `duplicate module id "${m.id}" (also in ${moduleIds.get(m.id)})`);
  else moduleIds.set(m.id, file);
  if (typeof m.order !== 'number' || !Number.isFinite(m.order)) fail(file, 'order', 'must be a number');
  reqStr(file, '(root)', m, 'title');
  reqStr(file, '(root)', m, 'route');
  if (m.status !== 'ready') fail(file, 'status', `must be "ready" (got ${JSON.stringify(m.status)})`);
  if (!isStr(m.verified) || !DATE_RE.test(m.verified) || isNaN(Date.parse(m.verified))) fail(file, 'verified', 'must be a date written YYYY-MM-DD');
  reqStr(file, '(root)', m, 'summary');

  if (m.overview !== undefined) {
    const o = m.overview;
    if (!isObj(o)) fail(file, 'overview', 'must be an object');
    else {
      knownKeys(file, 'overview', o, ['purpose', 'users', 'layout', 'glossary', 'connections', 'settings']);
      strArray(file, 'overview.purpose', o.purpose, { required: false });
      objArray(file, 'overview.users', o.users, { required: ['role', 'uses'] });
      objArray(file, 'overview.layout', o.layout, { required: ['name', 'text'] });
      objArray(file, 'overview.glossary', o.glossary, { required: ['term', 'meaning'] });
      objArray(file, 'overview.connections', o.connections, { required: ['module', 'how'] });
      objArray(file, 'overview.settings', o.settings, { required: ['setting', 'where', 'effect'], optional: ['live'] });
    }
  }

  if (m.roles !== undefined) {
    const r = m.roles;
    if (!isObj(r)) fail(file, 'roles', 'must be an object');
    else {
      knownKeys(file, 'roles', r, ['columns', 'rows']);
      strArray(file, 'roles.columns', r.columns, { nonEmpty: true });
      if (!Array.isArray(r.rows)) fail(file, 'roles.rows', 'must be an array');
      else r.rows.forEach((row, i) => {
        const p = `roles.rows[${i}]`;
        if (!isObj(row)) { fail(file, p, 'must be an object'); return; }
        knownKeys(file, p, row, ['action', 'values', 'note']);
        reqStr(file, p, row, 'action');
        optStr(file, p, row, 'note');
        strArray(file, `${p}.values`, row.values, { nonEmpty: true });
        if (Array.isArray(row.values) && Array.isArray(r.columns) && row.values.length !== r.columns.length) {
          fail(file, `${p}.values`, `has ${row.values.length} values but roles.columns has ${r.columns.length}`);
        }
      });
    }
  }

  const stats = { areas: 0, controls: 0, tests: 0, simple: 0, complex: 0, sends: 0, troubleshooting: 0, faq: 0, severity: { critical: 0, high: 0, medium: 0, low: 0 } };
  const areaIds = new Set();
  if (!Array.isArray(m.areas)) fail(file, 'areas', 'must be an array');
  else m.areas.forEach((a, ai) => {
    const ap = `areas[${ai}]`;
    if (!isObj(a)) { fail(file, ap, 'must be an object'); return; }
    knownKeys(file, ap, a, ['id', 'title', 'intro', 'controls', 'tests']);
    if (!isStr(a.id)) fail(file, `${ap}.id`, 'is missing');
    else if (!AREA_ID_RE.test(a.id)) fail(file, `${ap}.id`, `"${a.id}" must be lowercase letters, digits and dashes`);
    else if (RESERVED_SECTIONS.has(a.id)) fail(file, `${ap}.id`, `"${a.id}" is reserved for a built-in section`);
    else if (areaIds.has(a.id)) fail(file, `${ap}.id`, `duplicate area id "${a.id}" in this module`);
    else areaIds.add(a.id);
    reqStr(file, ap, a, 'title');
    optStr(file, ap, a, 'intro');
    stats.areas++;
    if (a.controls !== undefined && !Array.isArray(a.controls)) fail(file, `${ap}.controls`, 'must be an array');
    (Array.isArray(a.controls) ? a.controls : []).forEach((c, ci) => {
      const cp = `${ap}.controls[${ci}]`;
      if (!isObj(c)) { fail(file, cp, 'must be an object'); return; }
      knownKeys(file, cp, c, ['name', 'where', 'what', 'notes']);
      reqStr(file, cp, c, 'name');
      reqStr(file, cp, c, 'what');
      optStr(file, cp, c, 'where');
      strArray(file, `${cp}.notes`, c.notes, { required: false });
      stats.controls++;
    });
    if (a.tests !== undefined && !Array.isArray(a.tests)) fail(file, `${ap}.tests`, 'must be an array');
    (Array.isArray(a.tests) ? a.tests : []).forEach((t, ti) => {
      const tp = `${ap}.tests[${ti}]${t && isStr(t.id) ? ` (${t.id})` : ''}`;
      if (!isObj(t)) { fail(file, tp, 'must be an object'); return; }
      knownKeys(file, tp, t, ['id', 'title', 'level', 'roles', 'sends', 'severity', 'pre', 'steps', 'data', 'expected']);
      claimItemId(file, tp, t.id);
      reqStr(file, tp, t, 'title');
      if (t.level !== 'simple' && t.level !== 'complex') fail(file, `${tp}.level`, `unknown level ${JSON.stringify(t.level)}; use "simple" or "complex"`);
      strArray(file, `${tp}.roles`, t.roles, { required: false });
      if (t.sends !== undefined && typeof t.sends !== 'boolean') fail(file, `${tp}.sends`, 'must be true or false');
      strArray(file, `${tp}.pre`, t.pre);
      strArray(file, `${tp}.steps`, t.steps, { nonEmpty: true });
      optStr(file, tp, t, 'data');
      strArray(file, `${tp}.expected`, t.expected, { nonEmpty: true });
      stats.tests++;
      if (t.level === 'complex') stats.complex++; else stats.simple++;
      if (t.sends === true) stats.sends++;
      if (t.severity !== undefined && !SEVERITIES.includes(t.severity)) {
        fail(file, `${tp}.severity`, `unknown severity ${JSON.stringify(t.severity)}; use ${SEVERITIES.map((x) => `"${x}"`).join(', ')}`);
      } else {
        t.severity = testSeverity(t, m.id); // embedded in the content outputs
        stats.severity[t.severity]++;
      }
    });
  });

  if (m.troubleshooting !== undefined && !Array.isArray(m.troubleshooting)) fail(file, 'troubleshooting', 'must be an array');
  (Array.isArray(m.troubleshooting) ? m.troubleshooting : []).forEach((x, i) => {
    const p = `troubleshooting[${i}]${x && isStr(x.id) ? ` (${x.id})` : ''}`;
    if (!isObj(x)) { fail(file, p, 'must be an object'); return; }
    knownKeys(file, p, x, ['id', 'symptom', 'cause', 'check', 'fix', 'escalate', 'area']);
    claimItemId(file, p, x.id);
    reqStr(file, p, x, 'symptom');
    reqStr(file, p, x, 'cause');
    strArray(file, `${p}.check`, x.check, { nonEmpty: true });
    strArray(file, `${p}.fix`, x.fix, { nonEmpty: true });
    optStr(file, p, x, 'escalate');
    if (x.area !== undefined && (!isStr(x.area) || !areaIds.has(x.area))) fail(file, `${p}.area`, `"${x.area}" is not an area id in this module`);
    stats.troubleshooting++;
  });

  objArray(file, 'faq', m.faq, { required: ['q', 'a'] });
  stats.faq = Array.isArray(m.faq) ? m.faq.length : 0;
  return stats;
}

function readJson(file) {
  try { return JSON.parse(readFileSync(join(MODULES_DIR, file), 'utf8')); }
  catch (e) { fail(file, '(file)', `is not valid JSON: ${e.message}`); return undefined; }
}

// For a JSON value placed inside a script element: no "<", no raw U+2028/U+2029.
function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(new RegExp("\u2028", "g"), '\\u2028').replace(new RegExp("\u2029", "g"), '\\u2029');
}

function countOf(text, needle) {
  let n = 0;
  for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + needle.length)) n++;
  return n;
}

const severityLine = (c) => SEVERITIES.map((k) => `${k} ${c[k]}`).join(', ');

// ---------- main ----------
// Runs only as a script, so tests can import testSeverity().
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

function main() {
if (!existsSync(MODULES_DIR)) { console.error(`No modules folder at ${MODULES_DIR}`); process.exit(1); }
const files = readdirSync(MODULES_DIR).filter((f) => f.endsWith('.json') && f !== PLANNED_FILE).sort();
const loaded = [];
for (const file of files) {
  const m = readJson(file);
  if (m !== undefined) loaded.push({ file, m });
}
const hasReal = loaded.some(({ m }) => !(isObj(m) && m.id === 'sample'));
const chosen = loaded.filter(({ m, file }) => {
  if (hasReal && isObj(m) && m.id === 'sample') { console.log(`skip ${file} (sample module; real modules exist)`); return false; }
  return true;
});

const summaries = [];
for (const { file, m } of chosen) {
  const stats = validateModule(file, m);
  if (stats) summaries.push({ file, m, stats });
}

let planned = [];
if (existsSync(join(MODULES_DIR, PLANNED_FILE))) {
  const p = readJson(PLANNED_FILE);
  if (p !== undefined) {
    if (!Array.isArray(p)) fail(PLANNED_FILE, '(root)', 'must be an array of { id, title, order }');
    else p.forEach((x, i) => {
      const path = `[${i}]`;
      if (!isObj(x)) { fail(PLANNED_FILE, path, 'must be an object'); return; }
      knownKeys(PLANNED_FILE, path, x, ['id', 'title', 'order']);
      if (!isStr(x.id) || !MODULE_ID_RE.test(x.id)) fail(PLANNED_FILE, `${path}.id`, 'must be lowercase letters, digits and dashes');
      reqStr(PLANNED_FILE, path, x, 'title');
      if (typeof x.order !== 'number' || !Number.isFinite(x.order)) fail(PLANNED_FILE, `${path}.order`, 'must be a number');
      if (isStr(x.id) && moduleIds.has(x.id)) { console.log(`planned "${x.id}" is already written in ${moduleIds.get(x.id)}; not listed as planned`); return; }
      planned.push({ id: x.id, title: x.title, order: x.order, status: 'planned', file: PLANNED_FILE });
    });
  }
}

for (const w of warnings) console.warn(`warning  ${w}`);
if (errors.length) {
  console.error(`\nBuild failed: ${errors.length} problem${errors.length === 1 ? '' : 's'}`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}

const ready = summaries.map(({ file, m }) => ({ ...m, file }));
const all = [...ready, ...planned].sort((a, b) => (a.order - b.order) || a.file.localeCompare(b.file) || a.id.localeCompare(b.id));
const modules = all.map(({ file, ...rest }) => rest);

const template = brandPage('template.html', readFileSync(TEMPLATE, 'utf8'));
const contentOpen = '<script type="application/json" id="sop-content">';
const dataOpen = '<script type="application/json" id="sop-data">';
if (countOf(template, PLACEHOLDER) !== 1) { console.error(`template.html must contain ${PLACEHOLDER} exactly once`); process.exit(1); }
if (countOf(template, contentOpen + PLACEHOLDER + '</script>') !== 1) { console.error('template.html: the placeholder must be the whole content of the sop-content script element'); process.exit(1); }
if (countOf(template, dataOpen) !== 1) { console.error('template.html must contain exactly one sop-data script element'); process.exit(1); }

const content = { product: PRODUCT, built: new Date().toISOString(), modules };
const json = jsonForScript(content);
const at = template.indexOf(PLACEHOLDER);
const html = template.slice(0, at) + json + template.slice(at + PLACEHOLDER.length);
writeFileSync(OUT, html, 'utf8');
mkdirSync(PUBLIC_DIR, { recursive: true });
writeFileSync(join(PUBLIC_DIR, 'index.html'), html, 'utf8');
writeFileSync(join(PUBLIC_DIR, 'content.json'), JSON.stringify(content), 'utf8');
if (existsSync(ADMIN_SRC)) writeFileSync(join(PUBLIC_DIR, 'admin.html'), brandPage('admin.html', readFileSync(ADMIN_SRC, 'utf8')), 'utf8');
else console.warn(`warning  ${ADMIN_SRC} does not exist yet; public/admin.html not written`);

for (const { file, m, stats: s } of summaries.sort((a, b) => (a.m.order - b.m.order) || a.file.localeCompare(b.file))) {
  console.log(`ok   ${file.padEnd(28)} ${m.id.padEnd(18)} areas ${s.areas}, controls ${s.controls}, tests ${s.tests} (simple ${s.simple}, complex ${s.complex}, sends ${s.sends}), troubleshooting ${s.troubleshooting}, faq ${s.faq}`);
  console.log(`     ${''.padEnd(28)} ${''.padEnd(18)} severity: ${severityLine(s.severity)}`);
}
const totalSeverity = { critical: 0, high: 0, medium: 0, low: 0 };
for (const { stats } of summaries) for (const k of SEVERITIES) totalSeverity[k] += stats.severity[k];
console.log(`severity: ${severityLine(totalSeverity)}`);
if (planned.length) console.log(`planned ${planned.length}: ${planned.map((p) => p.id).join(', ')}`);
const totalTests = summaries.reduce((n, x) => n + x.stats.tests, 0);
console.log(`wrote ${join(PUBLIC_DIR, 'index.html')}, content.json${existsSync(ADMIN_SRC) ? ', admin.html' : ''}`);
console.log(`wrote ${OUT} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB, ${summaries.length} ready module${summaries.length === 1 ? '' : 's'}, ${totalTests} tests)`);
}
