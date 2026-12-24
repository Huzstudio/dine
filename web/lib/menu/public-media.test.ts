import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { publicMediaPath, publicMediaWidth } from './public.ts';

const menuId = '10000000-0000-4000-8000-000000000001';
const productId = '10000000-0000-4000-8000-000000000002';

function fixture() {
  let restaurantVisible = true,
    productVisible = true,
    broken = false;
  let imageReads = 0,
    lookups = 0;
  const mocks: Record<string, unknown> = {
    '@/lib/domains/public-site': {
      publicRestaurant: async () => {
        lookups++;
        return restaurantVisible
          ? { restaurantId: 'tenant', ownerId: 'owner', paid: true, business: {} }
          : null;
      },
    },
    '@/lib/menu/public-data': {
      publishedProductImageKey: async (tenant: string, menu: string, product: string) => {
        assert.equal(tenant, 'tenant');
        assert.equal(menu, menuId);
        assert.equal(product, productId);
        if (broken) throw new Error('Database unavailable');
        return productVisible ? 'authorized-version' : null;
      },
    },
    '@/lib/menu/public': { publicMediaPath, publicMediaWidth },
    '@/lib/storage/favicon-storage': { readFavicon: async () => null },
    '@/lib/storage/favicon': { faviconVersion: () => 'version' },
    '@/lib/storage/public-media': {
      readPublicImage: async () => {
        imageReads++;
        return Buffer.from('cached-image');
      },
    },
  };
  const source = ts.transpileModule(
    readFileSync(
      new URL('../../app/sites/[hostname]/media/[...asset]/route.ts', import.meta.url),
      'utf8',
    ),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', source)(
    (name: string) => mocks[name],
    mod,
    mod.exports,
  );
  const get = (
    mod.exports as {
      GET: (
        request: Request,
        context: { params: Promise<{ hostname: string; asset: string[] }> },
      ) => Promise<Response>;
    }
  ).GET;
  return {
    request: (search = '') =>
      get(new Request(`https://restaurant.test/media/product/${menuId}/${productId}${search}`), {
        params: Promise.resolve({
          hostname: 'restaurant.test',
          asset: ['product', menuId, productId],
        }),
      }),
    hideRestaurant: () => {
      restaurantVisible = false;
    },
    hideProduct: () => {
      productVisible = false;
    },
    fail: () => {
      broken = true;
    },
    reads: () => ({ imageReads, lookups }),
  };
}

test('cached image bytes never bypass a revoked domain or unpublished product', async () => {
  for (const revoke of ['hideRestaurant', 'hideProduct'] as const) {
    const f = fixture();
    const first = await f.request('?width=320');
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('Cache-Control'), 'private, no-store');
    f[revoke]();
    assert.equal((await f.request('?width=320')).status, 404);
    assert.equal(f.reads().imageReads, 1);
  }
});

test('invalid sizes never access data; a failed publication lookup remains a retryable error', async () => {
  const f = fixture();
  assert.equal((await f.request('?width=99999')).status, 404);
  assert.equal(f.reads().lookups, 0);
  f.fail();
  const response = await f.request();
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Retry-After'), '30');
  assert.equal(f.reads().imageReads, 0);
});
