import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('about');
export default function Page() {
  return <MarketingPage slug="about" />;
}
