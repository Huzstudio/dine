import sharp from 'sharp';
import { imageType } from './image-validation.ts';

/** Shared server-side processing for raster images before storage. */
export async function prepareRasterImage(input: Buffer, maxBytes: number) {
  const type = imageType(input);
  if (!type) throw new Error('Görsel işlenemedi. Geçerli bir PNG, JPEG veya WebP dosyası seçin.');
  let body: Buffer;
  try {
    const image = sharp(input, { limitInputPixels: 40_000_000, failOn: 'warning' });
    // Decode existing WebP too, so malformed files cannot bypass validation.
    if (type === 'image/webp') {
      await image.stats();
      body = input;
    } else {
      body = await image.rotate().webp({ quality: 90, alphaQuality: 100, effort: 4 }).toBuffer();
    }
  } catch {
    throw new Error('Görsel işlenemedi. Geçerli bir PNG, JPEG veya WebP dosyası seçin.');
  }
  if (body.length > maxBytes) throw new Error('İşlenen görsel dosya boyutu sınırını aşıyor.');
  return { body, contentType: 'image/webp' as const };
}
