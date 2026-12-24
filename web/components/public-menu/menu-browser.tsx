'use client';
import { useCustomerLanguage } from './language-context';
import { AnimatedDetails } from '@/components/ui/animated-details';
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Select } from '@/components/ui/select';
import {
  filterCategories,
  PUBLIC_PAGE_SIZE,
  type CustomerMenu,
  type ProductTag,
  type CustomerProduct,
} from '@/lib/menu/public';
import { PRODUCT_TAGS } from '@/lib/menu/validation';
import { ProductDetail } from './product-detail';
import { ProductCard } from './product-card';
import { BahceCover, BahceCategories, type MenuBranding } from './bahce-template';
import { CatalogTemplate } from './catalog-template';
import { isCatalogTemplate } from '@/lib/menu/templates';
import catalogStyles from './catalog-template.module.css';
import { LanguageFlags } from './language-flags';
import {
  DEFAULT_EXPERIENCE,
  LANGUAGES,
  brandForeground,
  menuIsScheduled,
  languageSchema,
} from '@/lib/menu/experience';
import {
  localizeMenu,
  customerTheme,
  CUSTOMER_LABELS,
  bahceAccentStyles,
} from '@/lib/menu/customer-experience';

export function MenuBrowser({
  menus,
  mediaBasePath = '/media',
  preview = false,
  at,
  branding,
  headingAs = 'h1',
  embedded = false,
  bahceFooter,
}: {
  menus: CustomerMenu[];
  mediaBasePath?: string;
  preview?: boolean;
  at: string;
  branding?: MenuBranding;
  headingAs?: 'h1' | 'h2';
  embedded?: boolean;
  bahceFooter?: ReactNode;
}) {
  const [localLanguage, setLocalLanguage] = useState(
    menus[0]?.snapshot.experience?.default_language ?? 'tr',
  );
  const context = useCustomerLanguage();
  const language = context?.language ?? localLanguage;
  const setLanguage = context?.setLanguage ?? setLocalLanguage;
  const [now, setNow] = useState(() => new Date(at));
  useEffect(() => {
    const current = Date.now();
    const boundaries = menus
      .flatMap((menu) =>
        (menu.snapshot.experience?.campaigns ?? []).flatMap((c) => [
          Date.parse(c.starts_at),
          Date.parse(c.ends_at),
        ]),
      )
      .filter((time) => time > current);
    const next = Math.min(current + (60000 - (current % 60000)), ...boundaries);
    const timer = setTimeout(() => setNow(new Date()), Math.max(1, next - current));
    return () => clearTimeout(timer);
  }, [menus, now]);
  const [selectedMenu, setSelectedMenu] = useState(menus[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [tags, setTags] = useState<ProductTag[]>([]);
  const [limit, setLimit] = useState(PUBLIC_PAGE_SIZE);
  const [detail, setDetail] = useState<CustomerProduct | null>(null);
  const deferredSearch = useDeferredValue(search);
  const source = menus.find((item) => item.id === selectedMenu) ?? menus[0];
  const experience = source?.snapshot.experience ?? DEFAULT_EXPERIENCE;
  const activeLanguage = experience.languages.includes(language)
    ? language
    : experience.default_language;
  const labels = CUSTOMER_LABELS[activeLanguage];
  useEffect(() => {
    if (context && language !== activeLanguage) context.setLanguage(activeLanguage);
  }, [context, language, activeLanguage]);
  const menu = useMemo(
    () =>
      source && (preview || menuIsScheduled(experience, now))
        ? localizeMenu(source, activeLanguage, now)
        : undefined,
    [source, experience, activeLanguage, now, preview],
  );
  const selectedProduct =
    ((experience.template !== 'bahce' || experience.bahce.show_product_details) &&
      detail &&
      menu?.snapshot.categories.flatMap((c) => c.products).find((p) => p.id === detail.id)) ||
    null;
  const categories = useMemo(
    () => (menu ? filterCategories(menu.snapshot, deferredSearch, tags) : []),
    [menu, deferredSearch, tags],
  );
  if (!menu)
    return (
      <section id="menu" className="public-empty" aria-labelledby="empty-menu-title">
        <Text as="h2" variant="heading" id="empty-menu-title">
          {labels.preparing}
        </Text>
        <p>{labels.preparingDescription}</p>
      </section>
    );
  const category = categories.find((item) => item.id === categoryId) ?? categories[0];
  function resetView() {
    setCategoryId('');
    setLimit(PUBLIC_PAGE_SIZE);
    setDetail(null);
  }
  const editorial = experience.template === 'bahce';
  const languagePicker = editorial
    ? experience.languages.length > 1 && (
        <LanguageFlags
          languages={experience.languages}
          activeLanguage={activeLanguage}
          onChange={(value) => {
            setLanguage(value);
            resetView();
          }}
        />
      )
    : experience.languages.length > 1 && (
        <Select
          aria-label={labels.language}
          value={activeLanguage}
          options={LANGUAGES.filter((item) => experience.languages.includes(item.value))}
          onValueChange={(value) => {
            setLanguage(languageSchema.parse(value));
            resetView();
          }}
        />
      );
  if (isCatalogTemplate(experience.template))
    return (
      <section
        id="menu"
        lang={activeLanguage}
        dir={activeLanguage === 'ar' ? 'rtl' : 'ltr'}
        className={catalogStyles.content}
        aria-label={labels.menu}
      >
        <CatalogTemplate
          headingAs={headingAs}
          embedded={embedded}
          menu={menu}
          categories={categories}
          labels={labels}
          mediaBasePath={mediaBasePath}
          branding={branding}
          onOpen={setDetail}
          languagePicker={languagePicker}
          menuPicker={
            menus.length > 1 ? (
              <Select
                aria-label={labels.menus}
                value={menu.id}
                options={menus.map((item) => ({ value: item.id, label: item.snapshot.name }))}
                onValueChange={(id) => {
                  setSelectedMenu(id);
                  resetView();
                }}
              />
            ) : null
          }
        />
        <ProductDetail
          mediaBasePath={mediaBasePath}
          product={selectedProduct}
          labels={labels}
          theme={customerTheme(experience)}
          menuId={menu.id}
          currency={menu.snapshot.currency}
          onClose={() => setDetail(null)}
        />
      </section>
    );
  return (
    <>
      {editorial && branding && (
        <BahceCover
          branding={branding}
          mediaBasePath={mediaBasePath}
          explore={labels.explore}
          visibility={experience.bahce}
        >
          {languagePicker}
        </BahceCover>
      )}
      <section
        id="menu"
        lang={activeLanguage}
        dir={activeLanguage === 'ar' ? 'rtl' : 'ltr'}
        className={`public-menu-content ${customerTheme(experience)}`}
        style={
          {
            '--public-brand': experience.brand_color,
            '--public-brand-text': brandForeground(experience.brand_color),
            ...bahceAccentStyles(experience),
          } as CSSProperties
        }
        aria-label={labels.menu}
      >
        {(!editorial || !branding) && languagePicker}
        {menus.length > 1 && (
          <nav className="public-menu-switch" aria-label={labels.menus}>
            {menus.map((item) => (
              <Button
                key={item.id}
                variant={item.id === menu.id ? 'primary' : 'light'}
                aria-pressed={item.id === menu.id}
                onClick={() => {
                  setSelectedMenu(item.id);
                  resetView();
                }}
              >
                {item.snapshot.name}
              </Button>
            ))}
          </nav>
        )}
        {!editorial && (
          <div className="public-menu-heading">
            <Text as="h2" variant="heading">
              {menu.snapshot.name}
            </Text>
            {menu.snapshot.description && <p>{menu.snapshot.description}</p>}
          </div>
        )}
        {!editorial && (
          <AnimatedDetails className="public-menu-tools" open>
            <summary>{labels.search}</summary>
            <div className="public-search">
              <label htmlFor="menu-search">{labels.search}</label>
              <Input
                id="menu-search"
                controlSize="large"
                surface={experience.theme === 'dark' ? 'customer' : 'default'}
                type="search"
                placeholder={labels.placeholder}
                value={search}
                maxLength={160}
                onChange={(event) => {
                  setSearch(event.target.value);
                  resetView();
                }}
              />
            </div>
            <div className="public-filters" role="group" aria-label={labels.filters}>
              {PRODUCT_TAGS.map((tag) => (
                <Button
                  variant="light"
                  key={tag}
                  aria-pressed={tags.includes(tag)}
                  onClick={() => {
                    setTags((current) =>
                      current.includes(tag)
                        ? current.filter((item) => item !== tag)
                        : [...current, tag],
                    );
                    resetView();
                  }}
                >
                  {labels.tags[tag]}
                </Button>
              ))}
              {(search || tags.length > 0) && (
                <Button
                  variant="light"
                  onClick={() => {
                    setSearch('');
                    setTags([]);
                    resetView();
                  }}
                >
                  {labels.clear}
                </Button>
              )}
            </div>
            <p className="public-result-count" role="status" aria-live="polite">
              {categories.reduce((total, item) => total + item.products.length, 0)}{' '}
              {labels.products}
              {search || tags.length ? ` ${labels.found}` : ''}
            </p>
          </AnimatedDetails>
        )}
        {categories.length > 0 ? (
          editorial ? (
            <BahceCategories
              footer={bahceFooter}
              categories={categories}
              menu={menu}
              labels={labels}
              mediaBasePath={mediaBasePath}
              onOpen={setDetail}
              brandName={branding?.name ?? menu.snapshot.name}
            />
          ) : (
            <>
              <nav className="public-category-nav" aria-label={labels.categories}>
                {categories.map((item) => (
                  <Button
                    key={item.id}
                    variant={category?.id === item.id ? 'primary' : 'light'}
                    aria-pressed={category?.id === item.id}
                    onClick={() => {
                      setCategoryId(item.id);
                      setLimit(PUBLIC_PAGE_SIZE);
                    }}
                  >
                    {item.name}{' '}
                    <span className="public-category-count">{item.products.length}</span>
                  </Button>
                ))}
              </nav>
              {category && (
                <section aria-labelledby={`category-${category.id}`} className="public-category">
                  <Text as="h3" variant="heading" id={`category-${category.id}`}>
                    {category.name}
                  </Text>
                  {category.description && <p>{category.description}</p>}
                  <ul className="public-product-grid">
                    {category.products.slice(0, limit).map((product) => (
                      <li key={product.id}>
                        <ProductCard
                          product={product}
                          labels={labels}
                          currency={menu.snapshot.currency}
                          mediaBasePath={mediaBasePath}
                          menuId={menu.id}
                          onOpen={setDetail}
                        />
                      </li>
                    ))}
                  </ul>
                  {category.products.length > limit && (
                    <Button
                      variant="light"
                      className="public-load-more"
                      onClick={() => setLimit((current) => current + PUBLIC_PAGE_SIZE)}
                    >
                      {labels.more} ({category.products.length - limit})
                    </Button>
                  )}
                </section>
              )}
            </>
          )
        ) : (
          <div className="public-empty">
            <h3>{search || tags.length ? labels.empty : labels.noProducts}</h3>
            <p>{search || tags.length ? labels.tryAgain : labels.otherMenus}</p>
          </div>
        )}
        <ProductDetail
          mediaBasePath={mediaBasePath}
          product={selectedProduct}
          labels={labels}
          theme={customerTheme(experience)}
          menuId={menu.id}
          currency={menu.snapshot.currency}
          onClose={() => setDetail(null)}
        />
      </section>
    </>
  );
}
