import assert from 'node:assert/strict';
import test from 'node:test';
import { authOrigin } from './origin.ts';

test('production signup stays on its origin even when the configured URL is localhost', () => {
  for (const origin of ['https://huzstudio.com', 'https://www.huzstudio.com']) {
    assert.equal(authOrigin(origin, 'http://localhost:3000'), origin);
  }
});

test('local signup uses the configured local origin', () => {
  assert.equal(
    authOrigin('http://localhost:3000', 'http://localhost:3000'),
    'http://localhost:3000',
  );
});

test('untrusted origins cannot receive verification links', () => {
  for (const origin of ['https://evil.example', 'https://huzstudio.com.evil.example', null]) {
    assert.equal(authOrigin(origin, 'https://huzstudio.com'), 'https://huzstudio.com');
  }
  assert.equal(authOrigin(null, undefined), 'https://dine.huzstudio.com');
});
