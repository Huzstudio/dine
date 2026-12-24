# Üyelik ayarları ve detayları — 19 Ekim 2026

Kapsam: `/dine/dashboard/settings/membership` frontend tasarımı. Referans,
kullanıcının mevcut sayfa ekran görüntüsü ve uygulamanın üyelik/tasarım sistemi.

## Tasarım ve sahiplik

- `MembershipDetails` sunum komponenti ve kendi CSS Module dosyası; 1120px
  içerik sınırı, masaüstünde plan/işlemler ve plan seçenekleri için iki sütun.
  850px altında tek sütun, 480px altında dönem bilgilerinde satır düzeni.
- Manrope, mevcut semantik renk tokenları, ortak Badge/ButtonLink/Icon ve
  üyelik ekranında kullanılan yerel Pro arka planı korunur. Görsel üzerine
  tokenlardan türetilen koyu gradient metin okunabilirliğini destekler.
- `SubscriptionControls` kendi module'ünde onay satırı ve işlem yerleşiminin
  sahibidir. Button/Checkbox görünümü ortak bileşenlerde kalır.
- Route yalnız mevcut veriyi ve bileşenleri bağlar. Polar/Supabase sorguları,
  server action'lar, iptal onayı, hedef bağlantılar ve bekleyen yıllık geçiş
  uyarısı korunur. Yeni ödeme, fiyat veya kullanım verisi üretilmez.
- Ödeme bekleme durumu kırmızı, duraklatılmış/iptal/ücretsiz durumlar nötr,
  etkin ücretli üyelik yeşil Badge kullanır. TR/EN metinleri sözlüğe eklenmiştir.

## Kabul kanıtı ve sınırlar

- Gerçek Safari oturumunda sayfa, gerçek plan/dönem değerleri, ödeme düğmesi,
  kapalı onay anahtarı ve disabled iptal düğmesi salt okunur incelendi.
  Ödeme veya abonelik değişikliği yapılmadı.
- Altı izole Playwright testi: 1440/768/390/320px taşma ve klavye onayı;
  portal/iptal hata mesajları; Free/annual/canceled/past_due/pending ve EN.
  Fixture yalnız mock action kullanır; gerçek veri/ödeme değiştirmez.
- Lint, TypeScript ve production build başarılı. Değiştirilen dosyalarda
  Prettier ve diff whitespace kontrolü başarılı.
- Genel tarayıcı paketinde 134 başarılı, 5 başarısız: katalog picker 320px'te
  görsel sayısı ve dört ortak kontrol fixture'ında eksik `fixture` elementi.
  Üyelik testleri bu pakette de geçti. Bu kabul D1–D4 sınırlamalarını kapatmaz.
- Genel style/unit koruması kapsam dışındaki
  `styles/compat/global-before-text.css` içindeki `.auth-visual-logo .app-logo`
  compat-growth kaydında hata verdi. Policy/baseline/istisnalar değiştirilmedi.
- Genel format kontrolü bu görevde değiştirilmeyen sekiz dosyada başarısız:
  operations.css, preview menu page, auth-layout, social-login,
  experience/editor-page, assets-workspace CSS/TSX ve images-form.

Ekran kanıtları ignored `test-results/membership-*` dizinlerine yazılır.
İzole fixture gerçek route kabulünün yerine geçmez; gerçek mobil Safari
viewport'u ayrıca doğrulanmış sayılmaz.
