'use client';
import { Badge } from '@/components/ui/badge';

import { Checkbox } from '@/components/ui/checkbox';

import { useTranslations } from '@/components/i18n/provider';

import { useState } from 'react';
import Link from '@/components/navigation/link';
import { menuCreatedDate } from '@/lib/menu/display';
import Image from 'next/image';
import { Text } from '@/components/ui';
import { formatPrice, PRODUCT_PAGE_SIZE } from '@/lib/menu/management';
import type { Product } from '@/lib/menu/types';
import { DetailTableHead } from './detail-table';
import styles from './detail-table.module.css';
import { BulkForm } from './bulk-form';
import { EntityActions } from './entity-actions';
import { SortableRow, useMenuOrder } from './sortable';
export function ProductList({
  menuId,
  categoryId,
  currency,
  products,
  page,
  count,
  previews = {},
  duplicateDisabled = false,
}: {
  duplicateDisabled?: boolean;
  menuId: string;
  categoryId: string;
  currency: string;
  products: Product[];
  page: number;
  count: number;
  previews?: Record<string, string>;
}) {
  const t = useTranslations();
  const [selection, setSelection] = useState<string[]>([]);
  const selected = selection.filter((id) => products.some((product) => product.id === id));
  const ordering = useMenuOrder(products, menuId, 'product', categoryId);
  const showProductImages = products.some((product) => Boolean(previews[product.image_key]));
  return (
    <>
      <DetailTableHead
        productTable
        showProductImages={showProductImages}
        columns={[
          'Sıra',
          'Ürün görseli',
          'Ürün adı',
          'Ürün fiyatı',
          'Statü',
          'Oluşturulma tarihi',
        ].map((label) => t(label))}
        selection={
          <Checkbox
            appearance="checkbox"
            aria-label={t('Bu sayfadaki ürünleri seç')}
            checked={products.length > 0 && selected.length === products.length}
            ref={(element) => {
              if (element)
                element.indeterminate = selected.length > 0 && selected.length < products.length;
            }}
            onChange={(event) =>
              setSelection(event.currentTarget.checked ? products.map((product) => product.id) : [])
            }
          />
        }
      />
      {selected.length > 0 && (
        <BulkForm
          menuId={menuId}
          ids={selected}
          currency={currency}
          onComplete={() => setSelection([])}
        />
      )}
      <ul
        className={`menu-sortable-list ${showProductImages ? '' : styles.withoutProductImages}`}
        aria-label={t('Ürünler')}
        aria-busy={ordering.pending}
      >
        {products.map((product, index) => (
          <SortableRow
            key={product.id}
            id={product.id}
            name={product.name}
            index={index}
            items={products}
            pending={ordering.pending}
            move={ordering.move}
            shift={ordering.shift}
            offset={(page - 1) * PRODUCT_PAGE_SIZE}
            total={count}
            className="menu-product-row"
          >
            <label className="menu-product-check">
              <Checkbox
                appearance="checkbox"
                checked={selected.includes(product.id)}
                onChange={(event) =>
                  setSelection(
                    event.currentTarget.checked
                      ? [...selected, product.id]
                      : selected.filter((id) => id !== product.id),
                  )
                }
                aria-label={t('{0} seç', { 0: product.name })}
              />
            </label>
            <span className="category-position" aria-label={t('Ürün sırası')}>
              {product.sort_order + 1}
            </span>
            {previews[product.image_key] ? (
              <Image
                className="detail-product-image"
                width={64}
                height={64}
                unoptimized
                src={previews[product.image_key]}
                alt={product.name}
                loading="lazy"
              />
            ) : showProductImages ? (
              <span aria-hidden="true" />
            ) : null}
            <div className="menu-row-body">
              <Text as="h3">
                <Link
                  title={product.name}
                  href={`/dine/dashboard/menu/${menuId}/products/${product.id}`}
                >
                  {product.name}
                </Link>
              </Text>
              <Text as="p" variant="description" className="menu-product-description">
                {product.description || t('Açıklama eklenmedi')}
              </Text>
              <div className="menu-badges">
                {!product.is_available && (
                  <span className="menu-badge menu-badge--orange">{t('Tükendi')}</span>
                )}
                {product.is_featured && <Badge variant="blue">{t('Öne çıkan')}</Badge>}
              </div>
            </div>
            <Text className="menu-product-price">
              {formatPrice(product.price_minor, currency, t.locale)}
            </Text>
            <Badge
              compactOnMobile
              variant={product.is_visible ? 'green' : 'default'}
              className={`menus-status-badge ${product.is_visible ? 'menus-status-badge--active' : ''}`}
            >
              {product.is_visible ? t('Görünür') : 'Gizli'}
            </Badge>
            <time dateTime={product.created_at}>
              {menuCreatedDate(product.created_at, t.locale)}
            </time>
            <div className="menu-row-end">
              <EntityActions
                compact
                duplicateDisabled={duplicateDisabled}
                kind="product"
                menuId={menuId}
                id={product.id}
                name={product.name}
                updatedAt={product.updated_at}
              />
            </div>
          </SortableRow>
        ))}
      </ul>
    </>
  );
}
