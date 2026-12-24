'use server';
import { redirect } from 'next/navigation';
import { accountOrigin } from '@/lib/auth/destinations';
export type AccountActionState = { error?: string; challenge?: string; sent?: boolean };
export async function requestAccountCode(
  _action: 'freeze' | 'delete',
): Promise<AccountActionState> {
  void _action;
  redirect(accountOrigin());
}
export async function confirmAccountAction(
  _previous: AccountActionState,
  _form: FormData,
): Promise<AccountActionState> {
  void _previous;
  void _form;
  redirect(accountOrigin());
}
