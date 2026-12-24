import { requireRestaurant } from '@/lib/restaurants/context';
import { getTranslations } from '@/lib/i18n/server';
import { emptyBilling, getBillingOverview } from '@/lib/billing/history';
import { billingPageNumber } from '@/lib/billing/history-types';
import { BillingCenter } from '@/components/billing/billing-center';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { user } = await requireRestaurant();
  const t = await getTranslations();
  const page = billingPageNumber((await searchParams).page);
  let data;
  try {
    data = await getBillingOverview(user, page);
  } catch {
    data = { ...emptyBilling(page), unavailable: true };
  }
  return <BillingCenter data={data} t={t} />;
}
