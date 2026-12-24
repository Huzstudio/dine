import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import ts from 'typescript';
function fixture(code) {
  let calls = 0;
  const dependencies = {
    '@/lib/api/http': {
      json: (value) => ({ body: JSON.stringify(value) }),
      mapKeys: (value) => value,
      workspaceRequest: async () => {
        calls++;
        throw Object.assign(new Error('Uncertain provider result'), { code });
      },
      request: async () => {
        calls++;
        throw new Error('Provider unavailable');
      },
    },
    '@/lib/restaurants/context': { requireRestaurant: async () => ({}) },
  };
  const source = fs.readFileSync(
    new URL('../../app/dine/dashboard/membership/actions.ts', import.meta.url),
    'utf8',
  );
  const loaded = { exports: {} };
  new Function(
    'require',
    'module',
    'exports',
    ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
  )((key) => dependencies[key], loaded, loaded.exports);
  return { actions: loaded.exports, calls: () => calls };
}
test('uncertain checkout outcome is not retried and directs the customer to status/support', async () => {
  const { actions, calls } = fixture('dine.checkout_pending');
  const response = await actions.startMembershipCheckout('monthly');
  assert.match(response.error, /Üyelik durumunuzu kontrol edin/);
  assert.equal(response.url, undefined);
  assert.equal(calls(), 1);
});
test('annual change replay and pending state require review rather than blind submission', async () => {
  for (const code of ['dine.upgrade_pending', 'dine.quote_used']) {
    const { actions, calls } = fixture(code);
    const value = await actions.confirmAnnualUpgrade('synthetic-confirmation');
    assert.equal(value.success, undefined);
    assert.match(value.error, /destek/);
    assert.equal(calls(), 1);
  }
});
test('unavailable public pricing never fabricates an amount and invalid plan never calls backend', async () => {
  const { actions, calls } = fixture('dine.billing_unconfigured');
  const value = await actions.membershipPrices('en');
  assert.equal(value.monthly, undefined);
  assert.equal(value.annual, undefined);
  assert.ok(value.error);
  const before = calls();
  assert.ok((await actions.startMembershipCheckout('other')).error);
  assert.equal(calls(), before);
});
