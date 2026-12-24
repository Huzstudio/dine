import { Text } from '@/components/ui';
import type { translator } from '@/lib/i18n/translate';
import styles from './billing-center.module.css';
export function BillingLoading({ t }: { t: ReturnType<typeof translator> }) {
  return (
    <main className={styles.page} aria-busy="true" aria-label={t('Ödeme bilgileri yükleniyor')}>
      <header className={styles.header}>
        <Text as="h1" variant="h4" tone="bold">
          {t('Ödeme ve faturalar')}
        </Text>
      </header>
      <div className={styles.summaryGrid} aria-hidden="true">
        <div className={styles.skeleton} />
        <div className={styles.skeleton} />
      </div>
      <div className={styles.skeletonRows} aria-hidden="true" />
      <p role="status">{t('Ödeme bilgileri yükleniyor...')}</p>
    </main>
  );
}
