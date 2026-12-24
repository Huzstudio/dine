import type { ReactNode } from 'react';
import type { CustomerProduct } from '@/lib/menu/public';
import type { CustomerLabels } from '@/lib/menu/customer-experience';
import { formatPrice } from '@/lib/menu/management';
import { PublicImage } from './media';
export function ProductCard({
  product,
  labels,
  currency,
  mediaBasePath,
  menuId,
  onOpen,
  editorial = false,
  detailsEnabled = true,
  allergenInfo,
}: {
  product: CustomerProduct;
  labels: CustomerLabels;
  currency: string;
  mediaBasePath: string;
  menuId: string;
  onOpen: (product: CustomerProduct) => void;
  editorial?: boolean;
  detailsEnabled?: boolean;
  allergenInfo?: ReactNode;
}) {
  const price = (
    <span className="public-product-price">
      {product.campaign_label && (
        <>
          <del>
            {formatPrice(
              product.original_price_minor ?? product.price_minor,
              currency,
              labels.locale,
            )}
          </del>{' '}
          <span className="public-campaign">{product.campaign_label}</span>
        </>
      )}
      {editorial
        ? new Intl.NumberFormat(labels.locale, {
            style: 'currency',
            currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
          }).format(product.price_minor / 100)
        : formatPrice(product.price_minor, currency, labels.locale)}
    </span>
  );
  const content = (
    <>
      {editorial && product.has_image && (
        <PublicImage
          src={`${mediaBasePath}/product/${menuId}/${product.id}`}
          alt=""
          width={320}
          className="public-product-image"
        />
      )}
      <div className="public-product-summary">
        <h4>
          {allergenInfo && detailsEnabled ? (
            <button
              type="button"
              className="bahce-product-name-button"
              onClick={() => onOpen(product)}
              aria-label={`${product.name} ${labels.details}`}
            >
              {product.name}
            </button>
          ) : (
            product.name
          )}
          {allergenInfo}
        </h4>
        {product.description && <p>{product.description}</p>}
        {editorial && product.ingredients && (
          <p className="bahce-ingredients">{product.ingredients}</p>
        )}
        {editorial && product.allergens.length > 0 && (
          <p className="bahce-allergens">
            {labels.allergens}: {product.allergens.join(', ')}
          </p>
        )}
        {!editorial && price}
        <span className="public-card-labels">
          {!product.is_available && <span className="public-unavailable">{labels.soldOut}</span>}
          {product.is_featured && <span className="public-featured">{labels.featured}</span>}
          {product.tags.map((tag) => (
            <span key={tag}>{labels.tags[tag]}</span>
          ))}
        </span>
      </div>
      {editorial && price}
      {!editorial && product.has_image && (
        <PublicImage
          src={`${mediaBasePath}/product/${menuId}/${product.id}`}
          alt=""
          width={320}
          className="public-product-image"
        />
      )}
    </>
  );
  return detailsEnabled && !allergenInfo ? (
    <button
      type="button"
      className="public-product-card"
      onClick={() => onOpen(product)}
      aria-label={`${product.name} ${labels.details}`}
    >
      {content}
    </button>
  ) : (
    <article className="public-product-card">{content}</article>
  );
}
