export function resolveDineConfiguration(environment: Record<string, string | undefined>) {
  const development = environment.NODE_ENV !== 'production';
  const local =
    environment.DINE_LOCAL_DEVELOPMENT === 'true' ||
    (development && environment.DINE_LOCAL_DEVELOPMENT === undefined);
  const app = new URL(
    environment.DINE_APP_ORIGIN ?? (local ? 'http://127.0.0.1:3003' : 'https://dine.huzstudio.com'),
  );
  const auth = new URL(
    environment.DINE_AUTH_ORIGIN ??
      (local ? 'http://127.0.0.1:3000' : 'https://auth.huzstudio.com'),
  );
  const account = new URL(
    environment.DINE_ACCOUNT_ORIGIN ??
      (local ? 'http://127.0.0.1:3002' : 'https://account.huzstudio.com'),
  );
  const issuer = new URL(environment.DINE_ISSUER ?? (local ? 'http://127.0.0.1:5301/' : ''));
  for (const url of [app, auth, issuer, account]) {
    if (
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash ||
      (local
        ? !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
          !['http:', 'https:'].includes(url.protocol)
        : url.protocol !== 'https:')
    )
      throw new Error('Invalid dine origin configuration');
  }
  const password = environment.DINE_SESSION_PASSWORD;
  const clientId = environment.DINE_CLIENT_ID ?? 'huzstudio-dine';
  if (
    !password ||
    password.length < 32 ||
    !password.trim() ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(clientId) ||
    app.origin === auth.origin
  )
    throw new Error('Invalid dine session configuration');
  return {
    app: app.origin,
    auth: auth.origin,
    account: account.origin,
    issuer: issuer.href,
    callback: app.origin + '/auth/callback',
    clientId,
    local,
    password,
  };
}

export function canonicalAuthorizationEntry(
  requestUrl: string,
  requestHost: string | null,
  appOrigin: string,
  screen?: 'register',
) {
  const canonical = new URL(appOrigin);
  const requestOrigin = requestHost
    ? new URL(`${canonical.protocol}//${requestHost}`).origin
    : new URL(requestUrl).origin;
  const canonicalOrigin = canonical.origin;
  if (requestOrigin === canonicalOrigin) return null;
  return `${canonicalOrigin}${screen === 'register' ? '/dine/auth/signup' : '/dine/auth/login'}`;
}

export function validDineSession(value: {
  kind?: unknown;
  version?: unknown;
  accessToken?: unknown;
  subject?: unknown;
  expiresAt?: unknown;
}): value is {
  kind: 'dine-session';
  version: 2;
  accessToken: string;
  subject: string;
  expiresAt: number;
} {
  return (
    value.kind === 'dine-session' &&
    value.version === 2 &&
    typeof value.accessToken === 'string' &&
    value.accessToken.length > 0 &&
    value.accessToken.length < 8192 &&
    typeof value.subject === 'string' &&
    value.subject.length > 0 &&
    typeof value.expiresAt === 'number' &&
    Number.isFinite(value.expiresAt) &&
    value.expiresAt > Date.now() &&
    value.expiresAt <= Date.now() + 300000
  );
}

/** Framework/browser speculation must never start a stateful OIDC transaction. */
export function speculativeAuthorizationRequest(method: string, headers: Headers) {
  return (
    method === 'HEAD' ||
    headers.has('next-router-prefetch') ||
    headers.has('next-router-segment-prefetch') ||
    [headers.get('purpose'), headers.get('sec-purpose')].some((value) =>
      /\bprefetch\b/i.test(value ?? ''),
    )
  );
}

export function authorizationEntryPath(path: string) {
  return /^(?:\/dine)?\/auth\/(?:login|signup)(?:[?#]|$)/.test(path);
}
