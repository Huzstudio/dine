import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayPrice, numericPrice } from './price-input.ts';
import { decimalToMinor } from './management.ts';
test('Turkish price formatting preserves integer cents and strips non-numeric input', () => {
  assert.equal(displayPrice('1000'), '1.000');
  assert.equal(displayPrice('1000000,50'), '1.000.000,50');
  assert.equal(numericPrice('1.000.000,50₺'), '1000000,50');
  assert.equal(numericPrice('abc'), '');
  assert.equal(numericPrice('100a0'), '1000');
  assert.equal(numericPrice('0001,234'), '1,23');
  assert.equal(decimalToMinor(numericPrice('1.000,50')), 100050);
  assert.equal(displayPrice(''), '');
});
test('English amount entry displays English separators and submits canonical integer cents', () => {
  assert.equal(displayPrice('1000000,50', 'en'), '1,000,000.50');
  assert.equal(numericPrice('1,000,000.50', 'en'), '1000000,50');
  assert.equal(decimalToMinor(numericPrice('1,000.50', 'en')), 100050);
  assert.equal(numericPrice('0.', 'en'), '0,');
  assert.equal(displayPrice('0,', 'en'), '0.');
  assert.equal(displayPrice('', 'en'), '');
});
