// Public build-time configuration: this value is embedded in prerendered canonical metadata.
export function publicSiteOrigin(value = process.env.NEXT_PUBLIC_SITE_URL) {
  const url = new URL(value ?? 'https://dine.huzstudio.com');
  if (
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))
  )
    throw new Error('Invalid public site origin');
  return url.origin;
}
