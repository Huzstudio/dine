import { NextResponse } from 'next/server';
import { configuration } from '@/lib/auth/configuration';
import { logoutFlow } from '@/lib/auth/cookies';

export const dynamic = 'force-dynamic';
export async function GET() {
  const config = configuration();
  const flow = await logoutFlow();
  const valid =
    flow.kind === 'dine-logout' &&
    typeof flow.expiresAt === 'number' &&
    flow.expiresAt > Date.now();
  flow.destroy();
  const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
  if (!valid) return NextResponse.redirect(config.app + '/', { headers });
  const nonce = crypto.randomUUID();
  // Only a user-authorized server action can create the short-lived, single-use flow.
  // Top-level POST carries the auth host's HttpOnly cookie without sharing it with Dine.
  return new NextResponse(
    `<!doctype html><html><head><meta charset="utf-8"><title>Signing out</title></head><body><form method="post" action="${config.auth}/signout"><button type="submit">Çıkışı tamamla</button></form><script nonce="${nonce}">document.forms[0].submit()</script></body></html>`,
    {
      headers: {
        ...headers,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; form-action ${config.auth} ${config.account} ${config.app}; base-uri 'none'; frame-ancestors 'none'`,
      },
    },
  );
}
