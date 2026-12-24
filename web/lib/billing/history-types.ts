export type BillingOrder = {
  id: string;
  number: string | null;
  date: string;
  description: string;
  status: string;
  paid: boolean;
  amount: number;
  tax: number;
  refunded: number;
  currency: string;
  invoiceAvailable: boolean;
};
export type BillingOverview = {
  subscription: null | {
    plan: 'monthly' | 'annual';
    status: string;
    amount: number;
    currency: string;
    periodEnd: string;
    cancelAtPeriodEnd: boolean;
    pendingAnnualAt: string | null;
  };
  customer: null | { name: string; email: string; address: string[]; taxId: string | null };
  card: null | { brand: string; last4: string; month: number; year: number };
  methodsCount: number;
  orders: BillingOrder[];
  page: number;
  pages: number;
  total: number;
  unavailable: boolean;
};
export function billingPageNumber(value: unknown) {
  return typeof value === 'string' && /^[1-9]\d{0,4}$/.test(value) ? Number(value) : 1;
}
/** Polar monetary amounts are integer cents. Never add tax to total_amount again. */
export function billingMoney(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : locale === 'ru' ? 'ru-RU' : 'en-US', {
    style: 'currency',
    currency,
  }).format(amount / 100);
}
export function billingOrderStatus(
  order: Pick<BillingOrder, 'amount' | 'refunded' | 'status' | 'paid'>,
) {
  if (order.refunded > 0) return order.refunded >= order.amount ? 'refunded' : 'partial_refund';
  return order.paid ? 'paid' : order.status;
}
