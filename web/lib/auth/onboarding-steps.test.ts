import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ONBOARDING_STEPS,
  canVisitOnboardingStep,
  completedOnboardingSteps,
  nextOnboardingStep,
  parseOnboardingStep,
} from './onboarding-steps.ts';

test('new users can only open the first step', () => {
  assert.equal(completedOnboardingSteps({}), 0);
  for (const step of ONBOARDING_STEPS) {
    assert.equal(canVisitOnboardingStep(step, 0), step === 1);
  }
});

test('completed steps and the next incomplete step stay available', () => {
  for (let completed = 0; completed <= 5; completed++) {
    for (const step of ONBOARDING_STEPS) {
      assert.equal(canVisitOnboardingStep(step, completed), step <= Math.min(completed + 1, 5));
    }
    assert.equal(nextOnboardingStep(completed), Math.min(completed + 1, 5));
  }
});

test('invalid persisted progress cannot unlock future steps', () => {
  for (const count of ['4', true, -1, 6, 1.5, null, undefined]) {
    assert.equal(completedOnboardingSteps({ onboarding_completed_steps: count }), 0);
  }
  assert.equal(completedOnboardingSteps({ onboarding_completed_steps: 3 }), 3);
});

test('only the five exact step URLs are valid', () => {
  for (const step of ONBOARDING_STEPS) assert.equal(parseOnboardingStep(String(step)), step);
  for (const value of ['0', '6', '01', '1.0', '1abc', '', '../dashboard']) {
    assert.equal(parseOnboardingStep(value), null);
  }
});
