'use server';
import { redirect } from 'next/navigation';
import { accountOrigin } from '@/lib/auth/destinations';
import type { AuthState } from '@/lib/auth/validation';
export async function changePassword(_previous: AuthState, _form: FormData): Promise<AuthState> {
  void _previous;
  void _form;
  redirect(accountOrigin());
}
