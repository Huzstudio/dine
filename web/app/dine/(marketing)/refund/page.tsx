import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('refund');
export default function Page() {
  return <MarketingPage slug="refund" />;
}
