import { currentUser } from '@/lib/auth/session';
import { membership } from '@/lib/billing/plans';
import { PlanActionLink, type PlanActionProps } from './plan-action-link';
export async function PlanAction({
  guest = false,
  ...props
}: PlanActionProps & { guest?: boolean }) {
  if (guest) return <PlanActionLink {...props} signedIn={false} currentPlan="free" />;
  const user = await currentUser();
  return (
    <PlanActionLink
      {...props}
      signedIn={Boolean(user)}
      currentPlan={user ? membership(user.app_metadata).plan : 'free'}
    />
  );
}
