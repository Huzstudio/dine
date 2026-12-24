import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { LocaleProvider } from '@/components/i18n/provider';
import { NavigationProvider } from '@/components/navigation/link';
import { clientMessagesForLocale } from '@/lib/i18n/translate';
import { manrope } from '@/app/fonts';
import { ToastProvider } from '@/components/ui/toast-provider';
import { marketingLanguages, marketingLocale } from '@/lib/site/static-marketing';
import '@/styles/marketing.css';

export default async function MarketingLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ mount: string; language: string }>;
}) {
  const { mount, language } = await params;
  if (
    !['dedicated', 'shared'].includes(mount) ||
    !marketingLanguages.some((value) => value === language)
  )
    notFound();
  const locale = marketingLocale(language);
  return (
    <html lang={locale} className={manrope.variable}>
      <body>
        <NavigationProvider dedicatedHost={mount === 'dedicated'}>
          <LocaleProvider locale={locale} messages={clientMessagesForLocale(locale)}>
            <ToastProvider>{children}</ToastProvider>
          </LocaleProvider>
        </NavigationProvider>
      </body>
    </html>
  );
}
