// Cache the reference's procedural paper textures as small repeatable raster tiles.
// No full-page feTurbulence filter needs to be painted while the visitor scrolls.
import sharp from 'sharp';
import fs from 'node:fs/promises';
const output = new URL('../../public/images/menu/', import.meta.url);
await fs.mkdir(output, { recursive: true });
for (const [name, size, frequency, octaves, opacity] of [
  ['bahce-grain', 180, '.9', 3, '.13'],
  ['bahce-paper', 140, '.7', 4, '.2'],
]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)" opacity="${opacity}"/></svg>`;
  await sharp(Buffer.from(svg))
    .png()
    .toFile(new URL(`${name}.png`, output).pathname);
}
