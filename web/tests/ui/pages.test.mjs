import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import postcss from 'postcss';

const read = (file) => fs.readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
test('Restaurant asset desktop and small mobile rules have one unambiguous owner', () => {
  const root = postcss.parse(read('components/onboarding/asset-upload.module.css'));
  const rules = [];
  root.walkRules((rule) => {
    if (!rule.selector.startsWith(':global(.dashboard-restaurant-form)')) return;
    for (const declaration of rule.nodes.filter((n) => n.type === 'decl')) {
      if (!['height', 'grid-template-columns'].includes(declaration.prop)) continue;
      rules.push([
        rule.parent.type === 'atrule' ? rule.parent.params : 'all',
        declaration.prop,
        declaration.value,
      ]);
    }
  });
  assert.deepEqual(rules, [
    ['all', 'grid-template-columns', '128px minmax(0, 392px)'],
    ['all', 'height', '128px'],
    ['(max-width: 480px)', 'grid-template-columns', '96px minmax(0, 1fr)'],
    ['(max-width: 480px)', 'height', '96px'],
  ]);
});
test('Settings navigation appearance is not reintroduced through global page CSS', () => {
  for (const file of [
    'app/globals.css',
    'app/design-system.css',
    'app/dashboard-design.css',
    'app/dashboard-polish.css',
  ]) {
    postcss.parse(read(file)).walkRules((rule) => {
      assert.doesNotMatch(rule.selector, /\.settings-link(?:\b|--)/, file);
      assert.doesNotMatch(rule.selector, /\.menu-empty(?:\b|--)/, file);
    });
  }
});
test('Root page uses the same central UI surface as the rest of the application', () => {
  assert.match(read('app/(welcome)/page.tsx'), /var\(--ui-surface-default\)/);
  assert.doesNotMatch(read('app/(welcome)/page.tsx'), /#[\da-f]{3,8}\b/i);
});
