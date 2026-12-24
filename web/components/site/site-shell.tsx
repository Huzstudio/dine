'use client';
import { useTranslations } from '@/components/i18n/provider';
import Link from '@/components/navigation/link';
import type { ReactNode } from 'react';
import { AppLogo } from '@/components/applogo';
import { ButtonLink } from '@/components/ui/button';
import { LanguagePicker } from '@/components/i18n/language-picker';
import { CookieNotice } from './site-interactions';
import styles from './site.module.css';
import { siteNavigation } from './site-navigation';
import { SiteAccountMenu } from './site-account-menu';
export function SiteHeader({
  active,
  accountContent,
  signedIn = false,
}: {
  active?: string;
  accountContent?: ReactNode;
  signedIn?: boolean;
}) {
  const t = useTranslations();

  return (
    <header className={styles.header}>
      <Link href="/dine" className={styles.logo} aria-label={t('Dine ana sayfa')}>
        <AppLogo variant="wordmark" />
      </Link>
      <nav className={styles.desktopNav} aria-label={t('Ana gezinme')}>
        {siteNavigation.map(([slug, title]) => (
          <Link
            key={slug}
            href={`/dine/${slug}`}
            aria-current={active === slug ? 'page' : undefined}
          >
            {t(title)}
          </Link>
        ))}
      </nav>
      <div className={styles.account}>
        {accountContent ?? (
          <>
            <Link href="/dine/auth/login">{t('Giriş yap')}</Link>
            <ButtonLink href="/dine/auth/signup">
              {t('Ücretsiz başla')} <span aria-hidden="true">↗</span>
            </ButtonLink>
          </>
        )}
      </div>
      <div className={styles.mobileNav}>
        <SiteAccountMenu mobile signedIn={signedIn} />
      </div>
    </header>
  );
}
export function SiteFooter({ languageSlot }: { languageSlot?: ReactNode }) {
  const t = useTranslations();

  return (
    <footer className={styles.footer} lang={t.locale}>
      <div className={styles.footerTop}>
        <div>
          <Link href="/dine" className={styles.logo} aria-label={t('Dine ana sayfa')}>
            <AppLogo variant="wordmark" />
          </Link>
          <h2>
            {t('Her masada,')} <br />
            {t('size ait bir deneyim.')}{' '}
          </h2>
          <p>{t('Menünüz. Markanız. Dine.')}</p>
        </div>
        {[
          [
            'Ürün',
            ['features', 'Özellikler'],
            ['how-it-works', 'Nasıl çalışır?'],
            ['templates', 'Tasarımlar'],
            ['pricing', 'Planlar ve fiyatlar'],
          ],
          [
            'Kaynaklar',
            ['help', 'Yardım merkezi'],
            ['about', 'Hakkımızda'],
            ['contact', 'İletişim'],
            ['accessibility', 'Erişilebilirlik'],
          ],
          [
            'Güven',
            ['security', 'Güvenlik'],
            ['privacy', 'Gizlilik'],
            ['terms', 'Kullanım koşulları'],
            ['refund', 'İade ve iptal politikası'],
            ['cookies', 'Çerez tercihleri'],
          ],
        ].map(([title, ...links]) => (
          <nav key={title as string} aria-label={t('{0} bağlantıları', { 0: t(title as string) })}>
            <h3>{t(title as string)}</h3>
            {(links as string[][]).map(([slug, label]) => (
              <Link key={slug} href={`/dine/${slug}`}>
                {t(label)}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className={styles.footerBottom}>
        <div className={styles.footerCredits}>
          <span>© {new Date().getFullYear()} Dine</span>
          <span>{t('Restoranlar için, özenle.')}</span>
          <a href="https://huzstudio.com" target="_blank" rel="noreferrer">
            {t('Huzstudio tarafından tasarlandı ↗')}
          </a>
        </div>
        {languageSlot ?? <LanguagePicker compact preference={t.locale} />}
      </div>
    </footer>
  );
}
export function SiteAnnouncement({
  message = 'Dine ile tanışın: restoranınızın menüsü, markası ve QR deneyimi tek bir yerde.',
}: {
  message?: string;
}) {
  const t = useTranslations();

  return <div className={styles.announcement}>{t(message)}</div>;
}
export function SiteShell({
  active,
  children,
  chrome,
}: {
  active?: string;
  children: ReactNode;
  chrome?: ReactNode;
}) {
  const t = useTranslations();

  return (
    <div className={styles.site} data-ui-surface="light" lang={t.locale}>
      <a className={styles.skip} href="#site-main">
        {t('İçeriğe geç')}{' '}
      </a>
      {chrome ?? (
        <>
          <SiteAnnouncement />
          <SiteHeader active={active} />
        </>
      )}
      <main id="site-main">{children}</main>
      <SiteFooter />
      <CookieNotice />
    </div>
  );
}
export function SiteCta() {
  const t = useTranslations();

  return (
    <section className={styles.cta}>
      <div>
        <span className={styles.eyebrow}>{t('BİR SONRAKİ MASANIZ İÇİN')}</span>
        <h2>
          {t('Menünüzü dijitale taşıyın.')} <br />
          {t('Misafirperverliğiniz aynı kalsın.')}{' '}
        </h2>
        <p>{t('Ücretsiz planla başlayın. Menünüzü kendi hızınızda hazırlayın.')}</p>
      </div>
      <ButtonLink href="/dine/auth/signup" variant="light">
        {t('İlk menümü oluştur')} <span aria-hidden="true">↗</span>
      </ButtonLink>
    </section>
  );
}
