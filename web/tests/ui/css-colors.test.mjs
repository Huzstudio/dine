import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import postcss from 'postcss';

const root = new URL('../../', import.meta.url).pathname;
function files(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : file.endsWith('.css') ? [file] : [];
  });
}

test('CSS color literals are declared only in the central token source', () => {
  const violations = [];
  for (const file of ['app', 'components', 'styles'].flatMap((dir) =>
    files(path.join(root, dir)),
  )) {
    if (path.relative(root, file) === 'styles/tokens.css') continue;
    postcss.parse(fs.readFileSync(file, 'utf8')).walkDecls((declaration) => {
      // URLs and content may contain text or fragment identifiers, not UI colors.
      const value = declaration.value.replace(/url\([^)]*\)/gi, '');
      if (declaration.prop === 'content') return;
      if (
        /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\(/i.test(
          value,
        )
      )
        violations.push(`${path.relative(root, file)}:${declaration.source.start.line}`);
    });
  }
  assert.deepEqual(violations, []);
});

test('UI tokens use only the approved palette; customer identity is an explicit exception', () => {
  const approved = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/color-styles-source.json'), 'utf8'),
  ).colors;
  // ADR-0031 preserves the committed legacy runtime token. The older SVG source
  // records #ff8500; the source app intentionally renders #fd590e (see migration.md).
  Object.assign(approved, {
    '--color-orange-light': '#fd590e',
    '--color-orange-dark': '#ff743d',
    '--color-orange-contrast-light': '#c73c00',
    '--color-orange-contrast-dark': '#ff9566',
  });
  const buttons = JSON.parse(fs.readFileSync(path.join(root, 'docs/button-source.json'), 'utf8'));
  for (const [name, value] of Object.entries(buttons.pressed)) {
    if (name !== 'primary' && name !== 'light') approved[`--color-${name}-pressed`] = value;
  }
  const palette = new Set(Object.keys(approved));
  const source = fs.readFileSync(path.join(root, 'styles/tokens.css'), 'utf8');
  assert.doesNotMatch(source, /--(?:ui|customer)-legacy-/);
  const declared = new Set();
  postcss.parse(source).walkDecls((declaration) => {
    declared.add(declaration.prop);
    if (palette.has(declaration.prop)) {
      assert.equal(declaration.value.toLowerCase(), approved[declaration.prop], declaration.prop);
      return;
    }
    if (declaration.prop.startsWith('--customer-')) return;
    assert.doesNotMatch(
      declaration.value,
      /#[\da-f]{3,8}\b|\brgba?\(/i,
      `${declaration.prop} must derive its color from the approved palette`,
    );
  });
  assert.equal(palette.size, 86);
  for (const name of palette) assert.ok(declared.has(name), `Missing SVG color: ${name}`);
});

test('Fixed TS/TSX colors are limited to exact reviewed output and identity responsibilities', () => {
  const responsibilities = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/fixed-color-responsibilities.json'), 'utf8'),
  );
  const expected = Object.fromEntries(
    responsibilities.map(({ file, values, reason }) => {
      assert.ok(reason, file);
      return [file, values];
    }),
  );
  const sources = (directory) =>
    fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const file = path.join(directory, entry.name);
      return entry.isDirectory()
        ? sources(file)
        : /\.tsx?$/.test(file) && !file.endsWith('.test.ts')
          ? [file]
          : [];
    });
  const actual = {};
  for (const file of ['app', 'components', 'lib'].flatMap((dir) => sources(path.join(root, dir)))) {
    const values = [
      ...fs
        .readFileSync(file, 'utf8')
        .matchAll(
          /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b|\b(?:rgba?|hsla?|oklch|lch)\([^)]*\)/gi,
        ),
    ].map(([value]) => value);
    if (values.length) actual[path.relative(root, file)] = values;
  }
  assert.deepEqual(
    actual,
    expected,
    'New UI colors must use semantic tokens; output/identity exceptions require a specific documented responsibility.',
  );
});
