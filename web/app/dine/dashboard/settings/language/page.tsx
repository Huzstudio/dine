import { redirect } from 'next/navigation';
import { accountOrigin } from '@/lib/auth/destinations';
import { requireVerifiedUser } from '@/lib/auth/session';
export default async function LanguagePage() {
  await requireVerifiedUser();
  redirect(accountOrigin() + '/language');
}
