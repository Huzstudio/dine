import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import postcss from 'postcss';

// Deliberately narrow: page rules targeting text controls, not a general CSS linter.
const root = new URL('../../', import.meta.url).pathname;
const appearance =
  /^(?:padding(?:-.+)?|border(?:-.+)?|background(?:-.+)?|color|font(?:-.+)?|line-height|box-shadow|outline(?:-.+)?|height|min-height|max-height|resize|opacity)$/;
// Exact declarations: this temporary debt cannot silently accept new appearance rules.
const reviewed = new Map([
  ['app/globals.css:.onboarding-domain-field .ui-input', ['height:40px', 'padding-block:6px']],
  ['styles/reset.css:button, input, textarea', ['font:inherit', 'font-feature-settings:inherit']],
]);
const nativeSelectors = new Set([
  '.onboarding-file-input.ui-input',
  '.onboarding-file-input:global(.ui-input)', // Native upload owned by AssetUpload, not a text field.
  '.menu-checkbox.ui-input',
  '.qr-workspace-page .qr-logo-slider.ui-input',
  '.experience-color input',
  '.menu-template-option > input',
  '.radio:global(.ui-input)',
]);
function files(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : file.endsWith('.css') ? [file] : [];
  });
}
function violations(source, file) {
  const found = [];
  postcss.parse(source).walkRules((rule) => {
    const selector = rule.selector.replace(/\s+/g, ' ');
    if (!/ui-input|ui-textarea|input-shell|floating-label|\binput\b|\btextarea\b/.test(selector))
      return;
    // Native non-text and Select compatibility are expressly outside Stage 3.1.
    if (
      selector.includes(':not(input):not(textarea)') ||
      /:where\(\s*\[type='checkbox'\]/.test(selector) ||
      /input\[type=['"](?:checkbox|radio|range|file|color)['"]\]/.test(selector) ||
      nativeSelectors.has(selector)
    )
      return;
    const approved = reviewed.get(`${file}:${selector}`);
    if (approved) {
      const actual = rule.nodes
        .filter((node) => node.type === 'decl')
        .map((node) => `${node.prop}:${node.value}${node.important ? '!important' : ''}`);
      if (JSON.stringify(actual) !== JSON.stringify(approved))
        found.push(`${file}: reviewed debt changed: ${selector}`);
      return;
    }
    const declarations = rule.nodes.filter(
      (node) => node.type === 'decl' && appearance.test(node.prop),
    );
    if (declarations.length)
      found.push(`${file}: ${selector}: ${declarations.map((node) => node.prop).join(', ')}`);
  });
  return found;
}
test('Pages introduce no new Input/Textarea appearance overrides beyond reviewed debt', () => {
  const found = ['app', 'components', 'styles']
    .flatMap((dir) => files(path.join(root, dir)))
    .filter((file) => path.relative(root, file) !== 'components/ui/input.module.css')
    .flatMap((file) => violations(fs.readFileSync(file, 'utf8'), path.relative(root, file)));
  assert.deepEqual(found, []);
});
test('Ownership guard detects new page padding, focus and typography overrides', () => {
  for (const css of [
    '.new-page .ui-input { padding: 2px; }',
    '.new-page input:focus-visible { outline-offset: 1px; }',
    '.new-page textarea { font-size: 12px; }',
    '.new-page .ui-input { border-radius: 4px; }',
    '.new-page .ui-input { border: 0; height: 20px; }',
  ])
    assert.equal(violations(css, 'app/new.css').length, 1);
  assert.deepEqual(violations('.new-page .ui-input { width: 100%; flex: 1; }', 'app/new.css'), []);
});

test('Reviewed domain debt cannot be expanded into a permanent bypass', () => {
  assert.equal(
    violations(
      '.onboarding-domain-field .ui-input { height: 40px; padding-block: 6px; border: 0; }',
      'app/globals.css',
    ).length,
    1,
  );
});
