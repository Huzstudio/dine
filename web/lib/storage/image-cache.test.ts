import test from 'node:test';
import assert from 'node:assert/strict';
import { ImageCache } from './image-cache.ts';

test('concurrent image reads share work; different versions and widths stay separate', async () => {
  const cache = new ImageCache();
  let calls = 0;
  const load = async () => {
    calls++;
    return Buffer.from('image');
  };
  const [a, b] = await Promise.all([
    cache.get('version-a:320', load),
    cache.get('version-a:320', load),
  ]);
  assert.deepEqual(a, b);
  await cache.get('version-a:320', load);
  assert.equal(calls, 1);
  await cache.get('version-a:640', load);
  await cache.get('version-b:320', load);
  assert.equal(calls, 3);
});

test('missing images, failures and oversized images never poison the cache', async () => {
  const cache = new ImageCache(4);
  let calls = 0;
  const load = async () => {
    calls++;
    return Buffer.from('large');
  };
  await cache.get('large', load);
  await cache.get('large', load);
  assert.equal(calls, 2);
  assert.equal(await cache.get('missing', async () => null), null);
  assert.deepEqual(await cache.get('missing', async () => Buffer.from('ok')), Buffer.from('ok'));
  await assert.rejects(
    cache.get('failure', async () => {
      throw new Error('unavailable');
    }),
  );
  assert.deepEqual(await cache.get('failure', async () => Buffer.from('ok')), Buffer.from('ok'));
});

test('least-recently-used outputs are evicted by byte and entry limits; expired outputs reload', async () => {
  const cache = new ImageCache(6, 2);
  let calls = 0;
  const load = async () => {
    calls++;
    return Buffer.from('abc');
  };
  await cache.get('a', load);
  await cache.get('b', load);
  await cache.get('a', load);
  await cache.get('c', load);
  await cache.get('b', load);
  assert.equal(calls, 4);
  const expired = new ImageCache(6, 2, 0);
  await expired.get('a', load);
  await expired.get('a', load);
  assert.equal(calls, 6);
});
