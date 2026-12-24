let attempts = 0;
let detailsSaved = false;
export async function prepareInvoice(_id: string, generate = true) {
  if (location.search.includes('invoiceDetails=1')) {
    return detailsSaved
      ? { url: '/dine/dashboard/settings/billing/invoices/fixture' }
      : { needsDetails: true };
  }
  if (location.search.includes('billing=preparing')) {
    if (generate) {
      attempts = 0;
      document.documentElement.dataset.invoiceGenerations = '1';
    }
    attempts++;
    return attempts === 1
      ? { pending: true }
      : { url: '/dine/dashboard/settings/billing/invoices/fixture' };
  }
  return {
    error: 'Fatura indirilemedi. Hazırlanıyor olabilir; birkaç saniye sonra tekrar deneyin.',
  };
}

export async function completeInvoiceDetails(_id: string, form: FormData) {
  detailsSaved = ['name', 'line1', 'city', 'postalCode'].every((key) => Boolean(form.get(key)));
  return detailsSaved
    ? { saved: true }
    : { error: 'Lütfen fatura bilgilerinizi eksiksiz doldurun.' };
}
