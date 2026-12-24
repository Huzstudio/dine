import { PlanAction } from '@/components/billing/plan-action';
import { PlanPrice } from '@/components/billing/plan-price';
import { SiteChrome } from '@/components/site/site-chrome';
import { SiteFooter } from '@/components/site/site-shell';
import { CookieNotice } from '@/components/site/site-interactions';
import { getTranslations } from '@/lib/i18n/server';
import { cookies } from 'next/headers';
import { localeCookie } from '@/lib/i18n/config';
import { LanguagePicker } from '@/components/i18n/language-picker';
import type { Metadata } from 'next';
import { LandingSections } from '@/components/landing-sections';
import { Icon } from '@/components/ui/icon';
import { HomeHero } from '@/components/site/home-hero';
import styles from '@/app/dine/landing.module.css';
import type { Locale } from '@/lib/i18n/config';
import { translator } from '@/lib/i18n/translate';

export async function homeMetadata(locale?: Locale): Promise<Metadata> {
  const t = locale ? translator(locale) : await getTranslations();
  return {
    title: t('Dine — The digital menu for modern restaurants'),
    description: t(
      'Create, update and share your restaurant menu with Dine. Your menu, your brand, on every table.',
    ),
  };
}

export async function DineHome({
  locale,
  guest = false,
  preference: selectedPreference,
}: { locale?: Locale; guest?: boolean; preference?: string } = {}) {
  const t = locale ? translator(locale) : await getTranslations();
  const preference = selectedPreference ?? (await cookies()).get(localeCookie)?.value ?? 'auto';
  return (
    <div className={styles.landing}>
      <SiteChrome locale={locale} guest={guest} />
      <main>
        <HomeHero locale={locale} />
        <div className={styles.details}>
          <LandingSections locale={locale} />
          <section id="plans" aria-labelledby="plans-title" className={styles.pricing}>
            <div className={styles.pricingHeading}>
              <span className={styles.pricingEyebrow}>{t('Plans & Pricing')}</span>
              <h2 id="plans-title">{t('Simple pricing plans')}</h2>
              <p>
                {t('A simple start for your restaurant. More possibilities when you need them.')}
              </p>
            </div>
            <div className={styles.planGrid}>
              {[
                {
                  id: 'free',
                  name: 'Free',
                  description: 'Everything you need to take your first menu online.',
                  price: 'Free',
                  period: 'No subscription fee',
                  features: [
                    '1 menu',
                    '6 categories per menu',
                    '10 products per category',
                    '1 social link',
                    'Shareable QR code',
                    'Your Dine subdomain',
                    'Mobile-friendly menu design',
                  ],
                },
                {
                  id: 'monthly',
                  name: 'Monthly membership',
                  description: 'A more personal menu experience for your growing restaurant.',
                  price: '',
                  period: 'Billed monthly',
                  features: [
                    'Everything in Free, plus',
                    'Connect your own domain',
                    '50 menus, 100 categories per menu, 200 products per category',
                    '20 social links',
                    'Daily opening hours and special closures',
                    'Excel / CSV import',
                    'Multiple menu languages',
                    'Menu scheduling',
                    'Product campaigns',
                  ],
                },
                {
                  id: 'annual',
                  name: 'Annual membership',
                  description: 'A full year of Dine Pro for your restaurant.',
                  price: '',
                  period: 'Billed annually',
                  features: [
                    'All monthly plan features',
                    'Connect your own domain',
                    '50 menus, 100 categories per menu, 200 products per category',
                    '20 social links',
                    'Daily opening hours and special closures',
                    'Excel / CSV import',
                    'Multiple menu languages',
                    'Menu scheduling',
                    'Product campaigns',
                  ],
                },
              ].map((plan) => (
                <article
                  key={plan.id}
                  className={`${styles.planCard} ${plan.id === 'monthly' ? styles.featuredPlan : ''}`}
                  aria-labelledby={`${plan.id}-plan-title`}
                >
                  {plan.id === 'monthly' && (
                    <span className={styles.planSpark} aria-hidden="true">
                      ⚡
                    </span>
                  )}
                  <div className={styles.planOverview}>
                    <h3 id={`${plan.id}-plan-title`}>{t(plan.name)}</h3>
                    <p>{t(plan.description)}</p>
                    <div className={styles.planPrice}>
                      {plan.id === 'free' ? (
                        t(plan.price)
                      ) : (
                        <PlanPrice period={plan.id as 'monthly' | 'annual'} />
                      )}
                      <span>{t(plan.period)}</span>
                    </div>
                    <PlanAction
                      guest={guest}
                      plan={plan.id as 'free' | 'monthly' | 'annual'}
                      variant={plan.id === 'monthly' ? 'white' : 'blue'}
                      className={styles.planAction}
                    />
                  </div>
                  <div className={styles.planFeatures}>
                    <ul>
                      {plan.features.map((feature) => (
                        <li key={feature}>
                          <Icon name="check" size={18} />
                          <span>{t(feature)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
            <p className={styles.pricingNote}>
              {t(
                'Fiyatlar bulunduğunuz ülkeye göre gösterilir. Nihai tutar ve vergiler ödeme ekranında belirtilir. Abonelik iptal edilene kadar otomatik yenilenir.',
              )}{' '}
            </p>
          </section>
        </div>
      </main>
      <SiteFooter languageSlot={<LanguagePicker preference={preference} compact />} />
      <CookieNotice />
    </div>
  );
}
