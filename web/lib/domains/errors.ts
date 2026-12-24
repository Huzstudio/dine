export function domainFailure(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
  if (code === 'dine.domain_ingress_unconfigured')
    return 'Alan adı yayınlama altyapısı henüz yapılandırılmadı. Lütfen destek ekibiyle iletişime geçin.';
  if (code === 'dine.domain_not_ready')
    return 'Adres henüz hazır değil. DNS yönlendirmesi ve HTTPS sertifikası doğrulandıktan sonra tekrar deneyin.';
  if (code === 'dine.domain_ingress_unavailable')
    return 'Alan adı doğrulama servisine ulaşılamadı. Lütfen biraz sonra tekrar deneyin.';
  return 'Alan adı işlemi tamamlanamadı. Lütfen tekrar deneyin.';
}
