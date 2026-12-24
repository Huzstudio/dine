import QRCode from 'qrcode';
import { qrShapes, shapePath } from './shapes.ts';
import sharp from 'sharp';
import type { QrOptions } from './options.ts';

export function escapeXml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]!,
  );
}
export function qrGeometry(link: string, options: QrOptions) {
  const modules = QRCode.create(link, { errorCorrectionLevel: 'H' }).modules;
  const margin = Number(options.margin);
  const extent = modules.size + margin * 2;
  const pixels = extent * Math.ceil(Number(options.size) / extent);
  return { modules, margin, extent, pixels };
}
export function logoPlacement(modules: QRCode.BitMatrix, percentage = 14) {
  const size = (modules.size * percentage) / 100;
  const centre = (modules.size - size) / 2;
  return { x: centre, y: centre, size };
}
export function qrSvg(link: string, options: QrOptions, logo?: Buffer) {
  const { modules, margin, extent, pixels } = qrGeometry(link, options);
  const cells = qrShapes(modules, options).map((shape) =>
    shape.radius
      ? `<path transform="translate(${shape.x + margin} ${shape.y + margin})" d="${shapePath(shape)}" fill="${shape.color}"/>`
      : `<rect x="${shape.x + margin}" y="${shape.y + margin}" width="${shape.width}" height="${shape.height}" fill="${shape.color}"/>`,
  );
  // High error correction supports a bounded overlay at the exact geometric centre.
  const placement = logo ? logoPlacement(modules, Number(options.logo_size)) : undefined;
  const inset = 0.5;
  const overlay =
    logo && placement
      ? `<rect data-qr-logo-backdrop="" x="${margin + placement.x}" y="${margin + placement.y}" width="${placement.size}" height="${placement.size}" fill="#ffffff"/><image x="${margin + placement.x + inset}" y="${margin + placement.y + inset}" width="${placement.size - 2 * inset}" height="${placement.size - 2 * inset}" href="data:image/png;base64,${logo.toString('base64')}"/>`
      : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" viewBox="0 0 ${extent} ${extent}" shape-rendering="${options.module_style === 'square' && options.corner_style === 'square' ? 'crispEdges' : 'geometricPrecision'}"><rect width="${extent}" height="${extent}" fill="${options.background}"/>${cells.join('')}${overlay}</svg>`;
}
export async function qrPng(link: string, options: QrOptions, logo?: Buffer) {
  return sharp(Buffer.from(qrSvg(link, options, logo)))
    .png()
    .toBuffer();
}
