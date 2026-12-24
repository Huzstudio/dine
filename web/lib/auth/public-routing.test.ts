import assert from 'node:assert/strict';
import test from 'node:test';
import { sealPublicRoute, validPublicRoute } from '../domains/routing.ts';
test('direct public render paths require a purpose-bound server marker and cannot change the selected hostname', async () => {
  const before = process.env.DINE_SESSION_PASSWORD;
  process.env.DINE_SESSION_PASSWORD = 'Synthetic-routing-key-for-tests-only-not-for-deployment';
  try {
    const path = '/sites/example.invalid';
    const sealed = await sealPublicRoute(path);
    assert.equal(await validPublicRoute(sealed, path), true);
    assert.equal(await validPublicRoute(sealed, '/sites/other.invalid'), false);
    assert.equal(await validPublicRoute('forged', path), false);
    assert.equal(await validPublicRoute(null, path), false);
  } finally {
    if (before === undefined) delete process.env.DINE_SESSION_PASSWORD;
    else process.env.DINE_SESSION_PASSWORD = before;
  }
});
