import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const messages = JSON.parse(fs.readFileSync(path.join(root, 'lib/i18n/messages.json'), 'utf8'));
const errors = [];
const normalize = (value) => value.trim().replace(/\s+/g, ' ');
const hasMessage = (value) =>
  Object.hasOwn(messages, value) || Object.hasOwn(messages, normalize(value));
const placeholders = (value) =>
  [...new Set([...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort();
for (const [key, message] of Object.entries(messages)) {
  for (const locale of ['tr', 'en', 'ru']) {
    if (typeof message[locale] !== 'string' || !message[locale].trim())
      errors.push(`${key}: missing ${locale}`);
  }
  if (
    typeof message.tr === 'string' &&
    typeof message.en === 'string' &&
    JSON.stringify(placeholders(message.tr)) !== JSON.stringify(placeholders(message.en))
  )
    errors.push(`${key}: interpolation parameters differ`);
}
function files(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory()
      ? files(file)
      : /\.tsx?$/.test(file) && !file.includes('.test.')
        ? [file]
        : [];
  });
}
function explicitlyMultilingual(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (
      ts.isJsxElement(parent) &&
      parent.openingElement.attributes.properties.some(
        (attribute) =>
          ts.isJsxAttribute(attribute) &&
          attribute.name.getText() === 'lang' &&
          attribute.initializer &&
          ts.isStringLiteral(attribute.initializer),
      )
    )
      return true;
  }
  return false;
}
for (const file of ['app', 'components', 'lib'].flatMap((directory) =>
  files(path.join(root, directory)),
)) {
  const relative = path.relative(root, file);
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const report = (node, message) =>
    errors.push(
      `${relative}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}: ${message}`,
    );
  function checkArgument(node) {
    if (ts.isStringLiteralLike(node) && node.text && !hasMessage(node.text))
      report(node, `missing translation: ${node.text}`);
    if (ts.isConditionalExpression(node)) {
      checkArgument(node.whenTrue);
      checkArgument(node.whenFalse);
    }
  }
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === 't' && node.arguments[0])
      checkArgument(node.arguments[0]);
    // Customer copy has its own four-language dictionary, tested independently.
    if (
      relative !== 'lib/menu/customer-experience.ts' &&
      ts.isStringLiteralLike(node) &&
      /[ğüşöçıİĞÜŞÖÇ]/.test(node.text) &&
      !hasMessage(node.text) &&
      !explicitlyMultilingual(node)
    )
      report(node, `uncatalogued text: ${node.text}`);
    if (ts.isJsxText(node) && /[ğüşöçıİĞÜŞÖÇ]/.test(node.text) && !explicitlyMultilingual(node))
      report(node, `unlocalized JSX: ${normalize(node.text)}`);
    ts.forEachChild(node, visit);
  }
  visit(source);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else
  console.log(
    `Translation audit passed: ${Object.keys(messages).length} messages, all three application languages, no uncatalogued Turkish copy or unlocalized Turkish JSX.`,
  );
