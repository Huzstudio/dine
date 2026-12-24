// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import { Panel } from '@/components/ui/panel';
import { getTranslations } from '@/lib/i18n/server';
import Link from '@/components/navigation/link';
import { notFound } from 'next/navigation';
import { Text } from '@/components/ui';
import { requireRestaurant } from '@/lib/restaurants/context';
import { ownedMenu, ownedCategory, ownedProduct, productOptions } from '@/lib/menu/data';
import { productImagePreview } from '@/lib/storage/assets';
import { ProductForm } from '@/components/menu/product-form';
export const dynamic = 'force-dynamic';
export default async function EditProductPage({
  params,
}: {
  params: Promise<{ menuId: string; productId: string }>;
}) {
  const t = await getTranslations();
  const context = await requireRestaurant();
  const { menuId, productId } = await params;
  const menu = await ownedMenu(context, menuId);
  if (!menu) notFound();
  const product = await ownedProduct(context, menuId, productId);
  if (!product) notFound();
  const [category, groups] = await Promise.all([
    ownedCategory(context, menuId, product.category_id),
    productOptions(context, productId),
  ]);
  if (!category) notFound();
  let preview = '';
  let previewError = '';
  try {
    preview = await productImagePreview(product.image_key, context);
  } catch {
    previewError = t(
      'Görsel önizlemesi alınamadı. Kaydedilen görsel korunuyor; lütfen tekrar deneyin.',
    );
  }
  return (
    <main className="menu-page product-editor-page">
      <Link className="menu-back" href={`/dine/dashboard/menu/${menuId}/categories/${category.id}`}>
        ← {menu.name}
      </Link>
      <header className="menu-page-header">
        <div>
          <Text as="h1" variant="heading">
            {t('Ürünü düzenle')}{' '}
          </Text>
          <Text as="p" variant="description">
            {product.name}
          </Text>
        </div>
      </header>
      {previewError && (
        <Text as="p" role="alert" className="form-error">
          {previewError}
        </Text>
      )}
      <Panel className="menu-panel">
        <ProductForm
          key={`${product.id}-${product.updated_at}`}
          menuId={menuId}
          currency={menu.currency}
          category={category}
          product={product}
          groups={groups}
          preview={preview}
        />
      </Panel>
    </main>
  );
}
