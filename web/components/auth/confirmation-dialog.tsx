'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useRouter } from '@/components/navigation/link';
import { NotificationDialog } from '@/components/ui/notification-dialog';

export function ConfirmationDialog({ repeated = false }: { repeated?: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  return (
    <NotificationDialog
      defaultOpen
      title={t('E-posta adresinizi doğrulayın')}
      description={t(
        '{0} Giriş yapmadan önce gelen kutunuzdaki bağlantıyı açın. E-postayı bulamazsanız spam klasörünü de kontrol edin.',
        {
          0: repeated
            ? t('Yeni doğrulama bağlantısı e-posta adresinize yeniden gönderildi.')
            : t('Doğrulama bağlantısı e-posta adresinize gönderildi.'),
        },
      )}
      onOpenChange={(open) => {
        if (!open) router.replace('/dine/auth/login', { scroll: false });
      }}
    />
  );
}
