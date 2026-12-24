import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('pricing');
export default function Page() {
  return <MarketingPage slug="pricing" />;
}
