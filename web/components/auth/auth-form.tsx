'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations, useValidationMessage } from '@/components/i18n/provider';

import Link from '@/components/navigation/link';
import { startTransition, useActionState, useCallback, useRef, useState } from 'react';
import { Button, Input, Text } from '@/components/ui';
import {
  login,
  completeSocialSignup,
  requestEmail,
  resetPassword,
  signup,
  resendLoginConfirmation,
} from '@/app/dine/auth/actions';
import { signupSchema, type AuthState } from '@/lib/auth/validation';
import { z } from 'zod';
import { Turnstile } from './turnstile';
import { ConfirmationDialog } from './confirmation-dialog';
import { AuthLayout } from './auth-layout';
import { SocialLogin } from './social-login';

type Mode = 'social-signup' | 'signup' | 'login' | 'forgot-password' | 'resend' | 'reset-password';
const labels: Record<Mode, { title: string; description: string; button: string }> = {
  'social-signup': {
    title: 'Kaydınızı tamamlayın.',
    description: 'Hesabınız için bilgilerinizi tamamlayın.',
    button: 'Kaydı tamamla',
  },
  signup: {
    title: 'Dine’a katılın.',
    description: 'Hesabınızı oluşturun ve e-posta adresinizi doğrulayın.',
    button: 'Hesap oluştur',
  },
  login: {
    title: 'Tekrar hoş geldiniz.',
    description: 'Menünüzü yönetmek için giriş yapın.',
    button: 'Giriş yap',
  },
  'forgot-password': {
    title: 'Şifrenizi yenileyin.',
    description: 'Şifre sıfırlama bağlantısını e-posta adresinize gönderelim.',
    button: 'Sıfırlama bağlantısı gönder',
  },
  resend: {
    title: 'E-postanızı doğrulayın.',
    description: 'Yeni bir doğrulama e-postası isteyin.',
    button: 'Doğrulama e-postası gönder',
  },
  'reset-password': {
    title: 'Yeni şifrenizi belirleyin.',
    description: 'En az 8 karakterden oluşan bir şifre seçin.',
    button: 'Şifreyi güncelle',
  },
};

export function AuthForm({ mode, notice }: { mode: Mode; notice?: string }) {
  const t = useTranslations();
  const validationMessage = useValidationMessage();
  const action =
    mode === 'social-signup'
      ? completeSocialSignup
      : mode === 'signup'
        ? signup
        : mode === 'login'
          ? login
          : mode === 'reset-password'
            ? resetPassword
            : requestEmail.bind(null, mode);
  const [state, submit, pending] = useActionState<AuthState, FormData>(action, {});
  const [resendState, resendSubmit, resendPending] = useActionState<AuthState, FormData>(
    resendLoginConfirmation,
    {},
  );
  const attemptedRevision = useRef<number | undefined>(undefined);
  const [clientFields, setClientFields] = useState<Record<string, string[]> | undefined>();
  const [requiredFieldsFilled, setRequiredFieldsFilled] = useState(false);
  const fields = clientFields ?? state.fields;
  const [captcha, setCaptcha] = useState({ token: '', revision: 0 });
  const onToken = useCallback(
    (token: string) => {
      setCaptcha({ token, revision: state.revision ?? 0 });
      if (token && state.confirmationEmail && attemptedRevision.current !== state.revision) {
        attemptedRevision.current = state.revision;
        const form = new FormData();
        form.set('email', state.confirmationEmail);
        form.set('captchaToken', token);
        form.set('loginRevision', String(state.revision));
        startTransition(() => resendSubmit(form));
      }
    },
    [state.revision, state.confirmationEmail, resendSubmit],
  );
  const token = captcha.revision === (state.revision ?? 0) ? captcha.token : '';
  const needsCaptcha = mode !== 'reset-password' && mode !== 'social-signup';
  const isSignup = mode === 'signup' || mode === 'social-signup';
  const isAccountEntry = mode === 'signup' || mode === 'login';
  const field = (
    name: string,
    label: string,
    type = 'text',
    autoComplete?: string,
    maxLength = 80,
  ) => (
    <div className="form-field">
      <div className="form-label-row">
        <Text as="label" htmlFor={name}>
          {t(label)}
        </Text>
        {mode === 'login' && name === 'password' && (
          <Link className="auth-forgot" href="/dine/auth/forgot-password">
            <Text>{t('Şifremi unuttum')}</Text>
          </Link>
        )}
        {mode === 'signup' && name === 'password' && fields?.password && (
          <>
            <FormFeedback message={t(fields.password[0])} error event={state} />
            <span hidden id="password-error">
              {t(fields.password[0])}
            </span>
          </>
        )}
      </div>
      <Input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        maxLength={maxLength}
        minLength={name.includes('password') && mode === 'reset-password' ? 8 : undefined}
        aria-invalid={Boolean(fields?.[name])}
        aria-describedby={fields?.[name] ? `${name}-error` : undefined}
      />
      {fields?.[name] && !(mode === 'signup' && name === 'password') && (
        <>
          <FormFeedback message={t(fields[name][0])} error event={state} />
          <span hidden id={`${name}-error`}>
            {t(fields[name][0])}
          </span>
        </>
      )}
    </div>
  );
  return (
    <AuthLayout
      mode={mode}
      title={t(labels[mode].title)}
      subtitle={
        isAccountEntry ? (
          <Text as="p" className="auth-account-switch">
            {mode === 'signup' ? t('Zaten hesabınız var mı? ') : t('Henüz hesabınız yok mu? ')}
            <Link href={mode === 'signup' ? '/dine/auth/login' : '/dine/auth/signup'}>
              <Text>{mode === 'signup' ? t('Giriş yap') : t('Hesap oluştur')}</Text>
            </Link>
          </Text>
        ) : (
          <Text variant="description">{t(labels[mode].description)}</Text>
        )
      }
    >
      {notice && <FormFeedback message={notice} />}
      <form
        action={submit}
        className="auth-form"
        noValidate={mode === 'signup'}
        onChange={(event) => {
          const inputs = event.currentTarget.querySelectorAll<HTMLInputElement>('input[required]');
          setRequiredFieldsFilled(Array.from(inputs).every((input) => input.value.trim() !== ''));
        }}
        onReset={() => setRequiredFieldsFilled(false)}
        onSubmit={(event) => {
          if (!requiredFieldsFilled || pending || resendPending || (needsCaptcha && !token)) {
            event.preventDefault();
            return;
          }
          if (mode !== 'signup') return;
          const parsed = signupSchema.safeParse(
            Object.fromEntries(new FormData(event.currentTarget)),
          );
          if (!parsed.success) {
            event.preventDefault();
            setClientFields(z.flattenError(parsed.error, validationMessage).fieldErrors);
            const name = parsed.error.issues[0]?.path[0];
            if (typeof name === 'string')
              event.currentTarget.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
          } else setClientFields(undefined);
        }}
      >
        <fieldset disabled={pending}>
          {isSignup && (
            <div className="name-row">
              {field('first_name', t('İsim'), 'text', 'given-name')}
              {field('last_name', t('Soyisim'), 'text', 'family-name')}
            </div>
          )}
          {mode !== 'reset-password' &&
            mode !== 'social-signup' &&
            field('email', t('E-posta'), 'email', 'email', 254)}
          {['signup', 'login', 'reset-password'].includes(mode) &&
            field(
              'password',
              t('Şifre'),
              'password',
              mode === 'login' ? 'current-password' : 'new-password',
              128,
            )}
          {isSignup && field('business_name', t('İşyeri adı'), 'text', 'organization', 160)}
          {mode === 'reset-password' &&
            field('confirm_password', t('Şifreyi tekrar girin'), 'password', 'new-password', 128)}
          {needsCaptcha && (
            <Turnstile
              key={`${state.revision ?? 0}:${resendState.revision ?? 0}`}
              onToken={onToken}
            />
          )}
          <input type="hidden" name="captchaToken" value={token} />
          {state.confirmationEmail && !resendState.confirmationSent && !resendState.error && (
            <Text variant="description" role="status" className="form-hint">
              {t('Doğrulama e-postanız yeniden gönderiliyor…')}{' '}
            </Text>
          )}
          {resendState.error && (
            <FormFeedback message={resendState.error} error event={resendState} />
          )}
          {state.error && <FormFeedback message={state.error} error event={state} />}
          {state.message && <FormFeedback message={state.message} event={state} />}
          <Button
            type="submit"
            fullWidth
            loading={pending || resendPending}
            disabled={!requiredFieldsFilled || pending || resendPending || (needsCaptcha && !token)}
          >
            {t(labels[mode].button)}
          </Button>
        </fieldset>
      </form>
      {isAccountEntry && <SocialLogin mode={mode} />}
      {!isAccountEntry && (
        <nav className="auth-links" aria-label={t('Hesap işlemleri')}>
          <Link href="/dine/auth/login">
            <Text>{t('Giriş yap')}</Text>
          </Link>
        </nav>
      )}
      {mode === 'signup' && state.confirmationSent && <ConfirmationDialog key={state.revision} />}
      {mode === 'login' &&
        resendState.confirmationSent &&
        resendState.confirmationRevision === state.revision && (
          <ConfirmationDialog key={`${state.revision}:${resendState.revision}`} repeated />
        )}
    </AuthLayout>
  );
}
