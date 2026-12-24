'use server';
import { redirect } from 'next/navigation';
import { configuration } from '@/lib/auth/configuration';
import { dineSession, logoutFlow } from '@/lib/auth/cookies';
import type { AuthState } from '@/lib/auth/validation';
export async function signup(_previous: AuthState, _form: FormData): Promise<AuthState> {
  void _previous;
  void _form;
  redirect('/auth/signup');
}
export async function login(_previous: AuthState, _form: FormData): Promise<AuthState> {
  void _previous;
  void _form;
  redirect('/auth/login');
}
export async function requestEmail(
  mode: 'forgot-password' | 'resend',
  _previous: AuthState,
  _form: FormData,
): Promise<AuthState> {
  void _previous;
  void _form;
  redirect(
    configuration().auth + (mode === 'resend' ? '/resend-verification-email' : '/forgot-password'),
  );
}
export async function resetPassword(_previous: AuthState, _form: FormData): Promise<AuthState> {
  void _previous;
  void _form;
  redirect(configuration().auth + '/reset-password');
}
export async function logout() {
  const config = configuration();
  const session = await dineSession();
  if (
    session.kind === 'dine-session' &&
    typeof session.accessToken === 'string' &&
    session.accessToken
  ) {
    const response = await fetch(new URL('/auth/v1/sessions/current', config.issuer), {
      method: 'DELETE',
      headers: {
        Accept: 'application/json, application/problem+json',
        Authorization: 'Bearer ' + session.accessToken,
      },
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
    });
    if (![204, 401].includes(response.status)) {
      await response.body?.cancel();
      throw new Error('Central sign-out could not be confirmed.');
    }
  }
  session.destroy();
  const flow = await logoutFlow();
  flow.kind = 'dine-logout';
  flow.expiresAt = Date.now() + 60000;
  await flow.save();
  redirect(config.app + '/auth/logout');
}
export async function resendLoginConfirmation(
  _previous: AuthState,
  _form: FormData,
): Promise<AuthState> {
  void _previous;
  void _form;
  redirect(configuration().auth + '/resend-verification-email');
}
export async function socialLogin(_previous: AuthState, _form: FormData): Promise<AuthState> {
  void _previous;
  void _form;
  redirect('/auth/login');
}
export async function completeSocialSignup(
  _previous: AuthState,
  _form: FormData,
): Promise<AuthState> {
  void _previous;
  void _form;
  redirect('/auth/signup');
}
