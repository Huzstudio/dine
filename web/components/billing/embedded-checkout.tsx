'use client';

import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { Button, Dialog, Icon } from '@/components/ui';
import { useTranslations } from '@/components/i18n/provider';
import styles from './embedded-checkout.module.css';

// Polar's documented embed protocol. Never trust a success message as paid entitlement.
export function EmbeddedCheckout({
  url,
  onClose,
  onSuccess,
  kind = 'checkout',
  onRetry,
}: {
  url: string;
  onClose: () => void;
  onSuccess: () => void;
  kind?: 'checkout' | 'card';
  onRetry?: () => void;
}) {
  const t = useTranslations();
  const card = kind === 'card';
  const title = useId();
  const iframe = useRef<HTMLIFrameElement>(null);
  const processing = useRef(false);
  const [processingCard, setProcessingCard] = useState(false);
  // This component mounts only after a browser click, never during server rendering.
  const [checkout] = useState(() => {
    try {
      const checkout = new URL(url);
      if (
        checkout.protocol !== 'https:' ||
        !['polar.sh', 'sandbox.polar.sh'].includes(checkout.hostname)
      )
        throw new Error('Invalid checkout origin');
      checkout.searchParams.set('embed', 'true');
      checkout.searchParams.set('embed_origin', window.location.origin);
      checkout.searchParams.set('theme', 'light');
      return checkout;
    } catch {
      return null;
    }
  });
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(checkout ? 'loading' : 'error');
  const [attempt, setAttempt] = useState(0);
  const notifyClose = useEffectEvent(onClose);
  const notifySuccess = useEffectEvent(onSuccess);

  useEffect(() => {
    if (!checkout) return;
    const origin = checkout.origin;
    processing.current = false;
    const timeout = window.setTimeout(() => setState('error'), 20_000);
    function receive(event: MessageEvent) {
      if (
        event.origin !== origin ||
        event.source !== iframe.current?.contentWindow ||
        !event.data ||
        typeof event.data !== 'object' ||
        event.data.type !== (kind === 'card' ? 'POLAR_PAYMENT_METHOD' : 'POLAR_CHECKOUT')
      )
        return;
      switch (event.data.event) {
        case 'loaded':
          window.clearTimeout(timeout);
          setState('ready');
          break;
        case 'confirmed':
          processing.current = true;
          if (kind === 'card') setProcessingCard(true);
          break;
        case 'close':
          if (!processing.current) notifyClose();
          break;
        case 'success':
          window.clearTimeout(timeout);
          notifySuccess();
          break;
        case 'error':
          if (kind === 'card') {
            window.clearTimeout(timeout);
            processing.current = false;
            setProcessingCard(false);
            setState('error');
          }
          break;
      }
    }
    window.addEventListener('message', receive);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('message', receive);
    };
  }, [checkout, attempt, kind]);

  useEffect(() => {
    if (state === 'ready') iframe.current?.focus();
  }, [state]);

  return (
    <Dialog
      open
      appearance="embedded"
      labelledBy={title}
      onOpenChange={(open) => {
        if (!open && !processing.current) onClose();
      }}
    >
      <h2 id={title} className={styles.srOnly}>
        {t(card ? 'Kartınızı güvenle güncelleyin' : 'Dine Pro güvenli ödeme')}
      </h2>
      {state !== 'error' && checkout && (
        <iframe
          key={attempt}
          ref={iframe}
          src={checkout.href}
          title={t(card ? 'Kartınızı güvenle güncelleyin' : 'Dine Pro güvenli ödeme')}
          tabIndex={0}
          className={styles.frame}
          data-ready={state === 'ready'}
          allow="payment 'self' https://polar.sh https://sandbox.polar.sh; publickey-credentials-get 'self' https://polar.sh https://sandbox.polar.sh"
          referrerPolicy="no-referrer"
          onError={() => setState('error')}
        />
      )}
      {card && state === 'ready' && (
        <div className={styles.cardClose}>
          <Button
            variant="light"
            size="small"
            icon="close"
            iconOnly
            aria-label={t('Kapat')}
            disabled={processingCard}
            onClick={onClose}
          />
        </div>
      )}
      {state !== 'ready' && (
        <div className={styles.statusLayout}>
          <section className={styles.statusPanel}>
            <span className={styles.brand}>
              Dine <span>PRO</span>
            </span>
            <Icon name="Interface_essential_Shield_Outlined" size={28} />
            <h3>
              {t(
                card
                  ? state === 'error'
                    ? 'Kart güncellenemedi'
                    : 'Güvenli kart formunuz hazırlanıyor'
                  : state === 'error'
                    ? 'Ödeme ekranı açılamadı'
                    : 'Güvenli ödemeniz hazırlanıyor',
              )}
            </h3>
            <p role={state === 'error' ? 'alert' : 'status'}>
              {t(
                card
                  ? state === 'error'
                    ? 'Kart formu yüklenemedi veya işlem tamamlanamadı. Tekrar deneyin.'
                    : 'Yeni kartınız sonraki ödemelerinizde kullanılacak. Kart bilgileri güvenli formda işlenir.'
                  : state === 'error'
                    ? 'Ödeme ekranı yüklenemedi. Tekrar deneyin veya destek ile iletişime geçin.'
                    : 'Kart bilgilerinizi güvenli ödeme penceresinde gireceksiniz.',
              )}
            </p>
            {state === 'error' ? (
              <Button
                fullWidth
                onClick={() => {
                  if (onRetry) {
                    onRetry();
                    return;
                  }
                  setState(checkout ? 'loading' : 'error');
                  setAttempt((value) => value + 1);
                }}
              >
                {t('Tekrar dene')}
              </Button>
            ) : (
              <Button fullWidth loading disabled>
                {t(card ? 'Kart formu açılıyor...' : 'Ödeme ekranı açılıyor...')}
              </Button>
            )}
            <Button fullWidth variant="ghost" onClick={onClose}>
              {t(card ? 'Ödeme ve faturalara dön' : 'Üyeliğe dön')}
            </Button>
          </section>
        </div>
      )}
    </Dialog>
  );
}
