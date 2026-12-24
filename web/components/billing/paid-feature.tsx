import { ButtonLink } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
import { Text } from '@/components/ui';
import { PAID_FEATURE_MESSAGE } from '@/lib/billing/plans';
import styles from './membership.module.css';
export async function PaidFeature({ title }: { title: string }) {
  const t = await getTranslations();
  return (
    <main className="menu-page">
      <section className={styles.locked}>
        <span className={styles.smallLabel}>DINE PRO</span>
        <Text as="h1">{t(title)}</Text>
        <p>{t(PAID_FEATURE_MESSAGE)}</p>
        <p>{t('Ücretsiz üyeliğinizle mevcut menünüzü düzenlemeye devam edebilirsiniz.')}</p>
        <ButtonLink
          navigation="client"
          href="/dine/dashboard/membership"
          variant="primary"
          className=""
        >
          {t('Pro’yu keşfet')} <span aria-hidden="true">↗</span>
        </ButtonLink>
      </section>
    </main>
  );
}
