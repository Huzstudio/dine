import Link from '@/components/navigation/link';
import type { ReactNode } from 'react';
import { Badge, Icon, Text } from '@/components/ui';
import { ButtonLink } from '@/components/ui/button';
import type { translator } from '@/lib/i18n/translate';
import styles from './membership-details.module.css';
import { RenewalPreferencesDialog } from './renewal-preferences-dialog';

type MembershipDetailsProps = {
  t: ReturnType<typeof translator>;
  plan: 'free' | 'monthly' | 'annual';
  paid: boolean;
  status: string;
  statusVariant: 'green' | 'red' | 'default';
  expiry: string;
  renewal: string;
  pendingNotice?: ReactNode;
  billingControl?: ReactNode;
  renewalControl?: ReactNode;
};

export function MembershipDetails({
  t,
  plan,
  paid,
  status,
  statusVariant,
  expiry,
  renewal,
  pendingNotice,
  billingControl,
  renewalControl,
}: MembershipDetailsProps) {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <Text as="h1" variant="h4" tone="bold">
              {t('Üyelik ayarları ve detayları')}
            </Text>
            <p>{t('Planınız, ödemeleriniz ve yenileme tercihleriniz. Hepsi bir arada.')}</p>
          </div>
          <div className={styles.headerActions}>
            {renewalControl && (
              <RenewalPreferencesDialog>{renewalControl}</RenewalPreferencesDialog>
            )}
            <ButtonLink href="/dine/dashboard/membership" variant="light">
              {t('Planları ve kullanımı incele')}
              <Icon name="Arrows-chevron_Arrow-Right_Outlined" />
            </ButtonLink>
          </div>
        </header>
        {pendingNotice && (
          <div className={styles.notice} role="status">
            {pendingNotice}
          </div>
        )}
        <div className={styles.columns}>
          <div className={styles.primary}>
            <section className={styles.planCard} aria-labelledby="current-membership-title">
              <div className={styles.planHero}>
                <div className={styles.heroTop}>
                  <span className={styles.eyebrow}>{t('MEVCUT ÜYELİĞİNİZ')}</span>
                  <Badge variant={statusVariant}>{status}</Badge>
                </div>
                <div className={styles.planIdentity}>
                  <div>
                    <h2 id="current-membership-title">
                      Dine <span>{paid ? 'Pro' : 'Free'}</span>
                    </h2>
                    <p>
                      {t(
                        plan === 'free'
                          ? 'Free'
                          : plan === 'monthly'
                            ? 'Monthly membership'
                            : 'Annual membership',
                      )}
                    </p>
                  </div>
                  <span className={styles.planEmblem} aria-hidden="true">
                    <Icon name="Interface_essential_Space-Shuttle_Outlined" size={40} />
                  </span>
                </div>
                <div className={styles.heroFoot}>
                  <Icon name="check" size={16} />
                  <span>
                    {t(
                      paid
                        ? 'Gelişmiş menü araçları ve markanıza özel seçenekler planınıza dahil.'
                        : 'Temel menü yönetimi ve kalıcı QR kodunuz bu plana dahil.',
                    )}
                  </span>
                </div>
              </div>
              <dl className={styles.details}>
                {[
                  [t('Ödenmiş dönem sonu'), expiry],
                  [t('Sonraki yenileme'), renewal],
                  [
                    t('Faturalandırma dönemi'),
                    t(
                      plan === 'monthly'
                        ? 'Aylık'
                        : plan === 'annual'
                          ? 'Yıllık'
                          : 'Abonelik ücreti yok.',
                    ),
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            {billingControl && (
              <section className={styles.billing} aria-labelledby="billing-title">
                <div className={styles.sectionIcon}>
                  <Icon name="Interface_essential_Credit-card_Outlined" size={24} />
                </div>
                <div className={styles.sectionBody}>
                  <Text as="h2" variant="h6" tone="bold" id="billing-title">
                    {t('Ödeme ve faturalar')}
                  </Text>
                  <p>
                    {t(
                      'Ödeme geçmişinizi ve faturalarınızı Dine içinde görüntüleyin. Kart güncelleme işlemini güvenle tamamlayın.',
                    )}
                  </p>
                  <div className={styles.action}>{billingControl}</div>
                </div>
              </section>
            )}
          </div>
          <aside className={styles.secondary} aria-label={t('Plan seçenekleri ve bilgiler')}>
            <section className={styles.upgrade}>
              <span className={styles.upgradeIcon}>
                <Icon
                  name={
                    plan === 'monthly'
                      ? 'Interface_essential_Calendar_Outlined'
                      : 'Interface_essential_Space-Shuttle_Outlined'
                  }
                  size={24}
                />
              </span>
              <span className={styles.eyebrow}>
                {t(plan === 'monthly' ? 'BİR SONRAKİ ADIM' : 'ÜYELİĞİNİZİ KEŞFEDİN')}
              </span>
              <Text as="h2" variant="h5" tone="bold">
                {t(
                  plan === 'monthly'
                    ? 'Bir yıl boyunca,\nDine Pro.'
                    : paid
                      ? 'Dine Pro’nun\ntüm olanakları.'
                      : 'Menünüz için\ndaha fazlası.',
                )}
              </Text>
              <p>
                {t(
                  plan === 'monthly'
                    ? 'Aynı gelişmiş özellikler, yıllık faturalandırmanın kolaylığıyla.'
                    : 'Planları karşılaştırın, kullanımınızı inceleyin ve restoranınıza uygun seçenekleri keşfedin.',
                )}
              </p>
              <ul className={styles.features}>
                {['Özel alan adı', 'Çok dilli menü', 'Zamanlama ve kampanyalar'].map((feature) => (
                  <li key={feature}>
                    <Icon name="check" size={16} />
                    {t(feature)}
                  </li>
                ))}
              </ul>
              <ButtonLink
                href={
                  plan === 'annual'
                    ? '/dine/dashboard/membership'
                    : `/dine/dashboard/membership?plan=${plan === 'monthly' ? 'annual' : 'monthly'}`
                }
                variant="primary"
                fullWidth
              >
                {t(plan === 'monthly' ? 'Yıllık üyeliğe geç' : 'Planları ve kullanımı incele')}
                <Icon name="Arrows-chevron_Arrow-Right_Outlined" />
              </ButtonLink>
            </section>
            <div className={styles.reassurance}>
              <Icon name="Interface_essential_Shield_Outlined" size={22} />
              <div>
                <strong>{t('Ödeme bilgileriniz güvende')}</strong>
                <p>{t('Ödeme ve fatura işlemleriniz Polar üzerinden güvenle yönetilir.')}</p>
              </div>
            </div>
          </aside>
        </div>
        <footer className={styles.policy}>
          <Icon name="Documents_Document_Outlined" size={20} />
          <div>
            <p>
              {t(
                'Abonelik iptali gelecekteki yenilemeyi durdurur. Hesap silme ise içeriklerinizi ve erişiminizi kaldırır. Kullanılmayan süre için otomatik iade yapılmaz; kanuni haklarınız ve Polar koşulları saklıdır.',
              )}
            </p>
            <Link href="/dine/refund">
              {t('İade ve iptal politikası')} <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
