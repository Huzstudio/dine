import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { assetProvider } from './asset-reference.ts';

export function faviconVersion(logoKey: string) {
  return createHash('sha256').update(logoKey).digest('hex');
}
export function faviconObjectKey(logoKey: string, ownerId: string) {
  if (!assetProvider(logoKey, ownerId, 'logo')) throw new Error('Logo kullanıcıya ait değil.');
  return `${ownerId}/favicon/${faviconVersion(logoKey)}.ico`;
}
// ICO embeds separate PNG frames; keep transparency and fit the entire logo.
export async function prepareFavicon(bytes: Buffer) {
  const sizes = [16, 32, 48, 64];
  const images = await Promise.all(
    sizes.map((size) =>
      sharp(bytes, { limitInputPixels: 40_000_000 })
        .rotate()
        .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer(),
    ),
  );
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((image, index) => {
    const entry = 6 + index * 16;
    header[entry] = sizes[index];
    header[entry + 1] = sizes[index];
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}
