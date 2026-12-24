import Link from '@/components/navigation/link';
import { getTranslations } from '@/lib/i18n/server';
export async function RestaurantPlanBanner() {
  const t = await getTranslations();
  return (
    <aside className="restaurant-pro-banner">
      <div>
        <span className="restaurant-pro-banner-label">DINE PRO</span>
        <h2>{t('Çalışma saatleri ve özel günler')}</h2>
        <p>{t('Günlük saatleri ve kapanış günlerini Pro ile tek yerden yönetin.')}</p>
      </div>
      <Link href="/dine/dashboard/membership">
        {t('Pro özelliklerini incele')} <span aria-hidden="true">↗</span>
      </Link>
    </aside>
  );
}
