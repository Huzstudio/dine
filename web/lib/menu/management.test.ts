import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bulkUpdateSchema,
  decimalToMinor,
  minorToDecimal,
  pageNumber,
  percentageToBasisPoints,
  saveProductSchema,
} from './management.ts';
const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
test('decimal price parsing uses exact minor units and rejects ambiguous input', () => {
  assert.equal(decimalToMinor('125,50'), 12550);
  assert.equal(decimalToMinor('0.29'), 29);
  assert.equal(decimalToMinor(' 10 '), 1000);
  assert.equal(decimalToMinor('9999999.99'), 999999999);
  for (const invalid of ['', '-1', '1e2', '1,234', 'NaN', '1 000', '10.20.30', '10000000'])
    assert.throws(() => decimalToMinor(invalid));
  assert.equal(minorToDecimal(29), '0.29');
  assert.equal(minorToDecimal(12550), '125.50');
});
test('bulk percentage arithmetic is represented as bounded basis points', () => {
  assert.equal(percentageToBasisPoints('-5,25'), -525);
  assert.equal(percentageToBasisPoints('10.5'), 1050);
  for (const invalid of ['-100.01', '1000.01', 'ten', ''])
    assert.throws(() => percentageToBasisPoints(invalid));
  assert.equal(
    bulkUpdateSchema.safeParse({ menu_id: id, ids: [id, id], price_mode: 'set', price_value: 100 })
      .success,
    false,
  );
  assert.equal(
    bulkUpdateSchema.safeParse({ menu_id: id, ids: [id], price_mode: 'none', price_value: 0 })
      .success,
    false,
  );
});
test('product groups require real choices and consistent selection limits', () => {
  const base = { category_id: id, name: 'Meal', price_minor: 100 };
  const option = { name: 'Large', price_minor: 200 };
  assert.equal(
    saveProductSchema.safeParse({
      ...base,
      option_groups: [{ name: 'Size', kind: 'portion', options: [] }],
    }).success,
    false,
  );
  assert.equal(
    saveProductSchema.safeParse({
      ...base,
      option_groups: [{ name: 'Size', kind: 'portion', max_selections: 2, options: [option] }],
    }).success,
    false,
  );
  assert.equal(
    saveProductSchema.safeParse({
      ...base,
      option_groups: [
        { name: 'Extras', kind: 'addon', min_selections: 2, max_selections: 2, options: [option] },
      ],
    }).success,
    false,
  );
  assert.equal(saveProductSchema.safeParse({ ...base, restaurant_id: id }).success, false);
  assert.equal(
    saveProductSchema.parse({
      ...base,
      option_groups: [{ name: 'Size', kind: 'portion', min_selections: 1, options: [option] }],
    }).option_groups.length,
    1,
  );
});
test('pagination inputs are bounded and malformed values cannot cause giant offsets', () => {
  assert.equal(pageNumber('-1'), 1);
  assert.equal(pageNumber('0'), 1);
  assert.equal(pageNumber('2'), 2);
  assert.equal(pageNumber('100000000000'), 1);
  assert.equal(pageNumber(['2']), 1);
});
