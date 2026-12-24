import { MarketingPage, publicMetadata } from '@/components/site/route-page';
export const generateMetadata = () => publicMetadata('contact');
export default function Page() {
  return <MarketingPage slug="contact" />;
}
