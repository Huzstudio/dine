import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import postcss from 'postcss';

const root = new URL('../../', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('Personalized application CSS preserves ordered imports without cycles or missing sources', () => {
  const entries = [...read('styles/application.css').matchAll(/@import ['"]([^'"]+)['"]/g)].map(
    ([, file]) => path.resolve(root, 'styles', file),
  );
  assert.deepEqual(
    entries.map((file) => path.relative(root, file)),
    [
      'styles/tokens.css',
      'app/globals.css',
      'app/design-system.css',
      'app/dashboard-design.css',
      'app/dashboard-polish.css',
      'app/menu-templates.css',
    ],
  );
  function visit(file, stack = []) {
    assert.ok(!stack.includes(file), `CSS import cycle: ${[...stack, file].join(' -> ')}`);
    const ast = postcss.parse(fs.readFileSync(file, 'utf8'));
    ast.walkAtRules('import', (rule) => {
      const relative = rule.params.match(/^['"]([^'"]+)['"]$/)?.[1];
      assert.ok(relative, 'Review new CSS import syntax explicitly');
      visit(path.resolve(path.dirname(file), relative), [...stack, file]);
    });
  }
  for (const file of entries) visit(file);
});

test('Retired gallery and trial surfaces do not return through global CSS', () => {
  for (const file of [
    'app/globals.css',
    'app/design-system.css',
    'app/dashboard-design.css',
    'app/dashboard-polish.css',
  ]) {
    postcss.parse(read(file)).walkRules((rule) => {
      assert.doesNotMatch(
        rule.selector,
        /\.(?:design-system-preview|design-system-row|dashboard-trial-pill|dashboard-trial-dot|dashboard-home-banner)(?:\b|--)/,
        file,
      );
    });
  }
  assert.match(
    read('app/design-system.css'),
    /\.ui-layout-grid/,
    'Documented foundations are not dead code merely because a route does not currently render them',
  );
});

test('Currency info interaction belongs to its feature and keeps native button semantics', () => {
  assert.doesNotMatch(read('app/globals.css'), /\.currency-info-button\b/);
  const css = postcss.parse(read('components/menu/currency-info.module.css'));
  const selectors = [];
  css.walkRules((rule) => selectors.push(rule.selector));
  assert.ok(selectors.some((selector) => selector.includes(':focus-within')));
  assert.ok(selectors.some((selector) => selector.includes('::after')));
  const source = read('components/menu/currency-info.tsx');
  assert.match(source, /<Button/);
  assert.match(source, /aria-haspopup="dialog"/);
  assert.match(source, /componentClasses\(styles, 'currency-info-button'\)/);
});

test('Toast placement belongs only to the shared component', () => {
  for (const dir of ['app', 'components', 'styles']) {
    for (const entry of fs.readdirSync(path.join(root, dir), { recursive: true })) {
      const file = `${dir}/${entry}`;
      if (file.endsWith('.css') && file !== 'components/ui/toast.module.css') {
        assert.doesNotMatch(read(file), /\.ui-toast\b/, file);
      }
    }
  }
  const css = read('components/ui/toast.module.css');
  assert.match(css, /dashboard-shell/);
  assert.match(css, /dashboard-rail/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(read('app/dine/layout.tsx'), /<ToastProvider>\{children\}<\/ToastProvider>/);
  assert.doesNotMatch(read('app/dine/dashboard/layout.tsx'), /FeedbackProvider|ToastProvider/);
  assert.match(read('components/menu/feedback.tsx'), /const notify = useToast\(\)/);
});

// Source review: these entry points group existing sheets; they cannot own UI rules.
test('route CSS entry points are import-only and preserve the reviewed cascade', () => {
  const expected = {
    'styles/application.css': [
      './tokens.css',
      '../app/globals.css',
      '../app/design-system.css',
      '../app/dashboard-design.css',
      '../app/dashboard-polish.css',
      '../app/menu-templates.css',
    ],
    'styles/customer.css': ['./tokens.css', '../app/globals.css', '../app/menu-templates.css'],
    'styles/marketing.css': ['./tokens.css', '../app/globals.css'],
  };
  for (const [file, imports] of Object.entries(expected)) {
    const ast = postcss.parse(read(file));
    assert.ok(
      ast.nodes.every((node) => node.type === 'atrule' && node.name === 'import'),
      file,
    );
    assert.deepEqual(
      ast.nodes.map((node) => node.params.slice(1, -1)),
      imports,
    );
  }
  assert.match(read('app/dine/layout.tsx'), /styles\/application\.css/);
  assert.match(read('app/sites/layout.tsx'), /styles\/customer\.css/);
  assert.match(
    read('app/marketing-static/[mount]/[language]/layout.tsx'),
    /styles\/marketing\.css/,
  );
});
