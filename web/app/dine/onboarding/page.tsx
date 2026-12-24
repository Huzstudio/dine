import { serverApplicationPath } from '@/lib/domains/server-navigation';
import { redirect } from 'next/navigation';
import { requireVerifiedUser } from '@/lib/auth/session';
import { hasCompletedOnboarding } from '@/lib/auth/onboarding';
import { completedOnboardingSteps, nextOnboardingStep } from '@/lib/auth/onboarding-steps';

export const dynamic = 'force-dynamic';

export default async function Onboarding() {
  const user = await requireVerifiedUser();
  if (hasCompletedOnboarding(user)) redirect(await serverApplicationPath('/dine/dashboard'));
  const completed = completedOnboardingSteps(user.app_metadata);
  redirect(await serverApplicationPath(`/dine/onboarding/${nextOnboardingStep(completed)}`));
}
