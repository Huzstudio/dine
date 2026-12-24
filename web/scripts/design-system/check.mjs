import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { DOMParser } from '@xmldom/xmldom';
import {
  filesAt,
  parseCss,
  parseSource,
  inspectValue,
  inspectScript,
  aliasCycles,
  declarationRecord,
  ruleRecord,
  appearance,
  signature,
} from './analyze.mjs';
import { ownershipViolations } from '../check-ui-ownership.mjs';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');
const central = 'styles/tokens.css';
const fail = (errors, code, file, detail) => errors.push({ code, file, detail });
const normalize = (s) => s.replace(/\s+/g, ' ');
export function artworkGroups(sources) {
  const groups = {};
  for (const [file, source] of sources)
    if (file.endsWith('.svg')) {
      const group = file.startsWith('public/icons/')
        ? 'public/icons'
        : file.startsWith('public/brand/')
          ? 'public/brand'
          : 'other artwork';
      (groups[group] ??= []).push(`${file}:${hash(source)}`);
    }
  return Object.fromEntries(
    Object.entries(groups).map(([name, items]) => [
      name,
      { count: items.length, sha256: hash(items.sort().join('\n')) },
    ]),
  );
}
export function controlClasses(sources) {
  const result = [];
  for (const [file, source] of sources)
    if (/\.[jt]sx$/.test(file) && !file.startsWith('components/ui/')) {
      const ast = parseSource(source, file),
        modules = new Map(),
        controls = new Set();
      for (const n of ast.statements)
        if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
          const spec = n.moduleSpecifier.text;
          if (spec.endsWith('.module.css') && n.importClause?.name)
            modules.set(
              n.importClause.name.text,
              spec.startsWith('@/')
                ? spec.slice(2)
                : path.posix.normalize(path.posix.join(path.posix.dirname(file), spec)),
            );
          if (/(?:components\/ui|\/ui\/|^\.\/ui$|billing\/plan-action(?:-link)?$)/.test(spec))
            for (const e of n.importClause?.namedBindings?.elements ?? []) {
              if (
                [
                  'Button',
                  'PlanAction',
                  'PlanActionLink',
                  'ButtonLink',
                  'Input',
                  'Textarea',
                  'Select',
                  'Dropdown',
                  'Dialog',
                  'NotificationDialog',
                  'Badge',
                  'Checkbox',
                  'Card',
                  'Panel',
                  'Toast',
                  'Avatar',
                ].includes(e.propertyName?.text ?? e.name.text)
              )
                controls.add(e.name.text);
            }
        }
      function visit(n) {
        if (
          (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) &&
          controls.has(n.tagName.getText(ast))
        ) {
          const nativeType = n.attributes.properties.find(
            (a) => ts.isJsxAttribute(a) && a.name.getText(ast) === 'type',
          );
          const native =
            ts.isStringLiteral(nativeType?.initializer ?? n) &&
            ['file', 'checkbox', 'radio', 'range', 'color', 'hidden'].includes(
              nativeType.initializer.text,
            );
          const attr = n.attributes.properties.find(
            (a) => ts.isJsxAttribute(a) && a.name.getText(ast) === 'className',
          );
          if (attr?.initializer) {
            function collect(x) {
              if (
                ts.isCallExpression(x) &&
                x.expression.getText(ast) === 'componentClasses' &&
                ts.isIdentifier(x.arguments[0]) &&
                modules.has(x.arguments[0].text)
              ) {
                const css = modules.get(x.arguments[0].text);
                function parts(y) {
                  if (
                    ts.isStringLiteralLike(y) ||
                    ts.isTemplateHead(y) ||
                    ts.isTemplateMiddle(y) ||
                    ts.isTemplateTail(y)
                  )
                    for (const cls of y.text
                      .split(/\s+/)
                      .filter((c) => /^[\w-]+$/.test(c) && !c.endsWith('-')))
                      result.push({
                        file,
                        css,
                        class: cls,
                        control: n.tagName.getText(ast),
                        native,
                      });
                  ts.forEachChild(y, parts);
                }
                x.arguments.slice(1).forEach(parts);
                return;
              }
              if (ts.isStringLiteralLike(x))
                for (const cls of x.text.split(/\s+/).filter(Boolean))
                  result.push({
                    file,
                    css: null,
                    class: cls,
                    control: n.tagName.getText(ast),
                    native,
                  });
              if (
                ts.isPropertyAccessExpression(x) &&
                ts.isIdentifier(x.expression) &&
                modules.has(x.expression.text)
              )
                result.push({
                  file,
                  css: modules.get(x.expression.text),
                  class: x.name.text,
                  control: n.tagName.getText(ast),
                  native,
                });
              if (
                ts.isElementAccessExpression(x) &&
                ts.isIdentifier(x.expression) &&
                modules.has(x.expression.text) &&
                ts.isStringLiteralLike(x.argumentExpression)
              )
                result.push({
                  file,
                  css: modules.get(x.expression.text),
                  class: x.argumentExpression.text,
                  control: n.tagName.getText(ast),
                  native,
                });
              ts.forEachChild(x, collect);
            }
            collect(attr.initializer);
          }
        }
        ts.forEachChild(n, visit);
      }
      visit(ast);
    }
  return result;
}
export function audit(
  sources,
  policy,
  exceptions = [],
  fixedColors = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/fixed-color-responsibilities.json'), 'utf8'),
  ),
) {
  const errors = [],
    reviews = [],
    asts = new Map(),
    defs = new Map(),
    references = [],
    currentImportant = [],
    locals = [],
    inline = [],
    native = [],
    bindings = [];
  const registered = new Set(policy.runtimeNames);
  for (const [file, source] of sources) {
    if (file.endsWith('.css')) {
      let ast;
      try {
        ast = parseCss(source, file);
      } catch (e) {
        fail(errors, 'css-syntax', file, e.reason);
        continue;
      }
      asts.set(file, ast);
      if (!file.endsWith('.module.css') && !policy.globalFiles.includes(file))
        fail(
          errors,
          'new-global-css',
          file,
          'Register a justified owner, do not add an override stylesheet',
        );
      ast.walkDecls((d) => {
        const value = inspectValue(d.value, d.prop);
        value.invalid.forEach((message) =>
          fail(errors, 'css-value', file, `${d.source.start.line}: ${message}`),
        );
        references.push(...value.references.map((name) => ({ name, file })));
        if (d.prop.startsWith('--')) {
          (defs.get(d.prop) ?? defs.set(d.prop, []).get(d.prop)).push(d.value);
          if (file === central) {
            const siblings = d.parent.nodes.filter((n) => n.type === 'decl' && n.prop === d.prop);
            if (siblings.length > 1) fail(errors, 'duplicate-token', file, d.prop);
          }
          if (file !== central) locals.push(declarationRecord(d, file));
          else {
            if (!/^(?:--color-|--text-|--layout-|--ui-|--customer-)/.test(d.prop))
              fail(errors, 'token-name', file, d.prop);
            if (value.colors.length && !policy.literalTokens.includes(d.prop))
              fail(errors, 'token-literal', file, d.prop);
          }
        }
        if (file !== central && value.colors.length && d.prop !== 'content')
          fail(errors, 'fixed-color', file, `${d.source.start.line}: ${d.prop}`);
        if (d.important) currentImportant.push(declarationRecord(d, file));
      });
      ast.walkRules((rule) => {
        if (
          /#[\w-]+|\.([\w-]+)\.\1(?=[^\w-]|$)/.test(rule.selector) &&
          !(policy.specificityDebt ?? []).some(
            (r) =>
              r.file === file &&
              r.selector === rule.selector &&
              signature(r.conditions) === signature(ruleRecord(rule, file).conditions),
          )
        )
          fail(errors, 'specificity', file, rule.selector);
      });
      ast.walkAtRules('import', (rule) => {
        const spec = rule.params.match(/^(?:url\()?['"]([^'"]+)['"]\)?(?:\s|$)/)?.[1];
        if (!spec || /^(?:https?:|\/\/)/.test(spec)) {
          fail(errors, 'css-import', file, 'Only reviewed local CSS imports are allowed');
          return;
        }
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));
        if (!sources.has(resolved)) fail(errors, 'css-import', file, `Missing ${resolved}`);
      });
      if (file.startsWith('styles/compat/')) {
        const allowed = new Set((policy.compat[file] ?? []).map(signature));
        ast.walkRules((rule) => {
          if (!allowed.has(signature(ruleRecord(rule, file))))
            fail(errors, 'compat-growth', file, rule.selector);
        });
      }
    } else if (/\.[cm]?[jt]sx?$/.test(file)) {
      const script = inspectScript(source, file);
      const expected = fixedColors.find((r) => r.file === file)?.values ?? [];
      if (signature(script.colors) !== signature(expected))
        fail(
          errors,
          'script-color',
          file,
          'Fixed colors differ from exact output/identity responsibility inventory',
        );
      inline.push(...script.inline);
      native.push(...script.native);
      bindings.push(...script.bindings);
      references.push(...script.references.map((name) => ({ name, file })));
    } else if (file.endsWith('.svg')) {
      const issues = [];
      new DOMParser({
        onError: (level, message) => {
          if (level !== 'warning') issues.push(message);
        },
      }).parseFromString(source, 'image/svg+xml');
      if (issues.length) fail(errors, 'svg-syntax', file, issues.join('; '));
    }
  }
  const allowedLocals = new Set(policy.localProperties.map(signature));
  for (const d of locals)
    if (!allowedLocals.has(signature(d)))
      fail(errors, 'parallel-token', d.file, `${d.selector}: ${d.property}`);
  for (const entry of policy.localProperties)
    if (!locals.some((d) => signature(d) === signature(entry)))
      fail(errors, 'stale-local-property', entry.file, entry.property);
  const allowedBindings = new Set(policy.bindings.map(signature));
  for (const b of bindings) {
    if (!allowedBindings.has(signature(b))) fail(errors, 'runtime-token', b.file, b.name);
    registered.add(b.name);
  }
  for (const entry of policy.bindings)
    if (!bindings.some((d) => signature(d) === signature(entry)))
      fail(errors, 'stale-runtime-binding', entry.file, entry.name);
  for (const { name, file } of references)
    if (!defs.has(name) && !registered.has(name)) fail(errors, 'undefined-token', file, name);
  for (const cycle of aliasCycles(defs)) fail(errors, 'token-cycle', central, cycle);
  const important = new Set(policy.important.map(signature));
  for (const d of currentImportant)
    if (!important.has(signature(d))) fail(errors, 'important', d.file, d.selector);
  for (const item of important)
    if (!currentImportant.some((d) => signature(d) === item))
      fail(errors, 'stale-important', 'policy', 'Remove resolved important debt explicitly');
  const styles = new Set(policy.inlineStyles.map(signature));
  for (const item of inline)
    if (!styles.has(signature(item))) {
      const value = item.expression;
      if (
        /(?:color|background|border|shadow|fill|stroke|--[\w-]+)\s*[:'"}]/i.test(value) ||
        /\bstyle=/.test(value)
      )
        fail(
          errors,
          'inline-appearance',
          item.file,
          'Use owner CSS or register an exact dynamic composition binding',
        );
      else
        reviews.push({
          ...item,
          reason: 'New inline layout: inspect component contract; no automatic rewrite',
        });
    }
  const knownNative = new Set(policy.nativeControls.map((item) => signature(item)));
  for (const item of native)
    if (!knownNative.has(signature(item)) && !item.file.startsWith('components/ui/')) {
      if (/\bui-(?:button|input|textarea|select|dialog|badge)\b/.test(item.markup))
        fail(errors, 'native-duplicate', item.file, `${item.tag} recreates a shared UI hook`);
      else
        reviews.push({
          ...item,
          reason: 'New native control: review semantic/composition need before duplicating UI',
        });
    }
  // Exact existing global exceptions remain the authoritative, non-expanding allowlist.
  const global = [];
  for (const [file, ast] of asts)
    if (!file.startsWith('components/ui/')) {
      ast.walkRules((rule) => {
        if (
          !/\.(?:ui-(?:button|select|dialog|dropdown|toast|badge|avatar)(?:\b|--)|menus-status-badge\b|publication-submit\b|domain-connect-button\b)/.test(
            rule.selector,
          )
        )
          return;
        const declarations = rule.nodes
          .filter((n) => n.type === 'decl' && appearance.test(n.prop))
          .map((n) => `${n.prop}:${n.value}${n.important ? '!important' : ''}`);
        if (declarations.length)
          global.push({
            file,
            selector: normalize(rule.selector),
            conditions: ruleRecord(rule, file).conditions,
            declarations,
          });
      });
      ast.walkRules((rule) => {
        if (
          !/\.(?:menu-(?:panel|card|checkbox)\b|dashboard-(?:rail|mobile-)[\w-]*|ui-(?:checkbox|panel|card|navigation|tooltip)\b)/.test(
            rule.selector,
          )
        )
          return;
        if (file === 'components/dashboard/sidebar.module.css') return;
        if (rule.nodes.some((d) => d.type === 'decl' && appearance.test(d.prop)))
          fail(errors, 'feature-ownership', file, rule.selector);
      });
    }
  // Feature components own their internal hooks; old guard's global list excludes them by design.
  const compositions = new Set(
    policy.featureCompositions.map((r) =>
      signature({
        file: r.file,
        selector: r.selector,
        conditions: r.conditions,
        declarations: r.declarations,
      }),
    ),
  );
  const filtered = global.filter((r) => !compositions.has(signature(r)));
  for (const entry of policy.featureCompositions) {
    if (!entry.reason || !entry.reviewWhen)
      fail(errors, 'composition-reason', entry.file, entry.selector);
    let present = false;
    asts.get(entry.file)?.walkRules((rule) => {
      const item = {
        file: entry.file,
        selector: normalize(rule.selector),
        conditions: ruleRecord(rule, entry.file).conditions,
        declarations: rule.nodes
          .filter((d) => d.type === 'decl' && appearance.test(d.prop))
          .map((d) => `${d.prop}:${d.value}${d.important ? '!important' : ''}`),
      };
      if (
        signature(item) ===
        signature({
          file: entry.file,
          selector: entry.selector,
          conditions: entry.conditions,
          declarations: entry.declarations,
        })
      )
        present = true;
    });
    if (!present) fail(errors, 'stale-composition', entry.file, entry.selector);
  }
  for (const item of ownershipViolations(filtered, exceptions))
    fail(errors, 'ownership', item.file, item.selector);
  for (const item of ownershipViolations(exceptions, filtered))
    fail(errors, 'stale-exception', item.file, item.selector);
  for (const entry of exceptions)
    if (!entry.reason || !entry.reviewWhen)
      fail(errors, 'exception-reason', entry.file, entry.selector);
  // Caller-supplied class names on shared components are also appearance overrides.
  for (const binding of controlClasses(sources))
    for (const [file, ast] of asts) {
      if (binding.css && binding.css !== file) continue;
      if (!binding.css && file.endsWith('.module.css')) continue;
      ast.walkRules((rule) => {
        const escaped = binding.class.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (!new RegExp(`\\.${escaped}(?![\\w-])`).test(rule.selector)) return;
        // Only the rightmost compound styles the passed control; descendant content belongs to the wrapper.
        if (
          !rule.selector.split(',').some((part) =>
            new RegExp(`\\.${escaped}(?![\\w-])`).test(
              part
                .trim()
                .split(/\s+(?![^()]*\))/)
                .at(-1),
            ),
          )
        )
          return;
        const declarations = rule.nodes
          .filter((d) => d.type === 'decl' && appearance.test(d.prop))
          .map((d) => `${d.prop}:${d.value}${d.important ? '!important' : ''}`);
        if (!declarations.length) return;
        const item = {
          file,
          selector: normalize(rule.selector),
          conditions: ruleRecord(rule, file).conditions,
          declarations,
        };
        // The documented Input composition/native contracts are checked by the dedicated guard.
        if (binding.native) return;
        if (
          !compositions.has(signature(item)) &&
          !exceptions.some(
            (e) =>
              signature({
                file: e.file,
                selector: e.selector,
                conditions: e.conditions,
                declarations: e.declarations,
              }) === signature(item),
          )
        )
          fail(errors, 'class-composition-ownership', file, `${binding.control}: ${rule.selector}`);
      });
    }
  const groups = artworkGroups(sources);
  if (signature(groups) !== signature(policy.artwork))
    fail(
      errors,
      'artwork-review',
      'public',
      'Artwork changed: review independent brand/output colors and update exact digest intentionally',
    );
  // CSS dependency cycles are checked independently of root import tests.
  const visited = new Set();
  function visit(file, stack = []) {
    if (stack.includes(file)) {
      fail(errors, 'css-cycle', file, stack.join(' -> '));
      return;
    }
    if (visited.has(file)) return;
    const ast = asts.get(file);
    if (!ast) return;
    ast.walkAtRules('import', (r) => {
      const spec = r.params.match(/['"]([^'"]+)['"]/)?.[1];
      if (spec)
        visit(
          spec.startsWith('@/')
            ? spec.slice(2)
            : path.posix.normalize(path.posix.join(path.posix.dirname(file), spec)),
          [...stack, file],
        );
    });
    visited.add(file);
  }
  for (const file of asts.keys()) visit(file);
  return {
    errors,
    reviews,
    summary: {
      cssFiles: asts.size,
      tokenNames: defs.size,
      important: currentImportant.length,
      exceptions: exceptions.length,
      nativeControls: native.length,
      artwork: Object.values(groups).reduce((n, g) => n + g.count, 0),
    },
  };
}
export function checkProject(projectRoot = root) {
  const policy = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'docs/design-system-guard-policy.json'), 'utf8'),
  );
  const exceptions = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'docs/ui-style-exceptions.json'), 'utf8'),
  );
  return audit(
    filesAt(projectRoot),
    policy,
    exceptions,
    JSON.parse(
      fs.readFileSync(path.join(projectRoot, 'docs/fixed-color-responsibilities.json'), 'utf8'),
    ),
  );
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = checkProject();
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length) process.exitCode = 1;
}
