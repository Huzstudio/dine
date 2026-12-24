import { useState } from 'react';
import { BahceReferenceFixture } from './bahce-reference-fixture';
import { sampleMenu } from '../../lib/site/demo-menu';
import { ExperienceForm } from '../../components/menu/experience/form';
import { MenuBrowser } from '../../components/public-menu/menu-browser';
import { CatalogTemplate } from '../../components/public-menu/catalog-template';
import { TemplatePicker } from '../../components/menu/experience/template-picker';
import { PublicMenuShell } from '../../components/public-menu/shell';
import { ProductDetail } from '../../components/public-menu/product-detail';
import { DEFAULT_EXPERIENCE } from '../../lib/menu/experience';
import { MENU_TEMPLATES, type MenuTemplate } from '../../lib/menu/templates';
import { CUSTOMER_LABELS } from '../../lib/menu/customer-experience';
import type { CustomerMenu, CustomerProduct } from '../../lib/menu/public';
export function CatalogFixture() {
  const query = new URLSearchParams(location.search);
  const selection = query.get('catalog');
  const initial = MENU_TEMPLATES.find((t) => t.id === selection)?.id ?? 'editorial';
  const [template, setTemplate] = useState<MenuTemplate>(initial),
    [detail, setDetail] = useState<CustomerProduct | null>(null);
  const experience = {
    ...DEFAULT_EXPERIENCE,
    template,
    template_images: query.get('images') === 'true',
  };
  const menu: CustomerMenu = {
    id: '00000000-0000-4000-8000-000000000001',
    snapshot: {
      schema_version: 1,
      name: 'COFFEE & DRINKS',
      description: 'Fresh coffee, thoughtfully prepared.',
      currency: 'TRY',
      experience,
      categories: ['COFFEE', 'DRINKS', 'DESSERT'].map((name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index + 2}`,
        name,
        description: '',
        sort_order: index,
        products: [
          'Americano',
          'Cafe Latte',
          'Vanilla Latte',
          'Cappuccino',
          'Cold Brew',
          'Espresso',
        ].map((name, i) => ({
          id: `00000000-0000-4000-8000-0000000000${index}${i}`,
          name,
          description: query.get('images') === 'true' ? 'Freshly roasted, carefully prepared.' : '',
          price_minor: 22500,
          has_image: query.get('images') === 'true',
          ingredients: '',
          allergens: [],
          tags: [],
          is_available: true,
          is_featured: false,
          sort_order: i,
          option_groups: [],
        })),
      })),
    },
  };
  if (selection === 'bahce-reference') return <BahceReferenceFixture />;
  if (selection === 'thumbnail') {
    const selected =
      MENU_TEMPLATES.find((item) => item.id === query.get('template'))?.id ?? 'classic';
    const sample = sampleMenu({ template: selected });
    return (
      <PublicMenuShell experience={sample.snapshot.experience ?? DEFAULT_EXPERIENCE}>
        <div data-testid="template-thumbnail" data-template={selected}>
          <MenuBrowser
            menus={[sample]}
            at="2026-10-16T12:00:00Z"
            preview
            branding={{
              name: 'Mola',
              title: 'Güzel bir mola için.',
              hasLogo: false,
              hasCover: false,
            }}
          />
        </div>
      </PublicMenuShell>
    );
  }
  if (selection === 'browser')
    return (
      <PublicMenuShell experience={DEFAULT_EXPERIENCE}>
        <MenuBrowser
          menus={[
            {
              ...menu,
              snapshot: {
                ...menu.snapshot,
                experience: DEFAULT_EXPERIENCE,
                name: 'Legacy Classic',
              },
            },
            {
              ...menu,
              id: '00000000-0000-4000-8000-000000000099',
              snapshot: {
                ...menu.snapshot,
                name: 'Premium Editorial',
                experience: { ...experience, template: 'editorial' },
              },
            },
          ]}
          at="2026-10-16T12:00:00Z"
          preview
          branding={{ name: 'COFFEE', title: '', hasLogo: false, hasCover: false }}
        />
      </PublicMenuShell>
    );
  if (selection === 'settings')
    return (
      <main>
        <ExperienceForm
          menuId="00000000-0000-4000-8000-000000000001"
          updatedAt="2026-10-16T12:00:00Z"
          initial={DEFAULT_EXPERIENCE}
          entities={[]}
          products={[]}
          currency="TRY"
          paid
        />
      </main>
    );
  if (selection === 'picker')
    return (
      <main data-testid="catalog-picker">
        <TemplatePicker
          value={template}
          onChange={setTemplate}
          paid={query.get('paid') === 'true'}
        />
        <output>{template}</output>
      </main>
    );
  return (
    <PublicMenuShell experience={experience}>
      <div data-testid="catalog-menu">
        <CatalogTemplate
          menu={menu}
          categories={menu.snapshot.categories}
          labels={CUSTOMER_LABELS.tr}
          mediaBasePath="/fixture-media"
          branding={{
            name: 'COFFEE',
            title: 'Coffee & drinks',
            hasLogo: false,
            hasCover: false,
            address: '123 southern park',
            hours: 'Open from 8am - 8pm',
          }}
          onOpen={setDetail}
          languagePicker={null}
          menuPicker={null}
        />
        <ProductDetail
          mediaBasePath="/fixture-media"
          product={detail}
          labels={CUSTOMER_LABELS.tr}
          theme="public-experience"
          menuId={menu.id}
          currency="TRY"
          onClose={() => setDetail(null)}
        />
      </div>
    </PublicMenuShell>
  );
}
