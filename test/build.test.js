// The content build: both step shapes, screens (shots) validation, the shots copy and the severity text.
// Runs sop-src/build.mjs as a child process against throwaway folders (SOP_* variables), never the repo's outputs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { testSeverity, stepText } from '../sop-src/build.mjs';
import { PNG } from './helpers.js';

const BUILD = join(dirname(fileURLToPath(import.meta.url)), '..', 'sop-src', 'build.mjs');

const LEGEND = [{ n: 1, name: 'More views', what: 'Opens the views menu.' }, { n: 2, name: 'Search' }];
function moduleWith(over = {}, testOver = {}) {
  return {
    id: 'inbox', order: 4, title: 'Inbox', route: '/inbox', status: 'ready', verified: '2026-12-01', summary: 'Chats.',
    shots: [{ id: 'inbox-list', file: 'inbox-list.png', title: 'The conversation list', caption: 'Signed in as an agent.', legend: LEGEND }],
    areas: [{
      id: 'list', title: 'List', shots: ['inbox-list'],
      tests: [{
        id: 'INB-LIST-01', title: 'Unread view', level: 'simple', goal: 'Checks that the Unread view hides read chats.',
        terms: [{ term: 'Unread', meaning: 'A chat with messages nobody opened yet.' }],
        pre: ['Signed in.', { text: 'A test phone.', how: 'Ask the team lead for one.' }],
        steps: ['Open the Inbox.', { do: 'Open **More views**.', see: 'A menu of views.', shot: 'inbox-list', marks: [1], tip: 'It is top left.' }, { do: 'Choose **Unread**.' }],
        expected: ['Only unread chats show.'], ifNot: 'Report a bug with a screenshot.',
        ...testOver,
      }],
    }],
    ...over,
  };
}

function run(modules, { images = { inbox: { 'inbox-list.png': PNG } } } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'sop-build-'));
  const mods = join(root, 'modules');
  mkdirSync(mods);
  modules.forEach((m, i) => writeFileSync(join(mods, `${String(i + 1).padStart(2, '0')}-${m.id}.json`), JSON.stringify(m)));
  for (const [dir, files] of Object.entries(images)) {
    mkdirSync(join(root, 'shots', dir), { recursive: true });
    for (const [name, body] of Object.entries(files)) writeFileSync(join(root, 'shots', dir, name), body);
  }
  const out = spawnSync(process.execPath, [BUILD], {
    encoding: 'utf8',
    env: { ...process.env, SOP_MODULES_DIR: mods, SOP_SHOTS_DIR: join(root, 'shots'), SOP_OUT: join(root, 'sop.html'), SOP_PUBLIC_DIR: join(root, 'public') },
  });
  const contentPath = join(root, 'public', 'content.json');
  const content = out.status === 0 && existsSync(contentPath) ? JSON.parse(readFileSync(contentPath, 'utf8')) : null;
  return { code: out.status, stdout: out.stdout, stderr: out.stderr, content, root, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test('a module with string steps and no shots builds exactly as before (no new fields)', () => {
  const m = moduleWith({ shots: undefined, areas: [{ id: 'list', title: 'List', tests: [{ id: 'INB-LIST-01', title: 'Plain', level: 'simple', pre: ['Signed in.'], steps: ['Open it.'], expected: ['It opens.'] }] }] });
  const r = run([m], { images: {} });
  try {
    assert.equal(r.code, 0, r.stderr);
    const got = r.content.modules[0];
    assert.equal('shots' in got, false);
    assert.deepEqual(got.areas, [{ id: 'list', title: 'List', tests: [{ id: 'INB-LIST-01', title: 'Plain', level: 'simple', pre: ['Signed in.'], steps: ['Open it.'], expected: ['It opens.'], severity: 'medium' }] }]);
    assert.match(r.stdout, /shots 0/);
    assert.equal(existsSync(join(r.root, 'public', 'shots')), false);
  } finally { r.cleanup(); }
});

test('object steps, pre objects, goal, terms, ifNot and shots build; images are copied with a content-hash src', () => {
  const r = run([moduleWith()]);
  try {
    assert.equal(r.code, 0, r.stderr);
    const m = r.content.modules[0];
    assert.match(m.shots[0].src, /^shots\/inbox\/inbox-list\.png\?v=[0-9a-f]{10}$/);
    assert.deepEqual(m.shots[0].legend, LEGEND);
    assert.deepEqual(m.areas[0].shots, ['inbox-list']);
    const t = m.areas[0].tests[0];
    assert.deepEqual(t.steps[1], { do: 'Open **More views**.', see: 'A menu of views.', shot: 'inbox-list', marks: [1], tip: 'It is top left.' });
    assert.equal(t.goal, 'Checks that the Unread view hides read chats.');
    assert.deepEqual(readFileSync(join(r.root, 'public', 'shots', 'inbox', 'inbox-list.png')), PNG);
    assert.match(r.stdout, /inbox .*shots 1/);
    // The same content in the standalone page.
    assert.ok(readFileSync(join(r.root, 'sop.html'), 'utf8').includes('shots/inbox/inbox-list.png?v='));
  } finally { r.cleanup(); }
});

test('build fails on unknown shot ids, missing images, marks outside the legend and bad file names', () => {
  const cases = [
    [moduleWith({}, { steps: [{ do: 'Open.', shot: 'nope' }] }), /steps\[0\]\.shot: unknown shot "nope"/],
    [moduleWith({ areas: [{ id: 'list', title: 'List', shots: ['ghost'] }] }), /areas\[0\]\.shots\[0\]: unknown shot "ghost"/],
    [moduleWith({}, { steps: [{ do: 'Open.', shot: 'inbox-list', marks: [3] }] }), /marker 3 is not in the legend of shot "inbox-list"/],
    [moduleWith({}, { steps: [{ do: 'Open.', marks: [1] }] }), /marks: needs a "shot"/],
    [moduleWith({}, { steps: [{ do: 'Open.', shot: 'inbox-list', marks: ['1'] }] }), /marks: must be an array of marker numbers/],
    [moduleWith({ shots: [{ id: 'inbox-list', file: 'missing.png', title: 'X', legend: [] }] }), /image not found: shots\/inbox\/missing\.png/],
    [moduleWith({ shots: [{ id: 'inbox-list', file: 'Inbox List.PNG', title: 'X', legend: [] }] }), /file: "Inbox List\.PNG" must be a file name/],
    [moduleWith({ shots: [{ id: 'inbox-list', file: '../x.png', title: 'X', legend: [] }] }), /file: "\.\.\/x\.png" must be a file name/],
    [moduleWith({ shots: [{ id: 'Inbox_List', file: 'inbox-list.png', title: 'X', legend: [] }] }), /id: "Inbox_List" must be lowercase/],
    [moduleWith({ shots: [{ id: 'inbox-list', file: 'inbox-list.png', title: 'X', legend: [{ n: 1, name: 'a' }, { n: 1, name: 'b' }] }] }), /marker 1 is listed twice/],
    [moduleWith({ shots: [{ id: 'inbox-list', file: 'inbox-list.png', title: 'X', legend: [{ n: 0, name: 'a' }] }] }), /legend\[0\]\.n: must be a whole number/],
    [moduleWith({}, { steps: [{ see: 'Something.' }] }), /steps\[0\]\.do: must be a non-empty string/],
    [moduleWith({}, { steps: [] }), /steps: must be an array with at least one item/],
    [moduleWith({}, { pre: [{ how: 'x' }] }), /pre\[0\]\.text: must be a non-empty string/],
    [moduleWith({}, { pre: [5] }), /pre\[0\]: must be a string or an object/],
    [moduleWith({}, { terms: [{ term: 'x' }] }), /terms\[0\]\.meaning: must be a non-empty string/],
    [moduleWith({}, { goal: '' }), /goal: must be a non-empty string/],
  ];
  for (const [m, re] of cases) {
    const r = run([m]);
    try {
      assert.equal(r.code, 1, `expected failure for ${re}`);
      assert.match(r.stderr, re);
    } finally { r.cleanup(); }
  }
});

test('severity and search text read the do/see/goal text of object steps', () => {
  assert.equal(stepText('Plain.'), 'Plain.');
  assert.equal(stepText({ do: 'Open it.', see: 'A lock.', tip: 'ignored' }), 'Open it. A lock.');
  assert.equal(stepText(null), '');
  const base = { level: 'simple', title: 'Something', expected: ['Fine.'] };
  assert.equal(testSeverity({ ...base, steps: [{ do: 'Open it.' }] }, 'ai'), 'medium');
  assert.equal(testSeverity({ ...base, steps: [{ do: 'Open it.', see: 'The field is read-only.' }] }, 'ai'), 'high');
  assert.equal(testSeverity({ ...base, steps: [{ do: 'Open it.' }], goal: 'A viewer cannot change it.' }, 'ai'), 'high');
  // Same result for the same words, string or object.
  assert.equal(testSeverity({ ...base, level: 'complex', steps: ['Send a reply.'] }, 'inbox'), testSeverity({ ...base, level: 'complex', steps: [{ do: 'Send a reply.' }] }, 'inbox'));
});

test('the build inlines the customer-ticket UI into admin.html and writes support.html', () => {
  const m = moduleWith({ shots: undefined, areas: [{ id: 'list', title: 'List', tests: [{ id: 'INB-LIST-01', title: 'Plain', level: 'simple', pre: ['Signed in.'], steps: ['Open it.'], expected: ['It opens.'] }] }] });
  const r = run([m], { images: {} });
  try {
    assert.equal(r.code, 0, r.stderr);
    for (const page of ['admin.html', 'support.html']) {
      const html = readFileSync(join(r.root, 'public', page), 'utf8');
      assert.doesNotMatch(html, /\/\*__(CS_JS|CS_CSS|ADMIN_CSS)__\*\//, page);
      assert.match(html, /var CSUI = /, page);
      assert.match(html, /var CSQR = /, page);
      assert.match(html, /\.cs-table/, page);
    }
    const support = readFileSync(join(r.root, 'public', 'support.html'), 'utf8');
    assert.match(support, /--accent/); // the admin page's styles, shared
    assert.match(support, /mode: 'team'/);
  } finally { r.cleanup(); }
});
