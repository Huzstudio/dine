# Dine performans çalışması — 21 Ekim 2026

Bu değişiklikler yerel kaynak ve additive migration olarak hazırlanmıştır. Canlı
Vercel dağıtımı yapılmadı; aşağıdaki üç migration kalıcı olarak uygulanmadı.
Supabase ön doğrulaması mevcut kayıtları okur, fonksiyonları transaction içinde
dener ve rollback yapar. Yeni hesap/menü/görsel fixture'ı oluşturmaz.

## Eski ve yeni akış

| Madde                      | Önce                                                                                                         | Sonra                                                                                                                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Public görsel sorguları | Alan adı REST okuması + Auth Admin HTTP + restoran REST okuması + bütün menü snapshot'ı + Storage indirme    | Sunucuya özel tek restoran/üyelik RPC'si + anonim RLS ile seçili ürün RPC'si + gerekiyorsa Storage. Örnekte snapshot 78.178 → 1.009 bayt (%98,7 azalma).                                                                                    |
| 2. Görsel işleme           | Aynı immutable dosya/boyut her istekte indirilip Sharp ile işleniyordu                                       | İzin kontrolünden sonra 24 MB / 128 kayıt / 5 dakika ile sınırlı instance belleği önbelleği. Aynı iş devam ediyorsa paylaşılır. Legacy R2, 404 ve hatalar saklanmaz.                                                                        |
| 3. Liste araması           | Her harfte router.replace                                                                                    | 300 ms debounce; Enter/durum filtresi hemen çalışır. Eski yanıt yeni yazılan metni silemez; dış gezinme ve unmount bekleyen işi iptal eder.                                                                                                 |
| 4. Tekrarlanan okumalar    | Layout, metadata ve sayfa ayrı restoran/kullanıcı/yayın/alan adı okumaları başlatabiliyordu                  | React cache ile sadece render/istek kapsamı içinde paylaşılır. Cookie-aware Supabase istemcisi de aynı kapsamda paylaşılır. Mutation sonrası alt alan adı provisioning okumaları taze kalır.                                                |
| 5. Bağlantılar             | Dine alan adında /dine/dashboard bağlantısı ek 308 yönlendirmesi oluşturuyordu                               | Link, ButtonLink, client router ve browser fetch adresleri Dine hostunda /dashboard, /api vb. kanonik yolları kullanır. Ortak/yerel hostlarda /dine korunur. Eski URL yönlendirmeleri uyumluluk için kalır.                                 |
| 6. Bekleme zincirleri      | Yayın durumu, liste, kullanım ve görsel önizleme okumaları gereksiz sırayla bekleniyordu                     | Bağımsız işler Promise.all ile başlar. Yayın bilgisi gibi listeye bağımlı sorgular listenin ardından çalışır.                                                                                                                               |
| 7. Sayımlar                | Panel özeti altı veri isteği + alan adı; varlık kontrolünde exact count; filtresiz listelerde ek kota sayımı | Özet bir SQL statement/RPC + alan adı. Yayın varlığında limit(1), hazırlıkta EXISTS. Filtresiz liste toplamı kota gösterimi için tekrar kullanılır. Filtreli listelerde toplam kota ayrı ve doğru kalır.                                    |
| 8. Yayın penceresi         | focus ve visibilitychange aynı yenilemeyi ayrı ayrı başlatabiliyordu                                         | 150 ms içinde olaylar birleşir; aynı menü/sayfa isteği sürüyorsa ikincisi başlatılmaz. Sonuç sırası koruması devam eder.                                                                                                                    |
| 9. Çeviri yükü             | Bütün uygulama sözlüğü istemci JS'ine giriyordu; form ve demo üzerinden dolaylı ithalatlar vardı             | Seçili dil sunucudan aktarılır, müşteri menüsüne yalnız shared Select fallback metni gider (<100 bayt). Demo 16 metinlik ayrı sözlük kullanır. Tam sözlük üretim JS chunk'larında bulunmaz; önceki ilgili chunk 357.329 bayttı (ham dosya). |
| 10. Anonim tanıtım         | Proxy ve hesap başlığı oturum yokken de Auth istemci/guard akışını çalıştırıyordu                            | Projeye ait SSR oturum cookie'si yoksa yalnız tam eşleşen tanıtım yollarında kısa yol. Proxy'nin doğruladığı signed-out ipucunda hesap başlığı kullanıcı okumasını atlar. Girişli kullanıcıların dil/hesap görünümü korunur.                |

İstek sayıları uygulamanın Supabase/Auth/Storage HTTP çağrılarıdır; PostgreSQL'in
RLS alt sorgularını ayrıca saymaz. İlk ürün görseli 5 → 3, aynı worker'da önbellek
isabetinde 2 çağrı yapar. Bunlar akıştan çıkarılan sayılardır; canlı latency veya
yük altında yüzde hızlanma ölçümü değildir. Vercel worker değişirse veya worker
soğuksa bellek önbelleği yeniden dolar. Proxy ve RSC ayrı yürütümler olduğundan
oturum doğrulamasının aralarında paylaşıldığı iddia edilmez.

## Korunan erişim sınırları

- Her medya isteğinde güncel alan adı, hesap/üyelik, publication ve schedule kontrol
  edilir. Sadece izin verilmiş dosyanın dönüştürülmüş byte çıktısı saklanır.
- `read_published_product_image` ve `read_dashboard_summary` SECURITY INVOKER'dır;
  mevcut RLS geçerlidir. Ürün görseli taslak tablosundan okunmaz.
- `read_public_restaurant` yalnız service_role tarafından çağrılabilir. Auth
  metadata okuyan dar helper private şemadadır; hem EXECUTE izinleri hem JWT rol
  kontrolü vardır. auth.users için yeni tablo izni verilmez. E-posta veya ham Auth
  metadata'sı döndürülmez. Uygulama yayımlanan işletme verisini ayrıca doğrular.
- HTML ve medya `private, no-store` kalır. Yayından kaldırma/hesap kapatma
  sonrasında byte önbelleği erişim izni veremez. Taslak önizlemeleri public olmaz.
- Kanonik yol dönüşümü dış URL'leri ve yerel mount'u korur; `//` veya `\\` ile
  başlayan ağ adresi üretemez. Proxy, tarayıcının gönderdiği iç hesap/site
  ipuçlarını silip kendisi üretir.

## Tamamlanan ikinci aşama: CSS ve statik tanıtım

21 Ekim 2026: ertelenen iki mimari iş tamamlandı.

### CSS yükünün route bazında ayrılması

Eski root layout bütün rotalara panel, QR/restoran düzenleyici ve müşteri
şablon stillerini yüklüyordu. Yeni root layout'lar ve import-only girişler:

- Kişisel uygulama: `styles/application.css`, eski altı import aynı sırada.
- Müşteri sitesi: `styles/customer.css`, tokens → globals → menu-templates.
- Statik tanıtım: `styles/marketing.css`, tokens → globals.

14 ilgili komponentte UI barrel import'ları doğrudan sahip modüllere çevrildi.
Turbopack graph chunking, `requestCost: 10000` ile ilgisiz CSS'in ortak
paketlere taşınmasını sınırlar. Görünüm değerleri, selector veya specificity
değişmedi. Farklı root layout'lar arasında tam belge yüklenir; bu, global CSS'in
diğer yüzeyde kalmasını da önler. Tanıtım sayfaları kendi aralarında client
gezinmesini kullanmaya devam eder.

Aynı kaynak/dependency ortamında `next build` + `next start`, Chromium ve
320/1440 px karşılaştırması; sayfadaki stylesheet response body toplamı:

| Gerçek route                               |         Önce |        Sonra | Azalma |
| ------------------------------------------ | -----------: | -----------: | -----: |
| `/dine`, `/dine/features`, `/dine/pricing` | 290.251 bayt | 156.539 bayt |  %46,1 |
| `/dine/auth/login`                         | 290.251 bayt | 108.675 bayt |  %62,6 |

Bunlar sıkıştırılmamış minified CSS boyutlarıdır; ağdaki Brotli transferi veya
canlı hız yüzdesi değildir. Sekiz önce/sonra tam sayfa PNG karşılaştırmasında
**0 farklı piksel**; örneklenen computed style ve geometri değerleri eşit.
Mevcut yayımlanmış bir müşteri sayfası yerel production sunucusunda yalnız
GET/HEAD ile açıldı: 390/1440 px, HTTP 200, 117.417 bayt CSS. Çıkarılan panel
kuralları geri enjekte edildiğinde sayfadaki 41 elementin kontrol edilen
computed style değerleri değişmedi. Bu örnek bütün müşteri şablonlarının
canlı kabulü değildir; etkileşimli katalog renderer'ı ayrıca production demo
testleriyle kontrol edilir.

Kaynak/cascade kararı ve guard envanterindeki dar konum güncellemelerinin
gerekçesi [CSS mimarisinde](css-architecture.md) kayıtlıdır. Yeni üç CSS girişi
yalnız exact import listesi içerebilir; test bu sınırı korur. Appearance
istisnası veya computed baseline genişletilmedi.

### Oturumsuz tanıtım HTML'inin önceden üretilmesi

Önceden her tanıtım ziyareti request header/cookie okuyan layout ve sayfaları
yeniden render ediyordu. Artık proxy, **GET/HEAD + tam public route + projeye
ait SSR session cookie'si yok** koşulunda iç statik rotaya rewrite eder.

- 14 sayfa × 2 mount × 4 dil/tercih = **112 önceden üretilmiş HTML/RSC çıktısı**.
- Cache key: dedicated/shared mount + tr/en/auto-tr/auto-en + public sayfa.
  Otomatik dil tercihi ile açık seçilen dil birbirine karışmaz.
- `dynamic = 'error'` ve `dynamicParams = false`, bu ağaca cookie/header/auth
  okuması eklenmesini build sırasında reddeder. Kişisel hesap/plan CTA'ları
  yalnız oturumlu dinamik ağaçta kalır; statik CTA'lar misafir içindir.
- Gerçek production isteklerinde `x-nextjs-cache: HIT` ve prerender çıktısı
  doğrulandı. Kişisel hesap ve restoran verisi bu çıktılarda saklanmaz.
- Dış URL dil/oturum içermediğinden tarayıcı-facing yanıt **private, no-store**
  kalır. Next Full Route Cache statik çıktıyı sunar; aynı dış URL'yi ortak bir
  HTTP cache'e açıp dil veya hesap karıştırma riski oluşturulmaz.
- Girişli kullanıcılar dinamik sayfalardaki hesap, üyelik ve dil görünümünü
  korur. Auth, dashboard, onboarding, preview, API, müşteri menüsü/medya ve
  bilinmeyen public yollar statik ağaç kapsamına alınmaz.
- Server Action POST'ları dinamik ağaçta işlenir. Next `_rsc` anahtarı rewrite
  sırasında korunur. İç `/marketing-static/...` adreslerine doğrudan erişim 404.
- Dil seçici, fiyatların ülkeye göre client tarafında alınması ve mevcut cookie
  tercihleri çalışmaya devam eder. Supabase şeması/ayarlarında değişiklik yoktur.

Bu aşama yerelde tamamlandı; canlı sonuç için Vercel dağıtımı gerekir.

## Yayına alma sırası

1. `20261021092248_read_published_product_image.sql`
2. `20261021092716_dashboard_summary.sql`
3. `20261021094204_read_public_restaurant.sql`
4. Kaynakların Vercel dağıtımı ve gerçek oturumlu panel/public medya kabulü.

Yeni kaynaklar bu RPC'lere bağımlıdır; migration'lardan önce dağıtılmamalıdır.
Üç migration kullanıcı tarafından uygulandı. Bu ikinci aşama yeni migration gerektirmez.
Commit/push/deploy yapılmadı. Geriye dönük tablo/izin değişikliği yoktur; eski
uygulama yeni fonksiyonlar mevcutken çalışmaya devam eder.

## Doğrulama

- `node --env-file=.env.local --experimental-strip-types scripts/check-performance-preflight.mjs`:
  ürün projeksiyonu, seçili veri şeması, yabancı tenant/menu/ürün reddi, panel
  sayımlarında eşitlik, anonim panel reddi ve servis RPC izin sınırları doğrulandı;
  bütün migration denemeleri rollback edildi.
- Yeni cache/medya/çeviri/navigation/session-cookie ve hesap başlığı testleri geçer.
  Medya testleri byte çıktısı daha önce okunmuş olsa da kapatılan alan adı veya
  yayından kaldırılan ürün için 404'ün korunduğunu doğrular.
- Production build, TypeScript, lint, i18n kaynak denetimi ve format kontrolü ayrıca
  başarılıdır. 36 odaklı unit testi ve 7 gerçek production tarayıcı testi geçti.
  Gerçek production tarayıcı testleri Türkçe/İngilizce tanıtım
  sayfaları, metadata, demo, kanonik bağlantılar ve sahte hesap ipuçlarını kapsar.
- Geniş izole tarayıcı koşumunda 238 testten 229'u geçti. Kaynaklarla uyuşmayan mevcut
  template banner/checkout/QR dil ve contact form beklentilerinde 9 hata görüldü.
  Bunlar yeni performans kontrollerinin yerine başarı sayılmadı.
- Mevcut genel unit/style denetimlerinde kaynak HEAD'de de bulunan sidebar native
  button envanteri, `--color-orange-light` palet beklentisi ve
  `.auth-visual-logo .app-logo` compat kuralı uyuşmazlıkları vardır. Bu tasarım
  kaynakları/policy/istisnalar değiştirilmedi. Genel unit koşumunda 290 testten
  284'ü geçti; kalan 6 test bu üç mevcut uyuşmazlığı raporlar.
- Yerel generated route type dosyalarının senkronizasyon kaynaklı `routes.d 2.ts`
  benzeri kopyaları TypeScript'te mükerrer global declaration üretiyordu. Sadece
  `.next` / `.next-dev` içindeki boşluklu kopyalar exclude edildi; asıl generated
  route type'ları ve uygulama kaynakları denetlenmeye devam eder.
- Veri yazan gerçek hesap/menü E2E çalıştırılmadı; mevcut proje sözleşmesi ayrıca
  yetki gerektirir. Canlı performans/SLA sonucu henüz yoktur.

Uygulanan RPC sınırları [Supabase functions](https://supabase.com/docs/guides/database/functions),
istek kapsamı tekilleştirme ise kurulu Next.js fetch/cache belgeleriyle kontrol edildi.

## İkinci aşama doğrulama

- Build, TypeScript, ESLint ve Prettier başarılı. Statik rota sayısı build
  manifestinden ayrıca doğrulandı.
- Genel unit: 299 test, 293 başarılı; daha önce kayıtlı aynı 6 tasarım/policy
  uyuşmazlığı sürüyor. `style:check` yalnız mevcut `.auth-visual-logo .app-logo`
  compat kaydında hata verir. Yeni route girişleri veya import değişiklikleri
  ek stil ihlali üretmiyor.
- 27 odaklı production tarayıcı testi başarılı. Dil/mount cache ayrımı, gerçek dil Server Action'ı, statik→kişisel gezinme,
  kanonik linkler, sahte hesap ipuçları, RSC rewrite, metadata, responsive hero
  ve interaktif ürün demosu production tarayıcısında kontrol edilir.
- Yeni CSS bütçe testi tanıtımda 200 KB, girişte 150 KB üst sınır koyar ve
  tanıtıma panel stillerinin dönmesini denetler. Önceki 290 KB bu sınırları aşar.
- Gerçek hesap/menü oluşturan veya güncelleyen E2E yapılmadı; yalnız anonim
  dil cookie'si değiştirildi ve mevcut public veriye salt okunur erişildi.

- Geniş izole tasarım koşumu: 238 test, 229 başarılı; önceki aynı 9 hatalı
  template intro/checkout/QR/contact beklentisi devam ediyor. Yeni baseline
  üretilmedi, mevcut beklentiler performans işi için gevşetilmedi.
- Public Playwright sunucusunun hazır olma URL'si yerel mount'a uygun
  `/dine/features` olarak düzeltildi; `/features` yerelde 404 olduğundan
  eski ayar test sunucusunu gereksiz 60 saniye bekletiyordu.
