import { BillingCenter } from '../../components/billing/billing-center';
import { BillingLoading } from '../../components/billing/billing-loading';
import type { BillingOverview } from '../../lib/billing/history-types';
import { translator } from '../../lib/i18n/translate';
export function BillingCenterFixture() {
  const params = new URLSearchParams(location.search);
  const state = params.get('billing');
  const t = translator(params.get('locale') === 'en' ? 'en' : 'tr');
  if (state === 'loading') return <BillingLoading t={t} />;
  const data: BillingOverview = {
    subscription:
      state === 'free'
        ? null
        : {
            plan: 'monthly',
            status: state === 'past_due' ? 'past_due' : 'active',
            amount: 19900,
            currency: 'try',
            periodEnd: '2026-11-19T12:00:00Z',
            cancelAtPeriodEnd: state === 'canceled',
            pendingAnnualAt: state === 'annual' ? '2026-11-19T12:00:00Z' : null,
          },
    customer:
      state === 'free'
        ? null
        : {
            name: 'Test Restoranı',
            email: 'billing@example.com',
            address: ['Test Caddesi No: 1', 'İstanbul', 'TR'],
            taxId: null,
          },
    card:
      state === 'free' || state === 'no-card'
        ? null
        : { brand: 'visa', last4: '4242', month: 12, year: 2030 },
    methodsCount: state === 'free' ? 0 : 1,
    orders:
      state === 'free'
        ? []
        : [
            {
              id: 'c1000000-0000-4000-8000-000000000001',
              number: 'DINE-2026-0001',
              date: '2026-10-19T12:00:00Z',
              description: 'Dine Pro Monthly',
              status: 'paid',
              paid: true,
              amount: 19900,
              tax: 3317,
              refunded: state === 'refund' ? 10000 : 0,
              currency: 'try',
              invoiceAvailable: true,
            },
          ],
    page: 1,
    pages: state === 'pagination' ? 3 : 1,
    total: state === 'pagination' ? 21 : state === 'free' ? 0 : 1,
    unavailable: state === 'error',
  };
  return (
    <div className="dashboard-page-layout">
      <BillingCenter data={data} t={t} />
    </div>
  );
}
