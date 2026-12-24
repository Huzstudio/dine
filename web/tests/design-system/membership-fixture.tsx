import { ButtonLink } from '../../components/ui/button';
import { MembershipDetails } from '../../components/billing/membership-details';
import { SubscriptionControls } from '../../components/billing/subscription-controls';
import { translator } from '../../lib/i18n/translate';

export function MembershipFixture() {
  const params = new URLSearchParams(location.search);
  const state = params.get('membership');
  const plan = state === 'free' ? 'free' : state === 'annual' ? 'annual' : 'monthly';
  const canceled = state === 'canceled';
  const t = translator(params.get('locale') === 'en' ? 'en' : 'tr');
  return (
    <div className="dashboard-page-layout">
      <MembershipDetails
        t={t}
        plan={plan}
        paid={plan !== 'free'}
        status={t(
          state === 'past_due' ? 'Ödeme bekleniyor' : plan === 'free' ? 'Ücretsiz' : 'Etkin',
        )}
        statusVariant={state === 'past_due' ? 'red' : plan === 'free' ? 'default' : 'green'}
        expiry={plan === 'free' ? '—' : '17 Kasım 2026'}
        renewal={canceled ? t('Otomatik yenileme kapalı') : '—'}
        pendingNotice={
          state === 'pending'
            ? t(
                'Plan değişikliğiniz işleniyor. Kalan süre aktarımının hedef tarihi: {0}. Yeniden ödeme başlatmayın.',
                { 0: '17 Kasım 2027' },
              )
            : undefined
        }
        billingControl={
          <ButtonLink href="/dine/dashboard/settings/billing">
            {t('Ödeme ve faturaları yönet')}
          </ButtonLink>
        }
        renewalControl={
          plan !== 'free' ? <SubscriptionControls renewalScheduled={canceled} /> : undefined
        }
      />
    </div>
  );
}
