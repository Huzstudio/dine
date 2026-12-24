import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
import valueParser from 'next/dist/compiled/postcss-value-parser/index.js';
import ts from 'typescript';

export const roots = ['app', 'components', 'styles', 'lib', 'public'];
export const appearance =
  /^(?:color|background(?:-.+)?|border(?:-.+)?|padding(?:-.+)?|font(?:-.+)?|line-height|letter-spacing|text-(?:align|transform|decoration)|height|min-height|max-height|outline(?:-.+)?|box-shadow|opacity|fill|stroke|resize)$/;
const colorProperties =
  /^(?:color|background(?:-.+)?|border(?:-.+)?|outline(?:-.+)?|(?:box|text)-shadow|fill|stroke|stop-color|flood-color|lighting-color|caret-color|accent-color|text-decoration-color|--.+)$/;
const colorFunctions = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|device-cmyk|light-dark)$/i;
const namedColors = new Set(
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(
    ' ',
  ),
);
export function filesAt(root) {
  const result = new Map();
  function visit(dir) {
    if (!fs.existsSync(path.join(root, dir))) return;
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const file = path.posix.join(dir, e.name);
      if (e.isDirectory()) visit(file);
      else if (/\.(?:css|[cm]?[jt]sx?|svg)$/.test(file) && !/\.test\.[jt]s$/.test(file))
        result.set(file, fs.readFileSync(path.join(root, file), 'utf8'));
    }
  }
  roots.forEach(visit);
  return result;
}
export function conditions(node) {
  const result = [];
  for (let p = node.parent; p && p.type !== 'root'; p = p.parent)
    if (p.type === 'atrule') result.unshift(`@${p.name} ${p.params}`);
  return result;
}
export function declarationRecord(d, file) {
  return {
    file,
    selector: d.parent.selector ?? `@${d.parent.name} ${d.parent.params}`,
    conditions: conditions(d.parent),
    property: d.prop,
    value: d.value,
    important: Boolean(d.important),
  };
}
export function ruleRecord(rule, file) {
  return {
    file,
    selector: rule.selector,
    conditions: conditions(rule),
    declarations: rule.nodes
      .filter((n) => n.type === 'decl')
      .map((d) => `${d.prop}:${d.value}${d.important ? '!important' : ''}`),
  };
}
export const signature = (value) => JSON.stringify(value);
export function inspectValue(value, property = 'color') {
  const references = [],
    colors = [],
    invalid = [];
  const ast = valueParser(value);
  ast.walk((node) => {
    if (node.type === 'function' && node.value.toLowerCase() === 'url') return false;
    if (node.type === 'function' && node.value === 'var') {
      const name = node.nodes.find((n) => n.type === 'word')?.value;
      if (!/^--[\w-]+$/.test(name ?? '')) invalid.push('Malformed var() reference');
      else references.push(name);
    }
    if (node.unclosed) invalid.push('Unclosed CSS value');
    if (node.type === 'function' && colorFunctions.test(node.value))
      colors.push(valueParser.stringify(node));
    if (
      node.type === 'word' &&
      (/^#[\da-f]{3,8}$/i.test(node.value) ||
        (colorProperties.test(property) && namedColors.has(node.value.toLowerCase())))
    )
      colors.push(node.value);
  });
  function adjacent(nodes) {
    nodes.forEach((n, i) => {
      if (n.type === 'function') {
        if (
          n.value === 'var' &&
          nodes[i + 1]?.type === 'word' &&
          n.sourceEndIndex === nodes[i + 1].sourceIndex
        )
          invalid.push('A var() cannot be concatenated with a suffix');
        adjacent(n.nodes);
      }
    });
  }
  adjacent(ast.nodes);
  return { references, colors, invalid };
}
export function parseSource(source, file) {
  return ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
}
function propertyName(node) {
  return node && (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) ? node.text : undefined;
}
export function inspectScript(source, file) {
  const ast = parseSource(source, file),
    colors = [],
    bindings = [],
    inline = [],
    native = [],
    references = [];
  function visit(n) {
    if (
      ts.isStringLiteralLike(n) ||
      ts.isNoSubstitutionTemplateLiteral(n) ||
      ts.isTemplateHead(n) ||
      ts.isTemplateMiddle(n) ||
      ts.isTemplateTail(n)
    ) {
      const value = n.text;
      for (const match of value.matchAll(
        /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\([^)]*\)/gi,
      ))
        colors.push({ position: n.pos, value: match[0] });
      references.push(...inspectValue(value).references);
    }
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'rgb')
      colors.push({ position: n.pos, value: n.getText(ast) });
    if (
      ts.isPropertyAssignment(n) &&
      colorProperties.test(propertyName(n.name) ?? '') &&
      ts.isStringLiteralLike(n.initializer) &&
      namedColors.has(n.initializer.text.toLowerCase())
    )
      colors.push({ position: n.pos, value: n.initializer.text });
    if (ts.isPropertyAssignment(n) && propertyName(n.name)?.startsWith('--'))
      bindings.push({ file, name: propertyName(n.name), expression: n.initializer.getText(ast) });
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) {
      const tag = n.tagName.getText(ast);
      const attrs = n.attributes.properties;
      const style = attrs.find((a) => ts.isJsxAttribute(a) && a.name.getText(ast) === 'style');
      if (style) inline.push({ file, tag, expression: style.initializer?.getText(ast) ?? '' });
      if (['button', 'input', 'textarea', 'select'].includes(tag))
        native.push({ file, tag, markup: n.getText(ast) });
      for (const a of attrs) {
        if (
          !ts.isJsxAttribute(a) ||
          !a.initializer ||
          !/^(?:color|fill|stroke|stopColor|floodColor)$/.test(a.name.getText(ast))
        )
          continue;
        const v = ts.isStringLiteral(a.initializer) ? a.initializer.text : null;
        if (v && namedColors.has(v.toLowerCase())) colors.push({ position: n.pos, value: v });
      }
    }
    ts.forEachChild(n, visit);
  }
  visit(ast);
  return {
    colors: colors.sort((a, b) => a.position - b.position).map((c) => c.value),
    bindings,
    inline,
    native,
    references,
  };
}
export function aliasCycles(definitions) {
  const graph = new Map();
  for (const [name, values] of definitions)
    graph.set(name, new Set(values.flatMap((v) => inspectValue(v).references)));
  const active = new Set(),
    done = new Set(),
    cycles = [];
  function visit(name, chain = []) {
    if (active.has(name)) {
      cycles.push([...chain, name].join(' -> '));
      return;
    }
    if (done.has(name)) return;
    active.add(name);
    for (const ref of graph.get(name) ?? []) if (graph.has(ref)) visit(ref, [...chain, name]);
    active.delete(name);
    done.add(name);
  }
  for (const name of graph.keys()) visit(name);
  return cycles;
}
export function parseCss(source, file) {
  return postcss.parse(source, { from: file });
}
