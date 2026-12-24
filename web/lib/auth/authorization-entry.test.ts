import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { test } from 'node:test';
import { NextResponse } from 'next/server.js';
import { canonicalAuthorizationEntry, speculativeAuthorizationRequest } from './policy.ts';

const source = stripTypeScriptTypes(
  readFileSync(new URL('./start-authorization.ts', import.meta.url), 'utf8'),
)
  .replace(/^import[\s\S]*?;\n/gm, '')
  .replaceAll('export ', '');

for (const [method, headers] of [
  ['HEAD', {}],
  ['GET', { 'next-router-prefetch': '1' }],
  ['GET', { 'next-router-segment-prefetch': '/_tree' }],
  ['GET', { purpose: 'prefetch' }],
  ['GET', { 'sec-purpose': 'prefetch;prerender' }],
] as const) {
  test(`speculative ${method} ${JSON.stringify(headers)} never touches cookies or OIDC`, async () => {
    const context = vm.createContext({
      NextResponse,
      speculativeAuthorizationRequest,
      request: { method, headers: new Headers(headers) },
      configuration: () => {
        throw new Error('Speculation must not start authorization');
      },
    });
    const response = await vm.runInContext(source + '\nstartAuthorization(request)', context);
    assert.equal(response.status, 204);
    assert.match(response.headers.get('cache-control')!, /no-store/);
    assert.equal(response.headers.has('set-cookie'), false);
  });
}

test('intentional sign-in preserves the existing session until a verified callback replaces it', async () => {
  let saved = false;
  let destroyed = false;
  const flow = {
    save: async () => {
      saved = true;
    },
  };
  const context = vm.createContext({
    NextResponse,
    URL,
    canonicalAuthorizationEntry,
    speculativeAuthorizationRequest,
    request: {
      method: 'GET',
      url: 'https://dine.example/auth/login',
      headers: new Headers({ host: 'dine.example' }),
    },
    configuration: () => ({
      app: 'https://dine.example',
      callback: 'https://dine.example/auth/callback',
      auth: 'https://auth.example',
    }),
    oidcConfiguration: async () => ({}),
    client: {
      randomPKCECodeVerifier: () => 'verifier',
      randomState: () => 'state',
      randomNonce: () => 'nonce',
      calculatePKCECodeChallenge: async () => 'challenge',
      buildAuthorizationUrl: () =>
        new URL('https://identity.example/connect/authorize?state=state'),
    },
    dineSession: async () => ({
      destroy: () => {
        destroyed = true;
      },
    }),
    loginFlow: async () => flow,
  });
  const response = await vm.runInContext(source + '\nstartAuthorization(request)', context);
  assert.equal(response.status, 307);
  assert.equal(response.headers.get('location'), 'https://auth.example/authorize?state=state');
  assert.equal(saved, true);
  assert.equal(destroyed, false);
});
