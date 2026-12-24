import data from './bahce-reference/menu.json';
import { PublicMenuShell } from '../../components/public-menu/shell';
import { MenuBrowser } from '../../components/public-menu/menu-browser';
import { BahceFooter } from '../../components/public-menu/bahce-footer';
import { DEFAULT_EXPERIENCE } from '../../lib/menu/experience';
import { businessInformationSchema } from '../../lib/auth/business-information';
import type { CustomerMenu } from '../../lib/menu/public';
const experience = {
  ...DEFAULT_EXPERIENCE,
  template: 'bahce' as const,
  bahce: {
    ...DEFAULT_EXPERIENCE.bahce,
    show_product_details: new URLSearchParams(location.search).get('details') !== 'off',
  },
};
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const menu: CustomerMenu = {
  id: id(1),
  snapshot: {
    schema_version: 1,
    name: "MMO'S Menü",
    description: '',
    currency: 'TRY',
    experience,
    categories: data.map((category, ci) => ({
      id: id(100 + ci),
      name: category.category,
      description: '',
      sort_order: ci,
      products: category.products.map((product, pi) => ({
        id: id(1000 + ci * 100 + pi),
        name: product.name,
        description: product.description ?? '',
        price_minor: Number(product.price.replace('₺', '')) * 100,
        has_image: false,
        ingredients: '',
        allergens:
          new URLSearchParams(location.search).has('allergens') && pi === 0
            ? ['Süt', 'Gluten', 'Özel alerjen']
            : [],
        tags: [],
        is_available: true,
        is_featured: false,
        sort_order: pi,
        option_groups: category.milkAlternatives
          ? [
              {
                id: id(10000 + ci * 100 + pi),
                name: 'Süt Alternatifleri',
                kind: 'addon',
                min_selections: 0,
                max_selections: 1,
                options: ['Badem sütü', 'Yulaf sütü', 'Hindistan cevizi sütü', 'Laktozsuz süt'].map(
                  (name, oi) => ({
                    id: id(100000 + ci * 1000 + pi * 10 + oi),
                    name,
                    price_minor: oi === 3 ? 0 : 5000,
                    is_available: true,
                  }),
                ),
              },
            ]
          : [],
      })),
    })),
  },
};
const business = businessInformationSchema.parse({
  company_name: "MMO'S",
  company_title: '',
  company_description: '',
  working_hours: '',
  company_address: 'Ahmet Yesevi, Gürvardar Sk. No: 4B/53, 16140 Nilüfer/Bursa',
  map_url:
    'https://www.google.com/maps/place//data=!4m2!3m1!1s0x14ca1300404f6ff5:0x2bdc92bae66e4e2a',
  social_links: [{ platform: 'Instagram', url: 'https://www.instagram.com/mmoscoffee/' }],
});
export function BahceReferenceFixture() {
  return (
    <PublicMenuShell experience={experience}>
      <MenuBrowser
        menus={[menu]}
        preview
        at="2026-10-23T12:00:00Z"
        mediaBasePath="/bahce-media"
        branding={{ name: "MMO'S", title: '', hasLogo: true, hasCover: false }}
        bahceFooter={<BahceFooter business={business} />}
      />
    </PublicMenuShell>
  );
}
