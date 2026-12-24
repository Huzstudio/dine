'use client';
import styles from './onboarding-shell.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { useTranslations } from '@/components/i18n/provider';

import type { ReactNode } from 'react';
import { useRouter } from '@/components/navigation/link';
import { Button, Icon } from '@/components/ui';
import { OnboardingHeading } from './onboarding-heading';
import { onboardingStepContent } from './step-content';
import {
  ONBOARDING_STEPS,
  canVisitOnboardingStep,
  type OnboardingStep,
} from '@/lib/auth/onboarding-steps';

type OnboardingShellProps = {
  activeStep: OnboardingStep;
  completedSteps: number;
  children?: ReactNode;
};

export function OnboardingShell({ activeStep, completedSteps, children }: OnboardingShellProps) {
  const t = useTranslations();
  const router = useRouter();
  return (
    <div className={componentClasses(styles, 'onboarding-shell')}>
      <nav
        className={componentClasses(styles, 'onboarding-steps')}
        aria-label={t('Hesap kurulum adımları')}
      >
        {ONBOARDING_STEPS.map((step) => {
          const unlocked = canVisitOnboardingStep(step, completedSteps);
          return (
            <Button
              size="small"
              iconOnly
              variant={step <= completedSteps ? 'green' : 'white'}
              key={step}
              className={componentClasses(styles, 'onboarding-step')}
              data-completed={step <= completedSteps ? true : undefined}
              disabled={!unlocked}
              aria-current={activeStep === step ? 'step' : undefined}
              aria-label={t('{0}. adım{1}', {
                0: step,
                1: !unlocked ? ' (kilitli)' : step <= completedSteps ? ' (tamamlandı)' : '',
              })}
              onClick={() => router.push(`/dine/onboarding/${step}`)}
            >
              {step <= completedSteps ? (
                <Icon
                  name="check"
                  variant="filled"
                  size={16}
                  className={componentClasses(styles, 'onboarding-step-check')}
                />
              ) : (
                step
              )}
            </Button>
          );
        })}
      </nav>
      <main
        className={componentClasses(
          styles,
          `onboarding-content${activeStep === 5 ? ' onboarding-content--success' : ''}`,
        )}
        aria-label={t('{0}. kurulum adımı', { 0: activeStep })}
      >
        {activeStep !== 5 && <OnboardingHeading {...onboardingStepContent[activeStep]} />}
        {children}
      </main>
    </div>
  );
}
