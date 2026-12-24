import test from 'node:test';
import assert from 'node:assert/strict';
import {
  publicAddressPolicy,
  platformMenuUrl,
  publicMenuDestination,
} from '../domains/address-policy.ts';
import { siteHost, platformLabel } from '../domains/host.ts';
import { domainFailure } from '../domains/errors.ts';
import { publicSiteOrigin } from '../site/origin.ts';
import { qrDestination } from '../qr/destination.ts';
test('local addresses and QR destinations stay on the dedicated localhost port', () => {
  const policy = publicAddressPolicy({ DINE_LOCAL_DEVELOPMENT: 'true' });
  assert.equal(platformMenuUrl('cafe-dine', policy.origin), 'http://cafe-dine.localhost:3003/');
  assert.equal(
    qrDestination(
      {
        subdomain: 'cafe-dine',
        subdomain_active: true,
        custom_domain: null,
        domain_status: 'pending',
      },
      policy.origin,
    ),
    'http://cafe-dine.localhost:3003/',
  );
  assert.equal(siteHost('cafe-dine.localhost', [], policy.local, policy.hostname), 'site');
  assert.equal(platformLabel('cafe-dine.localhost', policy.local, policy.hostname), 'cafe-dine');
});
test('isolated production namespace does not send new menu links to legacy addresses', () => {
  const policy = publicAddressPolicy({ DINE_PUBLIC_PLATFORM_DOMAIN: 'preview-dine.huzstudio.com' });
  assert.equal(
    platformMenuUrl('cafe-dine', policy.origin),
    'https://cafe-dine.preview-dine.huzstudio.com/',
  );
  assert.equal(
    platformLabel('cafe-dine.preview-dine.huzstudio.com', false, policy.hostname),
    'cafe-dine',
  );
  assert.equal(platformLabel('cafe-dine.huzstudio.com', false, policy.hostname), null);
});
test('local menu configuration cannot point at arbitrary external endpoints', () => {
  for (const origin of [
    'http://evil.example:3003',
    'http://localhost:3003/path',
    'http://user@localhost:3003',
    'http://localhost:3003/?q=x',
  ])
    assert.throws(() =>
      publicAddressPolicy({ DINE_LOCAL_DEVELOPMENT: 'true', DINE_PUBLIC_MENU_ORIGIN: origin }),
    );
  for (const domain of ['localhost', 'example.com:3003', 'user@example.com', 'evil.example/path'])
    assert.throws(() => publicAddressPolicy({ DINE_PUBLIC_PLATFORM_DOMAIN: domain }));
});
test('domain error messages distinguish missing infrastructure from DNS readiness', () => {
  assert.notEqual(
    domainFailure({ code: 'dine.domain_ingress_unconfigured' }),
    domainFailure({ code: 'dine.domain_not_ready' }),
  );
  assert.equal(
    domainFailure(new Error('private backend information')),
    'Alan adı işlemi tamamlanamadı. Lütfen tekrar deneyin.',
  );
});

test('QR redirect destinations allow local public routes but reject credential and port injection', () => {
  const local = publicAddressPolicy({ DINE_LOCAL_DEVELOPMENT: 'true' });
  assert.equal(
    publicMenuDestination('http://cafe-dine.localhost:3003/', local),
    'http://cafe-dine.localhost:3003/',
  );
  for (const value of [
    'http://cafe-dine.localhost:4000/',
    'http://localhost:3003/',
    'https://external.example/',
    'http://user@cafe-dine.localhost:3003/',
    'http://cafe-dine.localhost:3003/private',
  ])
    assert.throws(() => publicMenuDestination(value, local));
  const production = publicAddressPolicy({
    DINE_PUBLIC_PLATFORM_DOMAIN: 'preview-dine.huzstudio.com',
  });
  assert.equal(
    publicMenuDestination('https://cafe-dine.preview-dine.huzstudio.com/', production),
    'https://cafe-dine.preview-dine.huzstudio.com/',
  );
  assert.equal(
    publicMenuDestination('https://menu.customer.example/', production),
    'https://menu.customer.example/',
  );
  assert.throws(() => publicMenuDestination('http://cafe-dine.localhost:3003/', production));
});

test('public metadata defaults to the isolated new panel and validates explicit build origins', () => {
  assert.equal(
    publicSiteOrigin('https://dine-next.huzstudio.com'),
    'https://dine-next.huzstudio.com',
  );
  assert.equal(publicSiteOrigin('http://localhost:3003'), 'http://localhost:3003');
  assert.throws(() => publicSiteOrigin('http://external.example'));
  assert.throws(() => publicSiteOrigin('https://user:secret@external.example'));
});

test('an exact platform label override changes only its host, links and QR destination', () => {
  const policy = publicAddressPolicy({
    DINE_PUBLIC_PLATFORM_DOMAIN: 'preview-dine.huzstudio.com',
    DINE_PUBLIC_PLATFORM_DOMAIN_OVERRIDES: JSON.stringify({ 'mmos-dine': 'huzstudio.com' }),
  });
  assert.equal(
    platformMenuUrl('mmos-dine', policy.origin, policy.overrides),
    'https://mmos-dine.huzstudio.com/',
  );
  assert.equal(
    platformMenuUrl('other-dine', policy.origin, policy.overrides),
    'https://other-dine.preview-dine.huzstudio.com/',
  );
  assert.equal(
    siteHost('mmos-dine.huzstudio.com', [], false, policy.hostname, policy.overrides),
    'site',
  );
  assert.equal(
    siteHost('other-dine.huzstudio.com', [], false, policy.hostname, policy.overrides),
    'invalid',
  );
  assert.equal(
    platformLabel('mmos-dine.huzstudio.com', false, policy.hostname, policy.overrides),
    'mmos-dine',
  );
  assert.equal(
    publicMenuDestination('https://mmos-dine.huzstudio.com/', policy),
    'https://mmos-dine.huzstudio.com/',
  );
  assert.throws(() => publicMenuDestination('https://other-dine.huzstudio.com/', policy));
  assert.throws(() =>
    publicMenuDestination('https://mmos-dine.preview-dine.huzstudio.com/', policy),
  );
  assert.equal(
    qrDestination(
      {
        subdomain: 'mmos-dine',
        subdomain_active: true,
        custom_domain: null,
        domain_status: 'pending',
      },
      policy.origin,
      policy.overrides,
    ),
    'https://mmos-dine.huzstudio.com/',
  );
});

test('platform override configuration rejects malformed hosts, paths and local mode', () => {
  for (const value of [
    '[]',
    'null',
    '{"mmos-dine":"https://huzstudio.com"}',
    '{"mmos-dine":"huzstudio.com/path"}',
    '{"bad.label":"huzstudio.com"}',
  ])
    assert.throws(() => publicAddressPolicy({ DINE_PUBLIC_PLATFORM_DOMAIN_OVERRIDES: value }));
  assert.throws(() =>
    publicAddressPolicy({
      DINE_LOCAL_DEVELOPMENT: 'true',
      DINE_PUBLIC_PLATFORM_DOMAIN_OVERRIDES: '{"mmos-dine":"huzstudio.com"}',
    }),
  );
});
