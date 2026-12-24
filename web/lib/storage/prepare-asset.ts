import { assetLimit, allowedAssetType, imageType, type AssetKind } from './image-validation.ts';
import { prepareRasterImage } from './prepare-image.ts';
import { sanitizeSvg } from './svg.ts';

export class AssetValidationError extends Error {}
export async function prepareAsset(file: File, kind: AssetKind | 'product') {
  const validationKind = kind === 'product' ? 'cover' : kind;
  const limit = assetLimit(validationKind);
  if (!file.size || file.size > limit)
    throw new AssetValidationError(
      kind === 'logo' ? 'Logo en fazla 2 MB olabilir.' : 'Görsel en fazla 5 MB olabilir.',
    );
  if (!allowedAssetType(file.type, validationKind))
    throw new AssetValidationError('Geçerli bir görsel seçin.');
  const bytes = Buffer.from(await file.arrayBuffer());
  if (file.type === 'image/svg+xml') {
    try {
      return {
        body: Buffer.from(sanitizeSvg(bytes.toString('utf8'))),
        contentType: 'image/svg+xml' as const,
        extension: 'svg' as const,
      };
    } catch {
      throw new AssetValidationError('SVG dosyası geçersiz.');
    }
  }
  if (imageType(bytes) !== file.type)
    throw new AssetValidationError('Dosya içeriği seçilen görsel türüyle eşleşmiyor.');
  try {
    return { ...(await prepareRasterImage(bytes, limit)), extension: 'webp' as const };
  } catch (error) {
    throw new AssetValidationError(error instanceof Error ? error.message : 'Görsel işlenemedi.');
  }
}
