import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { prepareFavicon, faviconObjectKey } from './favicon.ts';

test('ICO contains independently decodable transparent 16/32/48/64 pixel frames', async () => {
  const source = await sharp({
    create: { width: 120, height: 60, channels: 4, background: '#ff0000' },
  })
    .png()
    .toBuffer();
  const ico = await prepareFavicon(source);
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 4);
  let end = 70;
  for (const [index, size] of [16, 32, 48, 64].entries()) {
    const entry = 6 + index * 16;
    const length = ico.readUInt32LE(entry + 8);
    const offset = ico.readUInt32LE(entry + 12);
    assert.equal(offset, end);
    const frame = ico.subarray(offset, offset + length);
    const metadata = await sharp(frame).metadata();
    assert.equal(metadata.width, size);
    assert.equal(metadata.height, size);
    const pixels = await sharp(frame).raw().toBuffer();
    assert.equal(pixels[3], 0);
    end = offset + length;
  }
  assert.equal(end, ico.length);
});
test('derived icon paths are scoped to the logo owner and change with the source', () => {
  const owner = '12345678-1234-4234-8234-123456789012';
  const logo = `dine/${owner}/logo/12345678-1234-4234-8234-123456789013.webp`;
  assert.match(faviconObjectKey(logo, owner), new RegExp(`^${owner}/favicon/[a-f0-9]{64}\\.ico$`));
  assert.throws(() => faviconObjectKey(logo, 'foreign'));
  assert.notEqual(
    faviconObjectKey(logo, owner),
    faviconObjectKey(logo.replace('.webp', '.svg'), owner),
  );
});
