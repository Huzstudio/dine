import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import jsQR from 'jsqr';
test('public marketing QR opens only the Dine landing, never a restaurant account link', async () => {
  const { data, info } = await sharp(
    new URL('../../public/images/site/demo-qr.png', import.meta.url).pathname,
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(
    jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data,
    'https://huzstudio.com/dine',
  );
});
