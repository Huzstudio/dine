export type PaidPeriod = 'monthly' | 'annual';

export function planDestination(plan: 'free' | PaidPeriod, signedIn: boolean, currentPlan: string) {
  if (!signedIn) return '/dine/auth/signup';
  if (plan === 'free') return '/dine/dashboard';
  if (currentPlan === plan || currentPlan === 'annual')
    return '/dine/dashboard/settings/membership';
  return `/dine/dashboard/membership?plan=${plan}`;
}
