# Ödeme ve faturalar — 19 Ekim 2026

## Kullanıcı akışı ve görünüm

`/dine/dashboard/settings/billing`, Dine içinde ödeme ve fatura merkezidir.
Üyelik ayarlarındaki “Ödeme ve faturaları yönet” artık normal bir uygulama
bağlantısıdır. “Kartı güncelle”, yeni oluşturulmuş müşteri oturumuyla Polar'ın
güvenli kart formunu Dine içindeki modalda açar. Kullanıcı sitede kalır.
Planı yönet, iptal ve yıllığa geçiş mevcut Dine üyelik akışlarında kalır.

`BillingCenter` ve kendi `billing-center.module.css` dosyası sunumun sahibidir.
Üstte mevcut üyelikteki yerel Pro arka planını kullanan plan/yenileme kartı ve
maskelenmiş kayıtlı kart; altta ödeme listesi ve fatura bilgileri yer alır.
Manrope, merkezi renk tokenları, Button/ButtonLink, Badge, Text ve Icon korunur.
Yeni UI kütüphanesi, yeni renk sistemi veya ortak kontrol override'ı yoktur.
Masaüstündeki tablo 650px altında okunabilir işlem kartlarına dönüşür; sayfalama
aynı yerel URL'leri kullanır. Ortak kontrollerin ölçü, durum ve klavye sözleşmesi
kendi bileşenlerinde kalır.

İlk ödeme/ücretsiz hesap, kart bulunamaması, API hatası, yükleme, iptal edilmiş
yenileme, bekleyen yıllık plan, başarısız ödeme ve tam/kısmi iade durumları
ayrıdır. Bilinmeyen kart bilgisi üretilmez; varsayılan kart belirtilmemişse
sadece tek bir kayıtlı kart varsa gösterilir. Plan fiyatı tahmini yenileme
faturası gibi sunulmaz; geçmiş faturada `total_amount` kullanılır, vergi ikinci
kez eklenmez. TR/EN metinleri ortak sözlüktedir.

## Veri ve yetki sınırı

- `history.ts` sadece sunucuda çalışır. Oturumun kullanıcı kimliği, kanonik
  aboneliğin `customer.external_id` ve müşteri kimliği ile doğrulanır.
- Her Polar müşteri oturumu Supabase'in doğrulanmış `user.id` değerinden üretilir.
  Liste, müşteri ve kart sorgularında yalnız bu müşteri token'ı kullanılır.
  Organizasyon token'ı ile tüm müşterilerin faturaları listelenmez.
- Siparişler yapılandırılmış iki Dine ürünüyle sınırlıdır; sayfalama 10 kayıt ve
  doğrulanmış pozitif sayfa numarası kullanır. İptal edilmiş aboneliğin kendi
  geçmiş faturaları erişilebilir kalır.
- Fatura hazırlama action'ı ve indirme route'u ayrı ayrı kullanıcı/ürün/sipariş
  sahipliğini doğrular. Token, kart numarası veya önceden imzalanmış PDF URL'si
  istemciye gönderilmez. Yalnız kart markası, son dört hane ve son kullanma tarihi
  sunum modeline geçer.
- Kart formu için tek istisna, sahipliği doğrulanmış müşteriye ait kısa süreli
  müşteri oturum tokenıdır. Yalnız butona basılınca oluşturulur ve doğru
  sandbox/production Polar iframe'ine verilir; organizasyon anahtarı paylaşılmaz.
  Token depolanmaz veya loglanmaz. `set_default=true` yeni kartı sonraki
  ödemelerin varsayılan yöntemi yapar; mevcut abonelik/ürün değiştirilmez.
  Form mesajında hem tam origin hem iframe kaynak penceresi doğrulanır.
  Başarıdan sonra maskelenmiş kart özeti gerçek API'den yeniden alınır.
  Hata/sona ermiş oturumda tekrar deneme yeni müşteri oturumu oluşturur.
- Belge yalnız tıklamayla hazırlanır. Polar'ın asenkron PDF hazırlaması sırasında
  düğme busy kalır; sınırlı tekrarlar yeni belge oluşturma isteği göndermez.
  Hata durumunda kullanıcı aynı ekranda yeniden deneyebilir.
- PDF, HTTPS sağlayıcı adresinden sunucuda alınır; yönlendirme izlenmez. PDF
  imzası ve boyutu kontrol edilir, yerel route `attachment` ve `private,no-store`
  ile döner. İndirme uygulamadan ayrılmayı gerektirmez.
- Yeni veritabanı tablosu/migration veya abonelik değişikliği eklenmedi.

## Kabul

Gerçek yetkili sandbox test hesabıyla 1440/1024/768/390/320px ekranlar açıldı;
hiçbirinde yatay taşma veya pageerror görülmedi. Gerçek kayıttaki Visa son dört
hanesi, ₺199 ödeme, fatura numarası ve dönem tarihi API'den görüntülendi.
Sandbox siparişinin gerçek PDF'si yerel Dine adresinden indirildi; tarayıcı
Dine'da kaldı. Kart düğmesinin sandbox Polar adresine giden isteği doğrulandı,
dış sayfa isteği testte durduruldu; kart değiştirilmedi. İptal/yıllık değişim
tetiklenmedi. Görseller ve oturumlar ignored `.cache/billing/` içindedir.

İzole tarayıcı kontrolleri ödeme, kart, hata, yükleme, Free/refund/past_due,
yıllık bildirim, sayfalama, İngilizce ve asenkron indirme durumlarını kapsar.
Üyelik testleri yeni yerel bağlantıya göre güncellendi. Sunucu testleri müşteri
izolasyonu, yabancı fatura/ürün reddi, token sızıntısı, vergi/iade toplamları,
sayfa doğrulaması ve tek belge hazırlama davranışını kapsar.

Son doğrulamada 47 ödeme birim testi ve 16 ödeme/üyelik tarayıcı testi geçti.
TypeScript, ESLint, üretim derlemesi ve diff boşluk kontrolü başarılıdır.
Genel testlerde önceki 5 UI koruma hatası; format denetiminde değiştirilmeyen
5 dosyanın biçim uyarısı devam eder. Stil denetimi mevcut compat kaydı nedeniyle
başarısızdır; bu çalışma için istisna eklenmedi.

Genel tasarım korumasındaki mevcut `.auth-visual-logo .app-logo` compat kaydı,
ilgisiz native kontrol önerileri ve önceki format borcu genişletilmedi;
policy/baseline/istisna dosyaları değiştirilmedi. Önceki D1–D4 kabul sınırları
bu ekranın test edilmesiyle kapanmaz.

Kaynaklar: mevcut `membership-settings-design.md`, `design-system.md`,
`buttons.md` ve `ui-components.md`; Polar 2026-10 Customer Portal API:
https://polar.sh/docs/features/customer-portal/introduction,
https://polar.sh/docs/api-reference/2026-10/customer_portal/get-order-invoice.

## Gömülü kart güncelleme kabulü

51 ödeme birim testi ve 29 ödeme/üyelik tarayıcı testi geçti. Kart özelindeki
1440/390/320px testleri yerel açılış, kapanış/odak, kaynak doğrulaması, işlem
sırasında kapanış kilidi, hatadan sonra yeni oturum ve başarıda sunucu yenilemesini
kapsar. Gerçek yetkili sandbox hesabının `/settings/billing` sayfasında form ve
Stripe kart alanları açıldı; tarayıcı Dine'da kaldı, pageerror olmadı. Gerçek
kayıtlı kart değiştirilmedi; tam kaydetme akışı izole fixture'da doğrulandı.
Yeni migration veya paket bağımlılığı yoktur. Görseller `.cache/billing/card-update-real-*.png`.
Polar kaynak protokolü: https://polar.sh/docs/features/checkout/embed-payment-method.

## 20 Ekim 2026 — Eksik fatura bilgileri

Canlı %100 indirimli siparişte Polar `MissingInvoiceBillingDetails` (422)
döndürdü: `billing_name` boşken PDF oluşturulamıyor. Bu durum genel tekrar-dene
hatası yerine Dine içindeki ad/unvan, adres, şehir ve posta kodu formunu açar.
Doğrulanmış kullanıcı/sipariş/ürün sahipliği yeniden denetlenir; oluşturulmuş
faturalar bu formdan değiştirilmez. Ülke ve eyalet yalnız kanonik siparişten
alınır, istemcinin vergi bölgesini değiştirmesine izin verilmez. Kullanıcının
girdiği bilgiler kaydedilince mevcut oluşturma/polling/yerel PDF indirme akışı
çalışır. Yeni ve yeniden kullanılan checkout'lar tam fatura adresi ister.
Gerçek canlı test siparişine isim/adres uydurulmadı veya belge yazılmadı;
kullanıcı yeni formda kendi bilgilerini tamamlamalıdır.

## Üyelik yenileme tercihleri — 20 Ekim 2026

Üyelik detaylarının sayfa içi yenileme bölümü kaldırıldı. Aynı içerik, başlıktaki
“Planları ve kullanımı incele” bağlantısının solundaki “Yenileme tercihleri”
düğmesiyle ortak Dialog içinde açılır. Yenileme onayı, iptal action'ı, hata ve
başarı mesajları aynı SubscriptionControls bileşeninde kalır. Free hesaplarda
ve yönetilebilir aboneliği olmayan kullanıcılarda düğme gösterilmez. Escape,
kapatma düğmesi ve dışarı tıklama kapanışı tetikleyiciye odak döndürür.

## Form sonuçları ve görünüm — 20 Ekim 2026

- Form hata/onay sonuçları `FormFeedback` ile tek uygulama ToastProvider'ına
  gönderilir; form yanında ayrıca sonuç metni gösterilmez. Alan erişilebilirliği
  için mevcut invalid durumları ve gizli açıklama bağlantıları korunur.
- Native Dialog'lar toast hedefini kendi modal alt ağacına kaydeder; toast manual
  popover ile üst katmanda görünür. Böylece modal açıkken de kapatma/yenileme
  düğmeleri etkileşimlidir; modal kapanınca bildirim uygulama köküne taşınır.
- Kart güncelleme, fatura, üyelik, onboarding, ayarlar, menü ve görsel düzenleme
  sonuçları aynı bildirimi kullanır. Bilgilendirici plan durumu ve yükleme
  göstergeleri işlem sonucu bildirimi değildir.
- Yardım kartı fatura bilgileri kartının kenarlık, radius ve padding'ini paylaşır.
  Yıllık plan açıklamalarına artık üst kartın paragraf margin'i uygulanmaz;
  onay switch'i metin bloğuyla dikey ortalanır.
- Yayın durum şeridi viewport'un üstüne sabittir; slot önceki akış yüksekliğini
  korur. Bu şerit Polar ortamını değil QR menü yayın durumunu gösterir.
- Yerel `.env.local` sandbox olarak kalır. Kart iframe'indeki İngilizce sandbox
  uyarısı Polar'a aittir; iframe içeriği gizlenmez ve gerçek anahtarla test yapılmaz.
- Alan adı sayfası, onboarding işaretleri mevcut ancak `onboarding_domains` kaydı
  eksik hesaplarda `ensureSubdomain` ile yalnız eksik rezervasyonu oluşturur;
  mevcut kayıt ve DNS değiştirilmez, yayın durumu otomatik etkinleşmez.
