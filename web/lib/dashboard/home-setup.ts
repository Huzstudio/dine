import { businessInformationSchema } from '../auth/business-information.ts';
export function homeSetupState(data: {
  business: unknown;
  menuReady?: boolean;
  menus: number;
  categories: number;
  products: number;
  ready: boolean;
  domainReady: boolean;
}) {
  const parsed = businessInformationSchema.safeParse(data.business);
  const business = parsed.success ? parsed.data : null;
  const restaurant = Boolean(business?.company_name);
  const menu = data.menuReady ?? (data.menus > 0 && data.categories > 0 && data.products > 0);
  // Default appearance is ready without the optional store description.
  const appearance = restaurant;
  const completed = [restaurant, menu, appearance, data.domainReady];
  return { completed, progress: completed.filter(Boolean).length * 25, testMode: !data.ready };
}
