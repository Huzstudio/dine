import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { test } from 'node:test';

for (const hasProductSession of [false, true]) {
  test(`logout reaches the auth browser session with product session=${hasProductSession}`, async () => {
    let destroyed = false;
    let saved = false;
    let requests = 0;
    let target = '';
    const flow: Record<string, unknown> = {
      save: async () => {
        saved = true;
      },
    };
    const session = {
      ...(hasProductSession ? { kind: 'dine-session', accessToken: 'synthetic' } : {}),
      destroy: () => {
        destroyed = true;
      },
    };
    const source = stripTypeScriptTypes(
      readFileSync(new URL('../../app/dine/auth/actions.ts', import.meta.url), 'utf8'),
    )
      .replace(/^import .*$/gm, '')
      .replaceAll('export async function', 'async function');
    const context = vm.createContext({
      configuration: () => ({
        app: 'https://dine.example',
        auth: 'https://auth.example',
        account: 'https://account.example',
        issuer: 'https://identity.example',
      }),
      dineSession: async () => session,
      logoutFlow: async () => flow,
      redirect: (url: string) => {
        target = url;
      },
      fetch: async () => {
        requests++;
        return new Response(null, { status: 401 });
      },
      URL,
      AbortSignal,
    });
    await vm.runInContext(source + '\nlogout()', context);
    assert.equal(destroyed, true);
    assert.equal(saved, true);
    assert.equal(flow.kind, 'dine-logout');
    assert.equal(requests, hasProductSession ? 1 : 0);
    assert.equal(target, 'https://dine.example/auth/logout');
  });
}

test('browser logout handoff requires a live single-use action flow', async () => {
  const { NextResponse } = await import('next/server.js');
  const flow: { kind?: string; expiresAt?: number; destroy: () => void } = {
    kind: 'dine-logout',
    expiresAt: Date.now() + 60000,
    destroy: () => {
      delete flow.kind;
      delete flow.expiresAt;
    },
  };
  const source = stripTypeScriptTypes(
    readFileSync(new URL('../../app/dine/auth/logout/route.ts', import.meta.url), 'utf8'),
  )
    .replace(/^import .*$/gm, '')
    .replaceAll('export ', '');
  const context = vm.createContext({
    NextResponse,
    crypto,
    configuration: () => ({
      app: 'https://dine.example',
      auth: 'https://auth.example',
      account: 'https://account.example',
    }),
    logoutFlow: async () => flow,
  });
  const response = await vm.runInContext(source + '\nGET()', context);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /method="post" action="https:\/\/auth.example\/signout"/);
  assert.match(
    response.headers.get('content-security-policy')!,
    /form-action https:\/\/auth.example https:\/\/account.example https:\/\/dine.example/,
  );
  const replay = await vm.runInContext('GET()', context);
  assert.equal(replay.status, 307);
  assert.equal(replay.headers.get('location'), 'https://dine.example/');
});
