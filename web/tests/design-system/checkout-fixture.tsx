import { MembershipCheckout } from '../../components/billing/membership-checkout';
import { AnnualUpgrade } from '../../components/billing/annual-upgrade';
export function CheckoutFixture() {
  return (
    <main>
      {location.search.includes('checkout=annual') ? (
        <AnnualUpgrade />
      ) : (
        <MembershipCheckout initialPeriod="monthly" />
      )}
    </main>
  );
}
