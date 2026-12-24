/** Preserve the internal mount on shared/local hosts; use clean paths on Dine's host. */
export function applicationPath(href: string, dedicatedHost: boolean) {
  if (!dedicatedHost || !/^\/dine(?:[/?#]|$)/.test(href)) return href;
  const path = href.slice(5);
  // Stripping the mount must never turn a relative URL into a network-path URL.
  if (/^\/[\\/]/.test(path)) return href;
  return path === '' || path.startsWith('?') || path.startsWith('#') ? `/${path}` : path;
}

/** External services receive a canonical browser URL for the selected origin. */
export function applicationUrl(href: string, origin: string | URL) {
  const base = new URL(origin);
  return new URL(applicationPath(href, base.hostname === 'dine.huzstudio.com'), base);
}

/** A rewrite may retain an internal URL; the request Host still selects the mount.
 * Host affects only the relative path, never the redirect's origin. */
export function requestApplicationUrl(href: string, request: Request) {
  const base = new URL(request.url);
  const host = (request.headers.get('host') ?? base.host).split(':')[0].toLowerCase();
  return new URL(applicationPath(href, host === 'dine.huzstudio.com'), base);
}

export function languageCookiePath(host: string | null) {
  void host;
  return '/';
}

/** Client fetches use the same canonical paths as links, including POST uploads. */
export function browserApplicationPath(href: string) {
  return applicationPath(href, true);
}
