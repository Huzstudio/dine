import assert from 'node:assert/strict';
import test from 'node:test';
import { siteHost, platformLabel, dineInternalPath, dineCanonicalPath } from '../domains/host.ts';
test('application hosts keep the account flow; tenant hosts bypass it only for public pages', () => {
  for (const host of ['huzstudio.com', 'www.huzstudio.com', 'dine.huzstudio.com', 'localhost'])
    assert.equal(siteHost(host), 'application');
  assert.equal(siteHost('preview.example.invalid', ['preview.example.invalid']), 'application');
  assert.equal(siteHost('huzstudio-dine.vercel.app'), 'site');
  assert.equal(siteHost('firma.huzstudio.com'), 'site');
  assert.equal(siteHost('menu.firma.com'), 'site');
  for (const host of ['admin.huzstudio.com', 'a.b.huzstudio.com', '-a.huzstudio.com'])
    assert.equal(siteHost(host), 'invalid');
});
test('Dine application host serves app routes without the internal /dine prefix', () => {
  assert.equal(dineInternalPath('/'), '/dine');
  assert.equal(dineInternalPath('/dashboard/menu'), '/dine/dashboard/menu');
  assert.equal(dineCanonicalPath('/dine'), '/');
  assert.equal(dineCanonicalPath('/dine/'), '/');
  assert.equal(dineCanonicalPath('/dine/dashboard/menu'), '/dashboard/menu');
  assert.equal(dineCanonicalPath('/dashboard/menu'), null);
});
test('tenant labels never match a lookalike domain or nested platform hostname', () => {
  assert.equal(platformLabel('firma.huzstudio.com'), 'firma');
  assert.equal(platformLabel('firma.huzstudio.com.evil.com'), null);
  assert.equal(platformLabel('firma.www.huzstudio.com'), null);
  assert.equal(platformLabel('firma.localhost', true), 'firma');
  assert.equal(platformLabel('firma.localhost', false), null);
});
