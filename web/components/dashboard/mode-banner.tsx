import styles from './mode-banner.module.css';
import { getTranslations } from '@/lib/i18n/server';
export async function ModeStrip({ ready }: { ready: boolean }) {
  const t = await getTranslations();
  return (
    <div className={styles.slot}>
      <div className={`dashboard-mode-strip ${ready ? 'dashboard-mode-strip--live' : ''}`}>
        <span>{ready ? t('Yayında') : t('Test Modu')}</span>
      </div>
    </div>
  );
}
