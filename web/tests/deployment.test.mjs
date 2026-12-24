import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyDeployment } from '../scripts/verify-deployment.mjs';

const valid = {
  NODE_ENV: 'production',
  DINE_LOCAL_DEVELOPMENT: 'false',
  DINE_APP_ORIGIN: 'https://dine.huzstudio.com',
  DINE_AUTH_ORIGIN: 'https://auth.huzstudio.com',
  DINE_ACCOUNT_ORIGIN: 'https://account.huzstudio.com',
  DINE_ISSUER: 'https://api.huzstudio.com/',
  DINE_BACKEND_ORIGIN: 'https://api.huzstudio.com',
  DINE_PUBLIC_PLATFORM_DOMAIN: 'preview-dine.huzstudio.com',
  DINE_SESSION_PASSWORD: 'test-only-independent-cookie-secret-0000',
  QR_PUBLIC_ORIGIN: 'https://dine.huzstudio.com',
  NEXT_PUBLIC_SITE_URL: 'https://dine.huzstudio.com',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'test-public-turnstile-site-key',
};

test('Dine deployment accepts only explicit isolated HTTPS configuration', () => {
  assert.equal(verifyDeployment(valid), true);
  assert.throws(() =>
    verifyDeployment({ ...valid, DINE_APP_ORIGIN: 'https://dine-v2.huzstudio.com' }),
  );
  for (const [key, value] of Object.entries(valid)) {
    assert.throws(() => verifyDeployment({ ...valid, [key]: undefined }));
    if (key.endsWith('ORIGIN') && key !== 'DINE_APP_ORIGIN')
      assert.throws(() => verifyDeployment({ ...valid, [key]: value.replace('https:', 'http:') }));
  }
  assert.throws(() => verifyDeployment({ ...valid, DINE_LOCAL_DEVELOPMENT: 'true' }));
  assert.throws(() => verifyDeployment({ ...valid, DINE_PUBLIC_PLATFORM_DOMAIN: 'huzstudio.com' }));
  assert.throws(() =>
    verifyDeployment({ ...valid, DINE_PUBLIC_MENU_ORIGIN: 'http://localhost:3003' }),
  );
  assert.throws(() => verifyDeployment({ ...valid, DINE_BACKEND_ORIGIN: valid.DINE_APP_ORIGIN }));
});
