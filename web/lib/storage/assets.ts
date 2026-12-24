import 'server-only';
import { workspaceRequest, json } from '@/lib/api/http';
import type { RestaurantContext } from '@/lib/restaurants/context';
import { assetMime, assetLimit, allowedAssetType, type AssetKind } from './image-validation';
import { AssetValidationError } from './prepare-asset';
import { browserApplicationPath } from '@/lib/domains/navigation';
function previewPath(key: string) {
  return browserApplicationPath('/dine/api/menu/assets?key=' + encodeURIComponent(key));
}
export async function uploadAsset(file: File, _userId: string, kind: AssetKind | 'product') {
  void _userId;
  const mime = assetMime(file.name, file.type);
  const validationKind = kind === 'product' ? 'cover' : kind;
  if (
    !file.size ||
    file.size > assetLimit(validationKind) ||
    !allowedAssetType(mime, validationKind)
  )
    throw new AssetValidationError('Geçerli bir görsel seçin.');
  const saved = await workspaceRequest<{ key: string }>('/assets', {
    method: 'POST',
    ...json({
      kind,
      base64: Buffer.from(await file.arrayBuffer()).toString('base64'),
      content_type: mime,
    }),
  });
  return { key: saved.key, url: previewPath(saved.key) };
}
export async function uploadProductImage(file: File, _context: RestaurantContext) {
  void _context;
  return uploadAsset(file, '', 'product');
}
export async function verifyAsset(key: string, _userId: string, kind: AssetKind | 'product') {
  void _userId;
  if (key) await workspaceRequest('/assets/info?key=' + encodeURIComponent(key) + '&kind=' + kind);
}
export async function verifyProductImage(key: string, _context: RestaurantContext) {
  void _context;
  return verifyAsset(key, '', 'product');
}
export async function assetPreview(key: string, _userId: string, _kind: AssetKind | 'product') {
  void _userId;
  if (!key) return '';
  await verifyAsset(key, _userId, _kind);
  return previewPath(key);
}
export async function productImagePreview(key: string, _context: RestaurantContext) {
  void _context;
  return key ? previewPath(key) : '';
}
export async function productImagePreviews(keys: string[], _context: RestaurantContext) {
  void _context;
  return Object.fromEntries(
    [...new Set(keys)].filter(Boolean).map((key) => [key, previewPath(key)]),
  );
}
export async function restaurantAssetPreviews(
  keys: { logo: string; cover: string },
  _userId: string,
) {
  const results = await Promise.allSettled([
    assetPreview(keys.logo, _userId, 'logo'),
    assetPreview(keys.cover, _userId, 'cover'),
  ]);
  return {
    logo: results[0].status === 'fulfilled' ? results[0].value : '',
    cover: results[1].status === 'fulfilled' ? results[1].value : '',
    error: results.some((result) => result.status === 'rejected')
      ? 'Bazı görsellerin önizlemesi alınamadı. Kaydedilen görseller korunuyor; lütfen tekrar deneyin.'
      : '',
  };
}
