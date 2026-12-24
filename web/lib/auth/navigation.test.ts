import test from 'node:test';
import assert from 'node:assert/strict';
import { applicationPath } from '../domains/navigation.ts';

test('dedicated-host links and uploads avoid redirects without changing external or shared-host URLs', () => {
  for (const [input, output] of [
    ['/dine', '/'],
    ['/dine?plan=monthly#plans', '/?plan=monthly#plans'],
    ['/dine/dashboard/menu?q=coffee', '/dashboard/menu?q=coffee'],
    ['/dine/api/menu/assets', '/api/menu/assets'],
    ['/diner/menu', '/diner/menu'],
    ['/media/logo', '/media/logo'],
    ['https://other.test/dine/dashboard', 'https://other.test/dine/dashboard'],
    ['//other.test/dine/dashboard', '//other.test/dine/dashboard'],
    ['/dine//other.test', '/dine//other.test'],
    ['/dine/\\other.test', '/dine/\\other.test'],
  ]) {
    assert.equal(applicationPath(input, true), output);
    assert.equal(applicationPath(input, false), input);
  }
});
