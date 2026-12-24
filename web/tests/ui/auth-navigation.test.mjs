import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
import * as jsxRuntime from 'react/jsx-runtime';
import { authorizationEntryPath } from '../../lib/auth/policy.ts';
import { applicationPath } from '../../lib/domains/navigation.ts';

const source = ts.transpileModule(
  readFileSync(new URL('../../components/navigation/link.tsx', import.meta.url), 'utf8'),
  {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  },
).outputText;
const context = vm.createContext({
  exports: {},
  require: (name) => {
    const modules = {
      'react/jsx-runtime': jsxRuntime,
      react: { createContext: (value) => value, useContext: (value) => value },
      'next/link': { __esModule: true, default: 'next-link' },
      'next/navigation': {},
      '@/lib/auth/policy': { authorizationEntryPath },
      '@/lib/domains/navigation': { applicationPath },
    };
    if (!(name in modules)) throw new Error('Unexpected import ' + name);
    return modules[name];
  },
});
vm.runInContext(source, context);

for (const href of [
  '/auth/login',
  '/auth/signup?screen=register',
  '/dine/auth/login',
  '/dine/auth/signup',
  { pathname: '/dine/auth/login' },
]) {
  test(`auth navigation always disables prefetch: ${JSON.stringify(href)}`, () => {
    assert.equal(context.exports.default({ href, prefetch: true }).props.prefetch, false);
  });
}
test('ordinary links preserve their requested prefetch policy', () => {
  for (const prefetch of [undefined, true, false])
    assert.equal(
      context.exports.default({ href: '/dine/dashboard', prefetch }).props.prefetch,
      prefetch,
    );
});
