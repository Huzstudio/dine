import { HeaderActionsFixture } from './header-actions-fixture';
import { DetailFilters } from '../../components/menu/detail-filters';
import { CategoryForm } from '../../components/menu/category-form';
import { Input, Select, Textarea, Button } from '../../components/ui';
import { NativeTablesFixture } from './native-tables-fixture';
import { ProductList } from '../../components/menu/product-list';
import { CategoryList } from '../../components/menu/category-list';
import { ProductFlags } from '../../components/menu/product-flags';
import { DetailTable, DetailTableHead } from '../../components/menu/detail-table';
import { useState } from 'react';
import { AnimatedDetails } from '../../components/ui/animated-details';
import { Checkbox } from '../../components/ui/checkbox';
import { SmoothScrollLink } from '../../components/ui/smooth-scroll-link';
import { BusinessSettingsFields } from '../../components/settings/business-settings-fields';
import loadingStyles from '../../components/dashboard/page-loading.module.css';
import { Spinner } from '../../components/ui/button';

export function InteractionFixture() {
  const [selected, setSelected] = useState(false);
  const [expanded, setExpanded] = useState(false);
  if (new URLSearchParams(location.search).get('interactions') === 'headers')
    return <HeaderActionsFixture />;
  if (new URLSearchParams(location.search).get('interactions') === 'native-tables')
    return <NativeTablesFixture />;
  if (new URLSearchParams(location.search).get('interactions') === 'lists') {
    const long = new URLSearchParams(location.search).has('long');
    const images = new URLSearchParams(location.search).get('images');
    const timestamp = '2026-10-20T12:00:00Z';
    const category = {
      id: 'category',
      name: long ? 'ÇokUzunKategoriAdıBoşluksuzMobilGörünümKontrolü' : 'Kahveler',
      description: '',
      is_visible: true,
      sort_order: 0,
      created_at: timestamp,
      updated_at: timestamp,
      product_count: 1,
    };
    const product = {
      ...category,
      id: 'espresso',
      category_id: category.id,
      name: long ? 'ÇokUzunÜrünAdıBoşluksuzMobilGörünümKontrolü' : 'Espresso',
      description: 'Yoğun aromalı kahve.',
      image_key: images ? 'coffee' : '',
      price_minor: 15000,
      is_available: true,
      is_featured: false,
      tags: [],
      allergens: [],
      ingredients: '',
    };
    return (
      <main style={{ maxWidth: 'none' }}>
        <div className="detail-toolbar">
          <DetailFilters filters={{ query: '', status: 'all' }} path="/menu" label="Kategori" />
          <CategoryForm menuId="menu" />
        </div>
        <div data-testid="control-family">
          <Button>Kaydet</Button>
          <Input aria-label="Ortak metin" />
          <Textarea aria-label="Ortak açıklama" />
          <Select aria-label="Ortak seçim" options={[{ value: 'a', label: 'Seçenek' }]} />
        </div>
        <DetailTable
          categoryTable
          columns={['Sıra', 'Kategori adı', 'Ürün sayısı', 'Statü', 'Oluşturulma tarihi']}
        >
          <CategoryList
            menuId="menu"
            categories={
              long ? [category, { ...category, id: 'hidden', is_visible: false }] : [category]
            }
            page={1}
            count={1}
          />
        </DetailTable>
        <DetailTable productTable columns={[]} showHeader={false}>
          <ProductList
            menuId="menu"
            categoryId="category"
            currency="TRY"
            previews={
              images
                ? {
                    coffee:
                      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" />',
                  }
                : {}
            }
            products={
              long || images === 'mixed'
                ? [product, { ...product, id: 'hidden-product', image_key: '', is_visible: false }]
                : [product]
            }
            page={1}
            count={1}
          />
        </DetailTable>
      </main>
    );
  }
  if (new URLSearchParams(location.search).get('interactions') === 'table')
    return (
      <DetailTable showHeader={false} columns={[]} productTable>
        <DetailTableHead
          productTable
          columns={[
            'Sıra',
            'Ürün görseli',
            'Ürün adı',
            'Ürün fiyatı',
            'Statü',
            'Oluşturulma tarihi',
          ]}
          selection={
            <Checkbox
              appearance="checkbox"
              aria-label="Bu sayfadaki ürünleri seç"
              checked={selected}
              onChange={(e) => setSelected(e.target.checked)}
            />
          }
        />
      </DetailTable>
    );
  if (new URLSearchParams(location.search).get('interactions') === 'loading')
    return (
      <div className="dashboard-shell">
        <aside
          data-expanded={expanded}
          style={{ background: 'var(--color-sidebar)', height: '100dvh', zIndex: 1000 }}
        >
          <button onClick={() => setExpanded(!expanded)}>Toggle sidebar</button>
        </aside>
        <div className={loadingStyles.loading} role="status">
          <Spinner />
        </div>
      </div>
    );
  return (
    <main>
      <form data-testid="product-flags-form">
        <ProductFlags />
      </form>
      <label>
        <Checkbox aria-label="Setting toggle" /> Setting toggle
      </label>
      <label>
        <Checkbox appearance="checkbox" aria-label="Select row" /> Select row
      </label>
      <AnimatedDetails data-testid="animated-details">
        <summary>Restoranını tanıt</summary>
        <div style={{ padding: '24px' }}>
          Restoran bilgileri <button>İncele</button>
        </div>
      </AnimatedDetails>
      <SmoothScrollLink href="#comparison">Compare plans</SmoothScrollLink>
      <form>
        <BusinessSettingsFields paid />
      </form>
      <section id="comparison" tabIndex={-1} style={{ marginTop: '1000px' }}>
        Comparison
      </section>
    </main>
  );
}
