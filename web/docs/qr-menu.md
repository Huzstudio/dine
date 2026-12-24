# QR yönetimi ve kalıcı menü bağlantısı

## Akış ve veri sınırları

`/dine/dashboard/apps/qr` doğrulanmış, onboarding'i tamamlanmış restoran sahibine açıktır. Menü ve alan adı etkin değilse yayınlama yönlendirmesi gösterilir. Gerçek PNG/SVG, vektör QR içeren PDF, beyaz/koyu masa kartı, görsel boyutu, koyu renk, en az dört hücrelik quiet zone ve mevcut restoran logosu desteklenir. Tasarım seçenekleri ekran oturumunda tutulur; kaydedilmiş restoran ayarı gibi gösterilmez.

QR hedefi `https://dine.huzstudio.com/q/<qr_id>` şeklindedir (`QR_PUBLIC_ORIGIN` ile origin ayarlanabilir). `restaurants.qr_id`, kriptografik rastgelelikten üretilen 12 küçük harf/rakam içerir; `0/o` ve `1/i/l` kullanılmaz. Benzersiz indeks ve çakışmada yeniden üretim kimliği korur. Mevcut restoranlar migration ile kimlik alır, yeniler insert trigger ile alır; atanmış kimlik güncellenemez. Dahili UUID değişmez ve önceden basılmış `/q/<restaurant_uuid>` bağlantıları aynı resolver üzerinden çalışır; menü sürümü veya hostname QR içine yazılmaz. Yeni tablo, migration, public restoran SELECT izni veya Storage yazma izni gerekmez.

`/q/<restaurant_uuid>` uygulama host'unda yalnızca GET/HEAD için auth'tan bağımsızdır. Proxy diğer private rotaları korur; tenant host'ları QR/private dashboard rotalarını açamaz. Sunucu kısa QR kimliği veya geriye uyumlu strict UUID, restoran eşleşmesi, etkin alan adı, geçerli yayınlanmış işletme bilgisi ve anonim RLS üzerinden en az bir güncel yayın kontrolü yapar. Privileged lookup yalnızca restoranın sahibiyle eşleşen registry kaydını sorgular; owner ID ve registry içeriği public yanıta gönderilmez. Yayın kontrolü bir ID ile sınırlandırılmış sorgudur; QR taraması için tüm snapshot ağacı indirilmez.

Aktif ve doğrulanmış custom domain tercih edilir; aksi halde aktif platform alt alan adı kullanılır. Hostname mevcut strict domain şemalarıyla doğrulanır. İstek query'si/Host header'ı yönlendirme hedefine eklenmez; `next` gibi parametreler etkisizdir. 307 + `private, no-store` her yeni taramada güncel domain/yayın durumunu çözer. Yayın veya domain kapanırsa 404; altyapı sorunu 503 ve Retry-After döner. Hedef müşteri sayfası mevcut anonim snapshot RLS ve medya yetkilerini tekrar uygular.

## İndirme ve taranabilirlik

`/dine/dashboard/apps/qr/export` oturumdan tenant türetir; istemciden restaurant/user ID veya key/URL kabul etmez. Strict seçenek şeması maksimum 1024 px isteği, 4/6/8 hücre boşluğu ve sekiz koyu kod rengi ile altı açık arka plan rengini sınırlar; böylece bellek/kontrast sınırlarını korur. Logo boyutu `logo_size` ile %10–%20 arasında ikişer puanlık adımlarla ayarlanır; varsayılan %14’tür. `background` arka plan rengini belirler. PNG boyutu anti-aliasing oluşturmadan tam hücreye yukarı yuvarlanır. SVG harici kaynak veya aktif içerik içermez. Logo owner/kind kontrollü mevcut private Storage/legacy read yolundan rasterize edilir; istemci arbitrary URL veya SVG yükleyemez. Eksik logo 422, kapalı yayın 409, geçersiz seçenek 400, üretim/Storage/lookup hatası 503 döner.

QR kodlayıcı `qrcode@1.5.4`, PDF kapsayıcı `pdf-lib@1.17.1`; bağımsız decoder yalnızca testlerde `jsqr@1.4.0` kullanır. Mevcut sharp raster işleme için korunur. H hata düzeltme her zaman açıktır. Logo sembolün tam geometrik merkezine yerleştirilir. Beyaz çevre boşluğu ve sınırlı boyut, H hata düzeltme ile birlikte kullanılır. Tüm boyutlar ve açık arka plan/koyu renk kombinasyonları bağımsız decoder ile kontrol edilir; farklı uzunluktaki bağlantılar da kapsanır. Taranabilirlik fiziksel cihaz ve baskı kalitesine bağlı olduğundan indirme ekranı baskıdan önce tarama kontrolünü belirtir.

PDF sayfası QR için 100×100 mm, masa kartları için 100×150 mm; QR alanı 70 mm'dir ve seçilen arka plan rengini kullanır. QR hücreleri vektördür, seçilen PNG piksel boyutundan etkilenmez. Logo raster, Türkçe kart etiketleri sharp/SVG ile yüksek çözünürlükte rasterize edilir (sunucu sans-serif fontları kullanılır); başlık uzunluğu ve font boyutu taşmayı önlemek için sınırlandırılır. %100 gerçek boyut baskı önerilir. PDF kart tasarımı PNG/SVG'nin QR görselini değiştirmez.

Önizleme fetch/Blob kullanır; stale istekler abort edilir ve object URL'ler temizlenir. Loading/başarı/hata, disabled indirme, tekrar deneme ve clipboard başarısızlığında elle kopyalama geri bildirimi vardır. Next image optimizer private QR dosyasını cache'lemez. Tüm export yanıtları no-store/nosniff/CORP same-origin; SVG aktif içerik için ayrıca CSP sandbox taşır.

## Alan adı geçişi

`QR_PUBLIC_ORIGIN` server-only, varsayılan `https://huzstudio.com`. Bir HTTPS **uygulama origin'i** olmalıdır; path/query/hash/credential içeremez. Yerel test için yalnızca localhost/127.0.0.1 HTTP desteklenir. Origin request Host veya restoran hostname'inden türetilmez. Yapılandırılan hostname proxy'de uygulama host'u olarak sınıflandırılır; müşteriye ayrılmış bir tenant host'u bu değişkene verilmemelidir.

Restoran hostname'i registry'de değişince eski QR aynı kalıcı `/q` kimliğini kullanarak yeni hostname'e yönlenir. Restoran hesabını silip yeniden oluşturmak kimliği değiştirir. Platform origin'i değişirse **eski basılı origin'in DNS/TLS ve `/q/*` hizmeti korunmalıdır**: eski host uygulama/proxy host allowlist'inde (`NEXT_PUBLIC_SITE_URL` veya eski production host ayarı) tutulabilir ya da edge'de `/q/<id>` yeni uygulama resolver'ına yönlendirilebilir. Path korunmalı; eski host'ta kalıcı restoran hostname redirect'i cache'lenmemelidir. Son kod emekli edilene kadar eski host hizmetten çıkarılmaz. Kod üzerinde basılı hostname'in kontrolü kaybedilirse yazılım o fiziksel kodu düzeltemez. Yeni origin'de kod basmadan önce iki origin'de GET/HEAD, TLS, yeni domain, unpublish ve güncel snapshot smoke testi yapılmalıdır.

Deployment işlemi bu fazda yapılmadı; otomatik canlı DNS/hosting değişikliği yoktur. Repository push, QR origin'inin production'da güncel uygulamayı servis ettiğini tek başına doğrulamaz. Yayına alma sırasında `https://huzstudio.com/q/<yayındaki-restoran-id>` smoke testi gereklidir.

## Doğrulama ve sınırlar

Unit testler unsafe origin/seçenek/domain girdilerini, bütün 54 boyut/renk/boşluk/logo kombinasyonunu bağımsız decoder ile, uzun origin'i, görünür logo ve PDF fiziksel boyutlarını kapsar. PDF'ler Poppler ile rasterize edilerek yeniden decode ve görsel QA yapılır.

Gerçek Chrome/Supabase E2E: boş/yayınlı QR ekranı, PNG/SVG/PDF indirme ve decode, clipboard, klavye Select, logo private Storage'dan gerçek okuma, mobile/desktop, hata sonrası tekrar deneme, anonim redirect/HEAD, eski basılı linkte taslak/yeni yayın ayrımı, subdomain/custom domain değişimi, tenant ID enjeksiyonu, yabancı oturum, geçersiz girdiler ve unpublish/domain kapatma. Önceki menü/yayın/public/Storage/RLS testleri regresyon olarak korunur. Test hesapları ve logo/product objeleri temizlenir; uygulamada mock veri yoktur. Testlerde hata enjeksiyonu yalnızca kurtarma davranışı içindir.

Standart menü E2E hesapları Supabase Admin API ile oluşturulan doğrulanmış geçici fixture'lardır. Ayrı `test:release` akışı gerçek onboarding ve production DNS/TLS açılışını da doğrular; signup/CAPTCHA/e-posta gönderimi ve fiziksel tarama bu testle tamamlandı sayılmaz. Gerçek cihazlarda ekrandan ve basılı kod taraması, Safari/Firefox, gerçek müşteri yük/SLA, local Docker ve platform origin taşıma operasyonu ayrıca doğrulanmalıdır. Önceki leaked password protection ve ESLint geliştirme bağımlılığı audit notları sürer. Bu sınırlar roadmap'te açık bırakılır; Faz 9 uygulanmaz.

Son doğrulama: 68 unit testi, 8 Chrome E2E (son UI değişiminden sonra QR senaryosu ayrıca yeniden geçti), typecheck/lint/Prettier/build, temel/menü/yayın DB entegrasyonları ve Storage/Auth HTTP regresyonu geçti. PNG/SVG kombinasyonları ve rasterize edilen üç PDF tarandı. Yerel production sunucusu + gerçek Supabase üzerinde bir SVG export isteği 627 ms ölçüldü; trafik/SLA taahhüdü değildir. Runtime npm audit açık bildirmedi. Geçici hesap ve orphan object kontrolü sıfırlandı.

## İlk kurulum ve canlı yayın kabul testi

`npm run test:release`, mevcut production build'i localhost üzerinde çalıştırır; `playwright.release.config.ts` tenant DNS'i localhost'a taşıyan resolver override'larını kullanmaz. Supabase URL/project ref eşleşmesi mevcut fixture guard ile doğrulanır. Vercel project/token, verified `*.huzstudio.com`, production uygulaması, geçerli DNS/TLS ve private Storage gerektirir. Bu nedenle hızlı regresyon paketinden ayrıdır; dış servis eksikse test başarılı/skip olarak gösterilmez.

Yeni doğrulanmış hesap yalnızca Auth Admin API ile fixture olarak oluşturulur; `onboarding_completed=false`, adım 0 ve restoran kaydı yoktur. İşyeri bilgileri, sosyal bağlantı, logo/kapak seçimi/kırpma/yükleme, alt alan adı uygunluğu ve aktivasyonu, kurulum bitirme, menü/kategori/ürün oluşturma ve yayınlama UI üzerinden gerçekleştirilir. Test registry/menü/publication/progress kayıtlarını doğrudan insert/update etmez. Vercel wildcard kontrolü ve HTTPS public-site kontrolü gerçek onboarding action tarafından çalışır; DNS yanıtı, Auth session ve yayın cevabı mock'lanmaz. Seçilen alt alan adı rastgele ve yalnızca geçici test hesabına aittir; mevcut tenant veya DNS kayıtları değiştirilmez.

İndirilen PNG bağımsız decoder ile çözülür; elde edilen gerçek QR URL, oturumsuz mobil Chrome context'inde canlı DNS üzerinden açılır. Platform apex→www ve QR→tenant redirect zinciri, yayınlanan ürün/fiyat, gerçek logo/kapak medya yüklemesi ve yayından kaldırma sonrası QR 404 doğrulanır. Yeni kullanıcıya restoran provisioning'i yalnızca kurulum bitince yapılır. Fiziksel kamera/baskı taramasının yerine bu test işaretlenmez.

Bu akış ilk çalıştırmada gerçek bir hata buldu: `ensureSubdomain` kaydı oluşturduktan sonra aynı server render pass'indeki ikinci registry GET'i memoized boş sonucu kullanabiliyordu; `domain=null` olduğundan alan adı formu görünmüyordu. Next.js'in kurulu `fetch` kılavuzundaki opt-out uygulanarak registry sorgularına her okumada taze, 15 saniyelik abort signal eklendi. Oluşturma sonrası boş kayıt artık non-null assertion ile başarı sayılmaz; açık hata verir. İlk adım 4'e geçişi yeni hesapla tekrar doğrulayan E2E bu regresyonu yakalar. Yeni tablo, migration, RLS veya Storage grant değişikliği gerekmedi.

`tests/release/cleanup.ts`, yalnızca `qr-menu-e2e-<uuid>@example.com` kimliğini doğruladıktan sonra kendi logo/kapak/ürün dosyalarını ve Auth hesabını temizler. Browser kapanışında hata olsa da cleanup çalışır; temizlik hataları test sonucunu başarısız yapar. Trace/session credential çıktısı alınmaz; test ekran görüntüleri gitignore altındadır.

14 Ekim 2026 doğrulamasında gerçek onboarding→yayın→QR→canlı müşteri akışı geçti. Bir canlı QR→müşteri render ölçümü 4.028 ms idi (DNS/TLS ve gerçek uzak servisler dahil); trafik/SLA taahhüdü değildir. İndirilmiş dosyanın fiziksel kamerayla, ekrandan ve baskıdan farklı telefonlarda taranması halen manuel kabul kontrolüdür.

Bu tamamlayıcı çalışmada `test:release` son test/cleanup değişiklikleriyle tekrar geçti; canlı QR→müşteri ölçümü 3.740 ms oldu. 68 unit, önceki 8 Chrome E2E, typecheck/lint/production build/Prettier, temel/menü/yayın DB ve Storage/Auth HTTP testleri geçti. Runtime audit açık bildirmedi; son hesap/orphan product/orphan logo-cover sayıları 0 olarak doğrulandı. Fiziksel kabul kaydı henüz yoktur.

İlk başarısız zaman aşımı denemesinden kalan adım 3 test hesabı ve kendi görselleri ayrıca kimlik/prefix kontrolüyle temizlendi. Browser context kapanışının cleanup'ı atlamaması için release testinin `finally` bloğu iç içe `try/finally` kullanır. Son kontrol test hesabı ve orphan objelerin tamamı için 0 döndü.

## QR tasarım galerisi — 16 Ekim 2026

`/dine/dashboard/apps/qr` artık dört tasarımı kartlar halinde gösterir. Kartlar
`/dine/dashboard/apps/qr/edit/{default|scan|thanks|member}` düzenleyicisine gider.
Aktif yayın gerekliliği, sahiplik kontrolü ve kalıcı QR bağlantısı değişmedi.

- **Klasik QR:** eski SVG/PNG kodu ve plain/minimal/table PDF seçenekleri korunur.
- **Scan Me:** kullanıcının 01 SVG'sindeki gömülü doku, kavisli Inter başlık ve yuvarlak zemin.
- **Thank You:** 02 SVG'nin sarı/mor paleti; kullanıcının sağladığı Kregan DEMO ve Inter.
- **Scan Here:** 03 SVG'nin lavanta yüzeyi, Inter başlık, marka ve alt metin alanları.

Kullanıcı SVG'lerindeki gri kutular gerçek QR ile değiştirilir. Statik kart görselleri
örnek önizlemedir; gerçek restoran bağlantısı düzenleyicide, oturumdan türetilir.
Başlık, açıklama, alt bağlantı/metin, yardım metni ve uygun tasarımdaki marka/QR-altı
metinler düzenlenebilir. Uzun satırlar güvenli alana sığdırılır; açık satır sonları
korunur. QR seçenekleri önceki davranış gibi bu oturum içindir; veritabanına tasarım
kaydı veya yeni üyelik sınırlaması eklenmedi.

Yeni poster renderer'ı Inter TTF ve Kregan OTF glyph'lerini SVG path'e dönüştürür;
çıktılar harici font veya URL yüklemez. Inter TTF resmi rsms/inter kaynağından
alındı; mevcut Inter lisansı kapsamındadır. Kregan DEMO kullanıcı masaüstü
kaynağıdır. Kregan'ın desteklemediği karakter içeren satır Inter'e döner; orijinal
SVG'deki eğri yazılar düzenlenebilir fontmuş gibi kullanılmaz. 24MB kaynak SVG
uygulamaya kopyalanmadı; yalnız gömülü arka plan optimize edilerek alındı.

PNG poster boyutları 1020/2040/4080px'dir. QR hücreleri tam piksel üzerine ayrı
kompoze edilir; uzun bağlantıda minimum 4px/hücre için çıktı büyüyebilir. SVG
2550×3300 viewBox taşır. Yeni PDF'ler 150×194.12mm oranındadır; QR alanı vektör,
arka plan/yazı görünümü ortak SVG'nin raster katmanıdır. Klasik 100mm çıktılar
etkilenmez. QR'nin dört hücre ve üzeri quiet-zone'u, H hata düzeltme ve logo
sınırları korunur. Baskıdan önce gerçek telefonda tarama önerisi geçerlidir.

`lib/qr/poster.ts` ve `lib/qr/options.ts` içindeki ek renkler yalnız kullanıcının
SVG'lerinden alınmış sabit çıktı paletidir; `docs/fixed-color-responsibilities.json`
içinde tam değerleriyle kayıtlıdır. Yönetim UI renkleri mevcut tokenları kullanır.

Doğrulama: dört tasarım ×1440/768/390/320 izole tarayıcı matrisi, canlı metin,
PNG/SVG/PDF indirme; XML escaping ve sınır testleri; gerçek PNG'lerin bağımsız QR
decoder ile üç çözünürlükte logo var/yok taranması. İzole fixture yalnız sentetik
bağlantı kullanır; Supabase/gerçek veri yazımı yoktur. Mevcut Safari test oturumunda
Scan Here ekranının gerçek restoran QR'siyle oluşturulduğu ayrıca gözlendi. Bu,
bütün gerçek route/plan/veri durumlarının kabul testi veya fiziksel baskı testi
yerine geçmez.

Son yerel sonuç: 199/199 unit testi, 72/72 Chromium testi. ESLint, TypeScript,
stil denetimi, production build ve bu değişikliklerin Prettier kontrolü başarılı.
Genel Prettier kontrolünde önceden değiştirilmiş `membership.module.css` ve
`experience/editor-page.tsx` uyarıları korunmuştur; bu görevde formatlanmadılar.
Hosted CI ve fiziksel telefon/baskı testi çalıştırılmadı.

### Düzenleyici yerleşimi

Dış kart çerçevesi ve kenar padding'i kaldırıldı. Form ve önizleme artık ortak
Card görünümünü ezen yüzeyler yerine semantik feature section'lardır; eski beş
QR/Card uyumluluk kaydı bu bağımlılık kalktığı için guard policy'den çıkarıldı.
Yalnız iki bölüm arasındaki ayırıcı korunur. Masaüstünde (>800px) önizleme 24px
üst mesafeyle sticky kalır; viewport'tan uzunsa kendi içinde kaydırılabilir.
Tablet/mobil tek sütunda normal sayfa akışı ve yatay bölüm ayırıcısı kullanılır.

### QR hücre ve köşe seçenekleri

`module_style`: `square`, `dots`, `dashes`, `rounded`; `corner_style`: `square`,
`rounded`; `corner_color`: `same` veya mevcut `QR_COLORS` paletinden bir değerdir.
Varsayılan kare görünüm ve kodla aynı köşe rengi korunur. Üç büyük 7×7 finder
alanı ayrı renklendirilebilir; zamanlama, hizalama ve format hücreleri tarama
kararlılığı için tam kare kalır. Aynı şekil modeli SVG/PNG ve vektör PDF'de
kullanılır. Yeni renk paleti, veri kaydı veya bağımsız render sözleşmesi yoktur.

Ek olarak yuvarlatılmış hücre/köşe seçenekleri ve seçili tasarımın metin ve QR
ayarlarını başlangıcına döndüren `Tasarımı sıfırla` düğmesi eklendi. Canlı önizleme
ve üç indirme biçimi aynı doğrulanmış seçenekleri kullanır. Tasarım metinleri
ara başlığı kaldırıldı; bağlantı, güncel hedef ve logo satırlarının boşlukları
azaltıldı. Sticky önizlemede posterin flex ile sıkışıp kesilmesi engellendi.

Son doğrulama: 202/202 unit testi ve 78/78 izole Chromium testi başarılı.
Hücre/köşe kombinasyonları üç QR çözünürlüğünde, poster stilleri maksimum logo
boyutunda bağımsız jsQR decoder ile doğrulandı. Noktalı hücre + yuvarlak bordo
köşeli PDF Poppler ile rasterleştirilip görsel olarak incelendi ve bağlantısı
jsQR ile doğrulandı. Logo merkez testi yeni beyaz finder iç alanlarını logo
zemini sanmaması için açık `data-qr-logo-backdrop` işaretine bağlandı; geometrik
merkez iddiaları korunur. ESLint, TypeScript, style check ve production build
başarılı. Genel Prettier'de yukarıda belirtilen iki önceki uyarı sürüyor; yeni
QR dosyalarında format hatası yok. Gerçek telefon/baskı ve bütün gerçek hesap
varyasyonları bu izole kontrollerle doğrulanmış sayılmaz.

## Ek QR tasarımları ve plan erişimi — 17 Ekim 2026

Kullanıcının 04/05/06 SVG kaynakları Feedback, Your Opinion ve Scan to Navigate
olarak eklendi. Kaynak geometrileri ve optimize edilmiş doku arka planları QR
çıktısına aittir. Metinler mevcut Inter glyph renderer'ıyla düzenlenebilir; kaynak
SVG'lerde outline olan özel fontlar için yeni lisanssız font eklenmedi.
Scan to Navigate'in `#EEFF00` rengi kullanıcı kaynağındaki başlık ve alt metin
rengidir; yalnız poster renderer'ında kullanılır ve sabit çıktı renk envanterinde
bu gerekçeyle kayıtlıdır. Yeni UI tokenı veya stil istisnası değildir.

Yalnız Klasik QR Free'dir. Diğer altı tasarım aylık/yıllık aktif ücretli
üyelik gerektirir. Galeri Free kullanıcıyı üyelik ekranına götürür; doğrudan
düzenleyici erişimi de yönlendirilir ve SVG/PNG/PDF önizleme/indirme endpoint'i
403 döner. Karar sunucudaki güncel ownerMembership sonucuna dayanır;
abonelik süresi dolduğunda eski açık editör ücretli çıktı üretemez.
Basılmış QR bağlantılarının menüye yönlendirmesi bu kısıttan etkilenmez.

Doğrulama: 214/214 unit testi ve 40/40 izole Chromium QR testi başarılı.
Yedi tasarım 1440/768/390/320px genişliklerde kontrol edildi. Yeni posterler
üç çözünürlükte logo var/yok ve uzun bağlantı/maksimum logo durumlarında
bağımsız jsQR ile çözüldü. Free/aktif/iptal/süresi dolmuş üyelik kuralları ve
bütün tasarım/format kombinasyonlarının export erişimi test edildi. Safari'deki
mevcut gerçek Free hesabında galeri, tek Free ve altı Pro kartıyla gözlendi.
Ücretli gerçek hesap ve fiziksel baskı/telefon kabulü yapılmadı.
Style check, ESLint, TypeScript, production build ve değişen dosyaların Prettier
kontrolü başarılı. Genel format kontrolündeki altı önceden var olan uyarı
(social-login, membership CSS, experience editor ve üç onboarding formu) korunur.
