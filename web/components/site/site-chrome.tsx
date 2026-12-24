import type { Locale } from '@/lib/i18n/config';
import { translator } from '@/lib/i18n/translate';
import 'server-only';
import { currentUser } from '@/lib/auth/session';
import { headers } from 'next/headers';
import { businessInformationSchema } from '@/lib/auth/business-information';
import { assetPreview } from '@/lib/storage/assets';
import { getTranslations } from '@/lib/i18n/server';
import { SiteAnnouncement, SiteHeader } from './site-shell';
import { SiteAccountMenu } from './site-account-menu';

/** Resolve account UI per request for every public Dine page. */
export async function SiteChrome({
  active,
  locale,
  guest = false,
}: {
  active?: string;
  locale?: Locale;
  guest?: boolean;
}) {
  const t = locale ? translator(locale) : await getTranslations();
  // Proxy overwrites this header; a signed-out hint may skip work, never grant access.
  const account =
    guest || (await headers()).get('x-dine-signed-in') === '0' ? null : await currentUser();
  const business = account
    ? businessInformationSchema.safeParse(account.app_metadata.business_information)
    : null;
  let restaurantLogo = '';
  if (account && business?.success && business.data.logo_key) {
    try {
      restaurantLogo = await assetPreview(business.data.logo_key, account.id, 'logo');
    } catch {
      // An unavailable restaurant asset must not hide the dashboard link.
    }
  }
  return (
    <>
      <SiteAnnouncement
        message={t('Meet Dine: your restaurant’s menu, brand and QR experience, all in one place.')}
      />
      <SiteHeader
        active={active}
        signedIn={Boolean(account)}
        accountContent={
          account ? (
            <SiteAccountMenu
              logo={restaurantLogo}
              name={business?.success ? business.data.company_name : ''}
            />
          ) : undefined
        }
      />
    </>
  );
}
