'use client';
import { useTranslations } from '@/components/i18n/provider';
import type { ReactNode } from 'react';
import { AppLogo } from '@/components/applogo';
import { Text } from '@/components/ui';
import Link from '@/components/navigation/link';
import styles from './auth-links.module.css';

type AuthLayoutProps = {
  mode: string;
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
};

export function AuthLayout({ mode, title, subtitle, children }: AuthLayoutProps) {
  const t = useTranslations();
  return (
    <main className={`auth-split auth-split--${mode}`}>
      <aside className="auth-visual">
        <div className="auth-visual-logo">
          <Link href="/">
            <AppLogo />
          </Link>
        </div>
        <div className="auth-visual-copy">
          <Text variant="heading" as="h2" surface="dark">
            {t('Yeni bir deneyim')} <br />
            {t('burada başlıyor.')}{' '}
          </Text>
          <Text variant="description" surface="dark">
            {t('Menünüzü dijitale taşıyın.')} <br />
            {t('Misafirlerinize işyerinizin lezzetlerini keşfetmenin yeni bir yolunu sunun.')}{' '}
          </Text>
        </div>
      </aside>
      <div className="auth-content">
        <div className="auth-content-inner">
          <header className="auth-heading">
            <Text variant="heading" as="h1">
              {t(title)}
            </Text>
            {subtitle}
          </header>
          {children}
          <nav className={styles.links} aria-label={t('Yardım ve yasal bilgiler')}>
            <Link href="/dine/help">{t('Yardım merkezi')}</Link>
            <Link href="/dine/privacy">{t('Gizlilik')}</Link>
            <Link href="/dine/terms">{t('Kullanım koşulları')}</Link>
            <Link href="/dine/refund">{t('İade ve iptal politikası')}</Link>
            <Link href="/dine/cookies">{t('Çerez tercihleri')}</Link>
          </nav>
        </div>
      </div>
    </main>
  );
}
