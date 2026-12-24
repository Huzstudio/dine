import 'server-only';
import { configuration } from './configuration';
export function accountOrigin() {
  const config = configuration();
  const url = new URL(
    process.env.DINE_ACCOUNT_ORIGIN ??
      (config.local ? 'http://127.0.0.1:3002' : 'https://account.huzstudio.com'),
  );
  if (
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' &&
      !(
        config.local &&
        url.protocol === 'http:' &&
        ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
      ))
  )
    throw new Error('Invalid account origin');
  return url.origin;
}
