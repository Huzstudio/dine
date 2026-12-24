// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import { ButtonLink } from '@/components/ui/button';
import { planUsage } from '@/lib/billing/usage';
import { PlanLimitNote } from '@/components/billing/plan-limit-note';
import { getTranslations } from '@/lib/i18n/server';
import Link from '@/components/navigation/link';
import { notFound } from 'next/navigation';
import { productImagePreviews } from '@/lib/storage/assets';
import { Button, Text } from '@/components/ui';
import { requireRestaurant } from '@/lib/restaurants/context';
import { ownedCategory, ownedMenu, productPage } from '@/lib/menu/data';
import { pageNumber } from '@/lib/menu/management';
import { menuListFilters } from '@/lib/menu/list-filters';
import { CategoryForm } from '@/components/menu/category-form';
import { ProductList } from '@/components/menu/product-list';
import { DetailFilters } from '@/components/menu/detail-filters';
import { DetailTable } from '@/components/menu/detail-table';
import { EntityActions } from '@/components/menu/entity-actions';
import { Pagination } from '@/components/menu/pagination';
export const dynamic = 'force-dynamic';
export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ menuId: string; categoryId: string }>;
  searchParams: Promise<{ q?: string; status?: string; product_page?: string }>;
}) {
  const t = await getTranslations();
  const context = await requireRestaurant();
  const { menuId, categoryId } = await params;
  const [menu, category, query] = await Promise.all([
    ownedMenu(context, menuId),
    ownedCategory(context, menuId, categoryId),
    searchParams,
  ]);
  if (!menu || !category) notFound();
  const filters = menuListFilters(query);
  const products = await productPage(
    context,
    menuId,
    categoryId,
    pageNumber(query.product_page),
    filters,
  );
  const [previews, usage] = await Promise.all([
    productImagePreviews(
      products.items.map((product) => product.image_key),
      context,
    ),
    planUsage(context, 'products', categoryId),
  ]);
  const productUsage = usage;
  const path = `/dine/dashboard/menu/${menuId}/categories/${categoryId}`;
  return (
    <main
      className={`menu-page detail-page ${filters.query || filters.status !== 'all' ? 'detail-page--filtered' : ''}`}
    >
      <header className="menu-page-header">
        <div>
          <Text as="h1" variant="h5" tone="bold">
            {category.name}
          </Text>
          <Text as="p" variant="description">
            {t('Ürün bilgilerini ve ürün sırasını düzenleyin.')}{' '}
          </Text>
        </div>
        <div className="detail-actions">
          <CategoryForm key={category.updated_at} menuId={menuId} category={category} />
          <EntityActions
            kind="category"
            menuId={menuId}
            id={categoryId}
            name={category.name}
            updatedAt={category.updated_at}
            afterDelete={`/dine/dashboard/menu/${menuId}`}
          />
        </div>
      </header>
      <PlanLimitNote usage={productUsage} />
      <div className="detail-toolbar">
        <DetailFilters filters={filters} path={path} label={t('Ürün')} />
        {productUsage.full ? (
          <Button variant="blue" disabled title={t('Kullanım sınırına ulaşıldı')}>
            {t('Ürün ekle')}
          </Button>
        ) : (
          <ButtonLink
            navigation="client"
            variant="blue"
            className=""
            href={`/dine/dashboard/menu/${menuId}/products/new?category=${categoryId}`}
          >
            {t('Ürün ekle')}{' '}
          </ButtonLink>
        )}
      </div>
      <DetailTable
        showHeader={!products.items.length}
        productTable
        columns={[
          t('Sıra'),
          t('Ürün görseli'),
          t('Ürün adı'),
          t('Ürün fiyatı'),
          t('Statü'),
          t('Oluşturulma tarihi'),
        ]}
        empty={
          !products.items.length
            ? filters.query || filters.status !== 'all'
              ? t('Sonuç bulunamadı')
              : t('Bu kategoride ürün yok')
            : undefined
        }
        description={t('İlk ürününüzü ekleyip fiyatını ve seçeneklerini belirleyin.')}
      >
        {products.items.length > 0 && (
          <ProductList
            duplicateDisabled={productUsage.full}
            key={`${categoryId}:${products.page}:${filters.query}:${filters.status}`}
            menuId={menuId}
            categoryId={categoryId}
            currency={menu.currency}
            previews={previews}
            products={products.items}
            page={products.page}
            count={products.count}
          />
        )}
      </DetailTable>
      <Pagination
        {...products}
        label={t('Ürün sayfaları')}
        href={(page) =>
          `${path}?${new URLSearchParams({ q: filters.query, status: filters.status, product_page: String(page) })}`
        }
      />
      <Link className="menu-back" href={`/dine/dashboard/menu/${menuId}`}>
        ← {menu.name}
      </Link>
    </main>
  );
}
