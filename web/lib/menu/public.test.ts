import assert from 'node:assert/strict';
import test from 'node:test';
import {
  customerMenu,
  filterCategories,
  productImageKey,
  publicMediaPath,
  publicMediaWidth,
  searchText,
} from './public.ts';
import { buildMenuSnapshot } from './snapshot.ts';
import { menuInputSchema, categoryInputSchema, productInputSchema } from './validation.ts';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const snapshot = buildMenuSnapshot(
  menuInputSchema.parse({ name: 'Menü' }),
  [{ id: id(1), ...categoryInputSchema.parse({ name: 'İçecekler' }) }],
  [
    {
      id: id(2),
      ...productInputSchema.parse({
        name: 'Ihlamur Çayı',
        category_id: id(1),
        price_minor: 1000,
        ingredients: 'Limon',
        tags: ['vegan'],
        is_available: false,
      }),
    },
    {
      id: id(3),
      ...productInputSchema.parse({
        name: 'Sütlü kahve',
        category_id: id(1),
        price_minor: 1200,
        tags: ['vegetarian'],
      }),
    },
  ],
  [],
  [],
);
test('Turkish search matches category, name and ingredients without changing the snapshot', () => {
  assert.equal(searchText('İÇECEK ÇĞÖŞÜ ı'), 'icecek cgosu i');
  assert.equal(filterCategories(snapshot, 'icecek limon', ['vegan'])[0].products[0].id, id(2));
  assert.equal(filterCategories(snapshot, 'kahve', ['vegan']).length, 0);
  assert.equal(filterCategories(snapshot, '', ['vegan', 'vegetarian']).length, 0);
  assert.equal(snapshot.categories[0].products.length, 2);
  assert.equal(filterCategories(snapshot, 'ihlamur', [])[0].products[0].is_available, false);
});
test('public media permits only product IDs or fixed brand assets and bounded widths', () => {
  assert.equal(publicMediaPath(['logo']), true);
  assert.equal(publicMediaPath(['product', id(1), id(2)]), true);
  for (const path of [
    ['../logo'],
    ['product', id(1)],
    ['product', id(1), 'bad'],
    ['cover', 'extra'],
    ['draft'],
  ])
    assert.equal(publicMediaPath(path), false);
  for (const width of ['0', '1000000', '0320', '640.0', 'abc'])
    assert.equal(publicMediaWidth(width), null);
  assert.equal(publicMediaWidth(null), 640);
  assert.equal(publicMediaWidth('320'), 320);
  assert.equal(productImageKey(snapshot, id(99)), null);
});

test('customer payload replaces private image references with a boolean', () => {
  const input = structuredClone(snapshot);
  input.categories[0].products[0].image_key = `dine/${id(10)}/product/${id(11)}.webp`;
  const output = customerMenu({ id: id(20), snapshot: input });
  assert.equal(output.snapshot.categories[0].products[0].has_image, true);
  assert.equal('image_key' in output.snapshot.categories[0].products[0], false);
  assert.equal(JSON.stringify(output).includes('dine/'), false);
  assert.equal(input.categories[0].products[0].image_key.startsWith('dine/'), true);
});
