'use client';
import { useTranslations } from '@/components/i18n/provider';
import { Text } from '@/components/ui';

export type OnboardingHeadingContent = {
  label: string;
  title: string;
  description: string;
};

export function OnboardingHeading({ label, title, description }: OnboardingHeadingContent) {
  const t = useTranslations();
  return (
    <header className="onboarding-heading">
      <Text as="p" className="onboarding-heading-label">
        {t(label)}
      </Text>
      <Text as="h1" variant="heading" className="onboarding-heading-title">
        {t(title)}
      </Text>
      <Text as="p" variant="description" className="onboarding-heading-description">
        {t(description)}
      </Text>
    </header>
  );
}
