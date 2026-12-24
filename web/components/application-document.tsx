import { LocaleRefresh } from '@/components/i18n/locale-refresh';
import { LocaleProvider } from '@/components/i18n/provider';
import { getLocale, getTranslations } from '@/lib/i18n/server';
import { clientMessagesForLocale } from '@/lib/i18n/translate';
import { NavigationProvider } from '@/components/navigation/link';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { manrope } from '@/app/fonts';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: 'Huzstudio Dine',
    description: t('Restoranlar için QR menü ve dijital menü yönetimi.'),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const requestHeaders = await headers();
  const dedicatedHost = true;
  return (
    <html lang={locale} className={manrope.variable}>
      <body>
        <NavigationProvider dedicatedHost={dedicatedHost}>
          <LocaleProvider
            locale={locale}
            messages={clientMessagesForLocale(
              locale,
              requestHeaders.get('x-dine-public-site') === '1',
            )}
          >
            <LocaleRefresh />
            {children}
          </LocaleProvider>
        </NavigationProvider>
      </body>
    </html>
  );
}
