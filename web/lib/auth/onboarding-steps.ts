export const ONBOARDING_STEPS = [1, 2, 3, 4, 5] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

// Only server-managed app_metadata can unlock steps.
export function completedOnboardingSteps(metadata: Record<string, unknown>): number {
  const count = metadata.onboarding_completed_steps;
  return typeof count === 'number' && Number.isInteger(count) && count >= 0 && count <= 5
    ? count
    : 0;
}

export function nextOnboardingStep(completed: number): OnboardingStep {
  return Math.min(completed + 1, 5) as OnboardingStep;
}

export function parseOnboardingStep(value: string): OnboardingStep | null {
  return /^[1-5]$/.test(value) ? (Number(value) as OnboardingStep) : null;
}

export function canVisitOnboardingStep(step: OnboardingStep, completed: number): boolean {
  return step <= nextOnboardingStep(completed);
}
