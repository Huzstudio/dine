import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesAt, parseCss, ruleRecord, inspectValue, signature } from './analyze.mjs';
export function metrics(root) {
  const sources = filesAt(root),
    result = {
      scope:
        'Authored app/components/styles CSS; excludes fixtures, generated output, dependencies and external email HTML',
      cssFiles: 0,
      cssLines: 0,
      rules: 0,
      declarations: 0,
      globalRules: 0,
      moduleRules: 0,
      important: 0,
      duplicateSelectors: 0,
      centralColorDeclarations: 0,
      outsideColorDeclarations: 0,
      centralTokenNames: 0,
    };
  const tokens = new Set();
  for (const [file, source] of sources)
    if (file.endsWith('.css')) {
      result.cssFiles++;
      result.cssLines += source.split('\n').length - 1;
      const seen = new Set();
      const ast = parseCss(source, file);
      ast.walkRules((rule) => {
        result.rules++;
        result[file.endsWith('.module.css') ? 'moduleRules' : 'globalRules']++;
        const key = signature({
          selector: rule.selector,
          conditions: ruleRecord(rule, file).conditions,
        });
        if (seen.has(key)) result.duplicateSelectors++;
        seen.add(key);
      });
      ast.walkDecls((d) => {
        result.declarations++;
        if (d.important) result.important++;
        if (file === 'styles/tokens.css' && d.prop.startsWith('--')) tokens.add(d.prop);
        if (d.prop !== 'content' && inspectValue(d.value, d.prop).colors.length)
          result[
            file === 'styles/tokens.css' ? 'centralColorDeclarations' : 'outsideColorDeclarations'
          ]++;
      });
    }
  result.centralTokenNames = tokens.size;
  return result;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv[2] ?? fileURLToPath(new URL('../../', import.meta.url));
  console.log(JSON.stringify(metrics(target), null, 2));
}
