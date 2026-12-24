import { messageTranslator } from '../i18n/runtime.ts';
import messages from './demo-messages.json' with { type: 'json' };
import type { Locale } from '../i18n/config.ts';
import type { CustomerMenu } from '../menu/public.ts';
import type { MenuTemplate } from '../menu/templates.ts';
import { DEFAULT_EXPERIENCE } from '../menu/experience.ts';
/** Public, synthetic sample only. Never hydrate this from account or customer data. */
export function sampleMenu({
  name = 'Mola',
  product,
  price = 18000,
  template = 'brunch',
  locale = 'tr',
}: {
  name?: string;
  product?: string;
  price?: number;
  template?: MenuTemplate;
  locale?: Locale;
} = {}): CustomerMenu {
  const t = messageTranslator(
    locale,
    Object.fromEntries(Object.entries(messages).map(([key, values]) => [key, values[locale]])),
  );
  // The synthetic preview uses the existing customer-menu label languages.
  const menuLocale = locale === 'ru' ? 'en' : locale;
  return {
    id: '10000000-0000-4000-8000-000000000001',
    snapshot: {
      schema_version: 1,
      name: t('Mevsim menüsü'),
      description: `${name} · ${t('Taze malzemeler, güzel bir mola.')}`,
      currency: 'TRY',
      experience: {
        ...DEFAULT_EXPERIENCE,
        default_language: menuLocale,
        languages: [menuLocale],
        template,
        template_images: false,
      },
      categories: [
        {
          id: '10000000-0000-4000-8000-000000000002',
          name: t('Mutfağımızdan'),
          description: t('Her gün, özenle.'),
          products: [
            {
              id: '10000000-0000-4000-8000-000000000003',
              name: product ?? t('Günün çorbası'),
              description: t('Mevsim sebzeleriyle, günlük hazırlanır.'),
              price_minor: price,
              has_image: false,
              ingredients: t('Mevsim sebzeleri, zeytinyağı'),
              allergens: [],
              tags: [],
              is_available: true,
              is_featured: false,
              option_groups: [],
            },
            {
              id: '10000000-0000-4000-8000-000000000004',
              name: t('Fırından sebzeli focaccia'),
              description: t('Fesleğen, közlenmiş sebzeler ve taze ekmek.'),
              price_minor: 26000,
              has_image: false,
              ingredients: t('Buğday unu, mevsim sebzeleri'),
              allergens: ['Gluten'],
              tags: [],
              is_available: true,
              is_featured: false,
              option_groups: [],
            },
          ],
        },
        {
          id: '10000000-0000-4000-8000-000000000005',
          name: t('Bir fincan mola'),
          description: t('Sohbete eşlik etsin.'),
          products: [
            {
              id: '10000000-0000-4000-8000-000000000006',
              name: t('Flat white'),
              description: t('Espresso ve kadifemsi süt.'),
              price_minor: 14500,
              has_image: false,
              ingredients: t('Kahve, süt'),
              allergens: [t('Süt')],
              tags: [],
              is_available: true,
              is_featured: false,
              option_groups: [],
            },
          ],
        },
      ],
    },
  };
}
