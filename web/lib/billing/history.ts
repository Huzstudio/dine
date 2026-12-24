import 'server-only';
import { workspaceRequest, mapKeys } from '@/lib/api/http';
import type { User } from '@/lib/api/types';
import type { BillingOverview } from './history-types';
export const emptyBilling = (page = 1): BillingOverview => ({
  subscription: null,
  customer: null,
  card: null,
  methodsCount: 0,
  orders: [],
  page,
  pages: 1,
  total: 0,
  unavailable: false,
});
export async function getBillingOverview(_user: User, page: number): Promise<BillingOverview> {
  void _user;
  return mapKeys(await workspaceRequest('/billing?page=' + page), 'wire') as BillingOverview;
}
export function invoiceDownloadPath(orderId: string) {
  return '/dashboard/settings/billing/invoices/' + encodeURIComponent(orderId);
}
