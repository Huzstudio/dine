import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { PDFDocument } from 'pdf-lib';
import { qrDesignOptions, qrOptionsSchema, qrQuery } from './options.ts';
import { QR_DESIGNS, qrDesign, designFields } from './designs.ts';
import { qrPosterPng, qrPosterSvg, qrPosterPdf } from './poster.ts';
const link = 'https://huzstudio.com/dine/q/70a4606d-59b9-443b-a76c-39a0533fc654';
test('QR catalogue preserves default and validates bounded editable text', () => {
  assert.equal(QR_DESIGNS.length, 7);
  assert.equal(qrDesign('forged'), 'default');
  assert.equal(qrOptionsSchema.parse({}).design, 'default');
  assert.equal(qrOptionsSchema.safeParse({ design: 'forged' }).success, false);
  assert.equal(qrOptionsSchema.safeParse({ heading: 'X'.repeat(65) }).success, false);
  const options = qrDesignOptions('member', 'Türkçe İşletme');
  assert.equal(options.brand, 'Türkçe İşletme');
  const query = new URLSearchParams(qrQuery({ ...options, heading: 'Özel & başlık\nYeni satır' }));
  assert.equal(
    qrOptionsSchema.parse(Object.fromEntries(query)).heading,
    'Özel & başlık\nYeni satır',
  );
  assert.equal(
    designFields('scan').some(([key]) => key === 'brand'),
    false,
  );
});
test('poster text uses vector glyphs and escapes XML rather than injecting markup', async () => {
  const options = {
    ...qrDesignOptions('scan', ''),
    heading: '<script>alert(1)</script>',
    footer: 'İşletmem & menüm',
  };
  const svg = await qrPosterSvg(link, options);
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.ok(svg.includes('İşletmem &amp; menüm'));
  assert.ok(!svg.includes('<script>'));
  assert.ok(!svg.includes('<text'));
  assert.ok(!svg.includes('href="https:'));
});
test('all supplied posters decode the stable URL at every supported export size with and without logo', async () => {
  const logo = await sharp({ create: { width: 80, height: 80, channels: 3, background: 'red' } })
    .png()
    .toBuffer();
  for (const design of ['scan', 'thanks', 'member', 'feedback', 'opinion', 'navigate'] as const)
    for (const size of ['256', '512', '1024'] as const)
      for (const overlay of [undefined, logo]) {
        const options = { ...qrDesignOptions(design, 'İşletmem'), size };
        const { data, info } = await sharp(await qrPosterPng(link, options, overlay))
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        assert.ok(info.width >= (Number(size) / 256) * 1020);
        assert.equal(
          jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data,
          link,
          `${design}/${size}/logo=${Boolean(overlay)}`,
        );
      }
});
test('poster PDF retains portrait print dimensions', async () => {
  for (const design of ['scan', 'thanks', 'member', 'feedback', 'opinion', 'navigate'] as const) {
    const bytes = await qrPosterPdf(link, qrDesignOptions(design, 'İşletmem'), 'İşletmem');
    const pdf = await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(), 1);
    assert.ok(Math.abs(pdf.getPage(0).getWidth() - (150 * 72) / 25.4) < 0.01);
    assert.ok(
      Math.abs(pdf.getPage(0).getHeight() / pdf.getPage(0).getWidth() - 3300 / 2550) < 0.001,
    );
  }
});

test('long stable destinations retain decodability with the maximum logo size', async () => {
  const long =
    'https://' +
    'a'.repeat(60) +
    '.' +
    'b'.repeat(60) +
    '.example.com/dine/q/70a4606d-59b9-443b-a76c-39a0533fc654';
  const logo = await sharp({ create: { width: 80, height: 80, channels: 3, background: 'red' } })
    .png()
    .toBuffer();
  for (const design of ['scan', 'thanks', 'member', 'feedback', 'opinion', 'navigate'] as const) {
    const options = {
      ...qrDesignOptions(design, 'İşletmem'),
      size: '256' as const,
      logo_size: '20' as const,
    };
    const { data, info } = await sharp(await qrPosterPng(long, options, logo))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.equal(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data, long, design);
  }
});
