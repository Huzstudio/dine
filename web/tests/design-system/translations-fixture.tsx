import { useState } from 'react';
import {
  TranslationFields,
  type TranslationEntity,
} from '@/components/menu/experience/translations';
import { experienceSchema, type MenuExperience } from '@/lib/menu/experience';
const entities: TranslationEntity[] = [
  {
    id: 'menu',
    name: 'Yalıbahçe Menü',
    kind: 'Menü',
    description: 'Deniz kenarında, günün her anına eşlik eden lezzetler.',
  },
  { id: 'category', name: 'Sıcak Kahveler', kind: 'Kategori' },
  {
    id: 'espresso',
    name: 'Espresso',
    kind: 'Ürün',
    description: 'Yoğun aromalı, kısa ve güçlü kahve.',
    ingredients: 'Kahve, su',
    allergens: [],
  },
  ...Array.from({ length: 22 }, (_, index) => ({
    id: `product-${index}`,
    name: `Kahve ${index + 1}`,
    kind: 'Ürün',
  })),
];
export function TranslationsFixture() {
  const [value, setValue] = useState<MenuExperience>({
    ...experienceSchema.parse({ languages: ['tr', 'en', 'ar'] }),
    translations: { en: { category: { name: 'Hot coffees' } } },
  });
  return (
    <main>
      <TranslationFields
        value={value}
        onChange={setValue}
        entities={location.search.includes('empty') ? [] : entities}
      />
    </main>
  );
}
