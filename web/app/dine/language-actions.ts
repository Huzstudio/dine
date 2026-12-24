'use server';
import { languageCookiePath } from '@/lib/domains/navigation';
import { cookies, headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { currentUser } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import { accountOrigin } from '@/lib/auth/destinations';
import { isLocale, localeCookie } from '@/lib/i18n/config';
export async function changeLanguage(value: string): Promise<{ error?: string }> {
  if (value !== 'auto' && !isLocale(value)) return { error: 'Geçersiz dil seçimi.' };
  const user = await currentUser();
  if (user) redirect(accountOrigin() + '/language');
  const store = await cookies();
  const path = languageCookiePath((await headers()).get('host'));
  // Remove the more-specific legacy cookie so it cannot shadow the root cookie.
  if (path === '/')
    store.set(localeCookie, '', {
      path: '/dine',
      maxAge: 0,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
  store.set(localeCookie, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path,
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath('/dine', 'layout');
  return {};
}
