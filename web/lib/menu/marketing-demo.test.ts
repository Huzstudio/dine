import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleMenu } from '../site/demo-menu.ts';
import { menuSnapshotSchema } from './snapshot.ts';
import demoMessages from '../site/demo-messages.json' with { type: 'json' };
import messages from '../i18n/messages.json' with { type: 'json' };

test('the small client demo dictionary matches the authoritative translations', () => {
  for (const [key, value] of Object.entries(demoMessages)) {
    assert.deepEqual(value, messages[key as keyof typeof messages]);
  }
});
test('public marketing sample follows the actual menu contract without account or media data', () => {
  const menu = sampleMenu({
    name: 'Örnek işletme',
    product: 'Test ürünü',
    price: 24550,
    template: 'bistro',
  });
  assert.equal(menu.snapshot.categories[0].products[0].price_minor, 24550);
  assert.equal(menu.snapshot.categories[0].products[0].name, 'Test ürünü');
  assert.equal(menu.snapshot.experience?.template, 'bistro');
  assert.ok(menu.snapshot.description.includes('Örnek işletme'));
  const result = menuSnapshotSchema.safeParse({
    ...menu.snapshot,
    categories: menu.snapshot.categories.map((category) => ({
      ...category,
      products: category.products.map((product) => ({ ...product, image_key: '' })),
    })),
  });
  assert.equal(result.success, true, JSON.stringify(result.error));
  for (const product of menu.snapshot.categories.flatMap((category) => category.products)) {
    assert.equal(product.has_image, false);
    assert.equal(Object.hasOwn(product, 'image_key'), false);
    assert.equal(Object.hasOwn(product, 'owner_id'), false);
  }
});

test('Russian marketing preview translates sample content and retains the customer-menu schema', () => {
  const menu = sampleMenu({ locale: 'ru' });
  assert.match(menu.snapshot.name, /[А-Яа-яЁё]/);
  const result = menuSnapshotSchema.safeParse(menu.snapshot);
  assert.equal(result.success, true, JSON.stringify(result.error));
});
