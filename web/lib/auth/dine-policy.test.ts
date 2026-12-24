import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canonicalAuthorizationEntry,
  resolveDineConfiguration,
  validDineSession,
} from './policy.ts';
const secret = 'Synthetic-cookie-password-for-isolated-tests-only';
test('Dine has an independent exact callback, client and host-only session purpose', () => {
  const value = resolveDineConfiguration({ DINE_SESSION_PASSWORD: secret });
  assert.equal(value.clientId, 'huzstudio-dine');
  assert.equal(value.callback, 'http://127.0.0.1:3003/auth/callback');
  assert.equal(
    validDineSession({
      kind: 'account-session',
      version: 2,
      accessToken: 'x',
      subject: 'u',
      expiresAt: Date.now() + 10000,
    }),
    false,
  );
  assert.equal(
    validDineSession({
      kind: 'dine-session',
      version: 2,
      accessToken: 'x',
      subject: 'u',
      expiresAt: Date.now() + 10000,
    }),
    true,
  );
});

test('OIDC entry canonicalizes loopback aliases before creating the host-only PKCE cookie', () => {
  const app = 'http://127.0.0.1:3003';
  assert.equal(
    canonicalAuthorizationEntry('http://127.0.0.1:3003/dine/auth/login', 'localhost:3003', app),
    app + '/dine/auth/login',
  );
  assert.equal(
    canonicalAuthorizationEntry(
      'http://127.0.0.1:3003/dine/auth/signup',
      'localhost:3003',
      app,
      'register',
    ),
    app + '/dine/auth/signup',
  );
  assert.equal(
    canonicalAuthorizationEntry('http://127.0.0.1:3003/dine/auth/login', '127.0.0.1:3003', app),
    null,
  );
  assert.equal(
    canonicalAuthorizationEntry(
      'https://untrusted.example/dine/auth/signup',
      'untrusted.example',
      app,
      'register',
    ),
    app + '/dine/auth/signup',
  );
  assert.equal(
    canonicalAuthorizationEntry('http://127.0.0.1:3003/dine/auth/login', null, app),
    null,
  );
});

test('Dine rejects external HTTP, credential URLs and expired or overlong token sessions', () => {
  for (const patch of [
    { DINE_APP_ORIGIN: 'http://outside.invalid' },
    { DINE_ISSUER: 'https://user:password@example.invalid/' },
    { DINE_APP_ORIGIN: 'http://127.0.0.1:3000' },
    { DINE_SESSION_PASSWORD: 'short' },
  ])
    assert.throws(() => resolveDineConfiguration({ DINE_SESSION_PASSWORD: secret, ...patch }));
  for (const patch of [
    { expiresAt: Date.now() - 1 },
    { expiresAt: Date.now() + 600000 },
    { accessToken: 'x'.repeat(8193) },
  ])
    assert.equal(
      validDineSession({
        kind: 'dine-session',
        version: 2,
        accessToken: 'x',
        subject: 'u',
        expiresAt: Date.now() + 10000,
        ...patch,
      }),
      false,
    );
});

test('logout account origin is exact and follows the same HTTPS and loopback boundaries', () => {
  assert.equal(
    resolveDineConfiguration({
      DINE_SESSION_PASSWORD: secret,
      DINE_ACCOUNT_ORIGIN: 'http://127.0.0.1:3202',
    }).account,
    'http://127.0.0.1:3202',
  );
  for (const account of [
    'http://external.example',
    'https://user:secret@example.com',
    'https://account.example/path',
    'https://account.example/?return=external',
  ]) {
    assert.throws(() =>
      resolveDineConfiguration({ DINE_SESSION_PASSWORD: secret, DINE_ACCOUNT_ORIGIN: account }),
    );
  }
});
