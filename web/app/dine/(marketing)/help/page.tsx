import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('help');
export default function Page() {
  return <MarketingPage slug="help" />;
}
