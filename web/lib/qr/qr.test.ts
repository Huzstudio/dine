import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { PDFDocument } from 'pdf-lib';
import {
  qrOptionsSchema,
  QR_COLORS,
  QR_BACKGROUNDS,
  QR_LOGO_SIZES,
  stableQrOrigin,
} from './options.ts';
import { qrDestination } from './destination.ts';
import { qrPng, qrSvg } from './render.ts';
import { qrPdf } from './pdf.ts';

const link = 'https://huzstudio.com/dine/q/70a4606d-59b9-443b-a76c-39a0533fc654';
test('QR options reject unsafe colors, quiet zones, size and tenant input', () => {
  for (const input of [
    { color: '#ffffff' },
    { color: 'url(https://evil.test)' },
    { margin: '0' },
    { size: '99999999' },
    { restaurant_id: 'foreign' },
    { logo: 'https://evil.test/' },
    { logo_size: '50' },
    { background: '#111827' },
    { background: 'url(https://evil.test)' },
  ])
    assert.equal(qrOptionsSchema.safeParse(input).success, false);
});
test('stable origin excludes credentials and redirect injection', () => {
  assert.equal(stableQrOrigin(), 'https://dine.huzstudio.com');
  assert.equal(stableQrOrigin('http://localhost:3010'), 'http://localhost:3010');
  for (const value of [
    'http://example.com',
    'https://u:p@example.com',
    'https://example.com/path',
    'https://example.com/?next=evil',
    'https://example.com/#bad',
  ])
    assert.throws(() => stableQrOrigin(value));
});
test('QR destinations require active and validated domains', () => {
  const domain = {
    subdomain: 'restaurant',
    subdomain_active: true,
    custom_domain: 'menu.example.com',
    domain_status: 'pending',
  };
  assert.equal(qrDestination(domain), 'https://restaurant.huzstudio.com/');
  assert.equal(qrDestination({ ...domain, domain_status: 'active' }), 'https://menu.example.com/');
  assert.equal(qrDestination({ ...domain, subdomain_active: false }), null);
  assert.equal(
    qrDestination({ ...domain, domain_status: 'active', custom_domain: 'evil.com/path?secret=1' }),
    null,
  );
  assert.equal(qrDestination({ ...domain, subdomain: 'www' }), null);
});
test('independent reader decodes all sizes, colors and margins with and without logo', async () => {
  const logo = await sharp({
    create: { width: 160, height: 160, channels: 3, background: '#c44400' },
  })
    .png()
    .toBuffer();
  for (const size of ['256', '512', '1024'])
    for (const color of QR_COLORS)
      for (const margin of ['4', '6', '8'])
        for (const overlay of [undefined, logo]) {
          const options = qrOptionsSchema.parse({ size, color, margin, logo: overlay ? '1' : '0' });
          const png = await qrPng(link, options, overlay);
          const { data, info } = await sharp(png)
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });
          assert.equal(
            jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data,
            link,
            `${size}/${color}/${margin}/logo=${Boolean(overlay)}`,
          );
          if (overlay) {
            let logoPixels = 0;
            for (let index = 0; index < data.length; index += 4)
              if (data[index] > 150 && data[index + 1] < 100 && data[index + 2] < 30) logoPixels++;
            assert.ok(logoPixels > 100, 'Logo remains visible outside reserved modules');
          }
          assert.ok(info.width >= Number(size) && info.width < Number(size) + 100);
          assert.equal(info.width, info.height);
          assert.match(qrSvg(link, options, overlay), /shape-rendering="crispEdges"/);
        }
});
test('PDF exports preserve physical print dimensions and Turkish card names', async () => {
  for (const template of ['plain', 'minimal', 'table']) {
    const pdf = await PDFDocument.load(
      await qrPdf(link, qrOptionsSchema.parse({ template }), 'Çağrı Şişli & <Restoran>'),
    );
    assert.equal(pdf.getPageCount(), 1);
    assert.equal(pdf.getTitle(), 'Çağrı Şişli & <Restoran> - QR Menü');
    assert.ok(Math.abs(pdf.getPage(0).getWidth() - (100 * 72) / 25.4) < 0.01);
    assert.ok(
      Math.abs(pdf.getPage(0).getHeight() - ((template === 'plain' ? 100 : 150) * 72) / 25.4) <
        0.01,
    );
  }
});

test('long stable origins and centre alignment patterns remain decodable', async () => {
  const target =
    'https://' +
    'a'.repeat(60) +
    '.' +
    'b'.repeat(60) +
    '.example.com/q/70a4606d-59b9-443b-a76c-39a0533fc654';
  const logo = await sharp({
    create: { width: 160, height: 160, channels: 3, background: '#331177' },
  })
    .png()
    .toBuffer();
  const { data, info } = await sharp(
    await qrPng(target, qrOptionsSchema.parse({ size: '256', logo: '1' }), logo),
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data, target);
});

test('centred logo sizes and light backgrounds remain readable', async () => {
  const logo = await sharp({
    create: { width: 160, height: 160, channels: 3, background: '#c44400' },
  })
    .png()
    .toBuffer();
  const decode = async (target: string, options: ReturnType<typeof qrOptionsSchema.parse>) => {
    const { data, info } = await sharp(await qrPng(target, options, logo))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.equal(
      jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data,
      target,
      JSON.stringify(options),
    );
  };
  for (const background of QR_BACKGROUNDS)
    for (const color of QR_COLORS) {
      await decode(
        link,
        qrOptionsSchema.parse({ size: '256', color, background, logo: '1', logo_size: '20' }),
      );
    }
  for (const size of QR_LOGO_SIZES)
    for (const target of [
      link,
      'https://menu.example.com/',
      'https://' +
        'a'.repeat(60) +
        '.' +
        'b'.repeat(60) +
        '.example.com/q/70a4606d-59b9-443b-a76c-39a0533fc654',
    ]) {
      const options = qrOptionsSchema.parse({ size: '256', logo: '1', logo_size: size });
      await decode(target, options);
      const svg = qrSvg(target, options, logo);
      const viewBox = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
      const overlay = svg.match(
        /<rect data-qr-logo-backdrop="" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="#ffffff"\/>/,
      );
      assert.ok(viewBox && overlay);
      assert.ok(
        Math.abs(Number(overlay[1]) + Number(overlay[3]) / 2 - Number(viewBox[1]) / 2) < 0.001,
      );
      assert.ok(
        Math.abs(Number(overlay[2]) + Number(overlay[4]) / 2 - Number(viewBox[2]) / 2) < 0.001,
      );
    }
});
