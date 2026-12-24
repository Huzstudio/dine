import Link from '@/components/navigation/link';
import { getTranslations } from '@/lib/i18n/server';
import type { PlanUsage } from '@/lib/billing/usage';
import styles from './membership.module.css';
export async function PlanLimitNote({ usage }: { usage: PlanUsage }) {
  if (usage.paid && !usage.full) return null;
  const t = await getTranslations();
  const names = {
    menus: 'Menü',
    categories: 'Kategori',
    products: 'Ürün',
    socialLinks: 'Bağlantılar',
  };
  return (
    <aside className={styles.notice} data-full={usage.full} aria-label={t('Üyelik kullanımı')}>
      <div className={styles.noticeCopy}>
        <span className={styles.smallLabel}>
          {usage.paid ? 'PRO' : 'FREE'} <span>· {t(names[usage.kind])}</span>
        </span>
        <strong>
          {usage.full
            ? t('{0} sınırına ulaştınız', { 0: t(names[usage.kind]) })
            : t('Yeni lezzetlere yer var')}
        </strong>
        <p>
          {t(
            usage.full
              ? 'Mevcut içeriklerinizi düzenleyebilir veya yer açmak için kullanmadıklarınızı kaldırabilirsiniz.'
              : 'Menünüzü oluşturmaya devam edin. Kullanımınızı buradan takip edebilirsiniz.',
          )}
        </p>
      </div>
      <div className={styles.noticeUsage}>
        <span>
          <strong>{usage.used}</strong> / {usage.limit}
        </span>
        <div
          className={styles.track}
          role="progressbar"
          aria-label={t(names[usage.kind])}
          aria-valuenow={Math.min(usage.used, usage.limit)}
          aria-valuemax={usage.limit}
          aria-valuemin={0}
        >
          <i style={{ width: `${Math.min(100, (usage.used / usage.limit) * 100)}%` }} />
        </div>
      </div>
      <Link href="/dine/dashboard/membership" className={styles.noticeLink}>
        {t(usage.paid ? 'Üyeliği yönet' : 'Pro’yu keşfet')} <span aria-hidden="true">↗</span>
      </Link>
    </aside>
  );
}
