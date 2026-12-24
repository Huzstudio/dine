// Isolated UI contract only: no account, payment or network mutations.
export async function cancelRenewal() {
  return { error: 'Yenileme tercihiniz güncellenemedi.' };
}
let cardSessions = 0;
export async function updatePaymentCard() {
  if (location.search.includes('billing=card')) {
    document.documentElement.dataset.cardSessions = String(++cardSessions);
    return {
      url: `https://sandbox.polar.sh/embed/payment-method?session_token=fixture-customer-${cardSessions}&mode=modal&set_default=true&locale=tr`,
    };
  }
  return { error: 'Kart formu açılamadı. Tekrar deneyin.' };
}
