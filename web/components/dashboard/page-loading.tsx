import styles from './page-loading.module.css';
import { Spinner } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
export async function PageLoading() {
  const t = await getTranslations();
  return (
    <div className={`page-loading ${styles.loading}`} role="status" aria-label={t('Yükleniyor')}>
      <Spinner className="" aria-hidden="true" />
    </div>
  );
}
