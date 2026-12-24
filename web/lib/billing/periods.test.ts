import test from 'node:test';
import assert from 'node:assert/strict';
import { planDestination } from './periods.ts';
test('pricing actions route guests, Free, monthly and annual accounts correctly', () => {
  for (const plan of ['free', 'monthly', 'annual'] as const)
    assert.equal(planDestination(plan, false, 'free'), '/dine/auth/signup');
  assert.equal(planDestination('monthly', true, 'free'), '/dine/dashboard/membership?plan=monthly');
  assert.equal(planDestination('annual', true, 'free'), '/dine/dashboard/membership?plan=annual');
  assert.equal(
    planDestination('annual', true, 'monthly'),
    '/dine/dashboard/membership?plan=annual',
  );
  assert.equal(planDestination('monthly', true, 'monthly'), '/dine/dashboard/settings/membership');
  assert.equal(planDestination('annual', true, 'annual'), '/dine/dashboard/settings/membership');
  assert.equal(planDestination('monthly', true, 'annual'), '/dine/dashboard/settings/membership');
});
