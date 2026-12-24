import { publicRestaurant } from '@/lib/domains/public-site';
import { publishedProductImageKey } from '@/lib/menu/public-data';
import { publicMediaPath, publicMediaWidth } from '@/lib/menu/public';
import { readFavicon } from '@/lib/storage/favicon-storage';
import { faviconVersion } from '@/lib/storage/favicon';
import { readPublicImage } from '@/lib/storage/public-media';

export const dynamic = 'force-dynamic';
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
export async function GET(
  request: Request,
  { params }: { params: Promise<{ hostname: string; asset: string[] }> },
) {
  const { hostname, asset } = await params;
  const url = new URL(request.url);
  const width = publicMediaWidth(url.searchParams.get('width'));
  const isFavicon = asset.length === 1 && asset[0] === 'favicon.ico';
  if (
    (!isFavicon && !publicMediaPath(asset)) ||
    width === null ||
    [...url.searchParams.keys()].some((key) => key !== (isFavicon ? 'v' : 'width'))
  )
    return new Response(null, { status: 404, headers });
  try {
    const restaurant = await publicRestaurant(hostname);
    if (!restaurant) return new Response(null, { status: 404, headers });
    if (isFavicon) {
      const logo = restaurant.business.logo_key;
      if (
        !logo ||
        (url.searchParams.has('v') && url.searchParams.get('v') !== faviconVersion(logo))
      )
        return new Response(null, { status: 404, headers });
      const ico = await readFavicon(logo, restaurant.ownerId);
      return new Response(ico ? new Uint8Array(ico) : null, {
        status: ico ? 200 : 404,
        headers: { ...headers, 'Content-Type': 'image/x-icon' },
      });
    }
    let key: string | null;
    let ownerId: string;
    let kind: 'logo' | 'cover' | 'product';
    if (asset[0] === 'product') {
      if (!restaurant.restaurantId) return new Response(null, { status: 404, headers });
      kind = 'product';
      key = await publishedProductImageKey(
        restaurant.restaurantId,
        asset[1],
        asset[2],
        restaurant.paid,
      );
      ownerId = restaurant.ownerId;
    } else {
      kind = asset[0] === 'logo' ? 'logo' : 'cover';
      key = restaurant.business[`${kind}_key`];
      ownerId = restaurant.ownerId;
    }
    if (!key) return new Response(null, { status: 404, headers });
    const image = await readPublicImage(key, ownerId, kind, width);
    if (!image) return new Response(null, { status: 404, headers });
    return new Response(new Uint8Array(image), {
      headers: { ...headers, 'Content-Type': 'image/webp' },
    });
  } catch {
    return new Response(null, { status: 503, headers: { ...headers, 'Retry-After': '30' } });
  }
}
