import '@/styles/application.css';
import ApplicationDocument from '@/components/application-document';
import { getTranslations } from '@/lib/i18n/server';
import { ToastProvider } from '@/components/ui/toast-provider';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: 'Huzstudio Dine',
    description: t('Restoranlar için QR menü ve dijital menü yönetimi.'),
    icons: {
      icon: [
        {
          url: '/dine/brand/dine-logo-symbol-black.svg?v=7fe915f29b',
          type: 'image/svg+xml',
          media: '(prefers-color-scheme: light)',
        },
        {
          url: '/dine/brand/dine-logo-symbol-white.svg?v=265e532477',
          type: 'image/svg+xml',
          media: '(prefers-color-scheme: dark)',
        },
      ],
    },
  };
}

export default async function DineLayout({ children }: { children: ReactNode }) {
  return (
    <ApplicationDocument>
      <ToastProvider>{children}</ToastProvider>
    </ApplicationDocument>
  );
}
