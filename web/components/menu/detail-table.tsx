import styles from './detail-table.module.css';
import { componentClasses } from '@/components/ui/component-classes';
import type { ReactNode } from 'react';
import { Text } from '@/components/ui';
export function DetailTable({
  columns,
  categoryTable = false,
  productTable = false,
  children,
  empty,
  description,
  showHeader = true,
}: {
  columns: string[];
  categoryTable?: boolean;
  productTable?: boolean;
  children: ReactNode;
  empty?: string;
  description?: string;
  showHeader?: boolean;
}) {
  return (
    <section
      className={componentClasses(
        styles,
        `detail-table ${productTable ? 'detail-table--products' : ''}`,
      )}
    >
      {showHeader && (
        <DetailTableHead
          columns={columns}
          categoryTable={categoryTable}
          productTable={productTable}
        />
      )}
      {children}
      {empty && (
        <div className={componentClasses(styles, 'menus-list-empty')}>
          <Text as="h2" variant="h6" tone="bold">
            {empty}
          </Text>
          <Text as="p" variant="p">
            {description}
          </Text>
        </div>
      )}
    </section>
  );
}

export function DetailTableHead({
  columns,
  categoryTable = false,
  productTable = false,
  selection,
  showProductImages = true,
}: {
  columns: string[];
  categoryTable?: boolean;
  productTable?: boolean;
  selection?: ReactNode;
  showProductImages?: boolean;
}) {
  return (
    <div
      className={`${componentClasses(styles, 'detail-table-head')} ${productTable ? styles.productHead : categoryTable ? styles.categoryHead : ''} ${productTable && !showProductImages ? styles.withoutProductImages : ''}`}
      style={
        !categoryTable && !productTable
          ? { gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {productTable && <span>{selection}</span>}
      {columns.map((column, index) => (
        <span key={column} hidden={productTable && !showProductImages && index === 1}>
          {column}
        </span>
      ))}
      {productTable && <span aria-hidden="true" />}
    </div>
  );
}
