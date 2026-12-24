import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { dineSession } from './cookies';
import { validDineSession } from './policy';
import { readWorkspace, sessionSnapshot } from '@/lib/api/workspace';
import { serverApplicationPath } from '@/lib/domains/server-navigation';
import type { User } from '@/lib/api/types';

export const currentUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  if (!store.has('Huzstudio.Dine.Session') && !store.has('__Host-Huzstudio.Dine.Session'))
    return null;
  const session = await dineSession();
  if (!validDineSession(session)) return null;
  let snapshot;
  try {
    snapshot = await sessionSnapshot();
  } catch (error) {
    if ((error as { status?: number }).status === 401) return null;
    throw error;
  }
  if (snapshot.user.id !== session.subject || snapshot.user.verified !== true) return null;
  let metadata: Record<string, unknown> = {};
  if (session.organizationId) {
    try {
      metadata = await readWorkspace();
    } catch (error) {
      if ((error as { status?: number }).status !== 404) throw error;
    }
  }
  return { ...snapshot.user, verified: true, app_metadata: metadata, user_metadata: {} };
});
export const requireVerifiedUser = cache(async () => {
  const user = await currentUser();
  if (!user?.verified) redirect(await serverApplicationPath('/dine/auth/login'));
  return user;
});
export const requireOnboardedUser = cache(async () => {
  const user = await requireVerifiedUser();
  if (user.app_metadata.onboarding_completed !== true)
    redirect(await serverApplicationPath('/dine/onboarding'));
  return user;
});
