// Isolated checkout UI only; no payment, account or network mutations.
export async function membershipPrices() {
  return location.search.includes('checkout=error')
    ? { error: 'Ödeme bilgileri şu anda yüklenemedi. Sayfayı yenileyin.' }
    : { monthly: '$10.00', annual: '$100.00' };
}
export async function startMembershipCheckout() {
  if (location.search.includes('checkout=embed'))
    return { url: 'https://sandbox.polar.sh/checkout/dine-fixture' };
  return { error: 'Ödeme başlatılamadı.' };
}
export async function previewAnnualUpgrade() {
  return {
    preview: {
      token: 'fixture',
      amount: '10000',
      currency: 'USD',
      nextBilledAt: '2026-11-19T12:00:00Z',
    },
  };
}
export async function confirmAnnualUpgrade() {
  return { success: true };
}
