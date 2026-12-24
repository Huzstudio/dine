import { NextResponse, type NextRequest } from 'next/server';
import { publicAddressPolicy } from '@/lib/domains/address-policy';
import { configuration } from '@/lib/auth/configuration';
import { backendOrigin } from '@/lib/api/http';
import { readBounded } from '@/lib/api/transport-policy';
import { signVisit, visitKey, visitorCookie } from '@/lib/visits/policy';
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ hostname: string }> },
) {
  const { hostname } = await context.params;
  const local = configuration().local;
  const origin = new URL(publicAddressPolicy(process.env).origin);
  origin.hostname = hostname;
  if (
    request.headers.get('origin') !== origin.origin ||
    request.headers.get('content-type') !== 'application/json'
  )
    return new NextResponse(null, { status: 403 });
  const key = visitKey(process.env.DINE_VISIT_SIGNING_KEY);
  if (!key) return new NextResponse(null, { status: 503 });
  let input: { id?: unknown; menuId?: unknown };
  try {
    const bytes = await readBounded(request.body, 256);
    input = JSON.parse(new TextDecoder().decode(bytes));
    if (!input || typeof input !== 'object') throw new Error('Invalid event');
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (
    typeof input.id !== 'string' ||
    !uuid.test(input.id) ||
    typeof input.menuId !== 'string' ||
    !uuid.test(input.menuId)
  )
    return new NextResponse(null, { status: 400 });
  const cookieName = local ? 'Huzstudio.MenuVisitor' : '__Host-Huzstudio.MenuVisitor';
  const visitor = visitorCookie(key, request.cookies.get(cookieName)?.value);
  const body = JSON.stringify({
    id: input.id,
    menuId: input.menuId,
    hostname,
    visitor: visitor.id,
    userAgent: (request.headers.get('user-agent') ?? '').slice(0, 512),
  });
  const time = String(Math.floor(Date.now() / 1000));
  try {
    const upstream = await fetch(new URL('/dine/v1/public/menu-visits', backendOrigin()), {
      method: 'POST',
      body,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(3000),
      headers: {
        'Content-Type': 'application/json',
        'X-Visit-Time': time,
        'X-Visit-Signature': signVisit(key, time, body),
      },
    });
    await upstream.body?.cancel();
    const response = new NextResponse(null, {
      status: upstream.status === 204 ? 204 : 503,
      headers: { 'Cache-Control': 'no-store' },
    });
    if (upstream.status === 204 && visitor.fresh)
      response.cookies.set(cookieName, visitor.value, {
        httpOnly: true,
        secure: !local,
        sameSite: 'strict',
        path: '/',
        maxAge: 30 * 86400,
      });
    return response;
  } catch {
    return new NextResponse(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
