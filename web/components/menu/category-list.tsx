'use client';
import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';

import { useTranslations } from '@/components/i18n/provider';

import Link from '@/components/navigation/link';
import { menuCreatedDate } from '@/lib/menu/display';
import { Text } from '@/components/ui';
import { CATEGORY_PAGE_SIZE } from '@/lib/menu/management';
import type { Category } from '@/lib/menu/types';
import { EntityActions } from './entity-actions';
import { SortableRow, useMenuOrder } from './sortable';
export function CategoryList({
  menuId,
  categories,
  selectedId,
  page,
  count,
}: {
  menuId: string;
  categories: Category[];
  selectedId?: string;
  page: number;
  count: number;
}) {
  const t = useTranslations();
  const [selection, setSelection] = useState<string[]>([]);
  const ordering = useMenuOrder(categories, menuId, 'category');
  return (
    <ul className="menu-sortable-list" aria-label="Kategoriler" aria-busy={ordering.pending}>
      {ordering.orderedItems.map((category, index) => (
        <SortableRow
          key={category.id}
          id={category.id}
          name={category.name}
          index={index}
          items={categories}
          beginDrag={ordering.beginDrag}
          previewDrag={ordering.previewDrag}
          endDrag={ordering.endDrag}
          draggingId={ordering.draggingId}
          pending={ordering.pending}
          move={ordering.move}
          shift={ordering.shift}
          offset={(page - 1) * CATEGORY_PAGE_SIZE}
          total={count}
          className={
            selectedId === category.id
              ? 'menu-category-row menu-category-row--selected'
              : 'menu-category-row'
          }
        >
          <label className="menu-category-check">
            <Checkbox
              appearance="checkbox"
              checked={selection.includes(category.id)}
              onChange={(event) => {
                const checked = event.currentTarget.checked;
                setSelection((current) =>
                  checked ? [...current, category.id] : current.filter((id) => id !== category.id),
                );
              }}
              aria-label={t('{0} seç', { 0: category.name })}
            />
          </label>
          <span className="category-position" aria-label={t('Kategori sırası')}>
            {(page - 1) * CATEGORY_PAGE_SIZE + index + 1}
          </span>
          <div className="menu-row-body">
            <Text as="h3">
              <Link
                href={`/dine/dashboard/menu/${menuId}/categories/${category.id}`}
                title={category.name}
                aria-current={selectedId === category.id ? 'page' : undefined}
              >
                {category.name}
              </Link>
            </Text>
            {category.description && (
              <Text as="p" variant="description">
                {category.description}
              </Text>
            )}
          </div>
          <span
            className="detail-count"
            aria-label={t('{0} ürün', { 0: category.product_count ?? 0 })}
          >
            {category.product_count ?? 0}
          </span>
          <Badge
            compactOnMobile
            variant={category.is_visible ? 'green' : 'default'}
            className={`menus-status-badge ${category.is_visible ? 'menus-status-badge--active' : ''}`}
          >
            {category.is_visible ? t('Görünür') : 'Gizli'}
          </Badge>
          <time dateTime={category.created_at}>
            {menuCreatedDate(category.created_at, t.locale)}
          </time>
          <div className="menu-row-end">
            <EntityActions
              compact
              category={category}
              kind="category"
              afterDelete={`/dine/dashboard/menu/${menuId}`}
              menuId={menuId}
              id={category.id}
              name={category.name}
              updatedAt={category.updated_at}
            />
          </div>
        </SortableRow>
      ))}
    </ul>
  );
}
