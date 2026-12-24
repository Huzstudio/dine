import { requireRestaurant } from '@/lib/restaurants/context';
import { businessInformationSchema } from '@/lib/auth/business-information';
import { ownedMenu } from '@/lib/menu/data';
import { previewProductImageKey } from '@/lib/menu/publication-data';
import { publicMediaPath, publicMediaWidth } from '@/lib/menu/public';
import { readOwnedImage } from '@/lib/storage/private-media';
export const dynamic = 'force-dynamic';
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, noarchive',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
export async function GET(
  request: Request,
  { params }: { params: Promise<{ menuId: string; asset: string[] }> },
) {
  const context = await requireRestaurant();
  const { menuId, asset } = await params;
  const url = new URL(request.url),
    width = publicMediaWidth(url.searchParams.get('width'));
  if (
    !publicMediaPath(asset) ||
    width === null ||
    [...url.searchParams.keys()].some((key) => key !== 'width')
  )
    return new Response(null, { status: 404, headers });
  try {
    if (!(await ownedMenu(context, menuId))) return new Response(null, { status: 404, headers });
    const kind = asset[0] === 'product' ? 'product' : asset[0] === 'logo' ? 'logo' : 'cover';
    if (kind === 'product' && asset[1] !== menuId)
      return new Response(null, { status: 404, headers });
    const business = businessInformationSchema.parse(
      context.user.app_metadata.business_information,
    );
    const key =
      kind === 'product'
        ? await previewProductImageKey(context, menuId, asset[2])
        : business[`${kind}_key`];
    if (!key) return new Response(null, { status: 404, headers });
    const image = await readOwnedImage(key, width);
    return image
      ? new Response(new Uint8Array(image), {
          headers: { ...headers, 'Content-Type': 'image/webp' },
        })
      : new Response(null, { status: 404, headers });
  } catch {
    return new Response(null, { status: 503, headers: { ...headers, 'Retry-After': '30' } });
  }
}
