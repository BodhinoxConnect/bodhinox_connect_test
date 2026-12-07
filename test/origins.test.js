import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.js';

// PUBLIC_URL with two addresses: a custom domain and the old Railway one both work; anything else is refused.
let t;
before(async () => { t = await setup({ publicUrl: 'https://support.example.test, https://old-host.example.test/' }); });
after(() => t.stop());

test('changes are accepted from every listed address and refused from others', async () => {
  const d = await t.tester('Origins');
  const put = (origin) => d.client.put('/api/my/results/ALP-A-01', { status: 'pass' }, { headers: { Origin: origin } });
  assert.equal((await put('https://support.example.test')).status, 200);
  assert.equal((await put('https://old-host.example.test')).status, 200);
  const evil = await put('https://evil.example');
  assert.equal(evil.status, 403);
  assert.equal(evil.data.error, 'forbidden_origin');
  // An address that is not listed is refused even if it matches the request's own host.
  assert.equal((await put(t.base)).status, 403);
  assert.equal((await d.client.put('/api/my/results/ALP-A-01', { status: 'pass' }, { csrf: false })).status, 403);
});
