import { MenuBrowser } from '../../components/public-menu/menu-browser';
import { PublicMenuShell } from '../../components/public-menu/shell';
import { RestaurantInformation } from '../../components/public-menu/restaurant';
import { MenuSkipLink } from '../../components/public-menu/language-context';
import { sampleMenu } from '../../lib/site/demo-menu';
import { businessInformationSchema } from '../../lib/auth/business-information';
export function CustomerI18nFixture() {
  const menu = sampleMenu({ template: 'classic', product: 'Unchanged restaurant content' });
  menu.snapshot.experience!.languages = ['tr', 'en', 'de', 'ar'];
  const business = businessInformationSchema.parse({
    company_name: 'Mola',
    company_title: '',
    company_description: '',
    company_address: 'Example address',
    working_hours: '',
    contact_phone: '+902121234567',
    contact_email: 'example@example.com',
    map_url: '',
    social_links: [],
    opening_hours: Array.from({ length: 7 }, (_, day) => ({
      day,
      closed: day !== 0,
      all_day: day === 0,
      opens: '',
      closes: '',
    })),
  });
  return (
    <PublicMenuShell experience={menu.snapshot.experience}>
      <MenuSkipLink />
      <MenuBrowser menus={[menu]} at="2026-10-20T12:00:00Z" preview />
      <RestaurantInformation business={business} />
    </PublicMenuShell>
  );
}
