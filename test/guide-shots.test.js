// GET /shots/<moduleId>/<file>: guide screenshots for signed-in approved users only.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setup, PNG } from './helpers.js';

const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4, 0), Buffer.from('WEBPVP8 '), Buffer.alloc(32, 2)]);
let t;
let dir;

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'sop-shots-'));
  mkdirSync(join(dir, 'shots', 'inbox'), { recursive: true });
  writeFileSync(join(dir, 'shots', 'inbox', 'list.png'), PNG);
  writeFileSync(join(dir, 'shots', 'inbox', 'thread-view.webp'), WEBP);
  writeFileSync(join(dir, 'shots', 'inbox', 'notes.txt'), 'not an image');
  writeFileSync(join(dir, 'shots', 'inbox', 'Upper.png'), PNG);
  writeFileSync(join(dir, 'secret.png'), Buffer.from('outside the shots folder'));
  writeFileSync(join(dir, 'content.json'), '{"secret":true}');
  t = await setup({ publicDir: dir });
});
after(async () => { await t.stop(); rmSync(dir, { recursive: true, force: true }); });

// Sends the path exactly as written (fetch would normalise "..").
function raw(path, cookie) {
  return new Promise((ok, fail) => {
    const req = request(t.base + '/', { path, headers: cookie ? { Cookie: cookie } : {} }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', fail);
    req.end();
  });
}

test('a signed-in tester gets the image with its type and a private week-long cache', async () => {
  const a = await t.tester('Shot Sam');
  const r = await a.client.get('/shots/inbox/list.png?v=abc123');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/png');
  assert.equal(r.headers.get('cache-control'), 'private, max-age=604800');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(r.data, PNG);
  const w = await a.client.get('/shots/inbox/thread-view.webp');
  assert.equal(w.status, 200);
  assert.equal(w.headers.get('content-type'), 'image/webp');
  const again = await a.client.get('/shots/inbox/list.png', { headers: { 'If-None-Match': r.headers.get('etag') } });
  assert.equal(again.status, 304);
  const admin = await t.admin.get('/shots/inbox/list.png');
  assert.equal(admin.status, 200);
});

test('anonymous and signed-out requests get 401, whether or not the file exists', async () => {
  const anon = t.client();
  for (const p of ['/shots/inbox/list.png', '/shots/inbox/missing.png', '/shots/x']) {
    const r = await anon.get(p);
    assert.equal(r.status, 401, p);
    assert.equal(r.data.error, 'unauthorized');
  }
  const a = await t.tester();
  assert.equal((await a.client.post('/api/auth/logout')).status < 300, true);
  assert.equal((await a.client.get('/shots/inbox/list.png')).status, 401);
});

test('a pending (not yet approved) account cannot see pictures', async () => {
  const c = t.client();
  const email = `pending${Date.now()}@example.test`;
  assert.equal((await c.post('/api/auth/register', { name: 'Pending Pat', email, password: 'tester-password-1' })).status, 201);
  await c.login(email, 'tester-password-1');
  assert.equal((await c.get('/shots/inbox/list.png')).status, 401);
});

test('unknown pictures, other file types and bad names are 404', async () => {
  const a = await t.tester();
  for (const p of ['/shots/inbox/missing.png', '/shots/other/list.png', '/shots/inbox/notes.txt', '/shots/inbox/Upper.png', '/shots/inbox/list.PNG', '/shots/inbox/list.png/', '/shots/inbox', '/shots/']) {
    const r = await a.client.get(p);
    assert.equal(r.status, 404, p);
  }
  assert.equal((await a.client.post('/shots/inbox/list.png', {})).status, 404, 'POST is not served');
});

test('path traversal never reaches files outside the shots folder', async () => {
  const a = await t.tester();
  for (const p of [
    '/shots/../secret.png', '/shots/inbox/../../secret.png', '/shots/inbox/..%2f..%2fsecret.png', '/shots/inbox/%2e%2e/%2e%2e/secret.png',
    '/shots/inbox/..%5c..%5csecret.png', '/shots/%2e%2e/secret.png', '/shots/inbox/list.png%00.png', '/shots//inbox/list.png',
    '/shots/inbox/./list.png/..', '/shots/inbox\\..\\..\\secret.png',
  ]) {
    const r = await raw(p, a.client.cookie);
    assert.notEqual(r.status, 200, p);
    assert.ok(!r.body.includes('outside the shots folder') && !r.body.includes('"secret"'), p);
  }
});
