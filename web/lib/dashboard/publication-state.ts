import 'server-only';
import { dashboardSummary } from './summary';
import type { RestaurantContext } from '@/lib/restaurants/context';
export async function publicationState(_context: RestaurantContext) {
  void _context;
  return (await dashboardSummary()).ready;
}
