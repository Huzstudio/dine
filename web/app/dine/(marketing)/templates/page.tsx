import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('templates');
export default function Page() {
  return <MarketingPage slug="templates" />;
}
