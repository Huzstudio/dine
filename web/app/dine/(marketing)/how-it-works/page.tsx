import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('how-it-works');
export default function Page() {
  return <MarketingPage slug="how-it-works" />;
}
