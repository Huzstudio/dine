import assert from 'node:assert/strict';
import test from 'node:test';
import {
  categoryInputSchema,
  menuInputSchema,
  optionGroupInputSchema,
  priceMinorSchema,
  productInputSchema,
} from './validation.ts';

const categoryId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
test('menu forms cannot submit tenant identity or server timestamps', () => {
  assert.equal(
    menuInputSchema.safeParse({ name: 'Menü', restaurant_id: categoryId }).success,
    false,
  );
  assert.equal(menuInputSchema.safeParse({ name: 'Menü', created_at: 'now' }).success, false);
  assert.equal(menuInputSchema.parse({ name: '  Menü  ' }).name, 'Menü');
  assert.equal(menuInputSchema.safeParse({ name: '   ' }).success, false);
  assert.equal(menuInputSchema.safeParse({ name: 'Menü', currency: 'try' }).success, false);
  assert.equal(categoryInputSchema.safeParse({ name: 'A', sort_order: -1 }).success, false);
});
test('prices use bounded integer minor units instead of floating point values', () => {
  for (const invalid of [-1, 12.5, Infinity, NaN, 1_000_000_000, '1250'])
    assert.equal(priceMinorSchema.safeParse(invalid).success, false);
  assert.equal(priceMinorSchema.parse(0), 0);
  assert.equal(priceMinorSchema.parse(1250), 1250);
});
test('products validate contents, image references and supported tags', () => {
  const base = { category_id: categoryId, name: 'Ürün', price_minor: 100 };
  assert.equal(productInputSchema.safeParse({ ...base, tags: ['unsupported'] }).success, false);
  assert.equal(
    productInputSchema.safeParse({ ...base, image_key: 'https://example.com/image.png' }).success,
    false,
  );
  assert.equal(
    productInputSchema.safeParse({ ...base, allergens: Array(31).fill('milk') }).success,
    false,
  );
  assert.equal(productInputSchema.safeParse({ ...base, allergens: [''] }).success, false);
  assert.equal(productInputSchema.safeParse({ ...base, category_id: 'fake' }).success, false);
  assert.equal(productInputSchema.parse(base).is_visible, true);
});
test('option groups enforce consistent minimum and maximum selections', () => {
  assert.equal(
    optionGroupInputSchema.safeParse({
      name: 'Boyut',
      kind: 'portion',
      min_selections: 2,
      max_selections: 1,
    }).success,
    false,
  );
  assert.equal(
    optionGroupInputSchema.safeParse({ name: 'Ekstra', kind: 'addon', max_selections: 31 }).success,
    false,
  );
  assert.equal(optionGroupInputSchema.parse({ name: 'Ekstra', kind: 'addon' }).min_selections, 0);
});
