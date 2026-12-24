import test from 'node:test';
import assert from 'node:assert/strict';
import { sharedCategoryAddons } from './category-addons.ts';

const milk = (name = 'Süt Alternatifleri', price = 5000) => ({
  id: name,
  name,
  kind: 'addon' as const,
  min_selections: 0,
  max_selections: 1,
  options: [{ id: 'milk', name: 'Badem sütü', price_minor: price, is_available: true }],
});
const category = (groups = [milk('Süt Alternatiflerii'), milk()]) => ({
  description: 'Süt Alternatifleri: Badem sütü +₺50',
  products: groups.map((group) => ({ option_groups: [group] })),
});

test('a renamed first product group retains the category-declared footer label without mutating products', () => {
  const input = category();
  const before = structuredClone(input);
  assert.deepEqual(
    sharedCategoryAddons(input).map((g) => g.name),
    ['Süt Alternatifleri'],
  );
  assert.deepEqual(input, before);
});

test('identical cold coffee groups still produce exactly one footer', () => {
  assert.equal(sharedCategoryAddons(category([milk(), milk()])).length, 1);
});

test('different prices, availability, selection rules or missing groups never become shared offers', () => {
  assert.deepEqual(sharedCategoryAddons(category([milk(), milk('Süt Alternatifleri', 6000)])), []);
  const unavailable = milk();
  unavailable.options[0].is_available = false;
  assert.deepEqual(sharedCategoryAddons(category([milk(), unavailable])), []);
  const required = milk();
  required.min_selections = 1;
  assert.deepEqual(sharedCategoryAddons(category([milk(), required])), []);
  const input = category();
  input.products[0].option_groups = [];
  assert.deepEqual(sharedCategoryAddons(input), []);
});

test('different group labels without an explicit category label stay product-specific', () => {
  assert.deepEqual(sharedCategoryAddons({ ...category(), description: 'Kahvelerimiz' }), []);
  assert.equal(sharedCategoryAddons({ ...category([milk(), milk()]), description: '' }).length, 1);
  assert.deepEqual(sharedCategoryAddons({ description: '', products: [] }), []);
});
