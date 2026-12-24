import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { test } from 'node:test';
import { resolveLocale as sharedResolveLocale, isLocale } from '@huzstudio/i18n';
const source = stripTypeScriptTypes(
  readFileSync(new URL('../../lib/i18n/server.ts', import.meta.url), 'utf8'),
)
  .replace(/^import .*$/gm, '')
  .replaceAll('export ', '');
for (const [preference, country, browser, expected] of [
  ['en', 'TR', 'tr', 'en'],
  ['ru', 'TR', 'en', 'ru'],
  ['auto', 'RU', 'en', 'ru'],
  ['auto', 'XX', 'ru-RU', 'ru'],
  ['tr', 'US', 'en', 'tr'],
  ['auto', 'TR', 'en', 'tr'],
  ['auto', 'US', 'tr', 'en'],
  ['auto', 'XX', 'tr', 'tr'],
]) {
  test(`Dine reads central ${preference} preference with country ${country}`, async () => {
    let calls = 0;
    const context = vm.createContext({
      cache: (fn) => fn,
      sharedResolveLocale,
      isLocale,
      URL,
      AbortSignal,
      headers: async () =>
        new Headers({ 'cf-ipcountry': country, 'accept-language': browser, 'x-dine-locale': 'tr' }),
      // The former organization preference must not win.
      cookies: async () => ({ has: () => true }),
      validDineSession: () => true,
      dineSession: async () => ({ accessToken: 'synthetic-server-token' }),
      configuration: () => ({ issuer: 'https://identity.example' }),
      fetch: async (url, init) => {
        calls++;
        assert.equal(url.href, 'https://identity.example/auth/v1/preferences/language');
        assert.equal(init.headers.Authorization, 'Bearer synthetic-server-token');
        assert.equal(init.cache, 'no-store');
        assert.equal(init.redirect, 'manual');
        return Response.json({ language: preference });
      },
    });
    assert.equal(await vm.runInContext(source + '\ngetLocale()', context), expected);
    assert.equal(calls, 1);
  });
}
test('anonymous rendering uses the proxy hint without accessing the identity API', async () => {
  const context = vm.createContext({
    cache: (fn) => fn,
    sharedResolveLocale,
    isLocale,
    headers: async () => new Headers({ 'x-dine-locale': 'ru' }),
    cookies: async () => ({ has: () => false }),
    fetch: () => {
      throw new Error('No anonymous upstream call expected');
    },
  });
  assert.equal(await vm.runInContext(source + '\ngetLocale()', context), 'ru');
});

test('central revocation never yields an authenticated language preference', async () => {
  const context = vm.createContext({
    cache: (fn) => fn,
    sharedResolveLocale,
    isLocale,
    URL,
    AbortSignal,
    headers: async () => new Headers({ 'x-dine-locale': 'en' }),
    cookies: async () => ({ has: () => true }),
    validDineSession: () => true,
    dineSession: async () => ({ accessToken: 'synthetic-revoked-token' }),
    configuration: () => ({ issuer: 'https://identity.example' }),
    fetch: async () => new Response(null, { status: 401 }),
  });
  assert.equal(await vm.runInContext(source + '\ngetLocale()', context), 'en');
});

test('short concurrency bursts retry without caching or replacing an explicit preference', async () => {
  let calls = 0;
  const context = vm.createContext({
    cache: (fn) => fn,
    sharedResolveLocale,
    isLocale,
    URL,
    AbortSignal,
    setTimeout: (fn) => fn(),
    headers: async () => new Headers({ 'x-dine-locale': 'tr', 'cf-ipcountry': 'TR' }),
    cookies: async () => ({ has: () => true }),
    validDineSession: () => true,
    dineSession: async () => ({ accessToken: 'synthetic-server-token' }),
    configuration: () => ({ issuer: 'https://identity.example' }),
    fetch: async () =>
      ++calls < 3 ? new Response(null, { status: 429 }) : Response.json({ language: 'en' }),
  });
  assert.equal(await vm.runInContext(source + '\ngetLocale()', context), 'en');
  assert.equal(calls, 3);
});
