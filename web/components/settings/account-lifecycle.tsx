'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import Link from '@/components/navigation/link';
import { useActionState, useId, useState, useTransition } from 'react';
import { Button, Checkbox, Dialog, Input, Text } from '@/components/ui';
import { FormField } from '@/components/menu/form-field';
import {
  confirmAccountAction,
  requestAccountCode,
} from '@/app/dine/dashboard/settings/account/actions';
import { useTranslations } from '@/components/i18n/provider';
export function AccountLifecycle() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<'freeze' | 'delete' | null>(null);
  const title = useId();
  return (
    <>
      <Button variant="light" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {t('Hesabı dondurma veya silme')}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) setAction(null);
        }}
        labelledBy={title}
      >
        <Text as="h2" variant="heading" id={title}>
          {t(
            action === 'delete'
              ? 'Hesabı kalıcı olarak sil'
              : action === 'freeze'
                ? 'Hesabı 14 günlüğüne dondur'
                : 'Hesabı dondurma veya silme',
          )}
        </Text>
        {action ? (
          <AccountConfirmation key={action} action={action} onCancel={() => setAction(null)} />
        ) : (
          <div className="menu-form">
            <p>
              {t(
                'Dondurma, menü ve QR yayınınızı kapatır. 14 gün dolmadan yeniden giriş yaparsanız hesabınız açılır. Süre dolduğunda geri dönüş kapanır ve hesap otomatik silme işlemine alınır.',
              )}
            </p>
            <p>
              {t(
                'Silme, e-postaya gönderilen kodu onayladığınızda başlar ve geri alınamaz. Önce saklamak istediğiniz içerikleri dışa aktarın.',
              )}
            </p>
            <Link href="/dine/dashboard/settings/operations">{t('İçeriklerimi dışa aktar')}</Link>
            <div className="menu-form-actions">
              <Button variant="light" onClick={() => setAction('freeze')}>
                {t('Hesabımı dondur')}
              </Button>
              <Button variant="danger" onClick={() => setAction('delete')}>
                {t('Hesabımı kalıcı olarak sil')}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
function AccountConfirmation({
  action,
  onCancel,
}: {
  action: 'freeze' | 'delete';
  onCancel: () => void;
}) {
  const t = useTranslations();
  const id = useId();
  const [state, submit, pending] = useActionState(confirmAccountAction, {});
  const [sending, start] = useTransition();
  const [challenge, setChallenge] = useState('');
  const [error, setError] = useState('');
  return (
    <form action={submit} className="menu-form">
      <p>
        {t(
          action === 'delete'
            ? 'Onaydan sonra hesap ve restoran içerikleri silinir, menü ve QR bağlantıları kapanır. Hesap geri getirilemez. Silmeden önce otomatik yenileme durdurulur.'
            : 'Otomatik yenileme kapatılır. Dondurma, ödenmiş abonelik süresini uzatmaz. 14 gün dolmadan giriş yaparsanız içerikleriniz yeniden açılır; yenileme otomatik olarak açılmaz. Süre sonunda hesap geri açılamaz ve ilk otomatik temizlikte kalıcı olarak silinir.',
        )}
      </p>
      <p>
        {t(
          'Hesabı dondurma veya silme kendiliğinden iade oluşturmaz. Kanuni cayma, iade ve itiraz haklarınız saklıdır; talepler Polar üzerinden değerlendirilir. Kanunen tutulması gereken ödeme kayıtları ve yedeklerin saklama döngüsü istisnadır.',
        )}
      </p>
      <Link href="/dine/refund">{t('İade ve iptal politikası')}</Link>
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="challenge" value={challenge} />
      <Button
        variant="light"
        type="button"
        loading={sending}
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError('');
            const result = await requestAccountCode(action);
            if (result.error) setError(result.error);
            else setChallenge(result.challenge!);
          })
        }
      >
        {t(challenge ? 'Yeni doğrulama kodu gönder' : 'Hesap e-postama doğrulama kodu gönder')}
      </Button>
      {challenge && (
        <>
          <FormFeedback
            message={t(
              '8 haneli kod hesap e-postanıza gönderildi. Kod 10 dakika geçerlidir; en fazla 5 kez denenebilir.',
            )}
          />
          <FormField id={id} label={t('E-posta doğrulama kodu')}>
            <Input
              id={id}
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{8}"
              minLength={8}
              maxLength={8}
              required
            />
          </FormField>
          <label>
            <Checkbox appearance="checkbox" name="accept" required />{' '}
            {t(
              action === 'delete'
                ? 'Hesabımın geri alınamaz biçimde silinmesini ve yukarıdaki sonuçları kabul ediyorum.'
                : '14 günlük süreyi ve dondurmanın yukarıdaki sonuçlarını kabul ediyorum.',
            )}
          </label>
          <Button
            type="submit"
            variant={action === 'delete' ? 'danger' : 'blue'}
            loading={pending}
            disabled={sending}
          >
            {t(action === 'delete' ? 'Doğrula ve hesabımı sil' : 'Doğrula ve hesabımı dondur')}
          </Button>
        </>
      )}
      {error && <FormFeedback message={error} error />}
      {state.error && <FormFeedback message={state.error} error event={state} />}
      <Button variant="ghost" disabled={pending} type="button" onClick={onCancel}>
        {t('Vazgeç')}
      </Button>
    </form>
  );
}
