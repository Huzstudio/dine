'use client';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Text } from '@/components/ui/text';
import type { CustomerProduct } from '@/lib/menu/public';
import { formatPrice } from '@/lib/menu/management';
import { PublicImage } from './media';
import { CUSTOMER_LABELS, type CustomerLabels } from '@/lib/menu/customer-experience';
export function ProductDetail({
  mediaBasePath = '/media',
  product,
  menuId,
  currency,
  onClose,
  labels = CUSTOMER_LABELS.tr,
  theme = '',
}: {
  mediaBasePath?: string;
  product: CustomerProduct | null;
  menuId: string;
  currency: string;
  onClose: () => void;
  labels?: CustomerLabels;
  theme?: string;
}) {
  return (
    <PublicMenuDialog
      open={Boolean(product)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      labelledBy="public-product-title"
      theme={theme}
    >
      {product && (
        <>
          <div className="public-dialog-header">
            <Text as="h2" variant="heading" id="public-product-title">
              {product.name}
            </Text>
            <Button
              variant="light"
              onClick={onClose}
              aria-label={labels === CUSTOMER_LABELS.tr ? 'Ürün detayını kapat' : labels.close}
            >
              {labels.close}
            </Button>
          </div>
          {product.has_image && (
            <PublicImage
              src={`${mediaBasePath}/product/${menuId}/${product.id}`}
              alt={product.name}
              width={1280}
              className="public-detail-image"
            />
          )}
          {product.campaign_label && (
            <p className="public-campaign">
              {product.campaign_label} ·{' '}
              <del>
                {formatPrice(
                  product.original_price_minor ?? product.price_minor,
                  currency,
                  labels.locale,
                )}
              </del>
            </p>
          )}
          <p className="public-product-price">
            {formatPrice(product.price_minor, currency, labels.locale)}
          </p>
          {!product.is_available && <p className="public-unavailable">{labels.soldOut}</p>}
          {product.description && <p className="public-preserve-lines">{product.description}</p>}
          {product.tags.length > 0 && (
            <ul className="public-badges" aria-label={labels.productTags}>
              {product.tags.map((tag) => (
                <li key={tag}>{labels.tags[tag]}</li>
              ))}
            </ul>
          )}
          {product.ingredients && (
            <section>
              <h3>{labels.ingredients}</h3>
              <p className="public-preserve-lines">{product.ingredients}</p>
            </section>
          )}
          {product.allergens.length > 0 && (
            <section>
              <h3>{labels.allergens}</h3>
              <p>{product.allergens.join(', ')}</p>
            </section>
          )}
          {product.option_groups.map((group) => (
            <section key={group.id} className="public-options">
              <h3>{group.name}</h3>
              <p className="public-muted">
                {group.kind === 'portion' ? labels.portions : labels.addons} ·{' '}
                {group.min_selections > 0
                  ? `${labels.minimum} ${group.min_selections} ${labels.selection}`
                  : labels.optional}{' '}
                · {labels.maximum} {group.max_selections} {labels.selection}
              </p>
              <ul>
                {group.options.map((option) => (
                  <li key={option.id}>
                    <span>
                      {option.name}
                      {!option.is_available && (
                        <span className="public-muted"> · {labels.soldOut}</span>
                      )}
                    </span>
                    <strong>
                      {group.kind === 'addon' ? '+' : ''}
                      {formatPrice(option.price_minor, currency, labels.locale)}
                    </strong>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </PublicMenuDialog>
  );
}

// Shared customer dialog surface: product and consumer information use the same
// reviewed frame, focus trap, Escape handling and customer-theme styling.
export function PublicMenuDialog({
  open,
  onOpenChange,
  labelledBy,
  describedBy,
  theme = '',
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  labelledBy: string;
  describedBy?: string;
  theme?: string;
  children: ReactNode;
}) {
  return (
    <Dialog
      appearance="customer"
      open={open}
      onOpenChange={onOpenChange}
      labelledBy={labelledBy}
      describedBy={describedBy}
      className={`public-product-dialog ${theme}`}
    >
      {children}
    </Dialog>
  );
}
