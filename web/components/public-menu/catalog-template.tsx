'use client';
import { useState, type ReactNode } from 'react';
import type { CustomerMenu, CustomerProduct } from '@/lib/menu/public';
import type { CustomerLabels } from '@/lib/menu/customer-experience';
import type { MenuBranding } from './bahce-template';
import { formatPrice } from '@/lib/menu/management';
import { PUBLIC_PAGE_SIZE } from '@/lib/menu/public';
import { Button } from '@/components/ui/button';
import { PublicImage } from './media';
import styles from './catalog-template.module.css';
export function CatalogTemplate({
  menu,
  categories,
  labels,
  mediaBasePath,
  branding,
  onOpen,
  languagePicker,
  menuPicker,
  headingAs = 'h1',
  embedded = false,
}: {
  menu: CustomerMenu;
  categories: CustomerMenu['snapshot']['categories'];
  labels: CustomerLabels;
  mediaBasePath: string;
  branding?: MenuBranding;
  onOpen: (value: CustomerProduct) => void;
  languagePicker: ReactNode;
  menuPicker: ReactNode;
  headingAs?: 'h1' | 'h2';
  embedded?: boolean;
}) {
  const Heading = headingAs;
  const experience = menu.snapshot.experience!;
  const template = experience.template;
  const name = branding?.name ?? menu.snapshot.name;
  return (
    <div
      className={styles.sheet}
      data-template={template}
      data-menu-catalog
      data-embedded={embedded || undefined}
    >
      {template === 'garden' ? (
        <header className={styles.gardenCover}>
          {branding?.hasCover && (
            <PublicImage
              src={`${mediaBasePath}/cover`}
              alt=""
              width={1280}
              priority
              className={styles.cover}
            />
          )}
          <div className={styles.coverContent}>
            {branding?.hasLogo ? (
              <PublicImage
                src={`${mediaBasePath}/logo`}
                alt={`${name} — ${labels.logo}`}
                width={320}
                className={styles.gardenLogo}
              />
            ) : (
              <Heading>{name}</Heading>
            )}
            <a href="#catalog-categories">
              {labels.explore}
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </header>
      ) : template === 'bistro' ? (
        <header className={styles.bistroHeader}>
          <p>{branding?.address}</p>
          <Heading>{labels.menuTitle}</Heading>
          <p>
            {branding?.hours}
            {branding?.title && (
              <>
                <br />
                {branding.title}
              </>
            )}
          </p>
        </header>
      ) : (
        <header className={styles.heading}>
          {branding?.hasLogo && (
            <PublicImage
              src={`${mediaBasePath}/logo`}
              alt={`${name} — ${labels.logo}`}
              width={128}
              className={styles.logo}
            />
          )}
          {!branding?.hasLogo && template === 'editorial' && (
            <span className={styles.logoFallback}>{name}</span>
          )}
          <Heading>
            {template === 'editorial'
              ? labels.menuTitle
              : template === 'ledger'
                ? `${labels.menuTitle.toLocaleLowerCase(labels.locale)}.`
                : menu.snapshot.name}
          </Heading>
          {(template === 'editorial' || template === 'ledger') && <p>{menu.snapshot.name}</p>}
          {menu.snapshot.description && template !== 'editorial' && (
            <p>{menu.snapshot.description}</p>
          )}
          {template === 'market' && branding?.hasCover && (
            <PublicImage
              src={`${mediaBasePath}/cover`}
              alt=""
              width={1280}
              className={styles.marketCover}
            />
          )}
        </header>
      )}
      {(languagePicker || menuPicker) && (
        <div className={styles.controls}>
          {languagePicker}
          {menuPicker}
        </div>
      )}
      <div className={styles.categories} id="catalog-categories">
        {categories.map((category, index) => (
          <CatalogCategory
            key={`${menu.id}-${category.id}`}
            category={category}
            menu={menu}
            labels={labels}
            mediaBasePath={mediaBasePath}
            onOpen={onOpen}
            template={template}
            images={experience.template_images}
            brandName={name}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}
function CatalogCategory({
  category,
  menu,
  labels,
  mediaBasePath,
  onOpen,
  template,
  images,
  brandName,
  index,
}: {
  category: CustomerMenu['snapshot']['categories'][number];
  menu: CustomerMenu;
  labels: CustomerLabels;
  mediaBasePath: string;
  onOpen: (value: CustomerProduct) => void;
  template: string;
  images: boolean;
  brandName: string;
  index: number;
}) {
  const [limit, setLimit] = useState(PUBLIC_PAGE_SIZE);
  return (
    <section
      className={styles.category}
      data-tone={index % 2 ? 'alternate' : 'base'}
      aria-labelledby={`catalog-heading-${category.id}`}
    >
      <header className={styles.categoryHeading}>
        <h2 id={`catalog-heading-${category.id}`}>{category.name}</h2>
        {template === 'garden' && <small>{brandName}</small>}
      </header>
      {category.description && <p className={styles.categoryDescription}>{category.description}</p>}
      <ul className={styles.products}>
        {category.products.slice(0, limit).map((product) => (
          <li key={product.id}>
            <button
              type="button"
              className={styles.product}
              onClick={() => onOpen(product)}
              aria-label={`${product.name} ${labels.details}`}
            >
              {images &&
                product.has_image &&
                ['editorial', 'bistro', 'market'].includes(template) && (
                  <PublicImage
                    src={`${mediaBasePath}/product/${menu.id}/${product.id}`}
                    alt=""
                    width={640}
                    className={styles.image}
                  />
                )}
              <span className={styles.copy}>
                <strong>{product.name}</strong>
                {product.description && (
                  <span className={styles.description}>{product.description}</span>
                )}
                {(!product.is_available || product.is_featured || product.tags.length > 0) && (
                  <span className={styles.tags}>
                    {!product.is_available && <span>{labels.soldOut}</span>}
                    {product.is_featured && <span>{labels.featured}</span>}
                    {product.tags.map((tag) => (
                      <span key={tag}>{labels.tags[tag]}</span>
                    ))}
                  </span>
                )}
              </span>
              <span className={styles.price}>
                {product.campaign_label && (
                  <>
                    <del>
                      {formatPrice(
                        product.original_price_minor ?? product.price_minor,
                        menu.snapshot.currency,
                        labels.locale,
                      )}
                    </del>
                    <small>{product.campaign_label}</small>
                  </>
                )}
                {formatPrice(product.price_minor, menu.snapshot.currency, labels.locale)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {category.products.length > limit && (
        <Button
          variant="light"
          type="button"
          className={styles.more}
          onClick={() => setLimit((n) => n + PUBLIC_PAGE_SIZE)}
        >
          {labels.more} ({category.products.length - limit})
        </Button>
      )}
    </section>
  );
}
