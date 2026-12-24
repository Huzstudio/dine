import { DineHome, homeMetadata } from '@/components/site/home-page';
export const generateMetadata = () => homeMetadata();
export default function Page() {
  return <DineHome />;
}
