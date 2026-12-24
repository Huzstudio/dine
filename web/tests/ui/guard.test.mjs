import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { audit, checkProject, root } from '../../scripts/design-system/check.mjs';
import { filesAt, inspectValue, aliasCycles } from '../../scripts/design-system/analyze.mjs';
const policy = JSON.parse(fs.readFileSync(root + 'docs/design-system-guard-policy.json', 'utf8'));
const exceptions = JSON.parse(fs.readFileSync(root + 'docs/ui-style-exceptions.json', 'utf8'));
function probe(file, source) {
  const sources = filesAt(root);
  sources.set(file, source);
  return audit(sources, policy, exceptions);
}
function rejects(css, code) {
  const result = probe('app/guard-fixture.module.css', css);
  assert.ok(
    result.errors.some((e) => e.code === code),
    JSON.stringify(result.errors),
  );
}
test('Design System architectural guard accepts the current reviewed tree', () =>
  assert.deepEqual(checkProject().errors, []));
test('Fixed CSS colors include named, gradient, shadow and modern color functions', () => {
  for (const css of [
    '.x{color:#abc}',
    '.x:hover{background:red}',
    '.x:focus{outline:1px solid hsl(0 0% 0%)}',
    '.x{background:linear-gradient(white,transparent)}',
    '.x{box-shadow:0 0 1px oklch(50% 0 0)}',
  ])
    rejects(css, 'fixed-color');
});
test('Unknown token, token typo, local parallel declaration and malformed var suffix fail', () => {
  rejects('.x{color:var(--ui-text-prmary)}', 'undefined-token');
  rejects('.x{--new-color:var(--color-blue)}', 'parallel-token');
  rejects('.x{background:linear-gradient(var(--color-white)70,transparent)}', 'css-value');
});
test('Token alias cycle is a failing project result, including fallback edges', () => {
  const source =
    fs.readFileSync(root + 'styles/tokens.css', 'utf8') +
    '\n:root{--ui-cycle-a:var(--ui-cycle-b);--ui-cycle-b:var(--ui-cycle-a)}';
  assert.ok(probe('styles/tokens.css', source).errors.some((e) => e.code === 'token-cycle'));
  assert.equal(aliasCycles(new Map([['--a', ['var(--b, var(--a))']]])).length, 1);
});
test('Additional central literal colors and broken CSS imports fail', () => {
  const source = fs.readFileSync(root + 'styles/tokens.css', 'utf8') + '\n:root{--ui-extra:red}';
  assert.ok(probe('styles/tokens.css', source).errors.some((e) => e.code === 'token-literal'));
  rejects('@import "./missing.css";', 'css-import');
  rejects('.x{ color: var(--color-black);', 'css-syntax');
});
test('Shared Button, Select, Dialog, Checkbox, Card and sidebar ownership reject overrides', () => {
  for (const selector of [
    '.ui-button',
    '.ui-select-trigger',
    '.ui-dialog',
    '.menu-checkbox',
    '.menu-card',
    '.dashboard-rail',
  ]) {
    const r = probe(
      'app/guard-fixture.module.css',
      `.page ${selector}{border-radius:1px;padding:1px}`,
    );
    assert.ok(
      r.errors.some((e) => e.code === 'ownership' || e.code === 'feature-ownership'),
      selector,
    );
  }
});
test('New important, compat growth and unregistered global CSS fail', () => {
  rejects('.x{width:1px!important}', 'important');
  const file = 'styles/compat/global-before-text.css';
  assert.ok(
    probe(file, fs.readFileSync(root + file, 'utf8') + '\n.new{width:10px}').errors.some(
      (e) => e.code === 'compat-growth',
    ),
  );
  assert.ok(
    probe('app/new-overrides.css', '.x{width:1px}').errors.some((e) => e.code === 'new-global-css'),
  );
});
test('Layout, keyword colors, URL fragments and reviewed dynamic customer colors remain valid', () => {
  const r = probe(
    'app/guard-fixture.module.css',
    '.page .ui-button{width:100%;flex:1;margin:0;position:relative}.x{color:currentColor;background:transparent;border-color:inherit;fill:url(#fff)}',
  );
  assert.deepEqual(r.errors, []);
  assert.deepEqual(
    inspectValue('color-mix(in srgb, var(--color-black) 40%, transparent)').colors,
    [],
  );
  assert.ok(
    policy.bindings.some(
      (b) => b.name === '--public-brand' && b.expression === 'experience.brand_color',
    ),
  );
});
test('New inline colors, named SVG colors and shared-hook native copies fail', () => {
  for (const source of [
    'export const X=()=> <div style={{color:"red"}}/>',
    'export const X=()=> <svg><path fill="red"/></svg>',
  ]) {
    const r = probe('components/guard-fixture.tsx', source);
    assert.ok(r.errors.some((e) => e.code === 'script-color' || e.code === 'inline-appearance'));
  }
  assert.ok(
    probe(
      'app/guard-fixture.tsx',
      'export const X=()=> <button className="ui-button">Go</button>',
    ).errors.some((e) => e.code === 'native-duplicate'),
  );
});
test('Native semantic controls produce review suggestions rather than blanket bans', () => {
  const r = probe(
    'components/guard-fixture.tsx',
    'export const X=()=> <input type="file" aria-label="Upload"/>',
  );
  assert.deepEqual(r.errors, []);
  assert.equal(
    r.reviews.filter((review) => review.file === 'components/guard-fixture.tsx').length,
    1,
  );
});
test('A page class passed into a real Button cannot change its appearance', () => {
  const sources = filesAt(root);
  sources.set(
    'app/guard-fixture.tsx',
    'import {Button} from "@/components/ui"; import s from "./guard-fixture.module.css";export const X=()=> <Button className={s.bad}>Go</Button>',
  );
  sources.set('app/guard-fixture.module.css', '.bad{border-radius:1px}');
  assert.ok(
    audit(sources, policy, exceptions).errors.some((e) => e.code === 'class-composition-ownership'),
  );
  sources.set('app/guard-fixture.module.css', '.bad{width:100%;flex:1}');
  assert.deepEqual(audit(sources, policy, exceptions).errors, []);
});
test('Locked global exceptions reject condition changes and added declarations', () => {
  const entry = exceptions.find((e) => e.selector === '.domain-summary .menus-status-badge');
  const file = entry.file;
  const before = fs.readFileSync(root + file, 'utf8');
  const after = before.replace(
    'font-size: 14px;\n  padding: 4px 20px;',
    'font-size: 14px;\n  padding: 4px 20px;\n  border-radius: 1px;',
  );
  assert.notEqual(after, before);
  assert.ok(probe(file, after).errors.some((e) => e.code === 'ownership'));
  const changed = structuredClone(exceptions);
  changed[0].conditions = ['@media (min-width: 1px)'];
  assert.ok(
    audit(filesAt(root), policy, changed).errors.some(
      (e) => e.code === 'ownership' || e.code === 'stale-exception',
    ),
  );
});
test('Existing feature compositions are exact debt, not a file-wide bypass', () => {
  const entry = policy.featureCompositions.find(
    (e) => e.file === 'components/billing/plan-upgrade-dialog.module.css',
  );
  const source =
    fs.readFileSync(root + entry.file, 'utf8') + '\n.page :global(.ui-button){border-radius:1px}';
  assert.ok(probe(entry.file, source).errors.some((e) => e.code === 'ownership'));
});

test('Source-bound customer colors cannot silently switch to arbitrary dynamic inputs', () => {
  const r = probe(
    'components/guard-fixture.tsx',
    'export const X=()=> <div style={{"--public-brand":location.hash}}/>',
  );
  assert.ok(r.errors.some((e) => e.code === 'runtime-token'));
});
test('New specificity escalation and duplicate central token declarations fail', () => {
  rejects('.page .ui-button.ui-button{border-radius:1px}', 'specificity');
  rejects('#page .x{padding:1px}', 'specificity');
  const source =
    fs.readFileSync(root + 'styles/tokens.css', 'utf8') +
    '\n:root{--ui-duplicate:var(--color-black);--ui-duplicate:var(--color-white)}';
  assert.ok(probe('styles/tokens.css', source).errors.some((e) => e.code === 'duplicate-token'));
});
test('CSS dependency cycles are rejected even outside the root entry chain', () => {
  const r = probe('components/guard-fixture.module.css', '@import "./guard-fixture.module.css";');
  assert.ok(r.errors.some((e) => e.code === 'css-cycle'));
});
test('Input aliases and componentClasses retain ownership checks', () => {
  const sources = filesAt(root);
  sources.set(
    'app/guard-fixture.tsx',
    'import {Input as Field} from "@/components/ui";import s from "@/app/guard-fixture.module.css";export const X=()=> <Field className={componentClasses(s,"bad")}/>',
  );
  sources.set('app/guard-fixture.module.css', '.bad:focus-visible{outline-offset:0}');
  assert.ok(
    audit(sources, policy, exceptions).errors.some((e) => e.code === 'class-composition-ownership'),
  );
});
test('New SVG artwork requires review without converting existing logos to UI tokens', () => {
  const r = probe(
    'public/guard-artwork.svg',
    '<svg xmlns="http://www.w3.org/2000/svg"><path fill="red" d="M0 0h1v1z"/></svg>',
  );
  assert.ok(r.errors.some((e) => e.code === 'artwork-review'));
  assert.ok(policy.artwork['public/icons'].count > 0);
});

test('CI keeps mandatory gates and never converts failures into success', () => {
  const workflow = fs.readFileSync(root + '.github/workflows/design-system.yml', 'utf8');
  for (const command of [
    'style:check',
    'lint',
    'typecheck',
    'test',
    'format:check',
    'build',
    'test:design-system',
  ])
    assert.ok(
      workflow.includes('npm ' + (command === 'test' ? 'test' : 'run ' + command)),
      command,
    );
  assert.doesNotMatch(workflow, /continue-on-error|pull_request_target|secrets\./);
  assert.match(workflow, /pull_request:/);
});
test('Visual runners refuse automatic snapshot updates and production mutations', () => {
  const isolated = fs.readFileSync(root + 'playwright.design-system.config.ts', 'utf8');
  assert.match(isolated, /updateSnapshots: 'none'/);
  const routes = fs.readFileSync(root + 'tests/design-system-routes/readonly.spec.ts', 'utf8');
  assert.match(routes, /GET.*HEAD.*OPTIONS/);
  assert.doesNotMatch(routes, /\.skip\(|\.fixme\(|\.fill\(|\.click\(/);
  assert.match(routes, /Missing reviewed baseline/);
});
