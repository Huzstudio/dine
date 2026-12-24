import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('features');
export default function Page() {
  return <MarketingPage slug="features" />;
}
