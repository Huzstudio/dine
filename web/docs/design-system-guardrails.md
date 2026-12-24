# Design System — kalıcı koruma sözleşmesi

Design System owns tokens. Components own appearance. Pages own layout.

## Geliştirme ve kalite kapısı

```sh
npm ci
npm run style:check
npm run lint
npm run typecheck
npm test
npm run format:check
npm run build
npm run test:design-system
```

`style:report` yalnız kapsamı tanımlı metrik raporu üretir; exception veya baseline güncellemez. `preview:design-system` salt okunur izole fixture'ı 127.0.0.1:3014 üzerinde açar. Yerel tarayıcı testi için mevcut Playwright Chromium kurulumu gerekir (`npx playwright install chromium`). Yeni bağımlılık veya UI kütüphanesi eklenmedi.

`.github/workflows/design-system.yml` pull request, main/master push ve manuel tetiklemede iki job çalıştırır. Statik job style/import/token/renk/sahiplik, ESLint (sıfır uyarı), TypeScript, unit, Prettier, build ve diff kontrolüdür. İzole browser job Chromium kurar, beş sözleşme testini çalıştırır ve ekran kanıtlarını artifact olarak saklar. Gerçek servis anahtarı, üretim oturumu veya veri yazan E2E yoktur. Hosted koşum ayrıca doğrulanmalıdır; workflow dosyasının varlığı başarılı hosted run değildir. Repository yöneticisi bu iki check'i branch rules içinde required olarak seçmelidir; bu görev remote ayar değiştirmez.

## Token, renk ve sözdizimi

- `styles/tokens.css` tek merkezi kaynaktır. Mevcut 90 benzersiz token adı ve scoped light/dark değerleri korunur.
- PostCSS deklarasyon/at-rule AST'si; Next'in kilitli sürümündeki value parser `var()` ve renk fonksiyonlarını; TypeScript AST'si JSX/string/runtime property bağlarını inceler. URL fragmanları ve content metinleri UI rengi sanılmaz.
- Merkezi dosya dışında HEX, RGB/HSL, modern renk fonksiyonları ve renk özelliklerindeki CSS named colors reddedilir. `currentColor`, `transparent`, `inherit`, sistem renkleri ve CSS genel değerleri geçerlidir. Gradient/shadow içindeki sabit renkler de dahildir.
- Bilinmeyen token referansı, alias döngüsü (fallback kenarları dahil), aynı blokta mükerrer token, onaysız merkezi literal token ve merkezi kaynak dışında yeni custom-property deklarasyonu hata verir. Mevcut scoped alias'lar yeni bir token sistemi değildir; tam imzaları korunur.
- Runtime marka/tema bağları dosya + property + expression ile kayıtlıdır. `experience.brand_color` ve Bahçe accent'leri mevcut schema/foreground sözleşmelerinden gelir. Bunları keyfi location/query değerine çevirmek hata verir. QR renk alanları mevcut doğrulanan options modelinden gelir.
- `docs/fixed-color-responsibilities.json` CSS dışı QR/PDF/konfeti/bayrak/customer sabit çıktılarının tek envanteridir. AST renk kullanımları mevcut exact listeyle karşılaştırılır; eski regex tabanlı test ayrıca korunur. Yeni çıktı paleti bu dosyaya gerekçeli review gerektirir.
- 476 mevcut SVG'nin klasör gruplarına göre dosya-adı/içerik SHA-256 kaydı, artwork değişimini review'a taşır. SVG XML parser hataları da reddedilir. Logolar UI tokenlarına dönüştürülmez; bir SVG değişimi otomatik “tasarım hatası” diye yeniden boyanmaz.
- PostCSS yapısal sözdizimini, value parser kapatılmamış değer ve `var(...)70` birleştirmesini kontrol eder. Browser job ayrıca authored CSS'in 5.305 normal deklarasyonunu `CSS.supports` ile inceler; custom property değerleri ve font-face descriptor'ları bu gramer testinin kapsamı değildir. `var()` sonrası gerçek scope/tema mirası yalnız statik isim kontrolüyle kanıtlanmaz; gerçek render testi gerekir.

## Stil sahipliği ve dar kapsamlı borç

`style:check`, global kaynaklar yanında feature CSS Modules'ü de inceler. Button/Select/Dropdown/Dialog/Badge/Toast/Avatar hook'ları; Checkbox/Card/Panel/navigation hook'ları ve doğrudan ortak kontrole verilen class'lar denetlenir. JSX import alias'ları, `styles.name`, `styles['name']` ve statik `componentClasses(styles, ...)` yolları çözülür. Input/Textarea için önceki native kontrol ayrımını ve focus denetimini yapan bağımsız test de çalışır.

Color, background, border/radius, padding, font, line-height, letter-spacing, height, outline/focus, shadow ve opacity appearance kapsamındadır. Width, flex/grid, margin ve positioning otomatik appearance ihlali sayılmaz. Bu layout değerlerinin her durumda semantik olarak doğru olduğu iddia edilmez; responsive ve geometri kabulü ayrıca gerekir.

Mevcut **11 global istisna** `ui-style-exceptions.json` içinde aynı kalır. **Özel domain Input** istisnası `input-ownership.test.mjs` içinde height40/padding-block6 ile kilitlidir. Selector, koşul veya deklarasyon genişletilemez; stale kayıt hata verir.

Yeni tarama eski global-only denetimin görmediği **55 appearance kaydını** `design-system-guard-policy.json/featureCompositions` içinde ayrıca sınırlar. Bunlar 55 yeni tasarım varyantı ya da 55 onaylı global istisna değildir: landing/Bahçe dekorasyonu, upload/QR/navigation kompozisyonları ve referansı sınırlı mevcut feature borçlarıdır. Her kayıt dosya/selector/koşul/deklarasyon, gerekçe ve yeniden inceleme koşulu içerir. Mevcut davranışı değiştirmeden korumayı genişletir. Özellikle overview action ve currency/menu-create frame borçları yeni referans/API kararı olmadan düzeltilmez. Eklenen/değişen kayıt veya stale bağımlılık başarısızdır; bir dosyayı bütünüyle serbest bırakan bypass yoktur.

Aynı policy'de mevcut 4 `!important`, 2 tekrar-class specificity kaydı, 30 scoped custom-property deklarasyonu, 13 runtime property bağı, 14 inline style ve 45 native opening-tag kullanımı yer alır. Compat'in 52 mevcut kuralı genişletilemez. Yeni global CSS dosyası, yeni important, ID/tekrar-class specificity artırımı hata verir. Bu sınırlı specificity denetimi bütün CSS selector cebirini çözmez; dolaylı `:is/:has` karmaşıklığı build/render/review konusudur.

Yeni native control ortak `ui-*` hook'larını tekrar oluşturuyorsa hata verir; diğer native kullanımlar review önerisi üretir. File/color/range/radio ve erişilebilir özel etkileşimler körlemesine yasaklanmaz. Dinamik template/reflection ile kurulan her class veya semantik olarak benzer her yeni Card otomatik olarak sınıflandırılamaz; hiçbir öneri otomatik silme/dönüştürme yapmaz.

## Baseline ve policy değişikliklerinin review'u

Policy, istisna, SVG digest veya computed baseline test geçirmek için yeniden üretilmez. Yeni tasarım kararı önce mevcut belge/API ile karşılaştırılır. PR'da kaynak, sahibi, gerekçe, eski/yeni değer, viewport/state kanıtı ve kalan D sınırı gösterilir. Gereksiz kayıt çözülünce kaldırılır; stale kayıt gelecekte bypass olarak bırakılmaz. PR şablonu bu kontrolü hatırlatır. Review veya branch protection açık değilse bir geliştiricinin hem kodu hem policy'yi değiştirmesini statik araç tek başına engelleyemez.

## Sürdürülebilir görsel matris

`tests/design-system/route-matrix.json` kritik gerçek alanların seyrek viewport/state matrisini ve D1–D4 tekrar kabul adımlarını içerir. İzole dört viewport testi gerçek ortak komponent ve kaynak CSS'i kullanır. Teste ait module scoping/Link/translation adaptörü Next production CSS chunking veya gerçek navigation kabulü değildir. Component state, keyboard ve NotificationDialog kontrolü ile CSS grammar testi deterministik CI kapsamıdır. Screenshotlar kanıttır; platformlar arası raster farkı tek başına otomatik snapshot kabulü oluşturmaz. Computed baseline kontrollü ve sürüm takiplidir; `updateSnapshots: none` kullanılır.

Gerçek route için `npm run test:design-system:routes` ayrı, isteğe bağlı **salt okunur** runner'dır. Başlangıç fixture'ı yoksa başarısız olur; boş suite veya skip ile başarı üretmez. `DS_ROUTE_FIXTURE` ignored bir yerel JSON dosyası olmalıdır; örnek şema:

```json
{
  "origin": "http://localhost:3000",
  "storageState": "/absolute/ignored/existing-session.json",
  "cases": [
    {
      "name": "restaurant-mobile",
      "path": "/dine/dashboard/restaurant",
      "authenticated": true,
      "width": 320,
      "probes": { "heading": "main h1" },
      "baseline": "reviewed/restaurant-mobile.json"
    }
  ]
}
```

Yalnız mevcut, yetkili ve geçerli oturum kullanılır. Yeni giriş/hesap, plan veya veri işlemi yapmaz; non-GET/HEAD/OPTIONS browser isteklerini reddeder. Backend'in GET yolundaki davranışını bu interception kanıtlamaz; fixture'ın gerçekten salt okunur oluşu ayrıca doğrulanmalıdır. Runner sadece navigation/probe/screenshot yapar; submit/delete/import/export tetiklemez. Auth için authenticated:false ve ayrı anonim context kullanılır. Public hostname kabulü bu localhost runner'ın kapsamı değildir.

Gerçek route baseline'ı önceden review edilmiş JSON'dur. CAPTCHA/spinner/medya değişkenleri yerine sabit sahipli elementler probe edilir. Selector yoksa/çokluysa, auth redirect oluşursa, baseline yoksa veya yatay overflow varsa test başarısızdır. Actual JSON/screenshot `test-results` altında kalır; baseline otomatik overwrite edilmez. Oturum/cookie ve müşteri verisi içerebilen artifact'lar repository'ye eklenmez. Hosted CI'da gerçek hesap job'ı henüz yoktur; bu alanlar başarılı sayılmaz.

## Açık kabul ve ürün kararları

D1 Classic light/dark/search/hostname, D2 yeni hesap onboarding/anonim auth, D3 Pro/schedule/import/translations/plan-limit, D4 custom domain/DNS ve özel Input istisnası sürer. Mevcut data fixture bulunmayan dolu unused-assets/pagination/sold-out/network-error/media-crop/QR-PDF senaryoları da açık kalır. Matrix her biri için gereken mevcut fixture'ı ve güvenli adımları belirtir; yeni veri üretilmez.

Currency dialog 360px legacy / 540px gerçek frame ve Toast hata kalıcılığı / 3000ms timer ayrı ürün kararıdır. Bu koruma çalışması davranışlarını değiştirmez.
