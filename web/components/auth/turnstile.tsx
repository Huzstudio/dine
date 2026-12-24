'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import Script from 'next/script';
import { useCallback, useEffect, useRef } from 'react';

type TurnstileApi = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
      theme: string;
      size: 'flexible';
    },
  ) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function Turnstile({
  onToken,
  action,
}: {
  onToken: (value: string) => void;
  action?: string;
}) {
  const t = useTranslations();
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const render = useCallback(() => {
    if (!container.current || !window.turnstile || !siteKey || widget.current !== undefined) return;
    widget.current = window.turnstile.render(container.current, {
      sitekey: siteKey,
      ...(action ? { action } : {}),
      theme: 'light',
      size: 'flexible',
      callback: onToken,
      'expired-callback': () => onToken(''),
      'error-callback': () => onToken(''),
    });
  }, [siteKey, onToken, action]);
  useEffect(() => {
    render();
    return () => {
      if (widget.current !== undefined) window.turnstile?.remove(widget.current);
      widget.current = undefined;
    };
  }, [render]);
  if (!siteKey)
    return <FormFeedback message={t('Güvenlik doğrulaması şu anda kullanılamıyor.')} error />;
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={render}
        onError={() => onToken('')}
      />
      <div
        className="auth-turnstile"
        ref={container}
        aria-label={t('Turnstile güvenlik doğrulaması')}
      />
    </>
  );
}
