import { BillingLoading } from '@/components/billing/billing-loading';
import { getTranslations } from '@/lib/i18n/server';
export default async function Loading() {
  return <BillingLoading t={await getTranslations()} />;
}
