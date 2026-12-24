'use server';
import { redirect } from 'next/navigation';
import { accountOrigin } from '@/lib/auth/destinations';
import type { BusinessInformationState } from '@/lib/auth/business-information';
export async function updateProfile(
  _previous: BusinessInformationState,
  _form: FormData,
): Promise<BusinessInformationState> {
  void _previous;
  void _form;
  redirect(accountOrigin());
}
export async function changeEmail(
  _previous: BusinessInformationState,
  _form: FormData,
): Promise<BusinessInformationState> {
  void _previous;
  void _form;
  redirect(accountOrigin());
}
