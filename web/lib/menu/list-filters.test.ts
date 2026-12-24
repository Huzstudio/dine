import test from 'node:test';
import assert from 'node:assert/strict';
import { literalSearchPattern, menuListFilters, menuListHref } from './list-filters.ts';
test('menu filters reject unsupported states and bound search input', () => {
  assert.deepEqual(menuListFilters({ q: ['foreign', 'name'], status: 'published' }), {
    query: '',
    status: 'all',
  });
  assert.equal(menuListFilters({ q: 'x'.repeat(500), status: 'active' }).query.length, 120);
  assert.deepEqual(menuListFilters({ q: '  Ana menü  ', status: 'inactive' }), {
    query: 'Ana menü',
    status: 'inactive',
  });
});
test('literal matching escapes SQL LIKE wildcard characters and preserves filters across pages', () => {
  assert.equal(literalSearchPattern('50%_\\'), '%50\\%\\_\\\\%');
  const href = menuListHref({ query: 'Kahve & çay', status: 'inactive' }, 2);
  const params = new URL(href, 'http://localhost').searchParams;
  assert.equal(params.get('q'), 'Kahve & çay');
  assert.equal(params.get('status'), 'inactive');
  assert.equal(params.get('page'), '2');
});

test('live search links keep the current list path and reset pagination', () => {
  for (const path of [
    '/dine/dashboard/menu/demo',
    '/dine/dashboard/menu/demo/categories/demo',
    '/dine/dashboard/settings/operations/backups',
  ]) {
    assert.equal(menuListHref({ query: '', status: 'all' }, 1, path), path);
    const url = new URL(
      menuListHref({ query: 'Kahve & çay', status: 'active' }, 1, path),
      'http://localhost',
    );
    assert.equal(url.pathname, path);
    assert.equal(url.searchParams.get('q'), 'Kahve & çay');
    assert.equal(url.searchParams.get('status'), 'active');
    assert.equal(url.searchParams.has('page'), false);
  }
});
