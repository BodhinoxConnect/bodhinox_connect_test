import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { setup } from './helpers.js';

// PUBLIC_URL lists the app's address first, then old addresses. Only the first one works; old ones show a "moved" notice.
let t;
before(async () => { t = await setup({ publicUrl: 'https://support.example.test, https://old-host.example.test/' }); });
after(() => t.stop());

// A raw request with a chosen Host header (fetch cannot set Host).
function raw(method, path, host, headers = {}) {
  const u = new URL(t.base);
  return new Promise((ok, fail) => {
    const r = request({ host: u.hostname, port: u.port, method, path, headers: { Host: host, ...headers } }, (res) => {
      let body = ''; res.setEncoding('utf8'); res.on('data', (c) => { body += c; }); res.on('end', () => ok({ status: res.statusCode, type: res.headers['content-type'], body }));
    });
    r.on('error', fail); r.end(method === 'GET' ? undefined : '{}');
  });
}

test('the old address shows a moved notice and serves no app or data', async () => {
  const page = await raw('GET', '/', 'old-host.example.test');
  assert.equal(page.status, 410);
  assert.match(page.type, /text\/html/);
  assert.match(page.body, /has moved/);
  assert.match(page.body, /href="https:\/\/support\.example\.test\/"/);
  const admin = await raw('GET', '/admin', 'old-host.example.test');
  assert.match(admin.body, /href="https:\/\/support\.example\.test\/admin"/);
  const support = await raw('GET', '/support/tickets/CS-0042', 'old-host.example.test');
  assert.equal(support.status, 410);
  assert.match(support.body, /href="https:\/\/support\.example\.test\/"/);
  assert.match((await raw('GET', '/support', 'old-host.example.test')).body, /href="https:\/\/support\.example\.test\/support"/);
  const api = await raw('POST', '/api/auth/login', 'OLD-HOST.example.test', { 'Content-Type': 'application/json', 'X-Requested-With': 'sop', Origin: 'https://old-host.example.test' });
  assert.equal(api.status, 410);
  assert.equal(JSON.parse(api.body).error, 'moved');
  assert.equal((await raw('GET', '/healthz', 'old-host.example.test')).status, 200);
});

test('changes are accepted only from the main address', async () => {
  const d = await t.tester('Origins');
  const put = (origin) => d.client.put('/api/my/results/ALP-A-01', { status: 'pass' }, { headers: { Origin: origin } });
  assert.equal((await put('https://support.example.test')).status, 200);
  assert.equal((await put('https://old-host.example.test')).status, 403);
  const evil = await put('https://evil.example');
  assert.equal(evil.status, 403);
  assert.equal(evil.data.error, 'forbidden_origin');
  assert.equal((await d.client.put('/api/my/results/ALP-A-01', { status: 'pass' }, { csrf: false })).status, 403);
});
