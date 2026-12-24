import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMenuSnapshot, menuSnapshotSchema } from './snapshot.ts';
import { categoryInputSchema, menuInputSchema, productInputSchema } from './validation.ts';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const menu = menuInputSchema.parse({ name: 'Menü' });
const category = (n: number, visible = true) => ({
  ...categoryInputSchema.parse({ name: `Kategori ${n}`, is_visible: visible, sort_order: n }),
  id: id(n),
});
const product = (n: number, categoryId: number, visible = true) => ({
  ...productInputSchema.parse({
    name: `Ürün ${n}`,
    category_id: id(categoryId),
    price_minor: 100,
    is_visible: visible,
  }),
  id: id(n),
});

test('snapshots exclude hidden categories/products and orphan data', () => {
  const snapshot = buildMenuSnapshot(
    menu,
    [category(2, false), category(1)],
    [product(3, 1), product(4, 1, false), product(5, 2), product(6, 99)],
    [],
    [],
  );
  assert.equal(snapshot.categories.length, 1);
  assert.deepEqual(
    snapshot.categories[0].products.map((item) => item.id),
    [id(3)],
  );
  assert.equal('is_visible' in snapshot.categories[0], false);
  assert.equal('category_id' in snapshot.categories[0].products[0], false);
  assert.equal('sort_order' in snapshot.categories[0], false);
});
test('snapshots preserve availability and cannot be changed by later draft edits', () => {
  const draft = product(3, 1);
  draft.is_available = false;
  const snapshot = buildMenuSnapshot(menu, [category(1)], [draft], [], []);
  draft.name = 'Changed draft';
  draft.tags.push('vegan');
  assert.equal(snapshot.categories[0].products[0].name, 'Ürün 3');
  assert.equal(snapshot.categories[0].products[0].is_available, false);
  assert.deepEqual(snapshot.categories[0].products[0].tags, []);
});
test('inactive menus and unknown snapshot versions are rejected', () => {
  assert.throws(() => buildMenuSnapshot({ ...menu, is_active: false }, [], [], [], []));
  assert.equal(
    menuSnapshotSchema.safeParse({ schema_version: 2, ...menu, categories: [] }).success,
    false,
  );
});
