import { serverApplicationPath } from '@/lib/domains/server-navigation';
import { redirect } from 'next/navigation';
export default async function Page() {
  redirect(await serverApplicationPath('/dine/dashboard/settings/account'));
}
