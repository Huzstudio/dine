import { qrIdentitySchema } from '@/lib/qr/identity';
import { resolveQrRestaurant } from '@/lib/qr/data';
export const dynamic = 'force-dynamic';
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
};
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ restaurantId: string }> },
) {
  void _request;
  const { restaurantId } = await params;
  if (!qrIdentitySchema.safeParse(restaurantId).success)
    return new Response(null, { status: 404, headers });
  try {
    const target = await resolveQrRestaurant(restaurantId);
    if (!target) return new Response('Menü şu anda yayında değil.', { status: 404, headers });
    // A temporary, uncached redirect observes domain changes and unpublishing on every scan.
    return new Response(null, {
      status: 307,
      headers: { ...headers, Location: target.destination },
    });
  } catch {
    return new Response('Menü bağlantısı alınamadı. Lütfen tekrar deneyin.', {
      status: 503,
      headers: { ...headers, 'Retry-After': '30' },
    });
  }
}
