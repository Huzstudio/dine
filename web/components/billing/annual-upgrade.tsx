'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useState, useTransition } from 'react';
import { useRouter } from '@/components/navigation/link';
import { Button, Checkbox } from '@/components/ui';
import { useTranslations } from '@/components/i18n/provider';
import {
  previewAnnualUpgrade,
  confirmAnnualUpgrade,
  type UpgradePreview,
} from '@/app/dine/dashboard/membership/actions';
import styles from './membership-checkout.module.css';
export function AnnualUpgrade() {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [preview, setPreview] = useState<UpgradePreview>();
  const [error, setError] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [success, setSuccess] = useState(false);
  return (
    <div className={`${styles.checkout} ${styles.annual}`}>
      <p>
        {t(
          'Yıllık planınız mevcut ücretli dönem sonunda başlar. Kalan günleriniz korunur; şimdi ücret alınmaz.',
        )}
      </p>
      {success ? (
        <FormFeedback message={'Yıllık plana geçişiniz dönem sonu için planlandı.'} />
      ) : preview ? (
        <>
          <p>
            {t('Yıllık plan fiyatı: {0}. Vergiler ve indirimler yenileme faturasında hesaplanır.', {
              0: new Intl.NumberFormat(t.locale, {
                style: 'currency',
                currency: preview.currency,
              }).format(Number(preview.amount) / 100),
            })}
          </p>
          <p>
            {t('Yıllık plan başlangıcı ve ilk yıllık tahsilat: {0}', {
              0: new Intl.DateTimeFormat(t.locale, {
                dateStyle: 'long',
                timeZone: 'Europe/Istanbul',
              }).format(new Date(preview.nextBilledAt)),
            })}
          </p>
          <label className={styles.acceptance}>
            <Checkbox
              appearance="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            {t(
              'Yıllık plana mevcut dönem sonunda geçilmesini ve yıllık otomatik yenilemeyi kabul ediyorum.',
            )}
          </label>
          <Button
            variant="white"
            loading={pending}
            disabled={!accepted}
            onClick={() =>
              start(async () => {
                setError('');
                const result = await confirmAnnualUpgrade(preview.token);
                if (result.error) {
                  setError(result.error);
                  setPreview(undefined);
                  setAccepted(false);
                } else {
                  setSuccess(true);
                  router.refresh();
                }
              })
            }
          >
            {t('Onayla ve yıllığa geç')}
          </Button>
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setPreview(undefined);
              setAccepted(false);
            }}
          >
            {t('Vazgeç')}
          </Button>
        </>
      ) : (
        <Button
          variant="white"
          loading={pending}
          onClick={() =>
            start(async () => {
              setError('');
              const result = await previewAnnualUpgrade();
              if (result.error) setError(result.error);
              else setPreview(result.preview);
            })
          }
        >
          {t('Yıllık üyelik teklifini görüntüle')}
        </Button>
      )}
      {error && <FormFeedback message={error} error />}
    </div>
  );
}
