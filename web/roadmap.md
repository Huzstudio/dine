# Huzstudio Dine — QR Menü Yol Haritası

> Son güncelleme: 14 Ekim 2026
> Durum: Faz 1–4 tamamlandı ve doğrulandı. Faz 5 QR geliştirmesi ve gerçek ilk kurulum/canlı DNS-TLS akışı doğrulandı; fiziksel tarama kabulü bekliyor. Faz 6–7 uygulandı ve doğrulandı; sıradaki geliştirme Faz 8. Faz 9 açık ürün kararı bekliyor.

## Amaç

Restoranların menülerini yönetebildiği, yayınlayabildiği ve müşterilerine QR kod üzerinden sunabildiği bir uygulama geliştirmek.

İlk sürümün temel akışı:

**Restoran kurulumu → Menü oluşturma → Kategori ve ürün ekleme → Önizleme → Yayınlama → QR kod indirme → Müşterinin menüyü açması**

## Kapsam ve öncelikler

| Öncelik       | Kapsam  | Hedef                                          |
| ------------- | ------- | ---------------------------------------------- |
| P0            | Faz 1–5 | Kullanılabilir ilk QR menü sürümü              |
| P1            | Faz 6–7 | İşletme yönetimi, kişiselleştirme ve operasyon |
| P2            | Faz 8   | Analiz, ekip, şube ve entegrasyonlar           |
| Karar gerekli | Faz 9   | Sipariş ve ödeme ürünü                         |

Faz numaraları geliştirme sırasını belirtir; tarih veya süre taahhüdü değildir. Güvenlik, erişilebilirlik ve doğrulama her fazın parçasıdır.

## Mevcut altyapı

- [x] Kayıt, giriş, e-posta doğrulama ve çıkış.
- [x] Şifre sıfırlama.
- [x] Restoran bilgileri ve sosyal bağlantılarla onboarding.
- [x] Logo ve kapak görseli yükleme, kırpma ve değiştirme.
- [x] Restoran bilgilerini panelden düzenleme.
- [x] Alt alan adı ve özel alan adı kurulum altyapısı.
- [x] Restoran bilgilerinin yayınlanan sayfaya aktarılması.

**Mevcut sınırlar:** Menü yönetimi, özel taslak önizlemesi ve atomik yayın/güncelleme/yayından kaldırma panelde hazır. Müşteri sayfası yalnızca mevcut yayın pointer'ındaki snapshot'ları, varsayılan menü önceliğiyle gösterir; yayın yoksa hazırlık mesajı sunar. QR yönetimi, PNG/SVG/PDF indirme ve kalıcı yayın yönlendirmesi hazır; ilk sürümün manuel doğrulama maddeleri açık. Mağaza/uygulamalar genel bakışı, iletişim/saatler, temel profil ve alan adı yönetimi çalışır.

## Faz 1 — Veri modeli ve erişim güvenliği

**Öncelik:** P0 · **Bağımlılık:** Mevcut hesap altyapısı

**Durum:** Tamamlandı — 14 Ekim 2026.

- [x] Restoran kaydı ile kullanıcı hesabı arasındaki ilişkiyi tanımla.
- [x] Menü, kategori, ürün ve ürün seçeneği veri modellerini oluştur.
- [x] Fiyat, para birimi, sıralama, görünürlük ve tükenme alanlarını tanımla.
- [x] Alerjen, içerik ve ürün etiketi alanlarını tanımla.
- [x] Taslak ve yayınlanan menü sürümlerinin veri modelini oluştur.
- [x] Supabase migration'larını ve gerekli erişim politikalarını ekle.
- [x] Restoranlar arasında veri erişimini sınırla; müşteri erişimini yayınlanan içerikle sınırla.
- [x] Sunucu doğrulamalarını ve ilişkili kayıtların silinme kurallarını belirle.
- [x] Ürün görselleri için proje kurallarına uygun depolama ve dosya erişimini düzenle.

**Tamamlanma ölçütü:** Bir restoran başka bir restoranın verisini okuyamaz veya değiştiremez. Müşteri taslak içeriğe erişemez. Veri modeli kategori, ürün ve seçenek işlemlerini destekler.

### Faz 1 doğrulama kaydı

Uygulama: [`55f7194`](https://github.com/berkayhuz/huzstudio-dine/commit/55f7194).
Mimari kararlar ve ayrıntılı sınırlar: [Menü mimarisi](docs/menu-architecture.md).

- [x] `npm test`: 51 test geçti; auth regresyonları, menü doğrulaması, snapshot filtreleme, görsel işleme ve gövde limitleri.
- [x] `npm run typecheck`: geçti.
- [x] `npm run lint`: geçti.
- [x] `npm run build`: production build geçti.
- [x] `npm run test:database`: gerçek OrioleDB üzerinde tenant izolasyonu, ilişki bütünlüğü, yetki sınırları, public sürüm erişimi, yayından kaldırma ve Storage RLS testleri geçti; fixture'lar rollback edildi.
- [x] `npm run test:storage`: production sunucusuna gerçek HTTP yükleme, WebP önizleme, CSRF, özel bucket ve başka tenant erişim testleri geçti; geçici hesap ve dosyalar temizlendi.
- [x] İki additive migration bağlı projeye uygulandı; tamamlanmış hesapların restoran eşleşmeleri doğrulandı. Mevcut Auth/alan adı verileri ve R2 dosyaları silinmedi.
- [x] Supabase advisor kontrolleri yapıldı; eksik FK indeksleri, yinelenen okuma politikaları ve mevcut event-trigger fonksiyonunun API izinleri düzeltildi.

**Sınırlar ve kalan işler:** Local Docker daemon çalışmadığı için local Supabase sıfırdan başlatılmadı; gerçek tarayıcıda dosya seçici/kırpma etkileşimi bu fazda otomatik test edilmedi. Mevcut R2 referansları destekleniyor; tüm eski görseller topluca canlı test edilmedi. Hesap düzeyindeki leaked password protection ayarı kapalı ve ayrıca ele alınmalı. Service-role-only `onboarding_domains` için policy yok INFO bildirimi ve henüz UI trafiği almayan yeni indekslerin unused INFO bildirimleri açıklanmıştır. Yayınlama UI/RPC/transaction akışı Faz 4'ün kapsamıdır; bu faz yalnızca sürüm modelini ve erişim sınırını kurdu.

## Faz 2 — Menü, kategori ve ürün yönetimi

**Öncelik:** P0 · **Bağımlılık:** Faz 1

**Durum:** Tamamlandı — 14 Ekim 2026.

### Menüler

- [x] Menü listesi ve yeni menü sayfasını oluştur.
- [x] Menü oluşturma, düzenleme, silme ve çoğaltmayı ekle.
- [x] Menü adı, açıklaması ve aktiflik durumunu yönet.
- [x] Ana menü, kahvaltı ve içecek gibi birden fazla menüyü destekle.

### Kategoriler

- [x] Kategori oluşturma, düzenleme ve silmeyi ekle.
- [x] Kategori ve ürün sıralamasını sürükle-bırak ile yönet.
- [x] Kategorinin görünürlüğünü yönet.

### Ürünler

- [x] Ürün oluşturma, düzenleme, silme ve çoğaltmayı ekle.
- [x] Ad, açıklama, fiyat, para birimi ve görsel alanlarını ekle.
- [x] Porsiyon ve boyut seçeneklerini seçenek başına fiyatla destekle.
- [x] Ek malzeme ve ücretli seçenekleri ekle.
- [x] İçerik, alerjen ve vejetaryen/vegan/acılı gibi etiketleri ekle.
- [x] Tükendi, gizli ve öne çıkan durumlarını ekle.
- [x] Toplu fiyat ve görünürlük güncellemesini ekle.
- [x] Boş liste, yükleniyor, başarı ve hata durumlarını tamamla.
- [x] Silme onaylarını ve alan doğrulamalarını ekle.

**Tamamlanma ölçütü:** Restoran, kategoriler ve seçenekli ürünler içeren bir menüyü panelden oluşturabilir; sıralayabilir, düzenleyebilir ve silme sonuçlarını açıkça görebilir.

### Faz 2 doğrulama kaydı

Uygulama: [`ca219d4`](https://github.com/berkayhuz/huzstudio-dine/commit/ca219d4).
Mimari, transaction ve test sözleşmeleri: [Menü yönetimi](docs/menu-management.md).

- [x] `/dashboard/menu`, yeni menü, kategori yönetimi ve ürün oluşturma/düzenleme ekranları gerçek Supabase verisine bağlandı. Menü bağlantıları etkinleştirildi.
- [x] Menü/kategori/ürün CRUD, tüm ağaçla menü/ürün çoğaltma, seçenek fiyatları, görseller, alerjen/etiket ve durumlar doğrulandı.
- [x] Atomik ürün/seçenek kaydı, sıralama, toplu fiyat/görünürlük güncellemesi ve silme transaction RPC'leri uygulandı. Kullanıcı oturumu, SECURITY INVOKER, RLS ve sabit search_path korunuyor.
- [x] 20 kayıtlık sayfalama, kategori seçici, drag-and-drop ve sayfa sınırlarını aşan klavye/mobil sıralama düğmeleri doğrulandı.
- [x] Eski form kontrolü, onaylı silme, geçersiz/yabancı/tekrarlı ID ve fiyat taşması senaryoları doğrulandı. Beklenen çakışmalar `PT409` kullanır; PostgREST tekrar döngüsünü tetikleyen custom `40001` kaldırıldı.
- [x] Emoji içeren uzun menü/ürün adlarını çoğaltırken formun UTF-16 sınırı korunuyor; veritabanında test edildi.
- [x] `npm test`: 55 unit testi geçti.
- [x] `npm run typecheck`, `npm run lint`, Prettier ve `npm run build`: geçti.
- [x] `npm run test:database` ve `npm run test:database:menu`: gerçek OrioleDB üzerinde geçti; fixture'lar rollback edildi. Taslak değişikliklerin snapshot'ı değiştirmemesi ve menü silme cascade davranışı da test edildi.
- [x] `npm run test:menu`: 3 gerçek Chrome E2E senaryosu geçti. CRUD/kırpma/sıralama, sayfalama/sayfa sınırları, sunucu yetki ve stale form testleri kapsandı. Son eklenen kategori silme ve çoğaltma kontrolleri için hedefli CRUD testi de yeniden geçti.
- [x] 390×844 mobil ve 1440×1000 masaüstü görünümü kontrol edildi; yatay taşma yok. Native silme dialogunun Tab/Escape davranışı test edildi.
- [x] `npm run test:storage`: Faz 1'in gerçek HTTP/Storage regresyonu geçti. Geçici hesap ve dosyaların temizlendiği ayrıca doğrulandı.
- [x] Dört additive migration bağlı projeye uygulandı; veritabanı tipleri güncellendi. Yeni schema/izin değişiklikleri Supabase advisor ile kontrol edildi.
- [x] `npm audit --omit=dev`: runtime bağımlılıklarında açık bildirmiyor.

**Sınırlar ve kalan işler:** Local Docker ile sıfırdan Supabase başlatma, fiziksel telefon ve Safari/Firefox testleri yapılmadı. Mevcut ESLint geliştirme bağımlılık zincirinde `braces` için high audit uyarısı var; uyumsuz major downgrade yapılmadı ve ayrıntısı mimari belgede kayıtlı. Önceki leaked password protection ayarı ve bilinçli service-role-only tablo/unused index INFO notları sürüyor. Müşteri menüsü Faz 3, yayınlama UI/transaction işlemi Faz 4 kapsamındadır; bu faz onları tamamlandı olarak işaretlemez. Ortak görsel referansları korunur; dosya temizliği Faz 7'dedir.

## Faz 3 — Müşteri menüsü

**Öncelik:** P0 · **Bağımlılık:** Faz 2

**Durum:** Tamamlandı — 14 Ekim 2026.

- [x] “Menümüz hazırlanıyor.” ekranını gerçek dijital menüyle değiştir.
- [x] Mobil öncelikli restoran ve menü görünümünü oluştur.
- [x] Logo, kapak ve restoran tanıtım bilgilerini göster.
- [x] Birden fazla menü arasında geçişi ekle.
- [x] Kategori gezinmesini ve ürün listelerini ekle.
- [x] Ürün detayları, görseller, seçenekler ve fiyatları göster.
- [x] Ürün arama ve etiket filtrelerini ekle.
- [x] Tükenen ürünleri belirt; gizli ürünleri gösterme.
- [x] Mevcut adres, çalışma saatleri ve sosyal bağlantıları göster.
- [x] Yayınlanmamış veya boş menü için bilgilendirme ekranı ekle.
- [x] Görsel optimizasyonu ve büyük menülerde yükleme performansını iyileştir.
- [x] Klavye erişimi, okunabilirlik, kontrast ve dokunma alanlarını doğrula.

**Tamamlanma ölçütü:** Müşteri giriş yapmadan menüyü telefondan açabilir, kategorilerde gezinebilir ve ürün fiyatlarıyla detaylarını okuyabilir.

### Faz 3 doğrulama kaydı

Uygulama: [`3b0cf2d`](https://github.com/berkayhuz/huzstudio-dine/commit/3b0cf2d).
Veri, medya ve test sözleşmeleri: [Müşteri menüsü](docs/public-menu.md).

- [x] Mobil restoran görünümü, kare logo/kapak, menü/kategori geçişi, seçenekli ürün detayları, fiyat/alerjen/etiket/tükendi, arama ve mevcut işletme bağlantıları gerçek yayın verisine bağlandı.
- [x] Oturumsuz Supabase istemcisi, mevcut anon RLS ve güncel publication→version ilişkisi kullanıldı. Taslak tablo erişimi yok; bozuk snapshot hata ekranına gider.
- [x] Her public görsel isteğinde alan adı, güncel yayın, ürün referansı ve tenant sahipliği kontrol edilir. Storage key istemci payload'ında bulunmaz; WebP 320/640/1280 px, mobil kaynak seçimi ve lazy load uygulanır.
- [x] Public medya `no-store` kullanır; Next optimizer yalnızca statik `/images/**` dosyalarına açık. Gizli/yabancı/yayından kaldırılmış görsel ve cache üzerinden erişim reddi test edildi.
- [x] Kategori başına 24 ürün ve daha fazla yükleme, ertelenmiş arama ve publication sorgusu sayfalaması uygulandı. Ürün/seçenek N+1 sorgusu yok.
- [x] `npm test`: 58 unit testi geçti.
- [x] `npm run typecheck`, `npm run lint`, değişen dosyalarda Prettier ve `npm run build`: geçti.
- [x] `npm run test:menu`: 5 gerçek Chrome E2E testi geçti; önceki yönetim/sayfalama/yetki akışları ile müşteri/özel alan adı testleri birlikte doğrulandı.
- [x] 390×844 ve 1440×1000 görünümler, taşma, Enter/Escape ve dialog odak dönüşü doğrulandı. Logo/kapak ve ürün görseli ekran görüntüleri incelendi.
- [x] Taslak başlık ayrımı, bozuk snapshot/hata/yeniden deneme, unpublish, alan adı kapatma ve provisioning öncesi onboarding işletme sayfası doğrulandı.
- [x] `npm run test:database`, `npm run test:database:menu` ve `npm run test:storage`: gerçek OrioleDB/Storage regresyonları geçti. Geçici hesap/dosyalar temizlendi; fixture hesap sayısı 0 olarak ayrıca kontrol edildi.
- [x] Mevcut RLS/Storage izinleri yeterli olduğundan yeni migration gerekmedi. Legacy R2 yalnızca yayınlanmış logo/kapak okumasıyla korundu; veri taşıma/silme yapılmadı.

**Sınırlar ve kalan işler:** Yayınlama/önizleme UI ve transaction ile varsayılan menü seçimi Faz 4, QR Faz 5 kapsamındadır. E2E yayınları gerçek geçici test kayıtlarıdır; uygulamada sahte yayın/veri yoktur. Çok büyük toplam snapshot payload'ları için yük/SLA ölçümü, fiziksel telefon ve Safari/Firefox, local Docker ve bütün legacy R2 dosyaları test edilmedi. Streaming başlamış kapalı sayfa HTTP 200 içinde 404 ekranı verebilir; veri kapanması ayrıca test edilir, medya gerçek 404/503 döndürür. Önceki dev dependency audit ve leaked password protection notları sürer.

## Faz 4 — Önizleme ve yayınlama

**Öncelik:** P0 · **Bağımlılık:** Faz 1–3

**Durum:** Tamamlandı — 14 Ekim 2026.

- [x] Taslak değişikliklerin yayındaki menüyü etkilemesini engelle.
- [x] Yetkili restoran kullanıcısı için müşteri görünümü önizlemesini ekle.
- [x] Yayınla, yayından kaldır ve güncellemeleri yayınla işlemlerini ekle.
- [x] Varsayılan menü seçimini ekle.
- [x] Yayın durumunu ve son yayın zamanını göster.
- [x] Yayın sırasında eksik veya geçersiz içerik kontrolünü ekle.
- [x] Yayınlanan içeriğin tutarlı güncellenmesini ve önbellek yenilenmesini sağla.

**Tamamlanma ölçütü:** Taslak düzenlemeler müşteriye görünmez. Yayınlama sonrası müşteri güncel içeriğe ulaşır; yayından kaldırılan menü gösterilmez.

### Faz 4 doğrulama kaydı

Uygulama: [`5172f27`](https://github.com/berkayhuz/huzstudio-dine/commit/5172f27).
Mimari, erişim, transaction ve performans sözleşmeleri: [Menü yayınlama](docs/menu-publication.md).

- [x] Menü düzenleyicide yayın durumu, son yayın tarihi/sürümü, yayınlanmamış değişiklikler, varsayılan seçimi ve onaylı yayından kaldırma eklendi. Menü listesi durumları toplu sorguyla alır.
- [x] Yetkili `/preview/menu/<id>` sayfası müşteri bileşenlerini paylaşır; taslak görselleri oturum ve tenant kontrolüyle ayrı private route'tan gelir. Anon/yabancı erişim, noindex ve no-store doğrulandı.
- [x] Gerçek snapshot ve pointer aynı DB transaction'ında yazılır. İstemci snapshot/restaurant ID göndermez; bütün taslak ağacının kontrol değeri ve publication revision eski/eşzamanlı istekleri `PT409` ile reddeder.
- [x] Public wrapper SECURITY INVOKER, yazan private helper ise dar ve açık auth/ownership kontrollü SECURITY DEFINER kullanır. API üzerinden version/publication doğrudan yazma izinleri kapalı kaldı; güncel Auth kaydı doğrulandı.
- [x] Etkinlik, aktif alan adı, görünür ürün, seçenek/minimum kullanılabilir seçim, tenant/Storage görseli, UTF-16/Unicode boşluğu ve RFC UUID kontrolleri UI ve DB sınırlarında doğrulandı. Validation başarısızlığı sürüm/pointer bırakmaz.
- [x] Varsayılanı değiştirme ve yayından kaldırırken kalan yayına geçme atomiktir. Public sıralama varsayılanı önce açar; yayın geçmişi korunur. Taslak pasifleştirme yayındaki snapshot'ı otomatik kapatmaz.
- [x] Private/public cache sınırı ve menü/site revalidation doğrulandı. Açık müşteri sekmesi yeni içeriği yeniden istekte/yenilemede alır.
- [x] Dört additive migration bağlı OrioleDB'ye rollback preflight sonrası uygulandı. Optimizasyonlarda eski/yeni snapshot ve kontrol değeri eşitliği test edildi; önceki kayıt/görseller silinmedi. Public DB tipleri güncellendi.
- [x] `npm test`: 62 unit testi geçti.
- [x] `npm run typecheck`, `npm run lint`, değişen dosyalarda Prettier ve production build: geçti.
- [x] `npm run test:database`, `npm run test:database:menu`, `npm run test:database:publication`: gerçek RLS/CRUD/yayın ve negatif testler geçti. Auth doğrulama/onboarding değişimi, stale draft/publication, yabancı tenant, doğrudan yazma, geçersiz görsel/seçenek/Unicode/UUID ve anon erişim kapsandı; fixture'lar rollback edildi.
- [x] `npm run test:menu`: 7 gerçek Chrome E2E testi birlikte geçti. Son değişikliklerden sonra 2 yayın/önizleme senaryosu ayrıca yeniden geçti. Gerçek UI ürün değişikliği, yeniden yayın, seçenek fiyatı, default/unpublish, private/public medya ve iki eşzamanlı RPC doğrulandı.
- [x] `npm run test:storage`: önceki owner upload/private Storage/CSRF/tenant regresyonu geçti. Fixture hesap ve orphan product object sayısı 0 olarak kontrol edildi.
- [x] `npm run test:database:publication-scale`: 50 kategori / 1.000 ürün / 1.000 grup / 3.000 tercih kesilmeden snapshot'a ve yayına aktarıldı. Son DB içi ölçüm snapshot 675,69 ms, yayın 1.260,40 ms; trafik/SLA ölçümü değildir.
- [x] 390×844 ve 1440×1000 ekran görüntüleri/taşma kontrolü yapıldı; boş menü footer'ının eylemleri örtmesi giderildi. Silme/işletme ayarları footer akışları korundu.
- [x] Supabase advisor kontrolünde yeni schema WARN/ERROR yok; önceki leaked password protection uyarısı sürüyor.

**Sınırlar ve kalan işler:** Fiziksel telefon, Safari/Firefox, local Docker ile sıfırdan Supabase ve gerçek müşteri trafik/SLA testi yapılmadı. Çok büyük toplam public snapshot payload sınırı ve önceki dev dependency/operasyon notları sürer. Realtime otomatik müşteri sekmesi yenilemesi eklenmedi. İleri Storage temizliği draft/yayın/geçmiş referanslarını korumalıdır (Faz 7). Sıradaki Faz 5 QR üretimi, kalıcı bağlantı ve ilk sürüm uçtan uca doğrulamasıdır; Faz 9'a başlanmadı.

## Faz 5 — QR kod ve ilk sürüm doğrulaması

**Öncelik:** P0 · **Bağımlılık:** Faz 4

**Durum:** QR geliştirmesi uygulandı — 14 Ekim 2026. Gerçek kurulum ve canlı QR müşteri akışı doğrulandı; fiziksel tarama kabulü bekliyor.

### QR kod

- [x] QR yönetim sayfasını oluştur.
- [x] Yayındaki menü bağlantısından QR kod üret.
- [x] QR kodu görüntüleme, hedefi önizleme ve bağlantı kopyalamayı ekle.
- [x] PNG, SVG ve baskıya uygun PDF indirmeyi ekle.
- [x] Boyut, renk, boşluk ve logo seçeneklerini ekle.
- [x] Yazdırılabilir masa kartı tasarımlarını ekle.
- [x] Menü güncellemelerinde basılı QR kodun çalışmasını koru.
- [x] Alan adı değişikliğinde kalıcı bağlantı/yönlendirme stratejisini uygula.

### İlk sürüm kontrol listesi

- [x] Restoran kurulumu → Menü → Yayın → QR → Müşteri akışını uçtan uca doğrula.
- [x] Farklı restoran hesaplarıyla veri izolasyonunu doğrula.
- [x] Taslak, gizli ve yayından kaldırılmış içerik erişimini doğrula.
- [ ] QR kodları ekrandan ve basılı örnekten farklı telefonlarla tara.
- [x] Menü değişikliklerinin aynı QR kodda görünmesini doğrula.
- [x] Mobil görünüm, erişilebilirlik ve yükleme performansını kontrol et.
- [x] Görsel yükleme ve yayınlama hatalarında kurtarma davranışını doğrula.

**Tamamlanma ölçütü:** Restoran QR kodunu indirip masasına koyabilir. Müşteri kodu tarayarak doğru restoranın yayındaki menüsüne ulaşır.

### Faz 5 doğrulama kaydı

Uygulama: [`5f0a9b8`](https://github.com/berkayhuz/huzstudio-dine/commit/5f0a9b8).
Mimari, export, domain geçişi ve test sınırları: [QR menü](docs/qr-menu.md).

- [x] `/dashboard/apps/qr`: gerçek yayın kontrolü, boş/yükleniyor/hata/başarı durumları, hedefi açma, clipboard, PNG/SVG/PDF indirme ve mevcut UI ile responsive tasarım.
- [x] Boyut/renk/quiet zone/logo ve iki masa kartı. SVG/PNG tam hücreyle çizilir; H correction ve küçük kare logonun reserved desenlerle çakışmaması korunur. PDF QR vektördür; 100×100 / 100×150 mm fiziksel sayfa ve 70 mm QR alanı vardır.
- [x] Kalıcı `/q/<restaurant_uuid>` yalnızca uygulama host'unda GET/HEAD ile açıktır. Domain, published business ve anonim RLS üzerinden güncel yayın kontrolü sonrası no-store 307 verir; kapalı domain/yayın 404, sistem hatası 503.
- [x] Menü yeniden yayınlama ve subdomain/custom domain değişiminde aynı QR hedefi korundu. Arbitrary redirect parametreleri etkisiz; export tenant ID, URL veya Storage key kabul etmez. Auth/owner/private Storage/cache sınırları önceki fazlarla birlikte doğrulandı.
- [x] Mevcut immutable restoran UUID ve RLS yeterli olduğu için yeni tablo/migration/public grant gerekmedi. DB ve eski R2 görselleri taşınmadı/silinmedi. Platform origin'inin DNS/TLS ile korunması ve geçiş smoke testleri belgelendi.
- [x] `npm test`: 68 unit testi geçti; 54 QR seçenek/logo kombinasyonu, uzun origin, logo görünürlüğü, güvenli girdiler ve PDF ölçüleri kapsandı.
- [x] `npm run typecheck`, `npm run lint`, değişen dosyalarda Prettier, `git diff --check` ve production build geçti.
- [x] `npm run test:menu`: 8 Chrome E2E geçti; son UI değişiminden sonra QR senaryosu ayrıca tekrar geçti. İndirme/decode/clipboard/klavye/mobil/gerçek logo/503 kurtarma/domain değişimi/draft/publish/unpublish/tenant negatif testleri kapsandı.
- [x] `npm run test:database`, `npm run test:database:menu`, `npm run test:database:publication` ve `npm run test:storage` geçti. Auth, RLS, tenant, atomik yayın, geçersiz görsel sonrası geçerli yükleme ve private Storage regresyonları korundu.
- [x] Üç PDF Poppler ile rasterize edilip bağımsız QR okuyucuyla çözüldü; kartlar görsel olarak kontrol edildi. 390×844 ve 1440×1000 ekranlar, taşma ve klavye Select kullanımı doğrulandı. Bir SVG HTTP export'u yerel production sunucusu + gerçek Supabase üzerinde 627 ms ölçüldü; yük/SLA ölçümü değildir.
- [x] `npm audit --omit=dev`: açık yok. Test hesabı, orphan product ve orphan logo/cover object sayıları son kontrolde 0.

### Faz 5 tamamlayıcı kurulum doğrulaması

Uygulama/düzeltme: [`3cb84a5`](https://github.com/berkayhuz/huzstudio-dine/commit/3cb84a5).

- [x] `npm run test:release` eklendi: yeni doğrulanmış Auth hesabı adım 0'dan beş onboarding ekranına, gerçek logo/kapak kırpma ve yüklemelerine, canlı wildcard/DNS/TLS aktivasyonuna, panelde menü/kategori/ürün oluşturma ve yayınlamaya ilerler. İşletme/domain/progress/menü/publication fixture'ları doğrudan yazılmaz; üretim action'ları kullanılır.
- [x] Gerçek PNG indirildi ve bağımsız okuyucuyla çözüldü; bu QR URL oturumsuz mobil Chrome ile production origin üzerinden canlı tenant sayfasına açıldı. Restoran/ürün/fiyat/logo/kapak ve unpublish sonrası aynı bağlantının 404 dönmesi doğrulandı. Canlı akış iki kez geçti; son QR→müşteri render ölçümü 3.740 ms, trafik/SLA taahhüdü değildir.
- [x] İlk onboarding adım 4 render'ında yeni registry kaydının ikinci GET'te memoized boş sonuç dönmesi ve alan adı formunun kaybolması düzeltildi. Taze 15 saniyelik abort signal ile Next render memoization devre dışı; boş oluşturma-sonrası sonuç artık non-null assertion ile gizlenmez.
- [x] Test session kurulumu ortak helper'a ayrıldı; eski tamamlanmış hesap fixture'ları korundu. Release testi yalnızca kendi geçici hesabını kimlik doğrulamasıyla temizler; browser kapanış hatasında da cleanup çalışır. İlk başarısız zaman aşımı testinden kalan geçici hesap ve kendi görselleri ayrıca temizlendi.
- [x] 68 unit, önceki 8 Chrome E2E ve ayrı gerçek DNS/TLS release E2E geçti. Typecheck/lint/build/Prettier, temel/menü/yayın DB ve Storage/Auth HTTP regresyonları başarılı. Runtime audit açık bildirmedi; son test hesabı/orphan product/orphan logo-cover sayıları 0.
- [x] Yeni migration, RLS/Storage grant, dependency veya DNS kaydı değişikliği gerekmedi. Mevcut veriler ve `public/brand/` kullanıcı çalışması korundu.

**Açık kabul kontrolleri:** Farklı fiziksel telefonlarda ekrandan/basılı örnekten kamera taraması yapılmadı; tek ilgili checklist maddesi açık bırakıldı. Gerçek onboarding, mevcut wildcard doğrulaması ve production QR origin→müşteri açılışı artık doğrulandı. Test Auth hesabı Admin API ile doğrulanmış oluşturulur; signup/CAPTCHA/e-posta gönderimi bu akışın kapsamı değildir. Yeni deployment CLI işlemi yapılmadı; mevcut canlı uygulama kullanıldı. Safari/Firefox, local Docker, müşteri yük/SLA ve platform domain taşıma operasyonu halen doğrulanmadı. Önceki leaked password protection ve ESLint dev audit notları sürer. Basılı origin'in DNS/TLS hizmeti kapanırsa yazılım mevcut fiziksel kodu onaramaz. Fiziksel tarama kabulü olmadan Faz 5 tamamen tamamlandı sayılmaz; bu kabul açık tutulurken sıradaki geliştirme isteğiyle Faz 6 uygulandı. Faz 9 kapsam dışı kaldı.

## Faz 6 — Restoran ayarları ve yönetim paneli

**Öncelik:** P1 · **Bağımlılık:** Faz 5

**Durum:** Tanımlanan kapsam uygulandı ve doğrulandı — 14 Ekim 2026. Faz 5 fiziksel tarama kabulü ayrı olarak açık tutulur.

- [x] Mağaza ve uygulamalar genel bakış ekranlarını tamamla.
- [x] Menü, kategori ve ürün sayılarını göster.
- [x] Yayın durumu, menü bağlantısı ve QR indirme hızlı işlemlerini ekle.
- [x] Ana ekran kartlarını ilgili menü işlemlerine yönlendir.
- [x] Restoran bilgileri sayfasına sosyal bağlantı düzenlemeyi ekle.
- [x] Telefon, e-posta ve harita konumu alanlarını ekle.
- [x] Müşteri ekranına arama, iletişim ve yol tarifi düğmelerini ekle.
- [x] Gün bazında çalışma saatleri ve özel kapanış günlerini ekle.
- [x] Onboarding sonrasında alan adı değiştirme ve durum takibini ekle.
- [x] Hesap ve profil ayarlarını tamamla.
- [x] Entegrasyonlar ve ayarlar ekranlarını tanımlanan kapsamla tamamla.

**Tamamlanma ölçütü:** Restoran günlük menü ve işletme işlemlerini panelden yapabilir; görünen gezinme bağlantıları işlevsel ekranlara ulaşır.

### Faz 6 doğrulama kaydı

Backend: [`d5c06b9`](https://github.com/berkayhuz/huzstudio-dine/commit/d5c06b9).
Panel ve ayarlar: [`4f3360f`](https://github.com/berkayhuz/huzstudio-dine/commit/4f3360f).
Mimari ve kapsam: [Restoran paneli](docs/restaurant-dashboard.md).

- [x] Ana sayfa/mağaza/uygulamalar gerçek RLS filtreli HEAD/count özetleri ve son yayınla çalışır. Menü/kategori/ürün/yayın sayıları, gerçek menü ve QR indirme bağlantıları, empty/loading/error/retry ve işlevsel sidebar/ana ekran kartları eklendi; snapshot/tree indiren N+1 sorgusu yok.
- [x] Mevcut onboarding tasarımı ve kare logo/kapak alanı korundu. Sosyal, telefon, iletişim e-postası ve Google Maps konum alanları restoran formunda kaydedilir; müşteri arama/e-posta/yol tarifi düğmeleri ve sosyal bağlantıları gösterir.
- [x] Yedi benzersiz gün, kapalı/24 saat/overnight ve en fazla 50 gerçek/benzersiz kapanış tarihi desteklenir. Eski çalışma aralığı günlük tablo kullanılmadığında gösterilir. Kapalı/24 saat günlerde boş inactive saatler geçerli, açık günlerde boş saatler geçersizdir. Menü erişimi zamanlanmaz (Faz 7).
- [x] Onboarding sonrası alt alan adı değişimi gerçek wildcard/HTTPS doğrulaması, onay ve CAS/unique kontrolleriyle çalışır. Özel alan adı hazırlama, yeni ownership tokenı, manuel/Cloudflare DNS, doğrulama ve onaylı binding kaldırma eklendi. Kalıcı QR korunur; başka tenant kayıtları hedef alınmaz.
- [x] Temel hesap kapsamı ad/soyad kaydı, doğrulanmış hesap e-postasını görüntüleme ve mevcut şifre değiştirme akışıdır. Entegrasyonların çalışan kapsamı alan adı/DNS, harita ve sosyal bağlantılardır; POS/sipariş/ödeme sahte akış olarak eklenmedi.
- [x] Auth business ve registry business tek service-role-only RPC transaction'ında yazılır. Güncel DB email/onboarding/restaurant kontrolü, row lock, eski form revision ve root payload allowlist uygulanır. Browser/anon execute kapalı; server ID ve görsel sahipliğini session'dan türetir. Inactive domain verisi de güncellenir, public active gate korunur.
- [x] İki additive migration rollback preflight sonrası bağlı OrioleDB'ye uygulandı; DB tipleri üretildi. Metadata/registry senkronluğu, stale write, identity payload, unverified hesap, yayın UPDATE hatasında tam rollback ve 64 KiB UTF-8 bound test edildi. Veri/görsel taşıma veya silme yapılmadı.
- [x] `npm test`: 73 unit testi geçti. Typecheck, ESLint, Prettier, git diff check ve son production build geçti.
- [x] `npm run test:menu`: önceki akışlar ve yeni panel/ayarlar dahil 9 Chrome E2E birlikte geçti; son işlevsel değişikliklerden sonra yeni senaryo tekrar geçti. Tenant sayaç/işlem izolasyonu, service RPC reddi, eski restoran formu, müşteri iletişim/saatler, profil, gezinme, gerçek subdomain değişimi ve QR koruması doğrulandı.
- [x] `npm run test:release`: gerçek onboarding→yayın→QR→canlı DNS/TLS müşteri regresyonu geçti. 390×844 mobil taşma ve görsel kontrolü yapıldı.
- [x] Temel/menü/yayın/settings DB ve Storage/Auth HTTP testleri geçti. Runtime audit açık yok; Supabase advisor yeni schema WARN/ERROR bildirmedi. Son test hesabı/orphan product/orphan logo-cover sayıları 0. Kullanıcıya ait `public/brand/` değişiklikleri korunup commit dışında bırakıldı.

**Sınırlar:** Yeni özel alan adı için sahip olunan production domain/Cloudflare tokenıyla gerçek DNS yazımı yapılmadı; mevcut wildcard akışı, provider unit sözleşmeleri ve negatif management akışları doğrulandı. Hesap giriş e-postası değiştirme, ticari entegrasyonlar, çoklu aralık/timezone, fiziksel cihaz, Safari/Firefox, local Docker ve yük/SLA kapsamda doğrulanmış sayılmaz. Önceki leaked password protection/dev audit notları ve Faz 5 fiziksel tarama kabulü sürer. Sıradaki geliştirme Faz 7'dir; Faz 9'a başlanmadı.

### Panel, yayın ve hesap iyileştirmeleri — 14 Ekim 2026

Kapsam ve dosyalar: [Doğrulama raporu](docs/dashboard-refinements.md). Uygulama commit’i: [2ef0424](https://github.com/berkayhuz/huzstudio-dine/commit/2ef0424).

- [x] Kategori sıra numarası, sıfır dahil ürün sayısı, içerik genişliğinde statü ve sürükleme önizlemesi uygulandı; geçici sıra bırakma anında güvenli transaction ile kaydedilir.
- [x] Ürün kategorisi sayfalı dropdown ve seçili kategori onay işaretini kullanır. Fiyat rakamlarla ve Türkçe binlik ayırıcı/para birimiyle gösterilir; sunucu integer kuruş sözleşmesi korunur.
- [x] Açıklama/içerik/alerjen sayaçları ve yüksekliği sınırlı textarea, seçenek alanlarının hizaları, restoran formu altında kaydet ve border içermeyen hesap arayüzü doğrulandı.
- [x] Yayından sonra deneme alanı kalkar; masaüstü/mobil yeşil Yayında işareti korunur. Yayın dialogu sadeleştirildi; kurulum eksikleri güncel veriden gösterilir.
- [x] Tek açık yayın partial unique index ile DB düzeyinde korunur. Menü etkinleştirme onaylıdır; önceki menü pasifleşir. Eski sürüm açılırken taslaklar ve sürümler korunur. Tenant ve eşzamanlı aktivasyon testleri geçti.
- [x] Eski şifre doğrulaması uygulama sunucusunda CAPTCHA korumalı Supabase girişiyle uygulanır. Yanlış şifre/CAPTCHA/kimlik/ağ/oturum kapatma sözleşmeleri gerçek SDK ile izole HTTP testlerinde doğrulandı.
- [x] E-posta değişiminde mevcut ve yeni adresin iki onayı gerekir. Gerçek gönderilmiş bağlantılar, e-posta ve şifre değişikliği bildirimleri Resend test alıcılarında doğrulandı.
- [x] Typecheck, ESLint, build, 85 unit testi, 16 Chrome E2E, menü/settings/yayın DB testleri ve 3 WebKit E2E geçti. Son hizalama ve sürükleme kontrolleri Chrome/WebKit üzerinde ayrıca tekrarlandı.
- [ ] Gerçek Cloudflare CAPTCHA ile başarılı şifre değişimi uçtan uca manuel kabul bekliyor; otomasyon için CAPTCHA kapatılmadı. GoTrue v2.197.0 native `current_password` kontrolünü ayar açıkken bile uygulamıyor; doğrudan Auth API garantisi için sağlayıcı sürüm güncellemesi gerekir. Uygulama bu parametreye güvenmez.

Migration: `20261014151933_exclusive_menu_activation` hedef projeye uygulandı; şema geçmişi ve tek görünür menü şartı yeniden kontrol edildi. Yeni şema security advisor hatası yok; önceki sızdırılmış şifre koruması uyarısı sürer. Faz 7 ve Faz 9 kapsamında yeni iş başlatılmadı.

## Faz 7 — Dil, görünüm ve operasyon

**Öncelik:** P1 · **Bağımlılık:** Faz 6

**Durum:** Tamamlandı — 14 Ekim 2026.

- [x] Varsayılan dil, müşteri dil seçimi ve çok dilli menü içeriklerini ekle.
- [x] Eksik çeviriler için varsayılan dile dönüş davranışını tanımla.
- [x] Marka rengi, tema ve menü görünümü seçeneklerini ekle.
- [x] Menülerin gün ve saat aralığına göre gösterilmesini ekle.
- [x] Zamanlanmış fiyatlar ve kampanyaları ekle.
- [x] Excel/CSV ile menü içe ve dışa aktarmayı ekle.
- [x] İçe aktarmada önizleme, doğrulama ve hata raporunu ekle.
- [x] Kullanılmayan görsellerin temizliğini ekle.
- [x] Yanlışlıkla silinen içerik için kurtarma sürecini ekle.
- [x] Yedekleme ve geri yükleme sürecini tanımla ve doğrula.
- [x] Hata kayıtları, işlem limitleri ve izleme mekanizmalarını tamamla.

**Tamamlanma ölçütü:** Restoran dil ve marka görünümünü yönetebilir; zamanlanmış içerik doğru saat dilimiyle çalışır. İçe aktarma ve kurtarma süreçleri veri kaybına karşı doğrulanmıştır.

**Doğrulama:** 96 unit testi; 20 benzersiz Chrome ve 6 WebKit E2E senaryosu, son birleşik UI üzerinde ilgili regresyonlar ve düzeltilen CSV/XLSX/JSON senaryosu tekrarlandı. Typecheck, ESLint ve production build geçti. DB tenant izolasyonu, anonim erişim, transaction rollback, draft/publish, rate limit ve gerçek Storage/Auth testleri geçti. 2.000 ürün import testi 2.353 ms; 1.000 ürün publish testi 918 ms. 11 additive migration uygulandı.

**Commit:** [1fb99d0](https://github.com/berkayhuz/huzstudio-dine/commit/1fb99d0).

**Mimari ve sınırlar:** Ayarlar immutable yayın snapshot’ına alınır; kapalı saat erişimi DB RLS ile korunur. Kurtarma yeni taslak üretir; kullanılan görseller kilit/claim ile korunur, R2 taşınmaz/silinmez. ZIP için yalnız `fflate` eklendi. Ayrıntılı kullanım, limitler, güvenlik ve test kaydı: [Operasyon belgesi](docs/menu-operations.md). Genel Prettier kontrolünde önceki iki kapsam dışı dosyanın biçim sorunu sürer; değişen dosyalar kontrol edildi. Fiziksel QR, gerçek CAPTCHA şifre akışı, production yük/SLA ve proje çapında felaket kurtarma kabulü açık kalır. Faz 9’a başlanmadı.

### Hazır menü şablonları — 15 Ekim 2026

Yeni faz başlatılmadan, mevcut görünüm ayarlarına **Klasik / Bahçe** şablon seçimi eklendi. Bahçe, Yalıbahçe menüsündeki kapak ve sıralı kategori tasarımını restoranın kendi verileriyle sunar. Eski yayınlar Klasik kalır; seçim yalnız açık yayınlama işleminden sonra müşteriye yansır. Kullanım, migration ve test kaydı: [Menü şablonları](docs/menu-templates.md).

## Faz 8 — Analiz ve işletme ölçeklendirme

**Öncelik:** P2 · **Bağımlılık:** İlgili P1 özellikleri

- [ ] QR tarama ve menü ziyaret ölçümünü ekle; iki metriği ayrı tanımla.
- [ ] Ürün görüntüleme, popüler ürün, dil ve saat bazında raporları ekle.
- [ ] Ölçüm verileri için gizlilik, saklama ve silme kurallarını belirle.
- [ ] Çoklu şube ve şubeye özel fiyatları ekle.
- [ ] Ekip davetleri, roller ve izinleri ekle.
- [ ] Yönetim işlemleri için değişiklik geçmişini ekle.
- [ ] Masa bazlı QR kodları ekle.
- [ ] Garson çağırma ve müşteri geri bildirimini değerlendir ve geliştir.
- [ ] İhtiyaca göre POS ve diğer işletme entegrasyonlarını ekle.
- [ ] Ticari hizmet kapsamı seçilirse plan, abonelik, ödeme ve kullanım limitlerini ekle.

**Tamamlanma ölçütü:** Seçilen özellikler şube ve rol sınırlarına uygun çalışır. Raporların metrikleri açıktır; entegrasyon hataları temel menü erişimini kesmez.

## Faz 9 — İsteğe bağlı sipariş ve ödeme

**Öncelik:** Ürün kararı gerekli · **Bağımlılık:** İlk QR menü sürümü

Bu faz ilk sürümün tamamlanmasını engellemez. Sipariş alınacağına karar verilirse ayrı bir geliştirme kapsamı olarak ele alınır.

- [ ] Masa servisi, paket servis ve gel-al kapsamını belirle.
- [ ] Sepet, ürün seçenekleri ve sipariş notlarını ekle.
- [ ] Sipariş oluşturma, durum takibi ve iptali ekle.
- [ ] Mutfak/personel ekranı ve bildirimleri ekle.
- [ ] Stok, servis saatleri ve sipariş kabul kurallarını ekle.
- [ ] Online ödeme kapsamı seçilirse ödeme ve iade akışlarını ekle.
- [ ] Tekrarlı sipariş ve ödeme işlemlerini önleyen kontrolleri ekle.

**Tamamlanma ölçütü:** Seçilen sipariş modeli baştan sona doğrulanır. Müşteri ve personel sipariş durumunu takip edebilir; başarısız veya tekrarlanan işlemler tutarsız kayıt oluşturmaz.

## Uygulama ilkeleri

- Frontend Next.js ile geliştirilecek.
- Backend, veritabanı, kimlik doğrulama ve depolama Supabase üzerinden yönetilecek.
- Veritabanı için proje kuralındaki PostgreSQL with OrioleDB kullanılacak.
- UI için projenin `components/ui` bileşenleri kullanılacak.
- Yeni görseller private Supabase Storage kullanır. Mevcut R2 görselleri yalnızca okuma/doğrulama uyumluluğuyla korunur; kontrolsüz taşıma veya silme yapılmaz.
- Her fazda ilgili doğrulamalar ve anlamlı testler yapılacak.
- Tamamlanan geliştirmeler Git ile commit edilip uzak depoya gönderilecek.

## İlerleme takibi

Bir madde yalnızca uygulanıp doğrulandıktan sonra işaretlenir. Her faz tamamlandığında doğrulama sonucu ve ilgili commit/PR bağlantısı bu belgeye eklenir.

| Faz                            | Durum                                                | Doğrulama / Commit                                                                                                                                       |
| ------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 — Veri modeli                | Tamamlandı                                           | 51 unit testi, DB/HTTP entegrasyonu, typecheck/lint/build; [55f7194](https://github.com/berkayhuz/huzstudio-dine/commit/55f7194)                         |
| 2 — Menü yönetimi              | Tamamlandı                                           | 55 unit testi, 3 Chrome E2E, DB/Storage regresyonu, typecheck/lint/build; [ca219d4](https://github.com/berkayhuz/huzstudio-dine/commit/ca219d4)          |
| 3 — Müşteri menüsü             | Tamamlandı                                           | 58 unit testi, 5 Chrome E2E, DB/Storage regresyonu, typecheck/lint/build; [3b0cf2d](https://github.com/berkayhuz/huzstudio-dine/commit/3b0cf2d)          |
| 4 — Yayınlama                  | Tamamlandı                                           | 62 unit testi, 7 Chrome E2E, DB/Storage ve 1.000 ürün testi, typecheck/lint/build; [5172f27](https://github.com/berkayhuz/huzstudio-dine/commit/5172f27) |
| 5 — QR ve ilk sürüm            | QR/canlı kurulum doğrulandı; fiziksel kabul bekliyor | 68 unit, 8 Chrome + canlı release E2E, DB/Storage/PDF, typecheck/lint/build; [3cb84a5](https://github.com/berkayhuz/huzstudio-dine/commit/3cb84a5)       |
| 6 — Panel ve restoran ayarları | Tamamlandı                                           | 73 unit, 9 Chrome + canlı release E2E, DB/Storage, typecheck/lint/build; [4f3360f](https://github.com/berkayhuz/huzstudio-dine/commit/4f3360f)           |
| 7 — Dil, görünüm ve operasyon  | Tamamlandı                                           | 96 unit, 20 Chrome/6 WebKit, DB/Storage, typecheck/lint/build; [1fb99d0](https://github.com/berkayhuz/huzstudio-dine/commit/1fb99d0)                     |
| 8 — Analiz ve ölçeklendirme    | Planlandı                                            | —                                                                                                                                                        |
| 9 — Sipariş ve ödeme           | Kapsam kararı bekliyor                               | —                                                                                                                                                        |
