# Restoran paneli ve ayarlar

## Kapsam

Faz 6, mağaza/uygulamalar genel bakışını, gerçek menü/kategori/ürün/yayın sayılarını, yayın bağlantısı ve QR PNG indirme kısayollarını, ana ekran menü kartlarını, sosyal/iletişim/konum alanlarını, haftalık saat ve özel kapanış tarihlerini, alan adı yönetimini ve temel hesap/profil ayarlarını kapsar. Entegrasyon ekranının çalışan kapsamı DNS/özel domain, harita ve sosyal bağlantılardır. POS/sipariş/ödeme bağlantıları Faz 8/9'a bırakılır; sahte bağlan butonu yoktur. Hesap e-postası doğrulanmış giriş adresi olarak görüntülenir; iletişim e-postası ayrı alandır. Profil ad/soyad düzenlenir, şifre değişikliği mevcut Supabase Auth akışına gider.

## Veri ve performans

İletişim ve saatler mevcut `business_information` JSON sözleşmesine eklendi; eski kayıtlar boş iletişim/saat/kapanış varsayılanlarıyla okunur. Yeni tablo veya kontrolsüz veri taşıma yoktur. Gün bazında saatler seçilmedikçe mevcut `working_hours` gösterilir. Haftalık saatler yedi benzersiz günü, kapalı/24 saat/ertesi güne sarkan saatleri destekler. Her gün bir aralık, Türkiye saati; özel kapanışlar en fazla 50 benzersiz gerçek takvim tarihidir. Bunlar bilgilendirme alanlarıdır; menü erişimini zamanlamaz (Faz 7).

Panel toplamları dört bounded HEAD/count ve tek son-yayın sorgusuyla paralel alınır; her sorgu session RLS + server-derived restaurant ID kullanır. Liste/tree indirilmez, ürün başına query yoktur. Ana sayfa aynı özeti ve doğrulanmış kullanıcıyı kullanır. QR hedefi önceki `/q/<id>` sözleşmesiyle korunur. Loading, empty, error/retry ve işlem geri bildirimleri mevcut UI bileşenleriyle sağlanır.

## Atomik restoran bilgisi

`20261014093439_restaurant_information_transaction.sql` ve UTF-8 payload sınırı için `20261014094247_restaurant_information_payload_bound.sql`, service-role-only public SECURITY INVOKER wrapper ve exposed olmayan private SECURITY DEFINER helper ekler. Her iki fonksiyonun PUBLIC/anon/authenticated execute izinleri kapalıdır. Server Action taze verified/onboarded session + sahip restoran context'inden user ID türetir; formdan ID almaz. Server Zod ile bütün business modelini ve görsel sahipliğini doğrular. DB helper güncel Auth email/onboarding/restaurant eşleşmesini tekrar kontrol eder; tek Auth row lock altında metadata ve registry işletme verisini aynı transaction'da yazar. Rollback halinde ikisi de eski kalır. İsteğe bağlı bir provider/API güncellemesi bu DB işlemine dahil değildir.

Business revision UUID, formun eski verileri ezmesini engeller (`PT409`). Kimlik/yetki alanları business payload'ına eklenemez; önceki app metadata alanları korunur. Kayıt artık Admin Auth HTTP + ikinci DB UPDATE şeklinde iki bağımsız yazım yapmaz. Inactive domain kaydındaki business de güncellenir, fakat public alan adı/RLS kapısı aktif olana kadar bu veriyi açmaz. Menü snapshot'ları ve yayın geçmişi değişmez.

## Alan adı güvenliği

Onboarding DNS arayüzü yeniden kullanılır; actions her çağrıda `requireRestaurant` ile yönetim yetkisi doğrular. Alt alan adı değiştirilmeden önce mevcut wildcard/DNS/HTTPS bağlantısı doğrulanır. Eski doğrudan URL değişikliği onay gerektirir; başlangıç subdomain'i ve güncel registry alanlarıyla CAS/unique kontrolü yapılır. Provider başarısızken eski kayıt kapatılmaz. Kalıcı QR yeni registry hedefini çözer.

Custom domain hazırlığında başka hesaba atanmış host provider işleminden önce reddedilir; DB unique constraint yarışlara karşı son karardır. Değişiklikte yeni ownership TXT tokenı üretilir. Domain yalnızca TXT + Vercel verification + DNS config doğrulamasıyla active olur; pending sırasında mevcut alt alan adı kullanılabilir. Status/Cloudflare işlemi server'daki mevcut domain ve ownership tokenıyla sınırlandırılır. Token kullanıcı tarafından girilen kısa ömürlü Cloudflare credential'ıdır; saklanmaz/loglanmaz. Bağlantı kaldırma onaylı ve CAS kontrollüdür; Vercel projesinden domain silinmez, başka tenant'ın provider kaydı etkilenmez. DB bindings kapanınca o host public işletme verisi göstermez.

## Doğrulama

Unit testler iletişim protokol/header enjeksiyonu, Maps URL allowlist, yedi gün/gerçek saat/24 saat ve overnight, gerçek/tekrarsız kapanış tarihi, bounds ve profil identity sözleşmesini kapsar. Legacy business parsing testi yeni default'ları ve yetki alanlarının dışlanmasını doğrular.

`test:database:settings`: browser RPC izinleri, senkron Auth/registry yazımı, stale revision, business içindeki identity alanı reddi ve unverified hesap kontrolü; ayrıca zorlanan registry yazım hatasında Auth/registry rollback ve 64 KiB UTF-8 payload sınırı test edilir. Fixture'lar rollback edilir. Migration önce rollback preflight ile doğrulandı, ardından bağlı OrioleDB projesine uygulandı ve DB tipleri üretildi.

Chrome/Supabase E2E: empty/gerçek sayılar, yabancı menünün toplama dahil olmaması, sosyal/telefon/e-posta/harita/saat/kapanış formu ve müşteri görünümü, geçersiz URL, profil ve ana sayfa, çalışan gezinme, gerçek wildcard ile alt alan adı değişimi, sabit QR, yabancı kullanılan adres ve private sayfa koruması. Service-only RPC'ye browser tenant yazımı reddedilir; eski restoran formu iki context ile test edilir. Yeni özel domain/Cloudflare DNS için sahip olunan production domain/token verilmediğinden yeni gerçek DNS yazımı yapılmaz; provider doğrulama birimleri ve mevcut wildcard kullanımı sınırı korunur.

Faz 5 fiziksel telefon/baskı kabulü açık kalır; sonraki geliştirme isteği Faz 6 kapsamıyla uygulandı. Fiziksel cihaz, Safari/Firefox, local Docker, gerçek müşteri trafik/SLA, hesap e-postası değişimi ve ticari entegrasyonlar bu fazda doğrulanmış/uygulanmış sayılmaz. Önceki leaked password protection ve dev audit notları sürer.

## Faz sonu kayıt

73 unit testi, 9 Chrome menü/panel E2E, ayrı canlı DNS/TLS release E2E, typecheck/lint/production build ve değişen dosyalarda Prettier geçti. Son işlevsel değişikliklerden sonra panel/ayarlar senaryosu tekrar geçti. Temel/menü/yayın/settings DB ve Storage/Auth HTTP entegrasyonları başarılı; fixture'lar temizlendi ve son hesap/orphan product/orphan logo-cover kontrolleri 0. Supabase advisor yeni schema WARN/ERROR bildirmedi; önceki leaked-password warning sürüyor. Runtime npm audit açık bildirmedi. Mobil 390×844 görünüm ve taşma kontrol edildi.

İki migration additive olarak uygulandı; eski migration dosyaları değiştirilmedi. Auth/registry transaction testinde yayın UPDATE'i sırasında hata enjekte edilerek metadata/revision ve yayın business'ının birlikte eski kaldığı doğrulandı. HTTP yanıtı kaybolursa UI kayıt sonucunu kesinlikle başarısız/geri alınmış varsaymaz; yenileyip kontrol etmeyi önerir. Sorgular ve business RPC 15 saniyelik timeout kullanır. Alan adı provider işlemi ve veritabanı aynı transaction'da olamaz; provider hazır olmadığı sürece mevcut subdomain binding'i güncellenmez, yarışlar CAS/unique ile reddedilir.

Kapalı/24 saat günlerinde temizlenmiş saat girdileri geçerlidir; açık günlerde boş/geçersiz saat reddedilir. Sağlayıcı yapılandırılmadığında UI geleceğe yönelik sahte vaat yerine mevcut kullanılabilirlik durumunu gösterir.
