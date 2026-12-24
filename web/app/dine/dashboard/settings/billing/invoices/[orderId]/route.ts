import { requireRestaurant } from '@/lib/restaurants/context';
import { backendOrigin, workspacePath } from '@/lib/api/http';
import { dineSession } from '@/lib/auth/cookies';
export const dynamic = 'force-dynamic';
export async function GET(_request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  void _request;
  await requireRestaurant();
  const { orderId } = await params;
  const session = await dineSession();
  const response = await fetch(
    backendOrigin() +
      (await workspacePath()) +
      '/billing/orders/' +
      encodeURIComponent(orderId) +
      '/invoice',
    {
      headers: { Authorization: 'Bearer ' + session.accessToken },
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok)
    return new Response('Fatura şu anda indirilemiyor.', {
      status: response.status,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  const bytes = await response.arrayBuffer();
  if (
    bytes.byteLength > 10 * 1024 * 1024 ||
    !new TextDecoder().decode(bytes.slice(0, 5)).startsWith('%PDF-')
  )
    return new Response(null, { status: 502 });
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Dine-invoice.pdf"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
