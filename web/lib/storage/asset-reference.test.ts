import assert from 'node:assert/strict';
import test from 'node:test';
import { assetProvider, dineAssetPath } from './asset-reference.ts';

const owner = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const other = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const object = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
test('storage references identify the provider without guessing or moving old objects', () => {
  assert.equal(assetProvider(`${owner}/logo/${object}.svg`, owner, 'logo'), 'r2');
  assert.equal(assetProvider(`onboarding/${owner}/cover/${object}.webp`, owner, 'cover'), 'r2');
  assert.equal(assetProvider(`dine/${owner}/logo/${object}.svg`, owner, 'logo'), 'dine');
  assert.equal(assetProvider(`dine/${other}/logo/${object}.webp`, owner, 'logo'), null);
});
test('Dine references reject traversal, wrong kind, invalid UUIDs and disallowed extensions', () => {
  for (const path of [
    `dine/${owner}/cover/${object}.svg`,
    `dine/${owner}/logo/../${object}.webp`,
    `dine/${owner}/logo/fake.webp`,
    `dine/${owner}/product/${object}.webp`,
  ])
    assert.equal(dineAssetPath(path, owner, 'cover'), null);
  assert.equal(
    dineAssetPath(`dine/${owner}/product/${object}.webp`, owner, 'product'),
    `${owner}/product/${object}.webp`,
  );
  assert.equal(dineAssetPath(`dine/${owner}/product/${object}.svg`, owner, 'product'), null);
});
