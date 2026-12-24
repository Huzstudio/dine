import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as fontkit from 'fontkit';
import sharp from 'sharp';
import { PDFDocument, rgb } from 'pdf-lib';
import { escapeXml, qrSvg, qrGeometry, logoPlacement } from './render.ts';
import { drawQrShapes } from './pdf.ts';
import type { QrOptions } from './options.ts';

// Approved SVG/print palettes supplied by the user; not administration UI colors.
const palette = {
  ink: '#000000',
  paper: '#E4E2DE',
  yellow: '#FFD000',
  purple: '#1F1542',
  lavender: '#D4D3FB',
  surface: '#F8F9FD',
  plum: '#765A8A',
  brand: '#030304',
  white: '#ffffff',
  neon: '#EEFF00',
};
const inter = fontkit.create(
  readFileSync(path.join(process.cwd(), 'app/fonts/inter/InterVariable.ttf')),
) as fontkit.Font;
const kregan = fontkit.create(
  readFileSync(path.join(process.cwd(), 'app/fonts/qr-kregan/Kregan-DEMO.otf')),
) as fontkit.Font;
const background = sharp(
  readFileSync(path.join(process.cwd(), 'public/images/qr/scan-background.webp')),
)
  .png()
  .toBuffer();
const suppliedBackgrounds = Object.fromEntries(
  ['feedback', 'opinion', 'navigate'].map((id) => [
    id,
    readFileSync(path.join(process.cwd(), `public/images/qr/${id}-background.jpg`)).toString(
      'base64',
    ),
  ]),
);
function font(family: 'inter' | 'kregan', weight: number) {
  return family === 'kregan' ? kregan : inter.getVariation({ wght: weight });
}
function line(
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  width: number,
  weight = 400,
  family: 'inter' | 'kregan' = 'inter',
) {
  const requested = font(family, weight);
  const face = [...text].every((character) =>
    requested.hasGlyphForCodePoint(character.codePointAt(0)!),
  )
    ? requested
    : font('inter', weight);
  const run = face.layout(text);
  const advance = run.positions.reduce((sum, p) => sum + p.xAdvance, 0);
  const scale = Math.min(size / face.unitsPerEm, width / Math.max(advance, 1));
  let pen = 0;
  return `<g fill="${color}" transform="translate(${x - (advance * scale) / 2} ${y}) scale(${scale} ${-scale})">${run.glyphs
    .map((glyph, i) => {
      const position = run.positions[i];
      const result = `<path transform="translate(${pen + position.xOffset} ${position.yOffset})" d="${glyph.path.toSVG()}"/>`;
      pen += position.xAdvance;
      return result;
    })
    .join('')}</g>`;
}
function block(
  text: string,
  x: number,
  centre: number,
  size: number,
  color: string,
  width: number,
  height: number,
  weight = 400,
  family: 'inter' | 'kregan' = 'inter',
) {
  // Preserve explicit newlines; wrap additional words, then fit the complete block.
  const requested = font(family, weight);
  const face = [...text].every((character) =>
    requested.hasGlyphForCodePoint(character.codePointAt(0)!),
  )
    ? requested
    : font('inter', weight);
  const measure = (value: string) =>
    (face.layout(value).positions.reduce((sum, p) => sum + p.xAdvance, 0) * size) / face.unitsPerEm;
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let current = '';
    for (const word of paragraph.split(/\s+/)) {
      const next = current ? current + ' ' + word : word;
      if (current && measure(next) > width) {
        lines.push(current);
        current = word;
      } else current = next;
    }
    lines.push(current);
  }
  const actual = Math.min(size, height / Math.max(lines.length * 1.18, 1));
  const step = actual * 1.18;
  const first = centre - ((lines.length - 1) * step) / 2 + actual * 0.32;
  return lines
    .map((value, i) => line(value, x, first + i * step, actual, color, width, weight, family))
    .join('');
}
function arc(text: string) {
  const face = font('inter', 900),
    run = face.layout(text.replace(/\n/g, ' '));
  const total = run.positions.reduce((sum, p) => sum + p.xAdvance, 0);
  const scale = Math.min(340 / face.unitsPerEm, 2150 / Math.max(total, 1));
  const radius = 1150;
  let pen = (-total * scale) / 2;
  return `<g fill="${palette.ink}">${run.glyphs
    .map((glyph, i) => {
      const advance = run.positions[i].xAdvance * scale;
      const angle = (pen + advance / 2) / radius;
      const x = 1275 + radius * Math.sin(angle),
        y = 1700 - radius * Math.cos(angle);
      pen += advance;
      return `<g transform="translate(${x} ${y}) rotate(${(angle * 180) / Math.PI})"><path transform="scale(${scale} ${-scale}) translate(${-run.positions[i].xAdvance / 2} 0)" d="${glyph.path.toSVG()}"/></g>`;
    })
    .join('')}</g>`;
}
export function posterQrBox(options: QrOptions) {
  if (options.design === 'feedback') return { x: 975, y: 2022, size: 650 };
  if (options.design === 'opinion') return { x: 500, y: 897.5, size: 1550 };
  if (options.design === 'navigate') return { x: 625, y: 1084, size: 1300 };
  return options.design === 'scan'
    ? { x: 775, y: 1339, size: 1000 }
    : options.design === 'thanks'
      ? { x: 700, y: 1288, size: 1150 }
      : { x: 925, y: 1394.5, size: 700 };
}
export async function qrPosterSvg(
  link: string,
  options: QrOptions,
  logo?: Buffer,
  includeQr = true,
) {
  const { design, heading, description, brand, footer, note, callout } = options;
  let body = '';
  if (design === 'feedback' || design === 'opinion' || design === 'navigate') {
    body = `<image width="2550" height="3300" href="data:image/jpeg;base64,${suppliedBackgrounds[design]}"/>`;
    if (design === 'feedback') {
      body += line(heading.replace(/\n/g, ' '), 1275, 1139, 500, palette.white, 2100, 900);
      body += block(description, 1275, 1530, 130, palette.ink, 2100, 400);
      body += block(callout, 1275, 1820, 130, palette.ink, 2100, 200, 700);
    } else if (design === 'opinion') {
      body += block(heading, 1275, 680, 150, palette.white, 2100, 250, 800);
      body += block(footer, 1275, 2670, 130, palette.white, 2100, 250);
    } else {
      body += block(heading, 1275, 560, 400, palette.neon, 2200, 650, 900);
      body += block(callout, 1275, 2690, 140, palette.neon, 2200, 200, 900);
      body += block(description, 1275, 2840, 70, palette.neon, 2200, 130);
      body += block(footer, 1275, 3010, 70, palette.ink, 2100, 110, 900);
      body += `<g transform="rotate(-90 440 2200)">${block(brand, 440, 2200, 70, palette.ink, 1300, 100)}</g>`;
      body += `<g transform="rotate(90 2115 1300)">${block(brand, 2115, 1300, 70, palette.ink, 1300, 100)}</g>`;
    }
  } else if (design === 'scan') {
    body = `<image width="2550" height="3300" href="data:image/png;base64,${(await background).toString('base64')}"/><circle cx="1275" cy="1839" r="725" fill="${palette.paper}"/>`;
    body += arc(heading) + block(description, 1275, 840, 50, palette.ink, 1000, 360, 800);
    body +=
      block(footer, 1275, 2770, 70, palette.ink, 2100, 110, 700) +
      block(note, 1275, 2945, 48, palette.ink, 1500, 160, 700);
  } else if (design === 'thanks') {
    body = `<rect width="2550" height="3300" fill="${palette.yellow}"/><rect y="2640" width="2550" height="660" fill="${palette.purple}"/>`;
    body += block(heading, 1275, 430, 300, palette.purple, 2100, 420, 400, 'kregan');
    body += block(description, 1275, 950, 105, palette.purple, 1900, 500, 400, 'kregan');
    body += block(footer, 1275, 2970, 80, palette.white, 2150, 300);
  } else {
    body = `<rect width="2550" height="3300" fill="${palette.lavender}"/><rect x="400" y="344" width="1750" height="2506" rx="200" fill="${palette.surface}"/>`;
    body += block(brand, 1275, 175, 80, palette.brand, 2300, 200);
    body += block(heading, 1275, 855, 210, palette.plum, 1550, 430, 900);
    body += block(description, 1275, 1150, 80, palette.plum, 1550, 180, 300);
    body += block(callout, 1275, 2395, 80, palette.plum, 1550, 360, 300);
    body += block(note, 1275, 3030, 80, palette.brand, 2300, 170, 300);
    body += block(footer, 1275, 3150, 80, palette.brand, 2300, 130, 700);
  }
  const box = posterQrBox(options);
  const code = qrSvg(link, options, logo)
    .replace(/<svg /, `<svg x="${box.x}" y="${box.y}" `)
    .replace(/width="\d+" height="\d+"/, `width="${box.size}" height="${box.size}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2550" height="3300" viewBox="0 0 2550 3300"><title>${escapeXml(heading)}</title><desc>${escapeXml([description, brand, footer, note, callout].join(' '))}</desc>${body}${includeQr ? code : ''}</svg>`;
}
export async function qrPosterPng(link: string, options: QrOptions, logo?: Buffer) {
  // Raster QR modules must land on integer pixels; resizing a complete SVG can blur them.
  const box = posterQrBox(options),
    { extent } = qrGeometry(link, options);
  const width = Math.max(
    1020,
    (Number(options.size) / 256) * 1020,
    Math.ceil((extent * 4 * 2550) / box.size),
  );
  const scale = width / 2550;
  const pixels = extent * Math.max(4, Math.floor((box.size * scale) / extent));
  const code = qrSvg(link, options, logo).replace(
    /width="\d+" height="\d+"/,
    `width="${pixels}" height="${pixels}"`,
  );
  const image = await sharp(Buffer.from(code)).png().toBuffer();
  return sharp(Buffer.from(await qrPosterSvg(link, options, undefined, false)))
    .resize({ width })
    .composite([
      {
        input: image,
        left: Math.round((box.x + box.size / 2) * scale - pixels / 2),
        top: Math.round((box.y + box.size / 2) * scale - pixels / 2),
      },
    ])
    .png()
    .toBuffer();
}
export async function qrPosterPdf(
  link: string,
  options: QrOptions,
  company: string,
  logo?: Buffer,
) {
  const document = await PDFDocument.create();
  document.setTitle(`${company} - QR Menü`);
  const width = (150 * 72) / 25.4,
    scale = width / 2550,
    height = 3300 * scale;
  const page = document.addPage([width, height]);
  const artwork = await sharp(Buffer.from(await qrPosterSvg(link, options, undefined, false)))
    .resize(2040)
    .png()
    .toBuffer();
  page.drawImage(await document.embedPng(artwork), { x: 0, y: 0, width, height });
  const box = posterQrBox(options),
    { modules, margin, extent } = qrGeometry(link, options);
  const left = box.x * scale,
    bottom = height - (box.y + box.size) * scale,
    qrSize = box.size * scale,
    unit = qrSize / extent;
  const color = (hex: string) => {
    const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
    return rgb(channels[0], channels[1], channels[2]);
  };
  page.drawRectangle({
    x: left,
    y: bottom,
    width: qrSize,
    height: qrSize,
    color: color(options.background),
  });
  drawQrShapes(page, modules, options, left, bottom, unit, margin, extent);
  if (logo) {
    const placement = logoPlacement(modules, Number(options.logo_size));
    const x = left + (margin + placement.x) * unit,
      y = bottom + (extent - margin - placement.y - placement.size) * unit;
    page.drawRectangle({
      x,
      y,
      width: placement.size * unit,
      height: placement.size * unit,
      color: color(palette.white),
    });
    page.drawImage(await document.embedPng(logo), {
      x: x + unit / 2,
      y: y + unit / 2,
      width: (placement.size - 1) * unit,
      height: (placement.size - 1) * unit,
    });
  }
  return document.save();
}
