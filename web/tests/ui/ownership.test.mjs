import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  currentGlobalAppearance,
  inspectGlobalAppearance,
  ownershipViolations,
} from '../../scripts/check-ui-ownership.mjs';
const exceptions = JSON.parse(
  fs.readFileSync(new URL('../../docs/ui-style-exceptions.json', import.meta.url), 'utf8'),
);
test('Shared UI appearance cannot acquire unreviewed page overrides', () => {
  const current = currentGlobalAppearance();
  assert.deepEqual(ownershipViolations(current, exceptions), []);
  assert.deepEqual(
    ownershipViolations(exceptions, current),
    [],
    'Remove stale exceptions instead of keeping a future bypass',
  );
});
test('UI ownership checks internal design and allows width/flex/layout', () => {
  assert.equal(
    inspectGlobalAppearance('.page .ui-button { padding: 2px; }', 'app/new.css').length,
    1,
  );
  assert.equal(
    inspectGlobalAppearance('.page .ui-dialog { border-radius: 0; }', 'app/new.css').length,
    1,
  );
  assert.equal(
    inspectGlobalAppearance('.page .ui-select-trigger:focus { outline: 0; }', 'app/new.css').length,
    1,
  );
  assert.equal(
    inspectGlobalAppearance('.page :global(.ui-button) { padding:2px; }', 'app/new.module.css')
      .length,
    1,
  );
  assert.deepEqual(
    inspectGlobalAppearance('.page .ui-button { width:100%; flex:1; margin:0; }', 'app/new.css'),
    [],
  );
});
test('Compatibility exceptions are exact declarations rather than selector bypasses', () => {
  const original = inspectGlobalAppearance('.page .ui-button { padding:2px; }', 'app/new.css');
  const changed = inspectGlobalAppearance(
    '.page .ui-button { padding:2px; color:inherit; }',
    'app/new.css',
  );
  assert.equal(ownershipViolations(changed, original).length, 1);
  assert.ok(exceptions.every((rule) => rule.reason && rule.reviewWhen));
});
test('Owned UI CSS introduces neither raw colors nor important overrides', () => {
  for (const file of [
    'button',
    'badge',
    'avatar',
    'toast',
    'dropdown',
    'select',
    'dialog',
    'checkbox',
    'panel',
    'empty-state',
  ]) {
    const css = fs.readFileSync(
      new URL(`../../components/ui/${file}.module.css`, import.meta.url),
      'utf8',
    );
    assert.doesNotMatch(css, /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?)\s*\(|!important/i, file);
  }
});

test('Legacy aliases cannot bypass shared-control appearance ownership', () => {
  for (const selector of [
    '.page .publication-submit:disabled',
    '.page .menus-status-badge',
    '.page .domain-connect-button',
  ]) {
    assert.equal(
      inspectGlobalAppearance(selector + ' { border-radius: 1px; padding: 1px; }', 'app/new.css')
        .length,
      1,
    );
    assert.deepEqual(
      inspectGlobalAppearance(selector + ' { width: 100%; flex: 1; }', 'app/new.css'),
      [],
    );
  }
});
