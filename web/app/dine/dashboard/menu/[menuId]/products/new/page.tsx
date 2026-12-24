import { Panel } from '@/components/ui/panel';
import { planUsage } from '@/lib/billing/usage';
import { PlanLimitNote } from '@/components/billing/plan-limit-note';
import { getTranslations } from '@/lib/i18n/server';
import { notFound } from 'next/navigation';
import { Text } from '@/components/ui';
import { requireRestaurant } from '@/lib/restaurants/context';
import { ownedMenu, ownedCategory } from '@/lib/menu/data';
import { ProductForm } from '@/components/menu/product-form';
export const dynamic = 'force-dynamic';
export default async function NewProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const t = await getTranslations();
  const context = await requireRestaurant();
  const { menuId } = await params;
  const query = await searchParams;
  const menu = await ownedMenu(context, menuId);
  if (!menu || !query.category) notFound();
  const category = await ownedCategory(context, menuId, query.category);
  if (!category) notFound();
  const usage = await planUsage(context, 'products', category.id);
  if (usage.full)
    return (
      <main className="menu-page">
        <Text as="h1" variant="heading">
          {t('Ürün ekle')}
        </Text>
        <PlanLimitNote usage={usage} />
      </main>
    );
  return (
    <main className="menu-page product-editor-page">
      <header className="menu-page-header">
        <div>
          <Text as="h1" variant="heading">
            {t('Ürün ekle')}{' '}
          </Text>
          <Text as="p" variant="description">
            {t('Ürün bilgilerini, fiyatını ve seçeneklerini belirleyin.')}{' '}
          </Text>
        </div>
      </header>
      <Panel className="menu-panel">
        <ProductForm menuId={menuId} currency={menu.currency} category={category} />
      </Panel>
    </main>
  );
}
