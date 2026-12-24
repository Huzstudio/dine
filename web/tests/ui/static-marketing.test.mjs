import assert from 'node:assert/strict';
import test from 'node:test';
import {
  marketingLanguage,
  marketingLocale,
  marketingPreference,
  staticMarketingPath,
} from '../../lib/site/static-marketing.ts';
import { PUBLIC_PAGES } from '../../lib/site/routes.ts';

test('static marketing cache keys isolate language, cookie preference and application mount', () => {
  assert.equal(
    staticMarketingPath('/dine/features', true, 'tr', 'en'),
    '/marketing-static/dedicated/tr/features',
  );
  assert.equal(
    staticMarketingPath('/dine/features', false, 'en', 'tr'),
    '/marketing-static/shared/en/features',
  );
  assert.equal(
    staticMarketingPath('/dine', true, 'auto', 'tr'),
    '/marketing-static/dedicated/auto-tr/home',
  );
  assert.equal(
    staticMarketingPath('/dine/', true, 'invalid', 'de,en;q=0.8'),
    '/marketing-static/dedicated/auto-en/home',
  );
  assert.equal(marketingLanguage('tr', 'en'), 'tr');
  assert.equal(marketingLanguage('ru', 'tr'), 'ru');
  assert.equal(marketingLanguage('auto', 'ru-RU'), 'auto-ru');
  assert.equal(marketingLocale('auto-ru'), 'ru');
  assert.equal(marketingLocale('auto-tr'), 'tr');
  assert.equal(marketingPreference('auto-en'), 'auto');
});
test('only the exact public page inventory can enter the static marketing tree', () => {
  for (const slug of Object.keys(PUBLIC_PAGES))
    assert.ok(staticMarketingPath(`/dine/${slug}`, true, 'en', null));
  for (const path of [
    '/dine/dashboard',
    '/dine/auth/login',
    '/dine/api/menus',
    '/dine/features/nested',
    '/sites/foo',
    '/dine/unknown',
    '/dine/q/id',
    '//dine/features',
  ]) {
    assert.equal(staticMarketingPath(path, true, 'en', null), null, path);
  }
});
