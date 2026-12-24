import { serverApplicationPath } from '@/lib/domains/server-navigation';
import { redirect } from 'next/navigation';

export default async function NewMenuPage() {
  redirect(await serverApplicationPath('/dine/dashboard/menu?create=1'));
}
