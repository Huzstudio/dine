import { requireRestaurant } from '@/lib/restaurants/context';
import { membership } from '@/lib/billing/plans';
import { getTranslations } from '@/lib/i18n/server';
import { ButtonLink, Icon } from '@/components/ui';
import { MembershipDetails } from '@/components/billing/membership-details';
import { SubscriptionControls } from '@/components/billing/subscription-controls';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export default async function MembershipSettings() {
  const { user } = await requireRestaurant();
  const t = await getTranslations();
  const plan = membership(user.app_metadata);
  const raw = user.app_metadata.dine_subscription;
  const subscription = raw && typeof raw === 'object' ? raw : {};
  const date = (value: unknown) =>
    typeof value === 'string' && Number.isFinite(Date.parse(value))
      ? new Intl.DateTimeFormat(t.locale, {
          dateStyle: 'long',
          timeZone: 'Europe/Istanbul',
        }).format(new Date(value))
      : '—';
  const managed = typeof subscription.polar_subscription_id === 'string';
  const canceled =
    subscription.scheduled_change?.action === 'cancel' || subscription.polar_status === 'canceled';
  const status: Record<string, string> = {
    active: 'Etkin',
    past_due: 'Ödeme bekleniyor',
    paused: 'Duraklatıldı',
    canceled: 'İptal edildi',
    trialing: 'Deneme',
  };
  return (
    <MembershipDetails
      t={t}
      plan={plan.plan === 'monthly' ? 'monthly' : plan.plan === 'annual' ? 'annual' : 'free'}
      paid={plan.paid}
      status={t(status[subscription.polar_status ?? ''] ?? (plan.paid ? 'Etkin' : 'Ücretsiz'))}
      statusVariant={
        subscription.polar_status === 'past_due'
          ? 'red'
          : plan.paid && !['paused', 'canceled'].includes(subscription.polar_status ?? '')
            ? 'green'
            : 'default'
      }
      expiry={date(subscription.expires_at)}
      renewal={canceled ? t('Otomatik yenileme kapalı') : date(subscription.next_billed_at)}
      pendingNotice={
        subscription.pending_plan === 'annual'
          ? t('Yıllık planınız {0} tarihinde başlayacak.', {
              0: date(subscription.pending_plan_at),
            })
          : undefined
      }
      billingControl={
        <ButtonLink href="/dine/dashboard/settings/billing" variant="primary">
          {t('Ödeme ve faturaları yönet')}
          <Icon name="Arrows-chevron_Arrow-Right_Outlined" />
        </ButtonLink>
      }
      renewalControl={
        managed && subscription.polar_status !== 'canceled' ? (
          <SubscriptionControls renewalScheduled={canceled} />
        ) : undefined
      }
    />
  );
}
