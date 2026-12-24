import { NextRequest, NextResponse } from 'next/server';
import * as client from 'openid-client';
import { configuration } from '@/lib/auth/configuration';
import { loginFlow } from '@/lib/auth/cookies';
import { oidcConfiguration } from '@/lib/auth/oidc';
import { canonicalAuthorizationEntry, speculativeAuthorizationRequest } from './policy';

const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };

export async function startAuthorization(request: NextRequest, screen?: 'register') {
  if (speculativeAuthorizationRequest(request.method, request.headers))
    return new NextResponse(null, { status: 204, headers });
  try {
    const config = configuration();
    const canonicalEntry = canonicalAuthorizationEntry(
      request.url,
      request.headers.get('host'),
      config.app,
      screen,
    );
    if (canonicalEntry) return NextResponse.redirect(canonicalEntry, { headers });
    const oidc = await oidcConfiguration();
    const verifier = client.randomPKCECodeVerifier();
    const state = client.randomState();
    const nonce = client.randomNonce();
    const challenge = await client.calculatePKCECodeChallenge(verifier);
    // Keep the current session until a verified callback replaces it. Merely
    // visiting a sign-in URL must never act as sign-out.
    const flow = await loginFlow();
    flow.kind = 'dine-flow';
    flow.verifier = verifier;
    flow.state = state;
    flow.nonce = nonce;
    flow.expiresAt = Date.now() + 600000;
    await flow.save();
    const authorization = client.buildAuthorizationUrl(oidc, {
      redirect_uri: config.callback,
      scope: 'openid huzstudio.dine',
      response_type: 'code',
      state,
      nonce,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    });
    const target = new URL(config.auth + '/authorize');
    target.search = authorization.search;
    if (screen === 'register') target.searchParams.set('screen', 'register');
    return NextResponse.redirect(target, { headers });
  } catch {
    return new NextResponse('Dine sign-in is unavailable.', { status: 503, headers });
  }
}
