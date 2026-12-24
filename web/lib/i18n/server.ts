import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { resolveLocale as sharedResolveLocale, isLocale } from '@huzstudio/i18n';
import { validDineSession } from '@/lib/auth/policy';
import { dineSession } from '@/lib/auth/cookies';
import { configuration } from '@/lib/auth/configuration';
import { translator } from './translate';
export const getLocale = cache(async () => {
  const request = await headers();
  const hint = request.get('x-dine-locale');
  const visitorLocale = isLocale(hint) ? hint : 'en';
  const store = await cookies();
  if (!store.has('Huzstudio.Dine.Session') && !store.has('__Host-Huzstudio.Dine.Session'))
    return visitorLocale;
  const session = await dineSession();
  if (!validDineSession(session)) return visitorLocale;
  const endpoint = new URL('/auth/v1/preferences/language', configuration().issuer);
  const init: RequestInit = {
    headers: { Authorization: 'Bearer ' + session.accessToken, Accept: 'application/json' },
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
  };
  let response = await fetch(endpoint, init);
  // Only retry short concurrency bursts. A window quota with Retry-After stays authoritative.
  for (
    let attempt = 0;
    response.status === 429 && !response.headers.has('retry-after') && attempt < 2;
    attempt++
  ) {
    await response.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 50 * (attempt + 1)));
    response = await fetch(endpoint, init);
  }
  if (response.status === 401) return visitorLocale;
  if (!response.ok) throw new Error('Language preference unavailable (' + response.status + ')');
  const value = await response.json();
  if (!['auto', 'tr', 'en', 'ru'].includes(value.language))
    throw new Error('Invalid language preference');
  return sharedResolveLocale(
    value.language,
    request.get('cf-ipcountry'),
    request.get('accept-language'),
  );
});
export async function getTranslations() {
  return translator(await getLocale());
}
