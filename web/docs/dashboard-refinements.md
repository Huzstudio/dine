# Panel, ürün formu ve hesap güvenliği — 14 Ekim 2026

## Uygulanan davranışlar

- Kategori tablosu sıralama numarasını ve sıfır dahil gerçek ürün sayısını gösterir.
  Görünürlük rozetleri kendi içerik genişliğinde kalır.
- Kategori seçimi dialog yerine sayfalı dropdown kullanır. Seçili kategoriye daire içinde
  onay işareti eklenir; yükleme, hata/tekrar, klavye ve dışarı tıklama durumları korunur.
- Ürün fiyatının görünür değeri Türkçe binlik ayırıcı ve para birimi ile gösterilir.
  Form sunucuya gruplandırılmamış tutarı verir; integer kuruş doğrulaması korunur.
- Açıklama/içerik sınırı 2.048, alerjen alanı sınırı 2.430 karakterdir. Sayaçlar label yanında
  güncellenir; textarea en fazla 240px yüksekliğe ulaşır. Alerjen adları ayrıca sunucuda
  en fazla 30 kayıt ve her ad için 80 karakter ile doğrulanır.
- Grup türü/minimum/maksimum alanları yan yana kalır. Mevcut checkboxu fiyat inputunun
  merkezine hizalanır; grubu kaldır düğmesi seçenek ekle düğmesinin solundadır.
- Restoran kaydet düğmesi formun altındadır. Profil formu ve settings bağlantıları
  border/kart arka planı kullanmaz; şifre değişimi ayrı güvenlik sayfasındadır.
- Kategori sürüklenirken özel sürükleme görseli ve geçici sıralama gösterilir. Bırakmadan
  veritabanı değişmez. Mevcut klavye ve sayfalar arası sıralama işlemleri korunur.
- Yayın sonrası deneme pill'i kaldırılır; yeşil Yayında işareti masaüstü/mobilde korunur.
  Ayrı Yayını Yönet düğmesi yeniden yayınlama ve yayından kaldırmayı erişilebilir tutar.
- Yayın dialogunda önizleme menü seçiminin yanındadır; taslak etiketi, eski checklist alanı,
  Kapat ve müşteri menüsünü aç düğmeleri kaldırılmıştır. Erişilebilir X/Escape/dışarı
  tıklama kapatır. Kurulum eksikleri açılışta/pencereye dönüşte gerçek veriden yenilenir;
  tamamlanan maddeler ve tamamlandığında başlık gösterilmez. Yayın düğmesi sağdadır.

## Güvenlik ve mimari

Menü etkinleştirme [yayın transaction'ı](menu-publication.md) ile yürür. Unique index
tek görünür yayın şartını korur. Tenant ve menu kilitleri her işlemde aynı sırayla alınır;
revision kontrolü eski/eşzamanlı istekleri reddeder. İlk etkinleştirme yayın kontrolünden
geçer; eski bir menüyü yeniden etkinleştirme immutable sürümü kullanır.

[Hesap güvenliği](AUTH.md) mevcut şifreyle CAPTCHA korumalı gerçek giriş, kimlik eşleştirme,
şifre güncelleme ve tüm oturumları kapatma sırasını uygular. GoTrue v2.197.0'ın native
`current_password` kontrolünü uygulamadığı gerçek testle saptandı; uygulama buna güvenmez.
E-posta değişimi çift onaylıdır. Gerçek gönderilen iki bağlantı ve e-posta/şifre değişim
bildirimleri Resend test alıcıları üzerinde kontrol edilir. Gerçek kişilere test maili gönderilmez.

## Doğrulama sınırları

Başarılı CAPTCHA ve şifre değişimi, gerçek Cloudflare koruması kapatılmadan tarayıcıda
manuel kabul bekler. Şifre doğrulamasının yanlış şifre/CAPTCHA/kimlik/ağ/oturum kapatma
sözleşmeleri gerçek Supabase SDK'sı ve izole HTTP yanıtlarıyla unit test edilir. SMTP
bildirimleri ayrı gerçek Supabase + Resend testiyle doğrulanır. Native GoTrue API'de
zorunlu mevcut şifre garantisi için sağlayıcı Auth sürüm güncellemesi gerekir.

Sızdırılmış şifre korumasının mevcut advisor uyarısı sürer; ücretli servis/plan değişmedi.
Kullanıcının mevcut `app/design-system.css` değişiklikleri ve eşzamanlı logout/hover
commit'leri korunur; bu geliştirmeye dahil edilmez.

## Doğrulama sonucu

- TypeScript typecheck, ESLint ve production build başarılı.
- 85 unit testi, 16 Chrome E2E ve 3 WebKit E2E başarılı. Son sayaç hizalama/sürükleme/form kontrolleri iki motorda ayrıca tekrarlandı.
- Migration preflight ve uygulanmış menü/settings/yayın DB entegrasyon testleri başarılı.
- Gerçek e-posta bağlantıları çift onayı, SMTP test alıcıları iki güvenlik bildirimini doğruladı.
- Migration geçmişi kayıtlı; birden fazla açık menüsü olan restoran sayısı ve kalan test hesabı sayısı 0.
- Security advisor yeni veritabanı hatası bildirmedi; mevcut sızdırılmış şifre koruması uyarısı devam ediyor.

Uygulama: [2ef0424](https://github.com/berkayhuz/huzstudio-dine/commit/2ef0424).
