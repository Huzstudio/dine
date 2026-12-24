import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const root = fileURLToPath(new URL('../', import.meta.url));
export function inspectGlobalAppearance(source, file) {
  const result = [];
  postcss.parse(source).walkRules((rule) => {
    if (
      !/\.(?:ui-(?:button|select|dialog|dropdown|toast|badge|avatar)(?:\b|--)|menus-status-badge\b|publication-submit\b|domain-connect-button\b)/.test(
        rule.selector,
      )
    )
      return;
    const declarations = rule.nodes.filter(
      (node) =>
        node.type === 'decl' &&
        /^(?:color|background(?:-.+)?|border(?:-.+)?|padding(?:-.+)?|font(?:-.+)?|line-height|height|min-height|max-height|outline(?:-.+)?|box-shadow|opacity)$/.test(
          node.prop,
        ),
    );
    if (!declarations.length) return;
    const conditions = [];
    for (let parent = rule.parent; parent && parent.type !== 'root'; parent = parent.parent)
      if (parent.type === 'atrule') conditions.unshift(`@${parent.name} ${parent.params}`);
    result.push({
      file,
      selector: rule.selector.replace(/\s+/g, ' '),
      conditions,
      declarations: declarations.map(
        (node) => `${node.prop}:${node.value}${node.important ? '!important' : ''}`,
      ),
    });
  });
  return result;
}
function files(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : file.endsWith('.css') ? [file] : [];
  });
}
export function currentGlobalAppearance() {
  return ['app', 'styles']
    .flatMap((dir) => files(path.join(root, dir)))
    .flatMap((file) =>
      inspectGlobalAppearance(fs.readFileSync(file, 'utf8'), path.relative(root, file)),
    );
}
export function ownershipViolations(current, exceptions) {
  const signature = (rule) =>
    JSON.stringify({
      file: rule.file,
      selector: rule.selector,
      conditions: rule.conditions,
      declarations: rule.declarations,
    });
  const approved = new Set(exceptions.map(signature));
  return current.filter((rule) => !approved.has(signature(rule)));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const exceptions = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/ui-style-exceptions.json'), 'utf8'),
  );
  const current = currentGlobalAppearance();
  const violations = [
    ...ownershipViolations(current, exceptions),
    ...ownershipViolations(exceptions, current),
  ];
  if (violations.length) {
    console.error(JSON.stringify(violations, null, 2));
    process.exitCode = 1;
  } else console.log('UI appearance ownership: no unreviewed global overrides.');
}
