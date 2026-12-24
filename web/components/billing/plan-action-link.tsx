'use client';
import { planDestination, type PaidPeriod } from '@/lib/billing/periods';
import { ButtonLink, type ButtonLinkProps } from '@/components/ui/button';
import { useTranslations } from '@/components/i18n/provider';
export type PlanActionProps = {
  plan: 'free' | PaidPeriod;
  className?: string;
  variant?: ButtonLinkProps['variant'];
};
export function PlanActionLink({
  plan,
  className,
  variant,
  signedIn,
  currentPlan,
}: { signedIn: boolean; currentPlan: string } & PlanActionProps) {
  const t = useTranslations();
  const selected =
    signedIn && (currentPlan === plan || (currentPlan === 'annual' && plan === 'monthly'));
  return (
    <ButtonLink
      navigation="client"
      href={planDestination(plan, signedIn, currentPlan)}
      className={className}
      variant={variant}
    >
      {t(
        plan === 'free'
          ? signedIn
            ? 'Kontrol paneli'
            : 'Get started for free'
          : selected
            ? 'Üyelik detayları'
            : plan === 'monthly'
              ? 'Aylık üyelik al'
              : 'Yıllık üyelik al',
      )}
    </ButtonLink>
  );
}
