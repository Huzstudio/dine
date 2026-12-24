import 'server-only';
import { cookies } from 'next/headers';
import { getIronSession, type SessionOptions } from 'iron-session';
import { configuration } from './configuration';

export type DineSession = {
  kind: 'dine-session';
  version: 2;
  accessToken: string;
  subject: string;
  expiresAt: number;
  organizationId?: string;
  pendingOrganizationRequestId?: string;
  pendingOrganizationName?: string;
};
export type LoginFlow = {
  kind: 'dine-flow';
  state: string;
  nonce: string;
  verifier: string;
  expiresAt: number;
};

function options(kind: 'Session' | 'Flow' | 'Logout'): SessionOptions {
  const config = configuration();
  const ttl = kind === 'Session' ? 300 : 600;
  return {
    cookieName: config.local ? `Huzstudio.Dine.${kind}` : `__Host-Huzstudio.Dine.${kind}`,
    password: config.password,
    ttl,
    cookieOptions: {
      httpOnly: true,
      secure: !config.local,
      sameSite: 'lax',
      path: '/',
      maxAge: ttl,
    },
  };
}
export async function dineSession() {
  return getIronSession<DineSession>(await cookies(), options('Session'));
}
export async function loginFlow() {
  return getIronSession<LoginFlow>(await cookies(), options('Flow'));
}

export async function logoutFlow() {
  return getIronSession<{ kind?: 'dine-logout'; expiresAt?: number }>(
    await cookies(),
    options('Logout'),
  );
}
