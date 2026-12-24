import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import ts from 'typescript';
import { createRequire } from 'node:module';
const nativeRequire = createRequire(import.meta.url);
function compile(file, dependencies = {}) {
  const source = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
  const loaded = { exports: {} };
  new Function(
    'require',
    'module',
    'exports',
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
  )((key) => dependencies[key] ?? nativeRequire(key), loaded, loaded.exports);
  return loaded.exports;
}
const contact = compile('../../lib/site/contact.ts');
const values = {
  id: 'b6d1c4b9-4ac3-4e50-878f-0e35dc4d1cf4',
  name: ' Example ',
  email: 'test@example.com',
  business: '',
  topic: 'Ürün hakkında',
  message: 'A contact test message.',
  captchaToken: 'test-token',
};
test('contact rejects invalid and excessive input', () => {
  for (const patch of [
    { name: ' ' },
    { email: 'invalid' },
    { message: 'short' },
    { message: 'x'.repeat(3001) },
    { topic: 'unknown' },
    { captchaToken: '' },
    { id: 'invalid' },
  ])
    assert.equal(contact.contactSchema.safeParse({ ...values, ...patch }).success, false);
  assert.equal(contact.contactSchema.parse(values).name, 'Example');
});
test('contact forwards validated CAPTCHA proof only to the fixed .NET endpoint and never reports backend failure as success', async () => {
  let calls = 0,
    unavailable = false;
  const { submitContact } = compile('../../app/dine/(marketing)/contact/actions.ts', {
    '@/lib/site/contact': contact,
    '@/lib/api/http': {
      json: (value) => ({ body: JSON.stringify(value) }),
      request: async (path, options, token) => {
        calls++;
        assert.equal(path, '/dine/v1/public/contact');
        assert.equal(options.method, 'POST');
        assert.equal(options.headers.get('X-Turnstile-Token'), 'test-token');
        assert.equal(token, '');
        assert.equal(JSON.parse(options.body).captchaToken, 'test-token');
        if (unavailable) throw new Error('Backend unavailable');
      },
    },
  });
  const form = (patch = {}) => {
    const data = new FormData();
    for (const [key, value] of Object.entries({ ...values, ...patch })) data.set(key, value);
    return data;
  };
  assert.equal((await submitContact(form({ name: ' ' }))).success, false);
  assert.equal(calls, 0);
  assert.equal((await submitContact(form())).success, true);
  unavailable = true;
  assert.equal((await submitContact(form())).success, false);
});
