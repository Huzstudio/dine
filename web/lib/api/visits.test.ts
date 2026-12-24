import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visitKey, visitorCookie, signVisit } from '../visits/policy.ts';
const key = Buffer.alloc(32, 123);
test('visitor cookie is signed, fixed lifetime, and rejects changed identity', () => {
  const now = 1792960000000;
  const first = visitorCookie(key, undefined, now);
  assert.equal(first.fresh, true);
  assert.equal(visitorCookie(key, first.value, now + 1000).id, first.id);
  assert.equal(
    visitorCookie(
      key,
      first.value.replace(first.id, '00000000-0000-0000-0000-000000000001'),
      now + 1000,
    ).fresh,
    true,
  );
  assert.equal(visitorCookie(key, first.value, now + 30 * 86400000).fresh, true);
  assert.equal(visitorCookie(key, first.value, now - 1).fresh, true);
});
test('visit signing is explicit and binds the exact time and body', () => {
  assert.equal(visitKey(undefined), null);
  assert.throws(() => visitKey('short'));
  assert.equal(signVisit(key, '100', '{}').length, 64);
  assert.notEqual(signVisit(key, '100', '{}'), signVisit(key, '101', '{}'));
});
