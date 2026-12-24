import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('cookies');
export default function Page() {
  return <MarketingPage slug="cookies" />;
}
