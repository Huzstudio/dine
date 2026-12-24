// Server session resolution is replaced only in the isolated visual fixture.
// Actual public routes separately verify authentication and plan destinations.
import { PlanActionLink, type PlanActionProps } from '../../components/billing/plan-action-link';
export function PlanAction(props: PlanActionProps) {
  return <PlanActionLink {...props} signedIn={false} currentPlan="free" />;
}
