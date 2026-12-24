import { isPublicSitePath } from '../site/routes.ts';
type OnboardingUser = {
  email_confirmed_at?: string;
  app_metadata: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
};

export function hasCompletedOnboarding(user: OnboardingUser): boolean {
  return user.app_metadata.onboarding_completed === true;
}

// Profile completeness is a UX decision; authorization still uses trusted app_metadata.
export function needsSocialRegistration(user: OnboardingUser): boolean {
  const providers = user.app_metadata.providers;
  const social = Array.isArray(providers) && providers.some((p) => p === 'google' || p === 'apple');
  return (
    social &&
    !hasCompletedOnboarding(user) &&
    !['first_name', 'last_name', 'business_name'].every(
      (key) =>
        typeof user.user_metadata?.[key] === 'string' && String(user.user_metadata[key]).trim(),
    )
  );
}

export function signedInDestination(
  user: OnboardingUser,
): '/dine/dashboard' | '/dine/onboarding' | '/dine/auth/signup' {
  if (needsSocialRegistration(user)) return '/dine/auth/signup';
  return hasCompletedOnboarding(user) ? '/dine/dashboard' : '/dine/onboarding';
}

export function authRedirect(pathname: string, user: OnboardingUser | null): string | null {
  if (pathname !== '/dine' && !pathname.startsWith('/dine/')) return null;
  if (isPublicSitePath(pathname)) return null;
  if (
    user?.app_metadata.dine_account_status &&
    user.app_metadata.dine_account_status !== 'active'
  ) {
    return pathname.startsWith('/dine/auth/') ? null : '/dine/auth/login';
  }
  const isAuthRoute = pathname === '/dine/auth' || pathname.startsWith('/dine/auth/');
  const isOnboardingRoute =
    pathname === '/dine/onboarding' || pathname.startsWith('/dine/onboarding/');
  if (!user?.email_confirmed_at) {
    return isAuthRoute || pathname === '/dine' || pathname === '/dine/' ? null : '/dine/auth/login';
  }
  if (
    pathname === '/dine' ||
    pathname === '/dine/' ||
    pathname === '/dine/auth/login' ||
    pathname === '/dine/auth/signup'
  ) {
    const destination = signedInDestination(user);
    return destination === pathname ? null : destination;
  }
  // Keep verification, password recovery and logout flows available.
  if (isAuthRoute || pathname === '/dine/api/onboarding/assets') return null;
  if (needsSocialRegistration(user)) return '/dine/auth/signup';
  if (!hasCompletedOnboarding(user)) return isOnboardingRoute ? null : '/dine/onboarding';
  return isOnboardingRoute ? '/dine/dashboard' : null;
}
