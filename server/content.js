// Indexes the guide content (public/content.json) so the server knows every valid test id,
// its module, area, title and severity, and the order tests appear in.
import { readFileSync } from 'node:fs';

const SEVERITIES = ['critical', 'high', 'medium', 'low'];

export function loadContentFile(path) {
  let raw;
  try { raw = readFileSync(path, 'utf8'); }
  catch { throw new Error(`Cannot read ${path}. Run "npm run build" first.`); }
  return indexContent(JSON.parse(raw));
}

export function indexContent(content) {
  const modules = [];
  const tests = new Map(); // testId -> { testId, moduleId, areaId, areaTitle, title, severity, order }
  const list = [];
  for (const m of content.modules || []) {
    const mod = { id: m.id, title: m.title, tests: 0, areas: new Map() }; // areas: areaId -> title
    modules.push(mod);
    for (const a of m.areas || []) {
      mod.areas.set(a.id, a.title);
      for (const t of a.tests || []) {
        const entry = { testId: t.id, moduleId: m.id, moduleTitle: m.title, areaId: a.id, areaTitle: a.title, title: t.title,
          severity: SEVERITIES.includes(t.severity) ? t.severity : 'medium', order: list.length };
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
