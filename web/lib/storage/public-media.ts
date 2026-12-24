import 'server-only';
import { backendOrigin } from '@/lib/api/http';
import { readBounded } from '@/lib/api/transport-policy';
import type { AssetKind } from './image-validation';
export async function readPublicImage(
  key: string,
  ownerId: string,
  kind: AssetKind | 'product',
  width: number,
) {
  const query = new URLSearchParams({ key, ownerId, kind, width: String(width) });
  const response = await fetch(backendOrigin() + '/dine/v1/public/media?' + query, {
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 404) return null;
  if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/webp')
    throw new Error('Görsel depodan alınamadı.');
  const buffer = await readBounded(response.body, 5 * 1024 * 1024);
  return Buffer.from(buffer);
}
