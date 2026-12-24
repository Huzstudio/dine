import assert from 'node:assert/strict';
import test from 'node:test';
import { mapKeys, readBounded } from './transport-policy.ts';
test('Dine preserves exact integer prices and opaque IDs while translating HTTP field spelling', () => {
  const id = '2af40b7c-67bb-4a71-8683-5ba38c4401a8';
  const domain = {
    price_minor: 999999999,
    option_groups: [{ min_selections: 1 }],
    translations: { tr: { [id]: { name: 'Kahve' } } },
  };
  const wire = mapKeys(domain, 'wire') as { priceMinor: number };
  assert.equal(wire.priceMinor, 999999999);
  assert.deepEqual(mapKeys(wire, 'domain'), domain);
});
test('backend response cap applies to actual streamed bytes without trusting Content-Length', async () => {
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(8));
      controller.enqueue(new Uint8Array(8));
    },
    cancel() {
      cancelled = true;
    },
  });
  await assert.rejects(() => readBounded(stream, 10));
  assert.equal(cancelled, true);
  const valid = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2]));
      controller.close();
    },
  });
  assert.deepEqual([...(await readBounded(valid, 2))], [1, 2]);
});
