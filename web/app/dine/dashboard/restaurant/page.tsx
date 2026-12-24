// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import { membership } from '@/lib/billing/plans';
import { getTranslations } from '@/lib/i18n/server';
import { requireRestaurant } from '@/lib/restaurants/context';
import { businessInformationSchema } from '@/lib/auth/business-information';
import { BusinessInformationForm } from '@/components/onboarding/business-information-form';
import { restaurantAssetPreviews } from '@/lib/storage/assets';
import { Text } from '@/components/ui';
import { RestaurantPlanBanner } from '@/components/billing/restaurant-plan-banner';
import { updateRestaurant } from './actions';
export const dynamic = 'force-dynamic';
export default async function RestaurantInformation() {
  const t = await getTranslations();
  const { user } = await requireRestaurant();
  const saved = businessInformationSchema.safeParse(user.app_metadata.business_information);
  const previews = saved.success
    ? await restaurantAssetPreviews(
        { logo: saved.data.logo_key, cover: saved.data.cover_key },
        user.id,
      )
    : { logo: '', cover: '', error: '' };
  return (
    <main className="dashboard-restaurant-page">
      <header>
        <Text as="h1" variant="heading">
          {t('Restoran bilgileri')}{' '}
        </Text>
        <Text variant="description">
          {t('İşyerinizin bilgilerini görüntüleyin ve güncelleyin.')}
        </Text>
      </header>
      {!membership(user.app_metadata).paid && <RestaurantPlanBanner />}
      {previews.error && (
        <Text variant="description" role="alert">
          {t(previews.error)}
        </Text>
      )}
      <BusinessInformationForm
        paid={membership(user.app_metadata).paid}
        socialLimit={membership(user.app_metadata).limits.socialLinks}
        businessRevision={
          typeof user.app_metadata.business_revision === 'string'
            ? user.app_metadata.business_revision
            : ''
        }
        initialValues={saved.success ? saved.data : undefined}
        images={{ logo: previews.logo, cover: previews.cover }}
        action={updateRestaurant}
        submitLabel="Kaydet"
        className="dashboard-restaurant-form"
      />
    </main>
  );
}
