import { DOMParser, XMLSerializer } from '@xmldom/xmldom';

const tags = new Set([
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'defs',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
  'mask',
  'pattern',
  'title',
  'desc',
  'use',
  'symbol',
  'style',
]);
const attributes = new Set([
  'xmlns',
  'xmlns:xlink',
  'viewBox',
  'width',
  'height',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'd',
  'points',
  'id',
  'class',
  'fill',
  'fill-rule',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'transform',
  'clip-path',
  'clip-rule',
  'mask',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientUnits',
  'gradientTransform',
  'spreadMethod',
  'fx',
  'fy',
  'fr',
  'patternUnits',
  'patternContentUnits',
  'patternTransform',
  'preserveAspectRatio',
  'href',
  'xlink:href',
  'style',
]);

export function sanitizeSvg(source: string): string {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error('SVG dosyası geçersiz.');
  const doc = new DOMParser({
    onError: () => {
      throw new Error('SVG dosyası geçersiz.');
    },
  }).parseFromString(source, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.localName !== 'svg' || root.namespaceURI !== 'http://www.w3.org/2000/svg')
    throw new Error('SVG dosyası geçersiz.');
  function clean(element: typeof root) {
    if (!element) return;
    for (let i = element.attributes.length - 1; i >= 0; i--) {
      const attribute = element.attributes.item(i)!;
      const value = attribute.value ?? '';
      if (
        !attributes.has(attribute.name) ||
        /\\|javascript:|data:|expression\s*\(|@import/i.test(value) ||
        /url\(\s*['"]?(?!#)/i.test(value) ||
        ((attribute.name === 'href' || attribute.name === 'xlink:href') && !value.startsWith('#'))
      )
        element.removeAttribute(attribute.name);
    }
    for (const node of Array.from(element.childNodes)) {
      if (node.nodeType === 1) {
        const child = node as typeof root;
        if (
          !child ||
          !tags.has(child.localName ?? '') ||
          child.namespaceURI !== root!.namespaceURI
        ) {
          element.removeChild(node);
          continue;
        }
        if (
          child.localName === 'style' &&
          /\\|url\(|@import|javascript:|expression\s*\(/i.test(child.textContent ?? '')
        ) {
          element.removeChild(node);
          continue;
        }
        clean(child);
      } else if (node.nodeType !== 3) element.removeChild(node);
    }
  }
  clean(root);
  return new XMLSerializer().serializeToString(root);
}
