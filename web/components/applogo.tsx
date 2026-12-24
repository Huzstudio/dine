'use client';
import { useTranslations } from '@/components/i18n/provider';
import Image from 'next/image';

type AppLogoProps = {
  className?: string;
  variant?: 'symbol' | 'wordmark';
};

export function AppLogo({ className = 'app-logo', variant = 'symbol' }: AppLogoProps) {
  const t = useTranslations();
  const wordmark = variant === 'wordmark';
  return (
    <Image
      className={className}
      src={wordmark ? '/brand/dine-text-symbol-logo.svg' : '/design-system/dine-logo.svg'}
      alt={wordmark ? 'Dine' : t('Huzstudio Dine')}
      width={wordmark ? 1024 : 24}
      height={wordmark ? 319 : 24}
      loading="eager"
      unoptimized
    />
  );
}
