import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { qrOptionsSchema, qrQuery, qrDesignOptions } from './options.ts';
import { qrSvg, qrPng } from './render.ts';
import { qrPosterPng } from './poster.ts';
const link = 'https://huzstudio.com/dine/q/70a4606d-59b9-443b-a76c-39a0533fc654';
async function decode(bytes: Buffer) {
  const { data, info } = await sharp(bytes)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
}
test('QR style options reject unsafe values and preserve square defaults', () => {
  const options = qrOptionsSchema.parse({});
  assert.equal(options.module_style, 'square');
  assert.equal(options.corner_color, 'same');
  for (const value of [
    { module_style: 'script' },
    { corner_style: 'hidden' },
    { corner_color: '#ffffff' },
    { corner_color: 'url(example)' },
  ])
    assert.equal(qrOptionsSchema.safeParse(value).success, false);
  assert.deepEqual(
    qrOptionsSchema.parse(Object.fromEntries(new URLSearchParams(qrQuery(options)))),
    options,
  );
});
test('all module and finder styles scan at each resolution with independent corner color', async () => {
  for (const module_style of ['square', 'dots', 'dashes', 'rounded'] as const)
    for (const corner_style of ['square', 'rounded'] as const)
      for (const size of ['256', '512', '1024'] as const) {
        const options = qrOptionsSchema.parse({
          module_style,
          corner_style,
          size,
          corner_color: '#641e35',
        });
        assert.equal(
          await decode(await qrPng(link, options)),
          link,
          `${module_style}/${corner_style}/${size}`,
        );
        const svg = qrSvg(link, options);
        assert.ok(svg.includes('#641e35'));
        assert.ok(svg.includes(options.color));
      }
});
test('styled poster exports retain their destination with maximum logo size', async () => {
  const logo = await sharp({ create: { width: 80, height: 80, channels: 3, background: 'red' } })
    .png()
    .toBuffer();
  for (const design of ['scan', 'thanks', 'member'] as const)
    for (const module_style of ['dots', 'dashes', 'rounded'] as const) {
      const options = {
        ...qrDesignOptions(design, 'Test'),
        size: '256' as const,
        module_style,
        corner_style: 'rounded' as const,
        corner_color: '#143b83' as const,
        logo_size: '20' as const,
      };
      assert.equal(
        await decode(await qrPosterPng(link, options, logo)),
        link,
        `${design}/${module_style}`,
      );
    }
});
