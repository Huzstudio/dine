import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('terms');
export default function Page() {
  return <MarketingPage slug="terms" />;
}
