import { redirect } from 'next/navigation';
import { configuration } from '@/lib/auth/configuration';
export default function Page() {
  redirect(configuration().auth + '/resend-verification-email');
}
