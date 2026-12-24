import { membership } from '@/lib/billing/plans';
import { PaidFeature } from '@/components/billing/paid-feature';
import { getTranslations } from '@/lib/i18n/server';
import Link from '@/components/navigation/link';
import { OperationsPanel } from '@/components/menu/operations/workspace-panel';
import { OperationHeading } from '@/components/menu/operations/heading';
import { requireRestaurant } from '@/lib/restaurants/context';
export default async function ImportPage() {
  const t = await getTranslations();
  const { user } = await requireRestaurant();
  if (!membership(user.app_metadata).paid) return <PaidFeature title="Excel / CSV içe aktarma" />;
  return (
    <main className="menu-page operations-import-page">
      <OperationHeading
        className="operations-import-heading"
        title={t('Excel / CSV içe aktarma')}
        description={t(
          'Dosyanızı önizleyip kontrol ederek yeni bir taslak menü oluşturun. Mevcut menünüz değişmez; onay sonrası yeni taslak oluşur. CSV/Excel: en fazla 2 MB ve 2.000 ürün. Tam yedek için JSON kullanın.',
        )}
        actions={
          <div className="menu-form-actions operations-import-actions operation-heading-actions">
            <Link
              className="menu-link-button"
              href="/dine/dashboard/settings/operations/export?format=csv&template=1"
            >
              {t('CSV şablonu indir')}{' '}
            </Link>
            <Link
              className="menu-link-button"
              href="/dine/dashboard/settings/operations/export?format=xlsx&template=1"
            >
              {t('Excel şablonu indir')}{' '}
            </Link>
          </div>
        }
      />
      <OperationsPanel mode="import" backups={[]} unused={[]} events={[]} />
    </main>
  );
}
