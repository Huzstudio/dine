import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { AssetValidationError, prepareAsset } from './prepare-asset.ts';

test('raster uploads are decoded and converted to WebP', async () => {
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#fff' } })
    .png()
    .toBuffer();
  const result = await prepareAsset(
    new File([new Uint8Array(png)], 'product.png', { type: 'image/png' }),
    'product',
  );
  assert.equal(result.contentType, 'image/webp');
  assert.equal((await sharp(result.body).metadata()).format, 'webp');
});
test('logos are sanitized while products and covers cannot contain SVG', async () => {
  const svg = new File(
    [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect width="10" height="10"/></svg>',
    ],
    'logo.svg',
    { type: 'image/svg+xml' },
  );
  const result = await prepareAsset(svg, 'logo');
  assert.doesNotMatch(result.body.toString(), /script|alert/);
  await assert.rejects(prepareAsset(svg, 'cover'), AssetValidationError);
  await assert.rejects(prepareAsset(svg, 'product'), AssetValidationError);
});
test('empty, oversized, spoofed and malformed images fail before storage', async () => {
  await assert.rejects(
    prepareAsset(new File([], 'empty.webp', { type: 'image/webp' }), 'cover'),
    AssetValidationError,
  );
  await assert.rejects(
    prepareAsset(
      new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' }),
      'logo',
    ),
    AssetValidationError,
  );
  await assert.rejects(
    prepareAsset(new File(['not png'], 'fake.png', { type: 'image/png' }), 'product'),
    AssetValidationError,
  );
  await assert.rejects(
    prepareAsset(new File(['RIFF0000WEBPbroken'], 'broken.webp', { type: 'image/webp' }), 'cover'),
    AssetValidationError,
  );
});
