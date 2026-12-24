'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from '@/components/navigation/link';
import { EmbeddedCheckout } from './embedded-checkout';
import styles from './subscription-controls.module.css';
import { Button, Checkbox, Icon } from '@/components/ui';
import { updatePaymentCard, cancelRenewal } from '@/app/dine/dashboard/settings/membership/actions';
import { useTranslations } from '@/components/i18n/provider';
export function SubscriptionControls({ renewalScheduled }: { renewalScheduled: boolean }) {
  const t = useTranslations();
  const [accepted, setAccepted] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ error?: string; success?: string }>({});
  return (
    <div className={styles.controls}>
      {renewalScheduled ? (
        <p>{t('Otomatik yenileme kapalı. Ödenmiş dönem sonunda ücretsiz plana dönersiniz.')}</p>
      ) : (
        <>
          <label className={styles.consent}>
            <Checkbox
              appearance="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            <span>
              {t('Ödenmiş dönem sonunda aboneliğimin yenilenmesini durdurmak istiyorum.')}
            </span>
          </label>
          <Button
            variant="light"
            disabled={!accepted}
            loading={pending}
            onClick={() => start(async () => setMessage(await cancelRenewal()))}
          >
            {t('Otomatik yenilemeyi kapat')}
          </Button>
        </>
      )}
      {message.error && <FormFeedback message={message.error} error event={message} />}
      {message.success && <FormFeedback message={message.success} event={message} />}
    </div>
  );
}

export function CardUpdateButton() {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');
  const [updated, setUpdated] = useState(false);
  const mounted = useRef(false);
  const inFlight = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  function openCardForm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setUrl('');
    setError('');
    setUpdated(false);
    start(async () => {
      try {
        const result = await updatePaymentCard();
        if (!mounted.current) return;
        if (result.url) setUrl(result.url);
        else setError(result.error ?? 'Kart formu açılamadı. Tekrar deneyin.');
      } catch {
        if (mounted.current) setError('Kart formu açılamadı. Tekrar deneyin.');
      } finally {
        inFlight.current = false;
      }
    });
  }
  const close = useCallback(() => {
    setUrl('');
    requestAnimationFrame(() => trigger.current?.focus());
  }, []);
  const complete = useCallback(() => {
    setUrl('');
    setUpdated(true);
    start(() => router.refresh());
    requestAnimationFrame(() => trigger.current?.focus());
  }, [router]);
  return (
    <div>
      {url && (
        <EmbeddedCheckout
          key={url}
          url={url}
          kind="card"
          onClose={close}
          onSuccess={complete}
          onRetry={openCardForm}
        />
      )}
      <Button
        ref={trigger}
        variant="light"
        fullWidth
        loading={pending}
        disabled={Boolean(url)}
        onClick={openCardForm}
      >
        {t('Kartı güncelle')}
        <Icon name="Interface_essential_Shield_Outlined" />
      </Button>
      {error && <FormFeedback message={error} error />}
      {updated && (
        <FormFeedback
          message={'Kartınız güncellendi. Sonraki ödemelerde yeni kartınız kullanılacak.'}
        />
      )}
    </div>
  );
}
