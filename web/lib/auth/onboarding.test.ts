import assert from 'node:assert/strict';
import test from 'node:test';
import { authRedirect, hasCompletedOnboarding, signedInDestination } from './onboarding.ts';

const incomplete = { email_confirmed_at: '2026-10-13T00:00:00Z', app_metadata: {} };
const complete = { ...incomplete, app_metadata: { onboarding_completed: true } };

test('completion requires trusted metadata with the exact boolean true', () => {
  for (const value of [undefined, false, 'true', 1, null]) {
    assert.equal(
      hasCompletedOnboarding({ ...incomplete, app_metadata: { onboarding_completed: value } }),
      false,
    );
  }
  const spoofed = { ...incomplete, user_metadata: { onboarding_completed: true } };
  assert.equal(hasCompletedOnboarding(spoofed), false);
  assert.equal(hasCompletedOnboarding(complete), true);
});

test('incomplete users are gated on login, root, dashboard and future app routes', () => {
  assert.equal(signedInDestination(incomplete), '/dine/onboarding');
  for (const path of [
    '/dine/auth/login',
    '/dine/auth/signup',
    '/dine/dashboard',
    '/dine/dashboard/menu',
    '/dine/settings',
    '/dine/api/menu',
  ]) {
    assert.equal(authRedirect(path, incomplete), '/dine/onboarding');
  }
  assert.equal(authRedirect('/dine/onboarding', incomplete), null);
  assert.equal(authRedirect('/dine/onboarding/step-1', incomplete), null);
});

test('signing out and signing back in keeps the persisted incomplete state gated', () => {
  assert.equal(authRedirect('/dine/dashboard', incomplete), '/dine/onboarding');
  assert.equal(authRedirect('/dine/onboarding', null), '/dine/auth/login');
  const signedBackIn = structuredClone(incomplete);
  assert.equal(signedInDestination(signedBackIn), '/dine/onboarding');
  assert.equal(authRedirect('/dine/dashboard', signedBackIn), '/dine/onboarding');
});

test('unverified and anonymous users cannot access onboarding or app routes', () => {
  for (const user of [null, { ...complete, email_confirmed_at: undefined }]) {
    assert.equal(authRedirect('/dine/onboarding', user), '/dine/auth/login');
    assert.equal(authRedirect('/dine/dashboard', user), '/dine/auth/login');
    assert.equal(authRedirect('/dine/auth/login', user), null);
    assert.equal(authRedirect('/', user), null);
  }
});

test('verification and recovery routes remain available without redirect loops', () => {
  for (const user of [null, incomplete, complete]) {
    for (const path of [
      '/dine/auth/confirm',
      '/dine/auth/callback',
      '/dine/auth/forgot-password',
      '/dine/auth/reset-password',
      '/dine/auth/resend',
      '/dine/auth/error',
    ]) {
      assert.equal(authRedirect(path, user), null);
    }
  }
});

test('completed users skip onboarding and can access the app', () => {
  assert.equal(signedInDestination(complete), '/dine/dashboard');
  assert.equal(authRedirect('/dine/onboarding', complete), '/dine/dashboard');
  assert.equal(authRedirect('/dine/auth/login', complete), '/dine/dashboard');
  assert.equal(authRedirect('/dine/dashboard', complete), null);
  assert.equal(authRedirect('/settings', complete), null);
});

test('only the guarded onboarding upload endpoint is available before completion', () => {
  assert.equal(authRedirect('/dine/api/onboarding/assets', incomplete), null);
  assert.equal(authRedirect('/dine/api/onboarding/assets', null), '/dine/auth/login');
  assert.equal(authRedirect('/dine/api/onboarding/other', incomplete), '/dine/onboarding');
});

test('the Dine landing page remains public for signed-in and anonymous visitors', () => {
  for (const user of [null, incomplete, complete]) {
    assert.equal(authRedirect('/dine', user), null);
    assert.equal(authRedirect('/dine/', user), null);
  }
});

test('marketing routes are public without opening private route prefixes', async () => {
  const { PUBLIC_PAGES } = await import('../site/routes.ts');
  for (const user of [null, incomplete, complete])
    for (const slug of Object.keys(PUBLIC_PAGES)) {
      assert.equal(authRedirect(`/dine/${slug}`, user), null, slug);
      assert.equal(authRedirect(`/dine/${slug}/`, user), null, slug);
    }
  for (const path of [
    '/dine/dashboard',
    '/dine/api/menu',
    '/dine/features/private',
    '/dine/security-admin',
    '/dine/unknown',
  ]) {
    assert.equal(authRedirect(path, null), '/dine/auth/login', path);
    assert.equal(authRedirect(path, incomplete), '/dine/onboarding', path);
  }
});

test('new Google and Apple accounts complete registration from either entry screen', () => {
  for (const provider of ['google', 'apple']) {
    const user = { ...incomplete, app_metadata: { providers: [provider] }, user_metadata: {} };
    assert.equal(signedInDestination(user), '/dine/auth/signup');
    assert.equal(authRedirect('/dine/auth/login', user), '/dine/auth/signup');
    assert.equal(authRedirect('/dine/auth/signup', user), null);
    assert.equal(authRedirect('/dine/onboarding', user), '/dine/auth/signup');
    assert.equal(authRedirect('/dine/dashboard', user), '/dine/auth/signup');
    assert.equal(authRedirect('/dine/auth/callback', user), null);
  }
});

test('existing social and linked email accounts sign in from registration', () => {
  const profile = { first_name: 'Ada', last_name: 'Lovelace', business_name: 'Cafe' };
  for (const providers of [['google'], ['apple'], ['email', 'google'], ['email', 'apple']]) {
    const user = { ...incomplete, app_metadata: { providers }, user_metadata: profile };
    assert.equal(authRedirect('/dine/auth/signup', user), '/dine/onboarding');
    const onboarded = { ...user, app_metadata: { providers, onboarding_completed: true } };
    assert.equal(authRedirect('/dine/auth/signup', onboarded), '/dine/dashboard');
    assert.equal(signedInDestination({ ...onboarded, user_metadata: {} }), '/dine/dashboard');
  }
});

test('incomplete social profiles cannot bypass onboarding authorization', () => {
  const user = {
    ...incomplete,
    app_metadata: { providers: ['google'] },
    user_metadata: {
      first_name: 'Ada',
      last_name: ' ',
      business_name: 'Cafe',
      onboarding_completed: true,
    },
  };
  assert.equal(signedInDestination(user), '/dine/auth/signup');
  assert.equal(hasCompletedOnboarding(user), false);
});
