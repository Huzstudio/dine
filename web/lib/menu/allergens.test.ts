import test from 'node:test';
import assert from 'node:assert/strict';
import { allergenCodes, ALLERGENS } from './allergens.ts';
test('allergen declarations map to the shared, sorted 1–14 legend without duplicates', () => {
  assert.deepEqual(
    allergenCodes(['Süt', '7', 'Gluten', 'milk', 'Yumurta', 'Soya']).map((a) => a.code),
    [1, 3, 6, 7],
  );
  assert.equal(ALLERGENS.length, 14);
  assert.deepEqual(
    allergenCodes(['Süt (laktoz dahil)', 'Sulphites']).map((a) => a.code),
    [7, 12],
  );
});
test('unknown declarations are not guessed from product names or partial words', () => {
  assert.deepEqual(allergenCodes(['milkshake', 'fıstık', 'latte', 'unknown']), []);
  assert.deepEqual(allergenCodes([]), []);
});
