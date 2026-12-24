import { qrShapes, shapePath } from './shapes.ts';
import type { PDFPage } from 'pdf-lib';
import { PDFDocument, rgb } from 'pdf-lib';
import sharp from 'sharp';
import { escapeXml, qrGeometry, logoPlacement } from './render.ts';
import type { QrOptions } from './options.ts';
const MM = 72 / 25.4;
async function labelImage(document: PDFDocument, text: string, color: string, fontSize: number) {
  const label = [...text].slice(0, 36).join('') + ([...text].length > 36 ? '…' : '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="110"><text x="600" y="75" text-anchor="middle" font-family="sans-serif" font-weight="600" font-size="${Math.min(fontSize, 1100 / ([...label].length * 0.95))}" fill="${color}">${escapeXml(label)}</text></svg>`;
  return document.embedPng(await sharp(Buffer.from(svg)).png().toBuffer());
}
export async function qrPdf(link: string, options: QrOptions, company: string, logo?: Buffer) {
  const document = await PDFDocument.create();
  document.setTitle(`${company} - QR Menü`);
  document.setProducer('Huzstudio Dine');
  const card = options.template !== 'plain';
  const page = document.addPage(card ? [100 * MM, 150 * MM] : [100 * MM, 100 * MM]);
  const [width, height] = [page.getWidth(), page.getHeight()];
  const navy = options.template === 'table';
  if (navy) page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.067, 0.094, 0.153) });
  const qrSize = 70 * MM;
  const left = (width - qrSize) / 2;
  const bottom = card ? 40 * MM : (height - qrSize) / 2;
  const { modules, margin, extent } = qrGeometry(link, options);
  const unit = qrSize / extent;
  const backgroundChannels = [1, 3, 5].map(
    (start) => parseInt(options.background.slice(start, start + 2), 16) / 255,
  );
  page.drawRectangle({
    x: left,
    y: bottom,
    width: qrSize,
    height: qrSize,
    color: rgb(backgroundChannels[0], backgroundChannels[1], backgroundChannels[2]),
  });
  const white = rgb(1, 1, 1);
  drawQrShapes(page, modules, options, left, bottom, unit, margin, extent);
  const placement = logo ? logoPlacement(modules, Number(options.logo_size)) : undefined;
  if (logo && placement) {
    const x = left + (margin + placement.x) * unit;
    const y = bottom + (extent - margin - placement.y - placement.size) * unit;
    page.drawRectangle({
      x,
      y,
      width: placement.size * unit,
      height: placement.size * unit,
      color: white,
    });
    const image = await document.embedPng(logo);
    page.drawImage(image, {
      x: x + 0.5 * unit,
      y: y + 0.5 * unit,
      width: (placement.size - 1) * unit,
      height: (placement.size - 1) * unit,
    });
  }
  if (card) {
    const color = navy ? '#ffffff' : '#111827';
    const title = await labelImage(document, company, color, 52);
    page.drawImage(title, { x: 6 * MM, y: 122 * MM, width: 88 * MM, height: 8 * MM });
    const instruction = await labelImage(document, 'Menümüzü keşfedin', color, 50);
    page.drawImage(instruction, { x: 6 * MM, y: 21 * MM, width: 88 * MM, height: 8 * MM });
    const subtitle = await labelImage(document, 'Kameranızı QR koda yöneltin', color, 36);
    page.drawImage(subtitle, { x: 6 * MM, y: 13 * MM, width: 88 * MM, height: 8 * MM });
  }
  // Keep the QR itself vector-based at a fixed physical size; card labels support Turkish.
  return document.save();
}

export function drawQrShapes(
  page: PDFPage,
  modules: ReturnType<typeof qrGeometry>['modules'],
  options: QrOptions,
  left: number,
  bottom: number,
  unit: number,
  margin: number,
  extent: number,
) {
  for (const shape of qrShapes(modules, options)) {
    const channels = [1, 3, 5].map(
      (start) => parseInt(shape.color.slice(start, start + 2), 16) / 255,
    );
    const color = rgb(channels[0], channels[1], channels[2]);
    const x = left + (shape.x + margin) * unit,
      top = bottom + (extent - shape.y - margin) * unit;
    if (shape.radius) page.drawSvgPath(shapePath(shape), { x, y: top, scale: unit, color });
    else
      page.drawRectangle({
        x,
        y: top - shape.height * unit,
        width: shape.width * unit,
        height: shape.height * unit,
        color,
      });
  }
}
