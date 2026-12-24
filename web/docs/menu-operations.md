# Faz 7 — Dil, görünüm ve operasyon

## Kullanım

Menü detayındaki **Dil ve görünüm** bağlantısı dil, şablon, marka rengi, açık/koyu tema ve kart/liste görünümünü açar. Buradaki **Zamanlama ve kampanyalar** bağlantısı ayrı `/dashboard/menu/{menuId}/experience/schedule` sayfasında saat aralıkları ve kampanyaları yönetir. Her sayfa kaydederken diğer bölümlerin değerlerini korur. **Settings → Menü işlemleri** ilgili içe aktarma, dışa aktarma/yedekleme, kurtarma ve görsel/izleme sayfalarını açar. İçerik çevirileri ayrı bir alt sayfada düzenlenir. Menü ve yedek listeleri sunucuda sayfalanır; çeviri ve kampanya ürün seçenekleri ekranda 20 kayıtla sayfalanır.

## Yayın sözleşmesi

- `menus.experience` özel taslak ayarıdır. Yazma yalnızca doğrulanmış/onboarding'i tamamlanmış sahibin revision kontrollü RPC'sinden yapılır. Doğrudan INSERT/UPDATE alan yetkisi yoktur.
- Ayarlar yayın snapshot'ına kopyalanır; mevcut yayın taslak değişiklikten etkilenmez. Eski `schema_version: 1` snapshot'ları ayar alanı olmadan okunabilir. Zorunlu veri taşıması yapılmaz.
- Diller Türkçe, İngilizce, Almanca ve Arapçadır. İlk seçim işletmenin varsayılan dilidir; Arapça içerik RTL gösterilir. Alan bazında seçilen dil → varsayılan dil → kaynak metin dönüşü uygulanır. Boş çeviri kaynak metni silmez.
- Menü/kategori/ürün/grup/seçenek adları; açıklama, içerik ve alerjenler çevrilebilir. Gizli veya silinmiş kayıtların çevirileri/kampanyaları public snapshot'a alınmaz. Kapatılan dilin taslak çevirileri korunur, public snapshot'a dahil edilmez.
- Ayarlar toplam 512 KiB UTF-8, dil başına 2.000 çeviri kaydıyla sınırlıdır. Marka rengi yalnızca altı haneli hex olabilir; seçili düğme yazısında siyah/beyaz kontrastı hesaplanır. Serbest CSS/HTML alınmaz.

## Saatler ve fiyatlar

Haftalık menü aralıkları IANA saat diliminde, başlangıç dahil/bitiş hariç değerlendirilir. Geceyi aşan aralık ertesi güne uzar. Aralık yoksa menü sürekli açıktır. En fazla 28 aralık desteklenir; aynı başlangıç/bitiş reddedilir. Günlük restoran çalışma saatleri bilgi alanıdır; menünün erişim aralığı ayrıca tanımlanır.

Hem anonim Data API RLS politikaları hem müşteri ve medya route'ları **yayınlanmış snapshot'ın** saat aralığını kontrol eder. Sahip özel taslağını kapalı saatte de önizleyebilir. Açık bırakılmış müşteri ekranı dakika sınırında kapanır; kapalıyken açılmış ekranın yeni açık menüyü alması için sayfa yenilenir. Kalıcı QR URL değişmez; menü erişime kapalıyken QR/ürün medyası 404 döner. Yeniden açıldığında aynı QR çalışır. Tarayıcıya daha önce teslim edilmiş verinin geri alınacağı iddia edilmez.

Ürün başına tek, toplam en fazla 100 kampanya; UTC başlangıç/bitiş anı ve integer kuruş fiyatı saklanır. Kampanya başlığı, eski ve güncel temel fiyat gösterilir. Bitişte normal fiyat döner. Porsiyon ve ek malzeme fiyatları bağımsızdır. Browser zamanlayıcısı sonraki dakika veya kampanya sınırına kurulur; her saniye bütün ürün ağacı yeniden hesaplanmaz. Bu kapsam sipariş/fiyat tahsilatı içermez.

## İçe/dışa aktarma

- En fazla 2 MiB dosya, 200 kategori, toplam 2.000 ürün; mevcut ürün/grup/seçenek şemalarının alan sınırları geçerlidir.
- Şablonlar CSV ve gerçek ZIP/OOXML XLSX olarak indirilir. XLSX ilk çalışma sayfasını workbook ilişkisinden seçer; shared/inline string ve sayısal hücreleri okur. Formüller, DTD/entity, dış dosya ilişkisi, tekrarlı hücre ve 8 MiB açılmış ZIP sınırı reddedilir. Makro/legacy `.xls` desteklenmez.
- Zorunlu sütunlar `category,name,price`; desteklenen diğer sütunlar şablonda bulunur. CSV UTF-8/BOM, virgül veya noktalı virgül, alıntılı çok satırlı metni destekler. Fiyat binlik ayraçsız yazılır: `125.50` veya `125,50`. CSV/Excel ürün tablosudur: aynı kategori adı tek gruba alınır; boş kategoriler, kategori açıklaması/görünürlüğü ve menü ayarları tam yedek değildir. Bunlar için JSON veya manuel yedek kullanılır.
- `allergens` ve `tags` alanları `|` ile; `options` JSON diziyle taşınır. CSV formül enjeksiyonu için riskli hücreler apostrofla nötrlenir. XLSX hücreleri formül yerine metin olarak üretilir.
- Özet, ilk 20 ürün ve en fazla 50 satır hatası gösterilir. Hatalı dosyada onay düğmesi oluşmaz. Görsel referansları toplu RPC ile mevcut restoran, metadata ve temizlik kilidi açısından doğrulanır; başka tenant verisi okunmaz.
- Onay, dosyanın SHA-256 özeti ve alanların sınırları belli JSON özetiyle ilişkilidir. Dosya/alan değişirse yeniden önizleme gerekir. Sunucu onayda tekrar parse eder; DB son görsel sahipliği/mevcudiyetini tekrar kontrol eder.
- İçe aktarma ve kurtarma tek DB transaction'ında **yeni, yayınlanmamış taslak** oluşturur. ID'ler yeniden üretilir; çeviri ve kampanya referansları yeni ID'lere eşlenir. Aynı adlı grup/seçeneklerde sıra esas alınır. Bir hata tüm ağacı geri alır; mevcut menü/yayın korunur.

`fflate@0.8.3` yalnızca sınırlandırılmış OOXML ZIP okuma/yazma için eklendi. XML için mevcut `@xmldom/xmldom` kullanılır; UI kütüphanesi eklenmedi.

## Yedek ve kurtarma prosedürü

1. Settings → Menü işlemleri üzerinden menüyü seçip **Menüyü yedekle** veya **JSON indir** kullanın. JSON özel yönetim verisidir; güvenli bir yerde saklayın.
2. Kullanıcı menü, kategori veya ürün sildiğinde BEFORE DELETE trigger'ı, silme transaction'ında menünün tüm ağacını kaydeder. Cascade çocukları ikinci yedek üretmez. Yedek üretilemezse silme de gerçekleşmez.
3. **Geri yükle** ve onay, kaydı yeni taslağa açar; mevcut taslağın üzerine yazılmaz. Geri yükleme zamanı saklanır. JSON dosyası da önizleme/onay akışından içe alınabilir.
4. Ürün, kategori, gizli içerik, seçenek, fiyat ve çevirileri kontrol edin; özel önizlemeden sonra ayrıca yayınlayın. Eski basılı QR restoran kimliğine bağlı kalır.

DB içi kurtarma kaydı en fazla 10 MiB'dir; daha büyük ağaçlarda yedek/silme güvenli şekilde reddedilir. Görsel dosyaları JSON'a gömülmez veya taşınmaz; korunmuş Storage referansları kullanılır. Yedek kayıtları normal kullanıcı tarafından değiştirilemez/silinemez; hesap/restoran silinirse FK cascade uygulanır. Bu özellik tenant içi operasyonel kurtarmadır; Supabase projesinin tamamını, Auth hesaplarını, R2'yi veya dışarıdan silinmiş Storage byte'larını geri getiren altyapı/PITR yedeği değildir. Bu altyapı prosedürü mevcut sağlayıcı planı ve ayrıca alınacak operasyon kararıyla yönetilmelidir; ücretli servis etkinleştirilmedi.

## Güvenli görsel temizliği

Yedi günden eski ve hiçbir taslak ürün, yayın sürümü, kurtarma kaydı, güncel restoran metadata'sı veya domain registry'sinde kullanılmayan Supabase görselleri adaydır. Her onay en fazla 50 dosyayı kapsar. R2'ye silme/taşıma yapılmaz.

Referans taraması tenant'a sınırlı btree/GIN index kullanır. Önce dosya advisory lock'u ve ikinci referans kontrolüyle kalıcı temizlik claim'i alınır; ardından sunucu Storage API'siyle siler. Ürün/marka referansı yazan trigger aynı kilidi alır ve claim'li dosyayı reddeder. Böylece eşzamanlı kaydetme/silme yarışında kullanılan görsel silinmez. Storage API başarısızsa claim korunur; tekrar temizlik güvenlidir. Silinen path yeniden kullanılmaz; yeni UUID ile yükleme yapılır. Storage metadata'sı doğrudan silinmez.

## İzleme ve limitler

RLS, yedek ve işlem tablolarında yalnızca restoran sahibine SELECT verir. Yedek `payload` sütunu doğrudan select grant'inde yoktur; sahibi kontrollü RPC ile okuyabilir. Service role tarayıcıya taşınmaz.

Önizleme, başarılı import, manuel yedek, restore ve cleanup türlerinin her biri tenant başına dakikada 10 işle sınırlıdır; limit DB tenant kilidi altında kontrol edilir. Geçersiz dosyalar da önizleme kotasını tüketir. Geri alınan import transaction'ı limit olayını da geri alır; bu iş kotası genel ağ/DDoS koruması değildir. Dosya/JSON/ZIP sınırları ayrıca uygulanır.

Beklenmeyen menü mutation/export ve Storage silme hataları payload/SQL mesajı/kişisel veri saklamayan `mutation_failed` koduyla yazılır; error kayıtları tenant başına dakikada 100 ile sınırlıdır. İkincil log yazma hatası asıl kullanıcı hatasını gizlemez; sunucuya yalnızca hata türü/kodu yazılır. Panel son 20 olayı gösterir. Doğrulama hataları satır/alan mesajıdır. Olaylar ayrı bir merkezi alarm/SLA hizmeti değildir; ücretli monitoring açılmadı.

## Doğrulama

`npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check`; `test:database`, `test:database:menu`, `test:database:publication`, `test:database:settings`, `test:database:operations`, `test:database:publication-scale`, `test:database:transfer-scale`, `test:storage`, `test:menu` ve `test:menu:webkit` kullanılır.

`supabase/tests/menu_operations.sql` transaction rollback'i, tenant/anon/column yetkilerini, hatalı/null ayarları, stale revision'ı, rate limit'i, log allowlist'ini, kapalı public erişimini, taslak/yayın ayrımını, gizli/durdurulmuş çevirileri, aynı adlı seçeneklerin ID eşlemesini, silme cascade'lerini ve görsel referans/claim korumasını doğrular. Playwright gerçek Supabase ve Storage ile panel, özel export, CSV/XLSX/JSON, yayın, kampanya, RTL ve eşzamanlı referans/temizlik akışlarını çalıştırır. WebKit public host testi yalnız test hesabının geçici hostname'ini yerel sunucuya yönlendirir; production DNS/TLS kabulü sayılmaz.

## Son doğrulama kaydı — 14 Ekim 2026

- 96 unit testi, 20 benzersiz Chrome E2E ve 6 WebKit E2E geçti. Son ortak müşteri tema/JSON önizleme iyileştirmesinden sonra ilgili tarayıcı akışları ayrıca tekrarlandı; son CSV/XLSX/JSON senaryosu Chrome ve WebKit üzerinde yeniden geçti.
- Temel, menü yönetimi, yayın, restoran ayarları ve operasyon SQL entegrasyonları ile gerçek Storage/Auth HTTP testi geçti.
- 2.000 ürün tek transaction ile, authenticated rol ve 8 saniye statement timeout altında 2.353 ms'de içe alındı; tüm fixture'lar rollback edildi. Ayrı 1.000 ürün yayın testinde snapshot 410 ms, publish 918 ms ölçüldü. Bunlar bu test ortamının ölçümleridir; yük/SLA garantisi değildir.
- 11 additive migration uygulandı. İlk doğrulamalarda bulunan alan/trigger SQL hataları ayrı düzeltme migration'larıyla giderildi; uygulanmış migration geçmişi yeniden yazılmadı. Son mevcut şema üzerinden aynı negatif ve regresyon testleri geçti.
- Security advisor yeni WARN/ERROR bildirmedi. Private temizlik claim tablosunda RLS açık, doğrudan grant/policy kapalı olması kasıtlıdır. Önceki leaked-password-protection WARN sürer. Yeni GIN index'lerindeki düşük kullanımlı/unused INFO bildirimleri küçük test verisinde beklenir; tenant FK index'i eklendi.
- Runtime dependency audit açık bildirmedi. Yeni bağımlılık ZIP desteğiyle sınırlı kaldı. Mevcut ESLint geliştirme bağımlılığı audit notları ayrı tutulur.
- Typecheck, ESLint, production build ve değişen dosyaların Prettier kontrolü geçti. Repository genel Prettier kontrolü, başlangıç HEAD'inde de biçimlenmemiş `app/design-system.css` ve `app/dashboard/menu/publication-actions.ts` dosyalarını bildirir; bu fazın dışındaki bu dosyalar değiştirilmedi.

Fiziksel QR tarama ve gerçek CAPTCHA ile başarılı şifre değişimi önceki manuel kabul sınırlarıdır. Firefox, proje çapında PITR/Storage felaket kurtarma, production yük testi ve merkezi alarm hizmeti doğrulanmış sayılmaz. Faz 8 ve ürün kararı gerektiren Faz 9 kapsamında özellik geliştirilmedi.
