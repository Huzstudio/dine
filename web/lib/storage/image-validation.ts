export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export type AssetKind = 'logo' | 'cover';
export function assetLimit(kind: AssetKind) {
  return kind === 'logo' ? MAX_LOGO_BYTES : MAX_IMAGE_BYTES;
}
export function allowedAssetType(type: string, kind: AssetKind) {
  return (
    ['image/png', 'image/jpeg', 'image/webp'].includes(type) ||
    (kind === 'logo' && type === 'image/svg+xml')
  );
}

export function imageType(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (
    bytes.length >= 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)
  )
    return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return 'image/jpeg';
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  )
    return 'image/webp';
  return null;
}
export function ownsAsset(key: string, userId: string, kind: AssetKind): boolean {
  return (
    (key.startsWith(`${userId}/${kind}/`) || key.startsWith(`onboarding/${userId}/${kind}/`)) &&
    /^[a-zA-Z0-9/._-]+$/.test(key) &&
    !key.includes('..')
  );
}

export function assetAccept(kind: AssetKind): string {
  const raster = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';
  return kind === 'logo' ? `${raster},.svg,image/svg+xml` : raster;
}

export function assetMime(name: string, type: string): string {
  if (type === 'image/jpg' || type === 'image/pjpeg') return 'image/jpeg';
  if (type && type !== 'application/octet-stream') return type;
  const extension = name.split('.').at(-1)?.toLowerCase();
  return (
    (
      {
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        webp: 'image/webp',
        svg: 'image/svg+xml',
      } as Record<string, string>
    )[extension ?? ''] ?? type
  );
}
