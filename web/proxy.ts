import { NextResponse, type NextRequest, type NextFetchEvent } from 'next/server';
import { publicAddressPolicy } from './lib/domains/address-policy';
import { siteHost, dineInternalPath } from './lib/domains/host';
import { publicMediaPath } from './lib/menu/public';
import { resolveLocale, localeCookie } from './lib/i18n/config';
import { internalRouteHeader, sealPublicRoute, validPublicRoute } from './lib/domains/routing';
import { recordSiteVisit } from './lib/analytics/site-visits';
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  event.waitUntil(recordSiteVisit(request));
  const path = request.nextUrl.pathname;
  for (const name of ['x-dine-locale', 'x-dine-signed-in', 'x-dine-public-site'])
    request.headers.delete(name);
  const internalMarker = request.headers.get(internalRouteHeader);
  request.headers.delete(internalRouteHeader);
  if (path.startsWith('/sites/')) {
    if (!(await validPublicRoute(internalMarker, path)))
      return new NextResponse(null, { status: 404 });
    request.headers.set('x-dine-public-site', '1');
    return NextResponse.next({ request: { headers: request.headers } });
  }
  if (path === '/sites' || path.startsWith('/marketing-static/'))
    return new NextResponse(null, { status: 404 });
  let host: string;
  try {
    host = new URL('http://' + (request.headers.get('host') ?? request.nextUrl.host)).hostname
      .toLowerCase()
      .replace(/\.$/, '');
  } catch {
    return new NextResponse(null, { status: 404 });
  }
  const applicationHosts = [process.env.DINE_APP_ORIGIN, process.env.QR_PUBLIC_ORIGIN]
    .filter(Boolean)
    .map((value) => new URL(value!).hostname);
  const addresses = publicAddressPolicy(process.env);
  const kind = siteHost(
    host,
    applicationHosts,
    addresses.local,
    addresses.hostname,
    addresses.overrides,
  );
  if (kind === 'invalid') return new NextResponse(null, { status: 404 });
  if (kind === 'site') {
    const visit = path === '/_visit' && request.method === 'POST';
    if (!visit && !['GET', 'HEAD'].includes(request.method))
      return new NextResponse(null, { status: 405 });
    const media =
      path.startsWith('/media/') &&
      (path === '/media/favicon.ico' || publicMediaPath(path.slice(7).split('/')));
    if (path !== '/' && !media && !visit) return new NextResponse(null, { status: 404 });
    const url = request.nextUrl.clone();
    url.pathname = '/sites/' + encodeURIComponent(host) + (visit ? '/visit' : media ? path : '');
    request.headers.set('x-dine-public-site', '1');
    request.headers.set(internalRouteHeader, await sealPublicRoute(url.pathname));
    const response = NextResponse.rewrite(url, { request: { headers: request.headers } });
    response.headers.set('X-Huzstudio-Public-Site', '1');
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  if (
    /^\/(?:brand|dine\/brand)(?:\/|$)/.test(path) ||
    path === '/robots.txt' ||
    path === '/sitemap.xml'
  )
    return NextResponse.next();
  request.headers.set(
    'x-dine-locale',
    resolveLocale(
      undefined,
      request.cookies.get(localeCookie)?.value,
      request.headers.get('accept-language'),
      request.headers.get('cf-ipcountry'),
    ),
  );
  request.headers.set(
    'x-dine-signed-in',
    request.cookies.has('Huzstudio.Dine.Session') ||
      request.cookies.has('__Host-Huzstudio.Dine.Session')
      ? '1'
      : '0',
  );
  if (path === '/dine' || path.startsWith('/dine/'))
    return NextResponse.next({ request: { headers: request.headers } });
  const url = request.nextUrl.clone();
  url.pathname = dineInternalPath(path);
  const response = NextResponse.rewrite(url, { request: { headers: request.headers } });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
// Keep framework endpoints, including the development /_next/hmr socket, out of Dine rewrites.
export const config = {
  matcher: ['/((?!_next/|favicon.ico|images/|icons/|design-system/).*)'],
};
