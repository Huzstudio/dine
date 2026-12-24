'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { Button, Dialog, Icon, Input } from '@/components/ui';
import { useTranslations } from '@/components/i18n/provider';
import {
  completeInvoiceDetails,
  prepareInvoice,
} from '@/app/dine/dashboard/settings/billing/actions';
import styles from './billing-center.module.css';
export function InvoiceDownload({ id, number }: { id: string; number: string }) {
  const t = useTranslations();
  const [pending, start] = useTransition();
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState('');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const titleId = useId();
  const saving = useRef(false);
  const restoreFocus = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function closeDetails() {
    setDetailsOpen(false);
    restoreFocus.current = true;
  }
  useEffect(() => {
    if (!detailsOpen && !pending && restoreFocus.current) {
      restoreFocus.current = false;
      const frame = requestAnimationFrame(() => trigger.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
  }, [detailsOpen, pending]);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function downloadInvoice() {
    setError('');
    setPreparing(false);
    try {
      for (let attempt = 0; attempt < 15 && active.current; attempt++) {
        const result = await prepareInvoice(id, attempt === 0);
        if (!active.current) return;
        if (result.url) {
          window.location.assign(result.url);
          return;
        }
        if (result.needsDetails) {
          setDetailsOpen(true);
          return;
        }
        if (!result.pending) {
          setError(result.error ?? 'Fatura indirilemedi.');
          return;
        }
        setPreparing(true);
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
      if (active.current) setError('Faturanız hâlâ hazırlanıyor. Biraz sonra yeniden deneyin.');
    } catch {
      if (active.current) setError('Fatura indirilemedi. Tekrar deneyin.');
    } finally {
      if (active.current) setPreparing(false);
    }
  }

  return (
    <div className={styles.download}>
      <Button
        ref={trigger}
        variant="ghost"
        size="small"
        loading={pending}
        aria-label={t('{0} faturasını indir', { 0: number })}
        onClick={() => start(downloadInvoice)}
      >
        <Icon name="Interface_essential_Download_Outlined" />
        {t(preparing ? 'Fatura hazırlanıyor...' : 'Fatura indir')}
      </Button>
      {preparing && (
        <span className={styles.visuallyHidden} role="status">
          {t('Fatura hazırlanıyor...')}
        </span>
      )}
      <Dialog
        open={detailsOpen}
        onOpenChange={(open) => {
          if (!saving.current && !open) closeDetails();
        }}
        labelledBy={titleId}
      >
        <div className={styles.invoiceDetailsContent}>
          <h2 id={titleId}>{t('Fatura bilgilerini tamamlayın')}</h2>
          <p>{t('Bu siparişin faturası için ad veya unvan ve adres bilgilerinizi girin.')}</p>
          <form
            className={styles.invoiceDetailsForm}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              start(async () => {
                setError('');
                let result;
                saving.current = true;
                try {
                  result = await completeInvoiceDetails(id, form);
                } catch {
                  if (active.current) setError('Fatura bilgileri kaydedilemedi. Tekrar deneyin.');
                  return;
                } finally {
                  saving.current = false;
                }
                if (!active.current) return;
                if (result.error) {
                  setError(result.error);
                  return;
                }
                closeDetails();
                await downloadInvoice();
              });
            }}
          >
            {[
              ['name', 'Ad soyad veya şirket unvanı', 'name', 256],
              ['line1', 'Fatura adresi', 'address-line1', 200],
              ['city', 'Şehir', 'address-level2', 100],
              ['postalCode', 'Posta kodu', 'postal-code', 20],
            ].map(([name, label, autoComplete, maxLength]) => (
              <label key={name}>
                <span>{t(String(label))}</span>
                <Input
                  name={String(name)}
                  autoComplete={String(autoComplete)}
                  maxLength={Number(maxLength)}
                  required
                  disabled={pending}
                />
              </label>
            ))}
            {error && <FormFeedback message={error} error />}
            <div className={styles.invoiceDetailsActions}>
              <Button variant="ghost" disabled={pending} onClick={closeDetails}>
                {t('Vazgeç')}
              </Button>
              <Button type="submit" loading={pending}>
                {t('Kaydet ve faturayı indir')}
              </Button>
            </div>
          </form>
        </div>
      </Dialog>
      {error && !detailsOpen && <FormFeedback message={error} error />}
    </div>
  );
}
