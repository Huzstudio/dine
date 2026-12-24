import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const nativeRequire = createRequire(import.meta.url);
function compile(relative, dependencies) {
  const source = fs.readFileSync(new URL(relative, import.meta.url), 'utf8');
  const result = ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  });
  const loaded = { exports: {} };
  new Function('require', 'module', 'exports', result.outputText)(
    (name) => (Object.hasOwn(dependencies, name) ? dependencies[name] : nativeRequire(name)),
    loaded,
    loaded.exports,
  );
  return loaded.exports;
}
const anchor = ({ children, ...props }) => React.createElement('a', props, children);
const logo = () => React.createElement('img', { src: '/dine-symbol.svg', alt: 'Dine' });
const styles = { __esModule: true, default: new Proxy({}, { get: (_, key) => String(key) }) };
const navigation = compile('../../components/site/site-navigation.ts', {});
const accountMenu = ({ logo, mobile, signedIn }) =>
  React.createElement('button', {
    'aria-label': mobile ? 'Menü' : 'Hesap menüsü',
    'data-signed-in': signedIn,
    'data-logo': logo || '/dine-symbol.svg',
  });
const shell = compile('../../components/site/site-shell.tsx', {
  './site-navigation': navigation,
  '@/components/i18n/provider': {
    useTranslations: () => Object.assign((text) => text, { locale: 'tr' }),
  },
  '@/components/i18n/language-picker': { LanguagePicker: () => null },
  './site-account-menu': { SiteAccountMenu: accountMenu },
  '@/components/navigation/link': { __esModule: true, default: anchor },
  '@/components/applogo': { AppLogo: logo },
  '@/components/ui/button': { ButtonLink: anchor },
  './site-interactions': { CookieNotice: () => null },
  './site.module.css': styles,
});
async function renderChrome({
  user = null,
  error = null,
  logoFails = false,
  active,
  signedInHint = null,
} = {}) {
  const { SiteChrome } = compile('../../components/site/site-chrome.tsx', {
    'server-only': {},
    '@/components/navigation/link': { __esModule: true, default: anchor },
    'next/image': {
      __esModule: true,
      default: ({ unoptimized, ...props }) => {
        void unoptimized;
        return React.createElement('img', props);
      },
    },
    '@/components/applogo': { AppLogo: logo },
    'next/headers': {
      headers: async () =>
        new Headers(signedInHint === null ? {} : { 'x-dine-signed-in': signedInHint }),
    },
    '@/lib/auth/session': {
      currentUser: async () => {
        if (signedInHint === '0') throw Error('Guest header must bypass Auth');
        return error ? null : user;
      },
    },
    '@/lib/auth/business-information': {
      businessInformationSchema: {
        safeParse: (data) => ({ success: Boolean(data?.logo_key), data }),
      },
    },
    '@/lib/storage/assets': {
      assetPreview: async (key, owner) => {
        assert.equal(owner, user.id);
        assert.equal(key, user.app_metadata.business_information.logo_key);
        if (logoFails) throw Error('Unavailable');
        return 'https://media.example.test/logo.png';
      },
    },
    '@/lib/i18n/server': { getTranslations: async () => (text) => text },
    '@/lib/i18n/translate': { translator: () => (text) => text },
    './site-shell': shell,
    './site.module.css': styles,
    './site-account-menu': { SiteAccountMenu: accountMenu },
  });
  return renderToStaticMarkup(await SiteChrome({ active }));
}
test('public chrome shares the announcement and authenticated account on every marketing page', async () => {
  const user = { id: 'existing-user', app_metadata: {} };
  for (const active of [undefined, 'features', 'how-it-works', 'templates', 'pricing', 'contact']) {
    const html = await renderChrome({ user, active });
    assert.match(html, /Meet Dine:/);
    assert.match(html, /aria-label="Hesap menüsü"/);
    assert.match(html, /aria-label="Menü" data-signed-in="true"/);
    assert.doesNotMatch(html, /href="\/dine\/auth\/(?:login|signup)"/);
    if (active) assert.match(html, new RegExp(`href="/dine/${active}" aria-current="page"`));
  }
});
test('anonymous users and rejected sessions receive the same guest header', async () => {
  for (const state of [
    {},
    { user: { id: 'untrusted', app_metadata: {} }, error: Error('Expired') },
  ]) {
    const html = await renderChrome(state);
    assert.match(html, /Meet Dine:/);
    assert.match(html, /href="\/dine\/auth\/login"/);
    assert.match(html, /href="\/dine\/auth\/signup"/);
    assert.doesNotMatch(html, /aria-label="Hesap menüsü"/);
    assert.match(html, /aria-label="Menü" data-signed-in="false"/);
  }
});
test('restaurant logo errors keep the dashboard link with a Dine fallback', async () => {
  const user = {
    id: 'existing-user',
    app_metadata: { business_information: { logo_key: 'owned-logo', company_name: 'Cafe' } },
  };
  assert.match(await renderChrome({ user }), /https:\/\/media.example.test\/logo.png/);
  const fallback = await renderChrome({ user, logoFails: true });
  assert.match(fallback, /aria-label="Hesap menüsü"/);
  assert.match(fallback, /\/dine-symbol.svg/);
});

test('trusted signed-out hint skips account lookup without rendering private account UI', async () => {
  const html = await renderChrome({ signedInHint: '0' });
  assert.match(html, /href="\/dine\/auth\/login"/);
  assert.doesNotMatch(html, /aria-label="Hesap menüsü"/);
});
