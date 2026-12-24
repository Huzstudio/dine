import { pathToFileURL } from 'node:url';
import { resolveDineConfiguration } from '../lib/auth/policy.ts';
import { publicAddressPolicy } from '../lib/domains/address-policy.ts';
import { stableQrOrigin } from '../lib/qr/options.ts';
import { publicSiteOrigin } from '../lib/site/origin.ts';

const APPROVED_APP_ORIGIN = 'https://dine.huzstudio.com';
const APPROVED_PLATFORM_DOMAIN = 'preview-dine.huzstudio.com';

function explicitOrigin(environment, key) {
  const value = environment[key];
  if (!value) throw new Error('An explicit deployment origin is required.');
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new Error('Deployment service origins must be HTTPS origins.');
  return url.origin;
}

export function verifyDeployment(environment) {
  if (environment.NODE_ENV !== 'production' || environment.DINE_LOCAL_DEVELOPMENT !== 'false')
    throw new Error('Production mode and explicit local-mode disablement are required.');
  for (const key of [
    'DINE_APP_ORIGIN',
    'DINE_AUTH_ORIGIN',
    'DINE_ACCOUNT_ORIGIN',
    'DINE_ISSUER',
    'DINE_BACKEND_ORIGIN',
    'DINE_PUBLIC_PLATFORM_DOMAIN',
    'DINE_SESSION_PASSWORD',
    'NEXT_PUBLIC_TURNSTILE_SITE_KEY',
    'QR_PUBLIC_ORIGIN',
    'NEXT_PUBLIC_SITE_URL',
  ]) {
    if (!environment[key]) throw new Error('An explicit deployment setting is required.');
  }
  if (environment.DINE_APP_ORIGIN !== APPROVED_APP_ORIGIN)
    throw new Error('The Dine application must use its approved production origin.');
  if (environment.DINE_PUBLIC_PLATFORM_DOMAIN !== APPROVED_PLATFORM_DOMAIN)
    throw new Error('The Dine public namespace must remain isolated from legacy domains.');
  if (environment.DINE_PUBLIC_MENU_ORIGIN !== undefined)
    throw new Error('The local public menu origin must not be configured in production.');

  const dine = resolveDineConfiguration(environment);
  const account = explicitOrigin(environment, 'DINE_ACCOUNT_ORIGIN');
  const backend = explicitOrigin(environment, 'DINE_BACKEND_ORIGIN');
  const addresses = publicAddressPolicy(environment);
  const qr = stableQrOrigin(environment.QR_PUBLIC_ORIGIN);
  const site = publicSiteOrigin(environment.NEXT_PUBLIC_SITE_URL);
  // The public identity issuer and Dine REST API intentionally share the
  // api.huzstudio.com gateway; app, auth, account and API must remain isolated.
  const serviceOrigins = [dine.app, dine.auth, account, backend];
  if (new Set(serviceOrigins).size !== serviceOrigins.length)
    throw new Error('Dine, Auth, Account and API require separate origins.');
  if (addresses.domain !== APPROVED_PLATFORM_DOMAIN || qr !== dine.app || site !== dine.app)
    throw new Error('Public menu, QR and canonical origins do not match the approved Dine host.');
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    verifyDeployment(process.env);
    console.log('Dine deployment configuration passed (values withheld).');
  } catch {
    console.error(
      'Dine deployment configuration rejected. Check HTTPS origins, isolated domains, local mode and independent session secret.',
    );
    process.exitCode = 1;
  }
}
