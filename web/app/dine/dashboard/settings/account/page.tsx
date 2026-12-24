import { redirect } from 'next/navigation';
import { accountOrigin } from '@/lib/auth/destinations';
export default function Page() {
  redirect(accountOrigin());
}
