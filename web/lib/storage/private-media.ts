import 'server-only';
import { backendOrigin, workspacePath } from '@/lib/api/http';
import { dineSession } from '@/lib/auth/cookies';
import { readBounded } from '@/lib/api/transport-policy';
export async function readOwnedImage(key: string, width: number) {
  const session = await dineSession();
  const response = await fetch(
    backendOrigin() +
      (await workspacePath()) +
      '/assets/content?' +
      new URLSearchParams({ key, width: String(width) }),
    {
      headers: { Authorization: 'Bearer ' + session.accessToken },
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    },
  );
  if (response.status === 404) return null;
  if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/webp')
    throw new Error('Image unavailable');
  return Buffer.from(await readBounded(response.body, 5 * 1024 * 1024));
}
