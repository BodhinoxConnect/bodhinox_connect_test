// Annotation cleaning for support-link/v1 (docs/support-link-v1.md, "Annotation"). The original fields are
// kept as chat sends them; the location fields (location, locator, page, errors, report) are cleaned here:
// strings trimmed to one line without control characters, limits and patterns enforced, unknown keys
// dropped, and any value that looks like an email address or a phone number dropped. A bad value is
// dropped, never the whole event, so one odd field cannot hold the link up.
// test_case is stamped by chat's server after its own lookup; only its id is kept (the title and module
// come from this app's own content).
import { TEST_CASE_ID } from '../content.js';

const BASE_KEYS = ['id', 'path', 'element', 'note', 'selector', 'rect', 'viewport', 'screenshot_id', 'captured_at'];
export const MAX_ANNOTATIONS_BYTES = 96000;
export const QUERY_KEYS = ['tab', 'view', 'channel', 'filter', 'status', 'kind', 'section', 'step', 'mode'];
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const UUID_ANY = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
// Ten or more digits in one run (spaces, dots, dashes, brackets and a leading + allowed between them),
// after dates and times are taken out so "2026-12-07 10:30" is not mistaken for a number.
export function looksPersonal(s) {
  if (EMAIL_RE.test(s)) return true;
  const rest = s.replace(/\b\d{4}-\d{2}-\d{2}(?:[T ]\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?Z?)?\b/g, ' ').replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ');
  for (const m of rest.match(/\+?\d[\d\s().-]*\d/g) || []) if (m.replace(/\D/g, '').length >= 10) return true;
  return false;
}

// One-line text: control characters and line breaks become spaces, runs of spaces collapse, trimmed.
// Returns null when missing, empty, too long or personal.
export function text(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s || s.length > max || looksPersonal(s)) return null;
  return s;
}
const pattern = (v, max, re) => { const s = text(v, max); return s !== null && re.test(s) ? s : null; };

// A route pattern: path only, ids (UUIDs, numbers) replaced with [id].
export function routePattern(v, max = 160) {
  if (typeof v !== 'string') return null;
  let p = v.trim().split(/[?#]/)[0];
  if (/^https?:\/\//i.test(p)) { try { p = new URL(p).pathname; } catch { return null; } }
  p = p.replace(UUID_ANY, '[id]').split('/').map((seg) => (/^\d+$/.test(seg) ? '[id]' : seg)).join('/');
  return pattern(p, max, /^\/[A-Za-z0-9_\-./[\]()@:~]*$/);
}

const AREA_RE = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const FILE_RE = /^src\/[A-Za-z0-9_\-./[\]()@]+$/;
const ROLE_RE = /^[a-z][a-z-]{0,29}$/i;

function cleanLocation(l) {
  if (!isObj(l)) return undefined;
  const crumbs = (Array.isArray(l.crumbs) ? l.crumbs : []).map((c) => text(c, 60)).filter(Boolean).slice(0, 8);
  const files = (Array.isArray(l.files) ? l.files : [])
    .map((f) => pattern(f, 160, FILE_RE)).filter((f) => f && !f.split('/').includes('..'));
  const query = {};
  if (isObj(l.query)) {
    for (const k of QUERY_KEYS) {
      if (Object.keys(query).length >= 6) break;
      const v = text(l.query[k], 40);
      if (v && !/^\d+$/.test(v) && !new RegExp(UUID_ANY.source, 'i').test(v)) query[k] = v;
    }
  }
  const out = {
    area: pattern(l.area, 80, AREA_RE), crumbs: crumbs, files: [...new Set(files)].slice(0, 5),
    route: routePattern(l.route), query, tab: text(l.tab, 60), dialog: text(l.dialog, 80),
  };
  return out.area || crumbs.length || out.files.length || out.route || out.tab || out.dialog || Object.keys(query).length ? out : undefined;
}

function cleanLocator(l) {
  if (!isObj(l)) return undefined;
  const out = {
    testid: pattern(l.testid, 80, /^[A-Za-z0-9_.:-]+$/),
    areaPath: pattern(l.areaPath, 300, /^[A-Za-z0-9 >:()\-_.#[\]="']+$/),
    role: pattern(l.role, 30, ROLE_RE),
    name: text(l.name, 80),
  };
  return Object.values(out).some(Boolean) ? out : undefined;
}

function cleanPage(p) {
  if (!isObj(p)) return undefined;
  const build = pattern(p.build, 40, /^[0-9a-f]{7,40}$/i);
  const out = {
    build: build && build.toLowerCase(),
    theme: p.theme === 'light' || p.theme === 'dark' ? p.theme : null,
    locale: pattern(p.locale, 10, /^[A-Za-z]{2,3}(?:[-_][A-Za-z0-9]{2,8})*$/),
    device: ['phone', 'tablet', 'desktop'].includes(p.device) ? p.device : null,
    role: pattern(p.role, 20, /^[a-z][a-z_-]*$/i),
  };
  return Object.values(out).some(Boolean) ? out : undefined;
}

function at(v) {
  if (typeof v !== 'string' || v.length > 40) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
function cleanError(e) {
  if (!isObj(e)) return null;
  const when = at(e.at);
  if (!when) return null;
  if (e.type === 'network') {
    const route = routePattern(e.route);
    if (!METHODS.includes(e.method) || !route || !Number.isInteger(e.status) || e.status < 0 || e.status > 599) return null;
    return { type: 'network', at: when, method: e.method, route, status: e.status };
  }
  if (e.type === 'console') {
    const name = pattern(e.name, 60, /^[A-Za-z0-9_$.: -]+$/);
    if (!name) return null;
    let source = typeof e.source === 'string' ? e.source.trim().replace(/\?[^:]*(?=(?::\d+)+$)|[?#].*$/, '') : null;
    if (source && /^https?:\/\//i.test(source)) source = source.replace(/^https?:\/\/[^/]+/i, '');
    return { type: 'console', at: when, name, source: pattern(source, 160, /^[A-Za-z0-9_\-./[\]()@:~]+$/) };
  }
  return null;
}

function cleanReport(r) {
  if (!isObj(r)) return undefined;
  const out = {
    kind: ['bug', 'idea', 'question'].includes(r.kind) ? r.kind : null,
    did: text(r.did, 500), expected: text(r.expected, 500), happened: text(r.happened, 500),
  };
  return Object.values(out).some(Boolean) ? out : undefined;
}

function cleanTestCase(v) {
  if (!isObj(v) || typeof v.id !== 'string' || !TEST_CASE_ID.test(v.id)) return undefined;
  return { id: v.id };
}

// One annotation: the original keys as sent, the location fields cleaned, everything else dropped.
export function cleanAnnotation(a) {
  const out = {};
  for (const k of BASE_KEYS) if (a[k] !== undefined) out[k] = a[k];
  const location = cleanLocation(a.location);
  const locator = cleanLocator(a.locator);
  const page = cleanPage(a.page);
  const errors = (Array.isArray(a.errors) ? a.errors : []).map(cleanError).filter(Boolean).slice(-10);
  const report = cleanReport(a.report);
  const testCase = cleanTestCase(a.test_case);
  if (location) out.location = location;
  if (locator) out.locator = locator;
  if (page) out.page = page;
  if (errors.length) out.errors = errors;
  if (report) out.report = report;
  if (testCase) out.test_case = testCase;
  return out;
}
