import { isCatalogTemplate } from '@/lib/menu/templates';
import { membership, freeExperience } from '@/lib/billing/plans';
import { DEFAULT_EXPERIENCE } from '@/lib/menu/experience';
import { getTranslations } from '@/lib/i18n/server';
import Link from '@/components/navigation/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { requireRestaurant } from '@/lib/restaurants/context';
import { businessInformationSchema } from '@/lib/auth/business-information';
import { ownedMenuDraft } from '@/lib/menu/publication-data';
import { customerMenu } from '@/lib/menu/public';
import { RestaurantHeader, RestaurantInformation } from '@/components/public-menu/restaurant';
import { PublicMenuShell } from '@/components/public-menu/shell';
import { MenuBrowser } from '@/components/public-menu/menu-browser';
import { Text } from '@/components/ui';
export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t('Menü önizleme — Huzstudio Dine'),
    robots: { index: false, follow: false },
  };
}
export default async function MenuPreview({ params }: { params: Promise<{ menuId: string }> }) {
  const t = await getTranslations();
  const context = await requireRestaurant();
  const { menuId } = await params;
  const draft = await ownedMenuDraft(context, menuId);
  if (!draft) notFound();
  const business = businessInformationSchema.parse(context.user.app_metadata.business_information);
  if (!membership(context.user.app_metadata).paid && draft.snapshot) {
    draft.snapshot.experience = freeExperience(draft.snapshot.experience ?? DEFAULT_EXPERIENCE);
    business.social_links = business.social_links.slice(0, 1);
    business.opening_hours = [];
    business.special_closures = [];
  }
  const root = `/dine/preview/menu/${menuId}`;
  return (
    <>
      <aside className="menu-preview-banner" aria-label={t('Taslak önizleme')}>
        <div>
          <strong>
            {t('Özel taslak önizlemesi')}
            {!draft.is_active && ` ${t('· Pasif menü')}`}
          </strong>
          <Text variant="label" className="preview-banner-text">
            {t(
              'Yalnızca kaydedilmiş değişiklikler gösterilir. Bu sayfa müşterilere açık değildir.',
            )}
          </Text>
        </div>
        <div>
          <a href={root} className="menu-link-button">
            {t('Önizlemeyi yenile')}{' '}
          </a>
          <Link href={`/dine/dashboard/menu/${menuId}`} className="menu-link-button">
            {t('Düzenlemeye dön')}{' '}
          </Link>
        </div>
      </aside>
      <PublicMenuShell experience={draft.snapshot?.experience}>
        {draft.snapshot?.experience?.template !== 'bahce' &&
          !isCatalogTemplate(draft.snapshot?.experience?.template ?? 'classic') && (
            <RestaurantHeader business={business} mediaBasePath={`${root}/media`} />
          )}
        {draft.snapshot ? (
          <MenuBrowser
            bahceFooter={<RestaurantInformation business={business} template="bahce" />}
            branding={{
              name: business.company_name,
              address: business.company_address,
              hours: business.working_hours,
              title: business.company_title,
              description: business.company_description,
              hasLogo: Boolean(business.logo_key),
              hasCover: Boolean(business.cover_key),
            }}
            at={new Date().toISOString()}
            preview
            key={draft.source_token}
            menus={[customerMenu({ id: menuId, snapshot: draft.snapshot })]}
            mediaBasePath={`${root}/media`}
          />
        ) : (
          <section className="public-empty" role="alert">
            <h2>{t('Taslak önizlenemiyor')}</h2>
            <ul>
              {draft.issues.map((issue, index) => (
                <li key={index}>{issue}</li>
              ))}
            </ul>
          </section>
        )}
        {draft.snapshot?.experience?.template !== 'bahce' && (
          <RestaurantInformation
            business={business}
            template={draft.snapshot?.experience?.template}
          />
        )}
      </PublicMenuShell>
    </>
  );
}
