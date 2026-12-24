import type { HTMLAttributes } from 'react';
import styles from './plan-badge.module.css';

export function PlanBadge({
  plan,
  className = '',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { plan: 'free' | 'pro' }) {
  return (
    <span {...props} className={`${styles.badge} ${className}`} data-plan={plan}>
      {plan === 'pro' ? 'Pro' : 'Free'}
    </span>
  );
}
