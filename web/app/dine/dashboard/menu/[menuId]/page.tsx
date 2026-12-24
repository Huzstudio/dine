// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import { serverApplicationPath } from '@/lib/domains/server-navigation';
import { planUsage } from '@/lib/billing/usage';
import { PlanLimitNote } from '@/components/billing/plan-limit-note';
import { getTranslations } from '@/lib/i18n/server';
import { notFound } from 'next/navigation';
import { Text } from '@/components/ui';
import { requireRestaurant } from '@/lib/restaurants/context';
import { categoryPage, ownedMenu } from '@/lib/menu/data';
import { pageNumber } from '@/lib/menu/management';
import { menuListFilters } from '@/lib/menu/list-filters';
import { CategoryForm } from '@/components/menu/category-form';
import { CategoryList } from '@/components/menu/category-list';
import { DetailFilters } from '@/components/menu/detail-filters';
import { DetailTable } from '@/components/menu/detail-table';
import { EntityActions } from '@/components/menu/entity-actions';
import { Pagination } from '@/components/menu/pagination';
export const dynamic = 'force-dynamic';
export default async function MenuEditor({
  params,
  searchParams,
}: {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<{ q?: string; status?: string; category_page?: string; category?: string }>;
}) {
  const t = await getTranslations();
  const context = await requireRestaurant();
  const { menuId } = await params;
  const query = await searchParams;
  // Preserve existing saved links from product creation and older bookmarks.
  if (query.category) {
    const { redirect } = await import('next/navigation');
    redirect(
      await serverApplicationPath(
        `/dine/dashboard/menu/${menuId}/categories/${encodeURIComponent(query.category)}`,
      ),
    );
  }
  const menu = await ownedMenu(context, menuId);
  if (!menu) notFound();
  const filters = menuListFilters(query);
  const categories = await categoryPage(context, menuId, pageNumber(query.category_page), filters);
  const [usage, menuUsage] = await Promise.all([
    planUsage(context, 'categories', menuId),
    planUsage(context, 'menus'),
  ]);
  const categoryUsage = usage;
  const path = `/dine/dashboard/menu/${menuId}`;
  return (
    <main
      className={`menu-page detail-page ${filters.query || filters.status !== 'all' ? 'detail-page--filtered' : ''}`}
    >
      <header className="menu-page-header">
        <div>
          <Text as="h1" variant="h5" tone="bold">
            {menu.name}
          </Text>
          <Text as="p" variant="description">
            {t('Menü bilgilerini, kategori sırasını ve ürünlerinizi düzenleyin.')}{' '}
          </Text>
        </div>
        <div className="menu-form-actions">
          <EntityActions
            menuDetails
            duplicateDisabled={menuUsage.full}
            kind="menu"
            menuId={menuId}
            id={menuId}
            name={menu.name}
            updatedAt={menu.updated_at}
            menu={menu}
            afterDelete="/dine/dashboard/menu"
          />
        </div>
      </header>
      <PlanLimitNote usage={categoryUsage} />
      <div className="detail-toolbar">
        <DetailFilters filters={filters} path={path} label="Kategori" />
        <CategoryForm menuId={menuId} disabled={categoryUsage.full} />
      </div>
      <DetailTable
        categoryTable
        columns={[
          t('Sıra'),
          t('Kategori adı'),
          t('Ürün sayısı'),
          t('Statü'),
          t('Oluşturulma tarihi'),
        ]}
        empty={
          !categories.items.length
            ? filters.query || filters.status !== 'all'
              ? t('Sonuç bulunamadı')
              : t('Henüz kategori yok')
            : undefined
        }
        description={t('Ürünlerinizi gruplamak için ilk kategorinizi ekleyin.')}
      >
        <CategoryList
          menuId={menuId}
          categories={categories.items}
          page={categories.page}
          count={categories.count}
        />
      </DetailTable>
      <Pagination
        {...categories}
        label={t('Kategori sayfaları')}
        href={(page) =>
          `${path}?${new URLSearchParams({ q: filters.query, status: filters.status, category_page: String(page) })}`
        }
      />
    </main>
  );
}
