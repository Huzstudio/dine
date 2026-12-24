import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('accessibility');
export default function Page() {
  return <MarketingPage slug="accessibility" />;
}
