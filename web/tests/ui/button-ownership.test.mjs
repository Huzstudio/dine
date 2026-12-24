import assert from 'node:assert/strict';
import test from 'node:test';
import { filesAt } from '../../scripts/design-system/analyze.mjs';
import { root } from '../../scripts/design-system/check.mjs';

test('action buttons use the shared family; raw buttons are limited to selection controls and product cards', () => {
  const actual = {};
  for (const [file, source] of filesAt(root)) {
    if (!file.endsWith('.tsx')) continue;
    const count = [...source.matchAll(/<button\b/g)].length;
    if (count) actual[file] = count;
  }
  assert.deepEqual(actual, {
    // ADR-0031 preserves the source sidebar's accessible rail disclosure control.
    'components/dashboard/sidebar.tsx': 1,
    'components/public-menu/catalog-template.tsx': 1,
    // 26 Oct user reference: sibling name action and allergen codes must never nest buttons.
    'components/public-menu/product-card.tsx': 2,
    // Source Bahçe consumer information trigger and numbered allergen controls.
    'components/public-menu/bahce-allergen-info.tsx': 2,
    // User-provided Bahçe reference owns this decorative 48px circular control.
    'components/public-menu/bahce-page-effects.tsx': 1,
    'components/ui/button.tsx': 1,
    // Settings submit actions share the reviewed SettingsLink row surface.
    'components/settings/settings-link.tsx': 1,
    'components/ui/select.tsx': 2,
  });
});
