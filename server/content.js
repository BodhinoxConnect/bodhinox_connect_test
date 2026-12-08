// Indexes the guide content (public/content.json) so the server knows every valid test id,
// its module, area, title and severity, and the order tests appear in. It also keeps the parts of a
// test the "Copy for Claude" brief needs (goal, preconditions, steps, expected), as plain text.
import { readFileSync } from 'node:fs';

const SEVERITIES = ['critical', 'high', 'medium', 'low'];
// A Quality Hub test case id, e.g. CON-PPL-01 (support-link/v1, "Test case lookup").
export const TEST_CASE_ID = /^[A-Z]{2,5}-[A-Z0-9]{2,12}-\d{2,3}$/;
export const BRIEF_MAX_STEPS = 20;
export const BRIEF_MAX_LINE = 400;

// One line of guide text, clipped. Non-strings become ''.
function line(v) {
  if (typeof v !== 'string') return '';
  const s = v.replace(/\s+/g, ' ').trim();
  return s.length > BRIEF_MAX_LINE ? `${s.slice(0, BRIEF_MAX_LINE - 1)}…` : s;
}
const lines = (v, n = BRIEF_MAX_STEPS) => (Array.isArray(v) ? v : []).map((x) => line(typeof x === 'string' ? x : x && x.text)).filter(Boolean).slice(0, n);

export function loadContentFile(path) {
  let raw;
  try { raw = readFileSync(path, 'utf8'); }
  catch { throw new Error(`Cannot read ${path}. Run "npm run build" first.`); }
  return indexContent(JSON.parse(raw));
}

export function indexContent(content) {
  const modules = [];
  const tests = new Map(); // testId -> { testId, moduleId, areaId, areaTitle, title, severity, order, goal, pre, steps, expected }
  const list = [];
  for (const m of content.modules || []) {
    const mod = { id: m.id, title: m.title, tests: 0, areas: new Map() }; // areas: areaId -> title
    modules.push(mod);
    for (const a of m.areas || []) {
      mod.areas.set(a.id, a.title);
      for (const t of a.tests || []) {
        const entry = { testId: t.id, moduleId: m.id, moduleTitle: m.title, areaId: a.id, areaTitle: a.title, title: t.title,
          severity: SEVERITIES.includes(t.severity) ? t.severity : 'medium', order: list.length,
          goal: line(t.goal), pre: lines(t.pre),
          steps: (Array.isArray(t.steps) ? t.steps : []).slice(0, BRIEF_MAX_STEPS).map((s) => ({ do: line(s && s.do), see: line(s && s.see) })).filter((s) => s.do || s.see),
          expected: lines(t.expected) };
        tests.set(t.id, entry);
        list.push(entry);
        mod.tests++;
      }
    }
  }
  return {
    modules,
    moduleById: new Map(modules.map((m) => [m.id, m])),
    tests,
    list,
    testIds: list.map((t) => t.testId),
  };
}

// The brief of one test case for "Copy for Claude" and the ticket's Test case card, or null.
export function testCaseBrief(content, id) {
  const t = typeof id === 'string' ? content.tests.get(id) : undefined;
  if (!t) return null;
  return {
    id: t.testId, moduleId: t.moduleId, moduleTitle: t.moduleTitle, areaTitle: t.areaTitle, title: t.title, severity: t.severity,
    goal: t.goal, pre: [...t.pre], steps: t.steps.map((s) => ({ ...s })), expected: [...t.expected],
  };
}

// The answer of POST /link/v1/test-cases: id, module, section (area) and title only.
export function testCaseLookup(content, id) {
  const t = content.tests.get(id);
  if (!t) return { found: false };
  return {
    found: true,
    test_case: { id: t.testId, module: { id: t.moduleId, title: t.moduleTitle }, area: { id: t.areaId, title: t.areaTitle }, title: t.title },
  };
}
