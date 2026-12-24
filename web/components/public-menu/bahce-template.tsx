'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useCustomerLabels } from './language-context';
import type { CustomerMenu, CustomerProduct } from '@/lib/menu/public';
import type { CustomerLabels } from '@/lib/menu/customer-experience';
import type { MenuExperience } from '@/lib/menu/experience';
import { BahceAllergenCodes, BahceAllergenInfo } from './bahce-allergen-info';
import { allergenCodes } from '@/lib/menu/allergens';
import { ProductCard } from './product-card';
import { PublicImage } from './media';
import { sharedCategoryAddons } from '@/lib/menu/category-addons';
export type MenuBranding = {
  name: string;
  title: string;
  description?: string;
  address?: string;
  hours?: string;
  hasLogo: boolean;
  hasCover: boolean;
};
export function BahceCover({
  branding,
  mediaBasePath,
  children,
  explore,
  visibility,
}: {
  branding: MenuBranding;
  mediaBasePath: string;
  children: ReactNode;
  explore: string;
  visibility: MenuExperience['bahce'];
}) {
  const labels = useCustomerLabels();
  const showCover = branding.hasCover && visibility.show_cover;
  const showLogo = branding.hasLogo && visibility.show_logo;
  return (
    <header className={`bahce-cover ${showCover ? 'bahce-cover--photo' : ''}`}>
      {showCover && (
        <PublicImage
          src={`${mediaBasePath}/cover`}
          alt=""
          width={1280}
          priority
          className="bahce-cover-image"
        />
      )}
      <div className="bahce-cover-inner">
        <div className="bahce-language">{children}</div>
        <div className="bahce-cover-branding">
          {showLogo && (
            <PublicImage
              src={`${mediaBasePath}/logo`}
              alt={`${branding.name} — ${labels.logo}`}
              width={640}
              priority
              className="bahce-cover-logo"
            />
          )}
          {!showLogo && visibility.show_name && <h1>{branding.name}</h1>}
          {!showLogo && visibility.show_title && branding.title && (
            <p className="bahce-cover-title">{branding.title}</p>
          )}
          {visibility.show_description && branding.description && (
            <p className="bahce-cover-description public-preserve-lines">{branding.description}</p>
          )}
        </div>
      </div>
      <a className="bahce-explore" href="#menu">
        {explore}
        <span aria-hidden="true">↓</span>
      </a>
    </header>
  );
}

export function bahcePrice(value: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value / 100);
}
function BahceCategory({
  category,
  menu,
  labels,
  mediaBasePath,
  onOpen,
  brandName,
  index,
  onAllergens,
}: {
  category: CustomerMenu['snapshot']['categories'][number];
  brandName: string;
  index: number;
  onAllergens: () => void;
  menu: CustomerMenu;
  labels: CustomerLabels;
  mediaBasePath: string;
  onOpen: (product: CustomerProduct) => void;
}) {
  const addons = sharedCategoryAddons(category);
  const repeatedAddonDescription = addons.some((group) =>
    category.description.startsWith(`${group.name}:`),
  );
  return (
    <section
      className="bahce-category"
      data-bahce-tone={index % 2 ? 'paper' : 'ink'}
      id={`bahce-category-${category.id}`}
      aria-labelledby={`category-${category.id}`}
    >
      <header className={`bahce-sticky-heading ${index % 2 ? 'is-paper' : ''}`}>
        <div>
          <h3 id={`category-${category.id}`}>{category.name.toLocaleUpperCase(labels.locale)}</h3>
          <small>{brandName}</small>
        </div>
      </header>
      <div className="bahce-category-inner">
        {category.description && !repeatedAddonDescription && (
          <p className="bahce-category-description">{category.description}</p>
        )}
        <ul className="bahce-product-list">
          {category.products.map((product) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                labels={labels}
                currency={menu.snapshot.currency}
                mediaBasePath={mediaBasePath}
                menuId={menu.id}
                onOpen={onOpen}
                editorial
                allergenInfo={
                  allergenCodes(product.allergens).length ? (
                    <BahceAllergenCodes
                      values={product.allergens}
                      labels={labels}
                      onOpen={onAllergens}
                    />
                  ) : undefined
                }
                detailsEnabled={menu.snapshot.experience?.bahce.show_product_details ?? true}
              />
            </li>
          ))}
        </ul>
        {addons.map((group) => (
          <aside className="bahce-addons" key={group.id} aria-label={group.name}>
            <h4>{group.name}</h4>
            <div>
              {group.options
                .filter((option) => option.is_available)
                .map((option) => (
                  <span key={option.id}>
                    {option.name} +
                    {bahcePrice(option.price_minor, menu.snapshot.currency, labels.locale)}
                  </span>
                ))}
            </div>
          </aside>
        ))}
      </div>
    </section>
  );
}
export function BahceCategories({
  categories,
  menu,
  labels,
  mediaBasePath,
  onOpen,
  brandName,
  footer,
}: {
  categories: CustomerMenu['snapshot']['categories'];
  menu: CustomerMenu;
  labels: CustomerLabels;
  mediaBasePath: string;
  onOpen: (product: CustomerProduct) => void;
  brandName: string;
  footer?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [allergensOpen, setAllergensOpen] = useState(false);
  useEffect(() => {
    const container = root.current;
    const shell = container?.closest<HTMLElement>('.public-menu-page');
    if (!container || !shell) return;
    const existingMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const meta = existingMeta ?? document.createElement('meta');
    const previousTheme = meta.content;
    const previousTone = shell.dataset.bahceTone;
    if (!existingMeta) {
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    const style = getComputedStyle(container);
    const colors = {
      ink: style.getPropertyValue('--bahce-yellow').trim(),
      paper: style.getPropertyValue('--bahce-cyan').trim(),
    };
    function updateTone(tone: string) {
      const current = tone === 'paper' ? 'paper' : 'ink';
      if (shell!.dataset.bahceTone === current) return;
      shell!.dataset.bahceTone = current;
      meta.content = colors[current];
    }
    updateTone('ink');
    let observer: IntersectionObserver;
    function observe() {
      observer?.disconnect();
      // Only category crossings trigger this observer; scrolling needs no JS layout reads.
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries)
            if (entry.isIntersecting)
              updateTone((entry.target as HTMLElement).dataset.bahceTone ?? 'ink');
        },
        { rootMargin: `0px 0px -${Math.max(0, window.innerHeight - 1)}px 0px` },
      );
      container!.querySelectorAll('[data-bahce-tone]').forEach((node) => observer.observe(node));
      const cover = shell!.querySelector('.bahce-cover');
      if (cover) observer.observe(cover);
    }
    observe();
    window.addEventListener('resize', observe);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', observe);
      if (previousTone === undefined) delete shell.dataset.bahceTone;
      else shell.dataset.bahceTone = previousTone;
      if (existingMeta) meta.content = previousTheme;
      else meta.remove();
    };
  }, [categories]);
  return (
    <div className="bahce-categories" ref={root}>
      <div className="bahce-category-content">
        {categories.map((category, index) => (
          <BahceCategory
            key={category.id}
            brandName={brandName}
            index={index}
            onAllergens={() => setAllergensOpen(true)}
            category={category}
            menu={menu}
            labels={labels}
            mediaBasePath={mediaBasePath}
            onOpen={onOpen}
          />
        ))}
      </div>
      <BahceAllergenInfo open={allergensOpen} onOpenChange={setAllergensOpen} labels={labels} />
      <div data-bahce-tone={categories.length % 2 ? 'paper' : 'ink'}>{footer}</div>
    </div>
  );
}
