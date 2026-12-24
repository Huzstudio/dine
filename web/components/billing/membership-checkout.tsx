'use client';

import { FormFeedback } from '@/components/ui/form-feedback';
import Link from '@/components/navigation/link';
import { useRouter } from '@/components/navigation/link';
import { startMembershipCheckout, membershipPrices } from '@/app/dine/dashboard/membership/actions';
import { Checkbox } from '@/components/ui';
import { useCallback, useEffect, useId, useRef, useState, useTransition } from 'react';
import { EmbeddedCheckout } from './embedded-checkout';
import { useTranslations } from '@/components/i18n/provider';
import { Button } from '@/components/ui';
import styles from './membership-checkout.module.css';

type Period = 'monthly' | 'annual';

export function MembershipCheckout({
  initialPeriod,
  paymentReturned = false,
}: {
  initialPeriod: Period;
  paymentReturned?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [opening, setOpening] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState('');
  const checkoutOpen = Boolean(checkoutUrl);
  const [verifying, setVerifying] = useState(paymentReturned);
  const [, startTransition] = useTransition();
  const mounted = useRef(false);
  const inFlight = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const [checkoutError, setCheckoutError] = useState('');
  const periodGroup = useId();
  const [period, setPeriod] = useState<Period>(initialPeriod);
  const [prices, setPrices] = useState<Partial<Record<Period, string>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    membershipPrices(t.locale)
      .then((result) => {
        if (!active) return;
        setPrices({ monthly: result.monthly, annual: result.annual });
        setError(Boolean(result.error));
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setError(true);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [t.locale]);

  async function openCheckout() {
    if (!accepted || !prices[period] || inFlight.current || checkoutOpen || verifying) return;

    inFlight.current = true;
    setOpening(true);
    setCheckoutError('');
    try {
      // Open the provider only after consent; card details stay inside its iframe.
      if (!mounted.current) return;
      const result = await startMembershipCheckout(period);
      if (!mounted.current) return;
      if (!result.url) {
        setCheckoutError(result.error ?? 'Ödeme başlatılamadı.');
        return;
      }
      setCheckoutUrl(result.url);
    } catch {
      if (mounted.current) setCheckoutError('Ödeme başlatılamadı. Tekrar deneyin.');
    } finally {
      inFlight.current = false;
      if (mounted.current) setOpening(false);
    }
  }

  const closeCheckout = useCallback(() => {
    setCheckoutUrl('');
    requestAnimationFrame(() => trigger.current?.focus());
  }, []);
  const completeCheckout = useCallback(() => {
    setCheckoutUrl('');
    setVerifying(true);
    startTransition(() => {
      router.replace('/dine/dashboard/membership?checkout=returned');
      router.refresh();
    });
  }, [router]);

  return (
    <div className={styles.checkout}>
      {checkoutUrl && (
        <EmbeddedCheckout url={checkoutUrl} onClose={closeCheckout} onSuccess={completeCheckout} />
      )}
      {verifying && (
        <>
          <p role="status">
            {t(
              'Ödeme sonucu doğrulanıyor. Üyelik bilgileri ödeme bildirimi geldikten sonra güncellenir.',
            )}
          </p>
          <Button variant="ghost" onClick={() => router.refresh()}>
            {t('Üyelik durumunu yenile')}
          </Button>
        </>
      )}

      <div className={styles.periodGroup} role="group" aria-label={t('Üyelik dönemi')}>
        {(['monthly', 'annual'] as const).map((value) => (
          <Button
            key={value}
            variant={period === value ? 'white' : 'ghost'}
            selectionIndicator="none"
            aria-pressed={period === value}
            aria-controls={periodGroup}
            disabled={opening || checkoutOpen || verifying}
            onClick={() => setPeriod(value)}
          >
            {t(value === 'monthly' ? 'Monthly membership' : 'Annual membership')}
          </Button>
        ))}
      </div>
      <div className={styles.price} id={periodGroup} aria-live="polite" aria-busy={loading}>
        {error ? (
          <FormFeedback
            message={t('Ödeme bilgileri şu anda yüklenemedi. Sayfayı yenileyin.')}
            error
          />
        ) : loading ? (
          <span>{t('Fiyatlar yükleniyor...')}</span>
        ) : (
          <>
            <strong>{prices[period]}</strong>
            <span>{t(period === 'monthly' ? 'Billed monthly' : 'Billed annually')}</span>
          </>
        )}
      </div>
      <p className={styles.note}>{t('Vergiler ve indirimler ödeme ekranında hesaplanır.')}</p>
      <Button
        ref={trigger}
        variant="white"
        fullWidth
        loading={loading || opening}
        disabled={!accepted || error || !prices[period] || checkoutOpen || verifying}
        onClick={() => startTransition(openCheckout)}
      >
        {t("Dine Pro'ya geç")}
      </Button>
      <label className={styles.acceptance}>
        <Checkbox
          appearance="checkbox"
          checked={accepted}
          onChange={(event) => setAccepted(event.target.checked)}
        />
        <span>
          {t(
            'Kullanım koşullarını ve iade/iptal politikasını okudum. Seçtiğim planın otomatik yenilenen abonelik olduğunu kabul ediyorum.',
          )}
        </span>
      </label>
      {checkoutError && <FormFeedback message={checkoutError} error />}
      <p className={styles.legalLinks}>
        <Link href="/dine/terms">{t('Kullanım koşulları')}</Link>
        {' · '}
        <Link href="/dine/refund">{t('İade ve iptal politikası')}</Link>
        {' · '}
        <Link href="/dine/privacy">{t('Gizlilik')}</Link>
      </p>
    </div>
  );
}
