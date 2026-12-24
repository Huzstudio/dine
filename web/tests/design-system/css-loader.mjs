import postcss from 'postcss';
import path from 'node:path';
import crypto from 'node:crypto';
// The fixture preserves selector specificity and declarations, but does not claim to be a Next production page.
export default function scopeFixtureCss(source) {
  const prefix =
    'ds_' +
    crypto
      .createHash('sha256')
      .update(path.relative(process.cwd(), this.resourcePath))
      .digest('hex')
      .slice(0, 8) +
    '_';
  const root = postcss.parse(source),
    names = {};
  root.walkRules((rule) => {
    rule.selector = rule.selector.replace(/:global\(([^)]+)\)/g, (_, value) =>
      value.replaceAll('.', '__GLOBAL_DOT__'),
    );
    rule.selector = rule.selector
      .replace(/\.([a-zA-Z_][\w-]*)/g, (_, name) => {
        names[name] = prefix + name;
        return '.' + names[name];
      })
      .replaceAll('__GLOBAL_DOT__', '.');
  });
  return (
    'var style=document.createElement("style");style.textContent=' +
    JSON.stringify(root.toString()) +
    ';document.head.appendChild(style);module.exports=' +
    JSON.stringify(names) +
    ';'
  );
}
