import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apiFetch } from '../src/config/api.js';
import { propertyCode, scopedPage } from '../src/staff/scope.js';

test('staff selection uses facility identity without relying on production row IDs', async () => {
  assert.equal(propertyCode({ id: 80, name: 'Elparaiso Hotel and Restaurant' }), 'elparaiso-hotel');
  assert.equal(propertyCode({ id: 29, name: 'Caanan Resort' }), 'caanan-resort');
  assert.equal(propertyCode({ id: 41, name: 'Unknown facility' }), '');
  const calls = [];
  const result = await scopedPage(async path => {
    calls.push(path);
    return calls.length === 1
      ? { results: [{ facility: 1 }], next: 'https://unexpected.example/ignored' }
      : { results: [{ facility: 2 }], next: null };
  }, '/api/staff/items/?status=active', item => item.facility === 2);
  assert.deepEqual(calls, ['/api/staff/items/?status=active&page=1', '/api/staff/items/?status=active&page=2']);
  assert.deepEqual(result, { results: [{ facility: 2 }], count: 1, next: false, previous: false });
});

test('staff reads retry once and report timeouts while mutations are sent once', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => {
    throw new DOMException('Deadline exceeded', 'TimeoutError');
  });
  await assert.rejects(apiFetch('/api/staff/resources/', {}, 10, true), { name: 'TimeoutError' });
  assert.equal(request.mock.callCount(), 2);
  await assert.rejects(apiFetch('/api/staff/resources/', { method: 'POST' }, 10, true), /timed out/);
  assert.equal(request.mock.callCount(), 3);
});

test('staff read cancellations and permission responses are never retried', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }));
  assert.equal((await apiFetch('/api/staff/resources/', {}, 10, true)).status, 403);
  assert.equal(request.mock.callCount(), 1);
  request.mock.mockImplementation(async () => { throw new DOMException('Aborted', 'AbortError'); });
  await assert.rejects(apiFetch('/api/staff/resources/', {}, 10, true), { name: 'AbortError' });
  assert.equal(request.mock.callCount(), 2);
});
