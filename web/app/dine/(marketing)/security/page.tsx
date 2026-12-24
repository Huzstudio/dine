import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('security');
export default function Page() {
  return <MarketingPage slug="security" />;
}
