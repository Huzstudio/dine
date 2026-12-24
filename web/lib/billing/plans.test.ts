import test from 'node:test';
import assert from 'node:assert/strict';
import {
  membership,
  PLAN_LIMITS,
  freeExperience,
  businessPlanError,
  customDomainAccess,
  requireCustomDomain,
  requirePaid,
} from './plans.ts';
import { DEFAULT_EXPERIENCE } from '../menu/experience.ts';
test('unknown, inactive and expired subscriptions fail closed to Free', () => {
  for (const subscription of [
    undefined,
    {},
    { plan: 'pro', status: 'active' },
    { plan: 'monthly', status: 'canceled' },
    { plan: 'annual', status: 'active', expires_at: 'invalid' },
    { plan: 'annual', status: 'active', expires_at: '2020-01-01T00:00:00Z' },
  ])
    assert.equal(membership({ dine_subscription: subscription }).plan, 'free');
});
test('monthly and annual subscriptions use the same operational limits', () => {
  for (const plan of ['monthly', 'annual'])
    assert.deepEqual(
      membership({
        dine_subscription: { plan, status: 'active', expires_at: '2099-01-01T00:00:00Z' },
      }).limits,
      PLAN_LIMITS.monthly,
    );
  assert.deepEqual(PLAN_LIMITS.free, {
    menus: 1,
    categories: 6,
    productsPerCategory: 10,
    socialLinks: 1,
  });
});
test('expired paid content stops scheduling, campaigns and translations without mutating saved data', () => {
  const value = {
    ...DEFAULT_EXPERIENCE,
    languages: ['tr', 'en'] as ('tr' | 'en')[],
    windows: [{ day: 1, start: '09:00', end: '12:00' }],
    translations: { en: {} },
  };
  const free = freeExperience(value);
  assert.deepEqual(free.languages, ['tr']);
  assert.deepEqual(free.windows, []);
  assert.deepEqual(free.translations, {});
  assert.equal(value.languages.length, 2);
});
test('downgrade preserves unchanged legacy business fields while denying new paid settings', () => {
  const old = { social_links: [{}, {}], opening_hours: [{}], special_closures: [] };
  assert.equal(businessPlanError({}, old, old), '');
  assert.ok(businessPlanError({}, { ...old, opening_hours: [{ day: 1 }] }, old));
  assert.ok(
    businessPlanError({}, { social_links: [{}, {}], opening_hours: [], special_closures: [] }),
  );
});

test('an exact server-managed custom domain exception leaves the Free plan and other Pro features unchanged', () => {
  const metadata = { dine_custom_domain_exception: 'mmos.coffee' };
  assert.equal(membership(metadata).plan, 'free');
  assert.equal(membership(metadata).paid, false);
  assert.deepEqual(membership(metadata).limits, PLAN_LIMITS.free);
  assert.equal(customDomainAccess(metadata, 'mmos.coffee'), true);
  assert.equal(customDomainAccess(metadata, 'www.mmos.coffee'), false);
  assert.equal(customDomainAccess(metadata, 'other.coffee'), false);
  assert.equal(customDomainAccess({}, 'mmos.coffee'), false);
  assert.equal(customDomainAccess({ user_metadata: metadata }, 'mmos.coffee'), false);
  assert.doesNotThrow(() => requireCustomDomain(metadata, 'mmos.coffee'));
  assert.throws(() => requireCustomDomain(metadata, 'other.coffee'));
  assert.throws(() => requirePaid(metadata));
  for (const value of [true, null, ['mmos.coffee'], {}, 'https://mmos.coffee', '*.mmos.coffee'])
    assert.equal(customDomainAccess({ dine_custom_domain_exception: value }, 'mmos.coffee'), false);
  assert.equal(
    customDomainAccess(
      { dine_subscription: { plan: 'monthly', status: 'active' } },
      'other.coffee',
    ),
    true,
  );
});
