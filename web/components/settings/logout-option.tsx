import styles from './logout-option.module.css';
import { componentClasses } from '@/components/ui/component-classes';
import { getTranslations } from '@/lib/i18n/server';
import { logout } from '@/app/dine/auth/actions';
import { SettingsAction } from './settings-link';

export async function LogoutOption() {
  const t = await getTranslations();
  return (
    <form action={logout} className={componentClasses(styles, 'settings-logout-form')}>
      <SettingsAction
        title={t('Çıkış yap')}
        description={t('Hesabınızdan güvenli şekilde çıkış yapın.')}
        icon="Interface_essential_Logout_Outlined"
      />
    </form>
  );
}
