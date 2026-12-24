import { ownsAsset, type AssetKind } from './image-validation.ts';

export const RESTAURANT_ASSETS_BUCKET = 'restaurant-assets';
export const MENU_IMAGES_BUCKET = 'menu-images';
export const ASSET_URL_LIFETIME_SECONDS = 3600;
const DINE_PREFIX = 'dine/';
export const STORAGE_UUID_PATTERN = '[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';

export function dineAssetPath(
  key: string,
  ownerId: string,
  kind: AssetKind | 'product',
): string | null {
  if (!new RegExp(`^${STORAGE_UUID_PATTERN}$`).test(ownerId)) return null;
  const extension = kind === 'product' ? 'webp' : kind === 'logo' ? '(webp|svg)' : 'webp';
  const expected = new RegExp(`^dine/${ownerId}/${kind}/${STORAGE_UUID_PATTERN}\\.${extension}$`);
  return expected.test(key) ? key.slice(DINE_PREFIX.length) : null;
}

export function assetProvider(key: string, ownerId: string, kind: AssetKind): 'dine' | 'r2' | null {
  if (key.startsWith(DINE_PREFIX)) return dineAssetPath(key, ownerId, kind) ? 'dine' : null;
  return ownsAsset(key, ownerId, kind) ? 'r2' : null;
}
