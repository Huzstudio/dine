import 'server-only';
import { readPublicImage } from './public-media';
import { prepareFavicon } from './favicon';
export async function readFavicon(logoKey: string, ownerId: string) {
  const bytes = await readPublicImage(logoKey, ownerId, 'logo', 128);
  return bytes ? prepareFavicon(bytes) : null;
}
