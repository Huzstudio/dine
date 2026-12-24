import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { QR_DESIGNS, canUseQrDesign } from './designs.ts';
import { qrOptionsSchema } from './options.ts';
import { membership } from '../billing/plans.ts';

function exportRoute(paid: boolean) {
  let rendered = 0;
  const render = () => {
    rendered++;
    return Buffer.from('test-output');
  };
  const mocks: Record<string, unknown> = {
    '@/lib/qr/designs': { canUseQrDesign },
    '@/lib/qr/options': { qrOptionsSchema },
    '@/lib/restaurants/context': { requireRestaurant: async () => ({}) },
    '@/lib/qr/data': {
      ownedQr: async () => ({
        link: 'https://example.test/dine/q/test',
        active: { paid, business: { company_name: 'Test' } },
      }),
    },
    '@/lib/qr/poster': { qrPosterSvg: render, qrPosterPng: render, qrPosterPdf: render },
    '@/lib/qr/render': { qrSvg: render, qrPng: render },
    '@/lib/qr/pdf': { qrPdf: render },
  };
  const source = ts.transpileModule(
    readFileSync(
      new URL('../../app/dine/dashboard/apps/qr/export/route.ts', import.meta.url),
      'utf8',
    ),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText;
  const loaded = { exports: {} };
  new Function('require', 'module', 'exports', source)(
    (name: string) => mocks[name] ?? {},
    loaded,
    loaded.exports,
  );
  return {
    get: (loaded.exports as { GET: (request: Request) => Promise<Response> }).GET,
    rendered: () => rendered,
  };
}

test('Free and expired subscriptions can use only Classic; both active paid plans can use every design', () => {
  for (const metadata of [
    {},
    { dine_subscription: { plan: 'annual', status: 'active', expires_at: '2020-01-01' } },
    { dine_subscription: { plan: 'monthly', status: 'canceled' } },
  ])
    for (const design of QR_DESIGNS)
      assert.equal(canUseQrDesign(design.id, membership(metadata).paid), design.id === 'default');
  for (const plan of ['monthly', 'annual'])
    for (const design of QR_DESIGNS)
      assert.equal(
        canUseQrDesign(
          design.id,
          membership({ dine_subscription: { plan, status: 'active' } }).paid,
        ),
        true,
      );
});

test('direct Free export requests reject every Pro design and format before rendering', async () => {
  const route = exportRoute(false);
  for (const design of QR_DESIGNS.filter((design) => design.id !== 'default'))
    for (const format of ['svg', 'png', 'pdf']) {
      const response = await route.get(
        new Request(`https://example.test/export?design=${design.id}&format=${format}&download=1`),
      );
      assert.equal(response.status, 403, `${design.id}/${format}`);
      assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    }
  assert.equal(route.rendered(), 0);
});

test('Classic remains exportable on Free and all designs export on paid plans', async () => {
  for (const paid of [false, true]) {
    const route = exportRoute(paid);
    for (const design of QR_DESIGNS.filter((design) => paid || design.id === 'default'))
      for (const format of ['svg', 'png', 'pdf'])
        assert.equal(
          (
            await route.get(
              new Request(`https://example.test/export?design=${design.id}&format=${format}`),
            )
          ).status,
          200,
        );
    assert.equal(route.rendered(), paid ? QR_DESIGNS.length * 3 : 3);
  }
});
