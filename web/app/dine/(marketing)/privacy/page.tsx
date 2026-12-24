import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('privacy');
export default function Page() {
  return <MarketingPage slug="privacy" />;
}
