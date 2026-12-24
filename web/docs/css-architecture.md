# CSS mimarisi

Güncel mimari Aşama 6 denetimleriyle korunur: [kalıcı koruma](design-system-guardrails.md). Aşağıdaki Aşama 2 açıklamaları taşıma geçmişidir; `global-controls.css` Aşama 3’te komponent sahiplerine taşınarak kaldırılmıştır. Güncel globals importları reset → base → compat/global-before-text → typography sırasındadır. Kişisel uygulama girişindeki altı dosyanın göreli sırası testle kilitlidir. Güncel route ayrımı bu belgenin son bölümündedir.

## Aşama 2 tarihsel kayıt

Tasarım referansı [Design System](design-system.md), merkezi değer kaynağı
[styles/tokens.css](../styles/tokens.css) dosyasıdır. Bu aşama yalnızca mevcut
kuralları dosyalara ayırır. Next.js, CSS Modules, `components/ui`, mevcut
Open Sans ölçeği, token adları ve tüm stil değerleri korunur.

## Yükleme ve cascade sözleşmesi

`app/layout.tsx` içindeki import sırası değişmemiştir:

1. `styles/tokens.css`
2. `app/globals.css`
3. `app/design-system.css`
4. `app/dashboard-design.css`
5. `app/dashboard-polish.css`
6. `app/menu-templates.css`

`app/globals.css` aşağıdaki dosyaları tam bu sırada import eder; ardından
kendisinde kalan kuralları uygular:

1. `styles/reset.css`
2. `styles/compat/global-controls.css`
3. `styles/base.css`
4. `styles/compat/global-before-text.css`
5. `styles/typography.css`
6. Globals içinde kalan auth override ve diğer eski kurallar.

Bu liste semantik öncelik önerisi değil, mevcut kaynak sırasının sözleşmesidir.
Örneğin `body`, kontrol stillerinden sonra; `.ui-text`, auth görsel alanının
kurallarından sonra; auth başlık override'ları da `.ui-text` sonrasında kalır.
Reset/base/typography dosyalarını doğrudan root layout'a almak veya importları
alfabetik sıralamak bu sözleşmeyi bozar. `compat` dosyaları bu aralıkları
korumak için vardır; yeni ortak komponent veya yeni tasarım katmanı değildir.

Selector'lar, deklarasyon sıraları, specificity, medya koşulları, keyframe'ler,
pseudo selector'lar ve custom property scope'ları değiştirilmemiştir.
`@layer`, yeni override veya yeni `!important` eklenmemiştir. Next.js production
derlemesinde bu importlar açılır; tarayıcıda ek CSS import isteği kalmaz.

## Sorumluluk haritası

| Dosya                                  | Sorumluluk / Aşama 2 işlemi                                                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `styles/tokens.css`                    | Aşama 1'deki tek token kaynağı; bu aşamada değişmedi. Renk, Open Sans ölçüleri, mevcut grid değerleri ve light/dark text inheritance burada kalır.                                                                             |
| `styles/reset.css`                     | Globals'ın ilk üç kuralı: `*` box sizing; `h1, h2, p` margin reset; `button, input, textarea` font ve font-feature inheritance.                                                                                                |
| `styles/base.css`                      | Yalnızca mevcut `body`: margin, font ailesi/ölçüsü/satır yüksekliği, arka plan ve metin rengi.                                                                                                                                 |
| `styles/typography.css`                | `.ui-text` tabanı; display/h1–h6/p/label/tiny ve mevcut eş adlar; bold/regular/italic; description/caption; error/success metinleri.                                                                                           |
| `styles/compat/global-controls.css`    | Globals'ın reset ile body arasındaki değişmemiş bölümü: button/input/textarea/dialog/spinner, hover/focus/disabled/invalid/busy, backdrop, `ui-spin` ve reduced-motion. Komponent sahipliği sonraki aşamada değerlendirilecek. |
| `styles/compat/global-before-text.css` | Body ile `.ui-text` arasındaki kesintisiz eski bölüm: welcome/preview, genel `h1`, auth form/layout/görsel alanı ve ilgili responsive kurallar. Kaynak sırasını korur.                                                         |
| `app/globals.css`                      | Uyumluluk giriş noktası ve henüz ayrılmamış auth override, onboarding, restoran/QR, menü yönetimi, müşteri menüsü ve experience stilleri.                                                                                      |
| `app/design-system.css`                | Input durumları/shell, badge/avatar, dropdown/select, toast/dialog ve grid gibi ortak kurallarla birlikte dashboard shell/rail, ana sayfa ve menü liste ekranı kuralları içerir. Sorumlulukları karışık; bu aşamada değişmedi. |
| `app/dashboard-design.css`             | Dashboard sayfa ritmi, tablolar/araç çubukları, dialog override'ları, toast konumu, responsive ve üyelik/rail uyarlamaları. Bu aşamada değişmedi.                                                                              |
| `app/dashboard-polish.css`             | Restoran/QR düzenlemeleri ve geç yüklenen dialog/diğer ekran override'ları. Kullanıcının önceden değiştirdiği dosya; bu aşamada değişmedi.                                                                                     |
| `app/menu-templates.css`               | Public menü şablonlarının kapsamlanmış tasarımları ve responsive davranışı; bu aşamada değişmedi.                                                                                                                              |
| CSS Modules                            | Mevcut komponent/route sahipliğinde kalır; bu aşamada taşınmadı.                                                                                                                                                               |

Genel `h1` kuralı şimdilik `global-before-text.css` içinde kalır. Bunu
`typography.css` içine taşımak `.ui-text` ile arasındaki kaynak sırasını
değiştireceğinden bu aşamada yapılmamıştır. Sayfa font override'ları da ortak
typography dosyasına toplanmamıştır. Token deklarasyonları taşınan dosyalarda
tekrarlanmamıştır; renk literal dönüşümü bu aşamanın kapsamı değildir.

Auth görsel URL'si `/images/auth-landscape.webp` aynı public asset'e gider.
Fontlar root layout'taki `next/font/local` üzerinden aynı dosyalardan yüklenir.
Yeni dosyalarda göreli font/asset referansı oluşturulmamıştır.

## Ertelenen çelişkiler ve çözüm yeri

Bu kayıtlar yeni varyant kabulü veya tasarım değişikliği onayı değildir.

| Mevcut çelişki                                                                   | İleride incelenecek sahiplik                                                                                                          |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Belgede dialog 460px / 48px padding, dashboard global override'ında 540px / 40px | Aşama 3: `components/ui` dialog/NotificationDialog ve `dashboard-design.css` override'ı; belgeyle çelişki açıkça karara bağlanmalı.   |
| Belgelenmiş input radius 16px, restoran/QR override'larında 10px                 | Aşama 3: ortak Input sözleşmesi; sayfa override kaldırma kararı yalnızca erişilebilir ekran referanslarıyla sonraki sayfa aşamasında. |
| Dashboard dialog yüzeyinin müşteri menüsü dialoguna sızması                      | Aşama 3: dialog yüzey sahipliği; Aşama 4: public menü tema kapsamı, ayrı auth/public görsel referanslarla.                            |
| Restoran mobil asset kurallarının sonraki polish kurallarıyla ezilmesi           | Aşama 4: restoran sayfa responsive sahipliği; kullanıcı değişiklikleriyle birlikte değerlendirme.                                     |

## Aşama 3 için önerilen sıra

1. Input/Textarea, button ve focus/disabled/error/busy sözleşmelerinin mevcut
   `components/ui` üzerinden envanteri; belgeyle çelişkili ölçülerde karar.
2. Select/Dropdown/Popover panel, seçenek ve klavye/focus durumları.
3. Dialog/NotificationDialog yüzey, genişlik ve tema kapsamı.
4. Badge/Alert/Toast/Tooltip durum ve typography tutarlılığı.
5. Table/Tabs/navigation/sidebar ve kalan ortak yapılar; ardından ayrı onaylı
   sayfa geçişleri ve gerçek tekrar temizliği.

Bu sıralama öneridir. Aşama 2 bu komponentlerde API veya görünüm değişikliği
yapmaz; Aşama 3 ayrı uygulama onayı gerektirir.

## Doğrulama sınırı

Her küçük taşıma grubunda genişletilmiş CSS ağacının kural/deklarasyon/değer
ve kaynak sırası, production build, ESLint, TypeScript, 121 unit test ve
Prettier kontrol edilir. Mevcut 14 ekran/durumda geometri ve 40 computed style
özelliği; auth ve landing'de derlenmiş CSSOM sırası karşılaştırılır.

Oturum gerektiren dashboard/restoran/QR ekranları ve gerçek müşteri menüsü
bu aşamada görsel olarak doğrulanmış sayılmaz. Statik cascade eşitliği bu
ekranlara erişilerek yapılan etkileşim testinin yerine geçmez. Dark/light
scope'ları kaynakta korunur; ayrı temalı müşteri ekranı görüntü testi yapılmaz.
Mevcut iki Prettier hatası yeni hatalardan ayrı tutulur. Ayrıntılı kanıtlar ve
ekran görüntüleri Aşama 2 sonuç raporundadır.

## Aşama 3.1 — kontrollü ilk grup

Yukarıdaki harita Aşama 2 sonunu kaydeder. Input/Textarea temel görünümü ve
state kuralları artık `components/ui/input.module.css` içindedir. Globals ve
design-system içinde yalnız Select ile native checkbox/radio/range/file/color
tiplerini koruyan sıfır ek specificity taşıyan `:where(...)` uyumluluk
kapsamı kalır. Bunlar Aşama 3.1 içinde yeniden tasarlanmaz.

Restoran/QR metin alanları 16px radius, ortak border ve 16/24 typography
sözleşmesine döndürüldü; sosyal alanların mobil padding/font override'ı kaldırıldı. Birleşik alanlar ve doğrulanmamış public/onboarding kullanımları
için kalan işler [Input/Textarea sözleşmesi](input-textarea.md) içindedir.
Bu kayıt tüm Aşama 3.1'in tamamlandığı anlamına gelmez.

## Aşama 3 — güncel komponent sahipliği

Yukarıdaki kaynak sırası Aşama2 tarihsel kaydıdır. Ortak kontrol görünümü artık
`components/ui/*.module.css` dosyalarında, feature kompozisyonları kendi
module'lerindedir. `styles/compat/global-controls.css` tamamen boşaldığı için
kaldırılmıştır; globals artık bu dosyayı import etmez. Token/reset/base/auth
compatibility/typography sırası bunun dışında korunur. `@layer` eklenmedi.

Stabil `ui-*` ve feature class adları entegrasyon/layout hook'u olarak kalır;
`componentClasses` aynı elemente sahibinin CSS Module class'ını ekler. Bu,
mevcut callback/ref/DOM ilişkilerini korur; sayfanın iç görünümü yönetmesi için
bir izin değildir. Yeni override'lar sahiplik denetiminden geçmez. Global
layout ve müşteri template stilleri tek bir ortak UI görünümüne zorlanmaz.

Güncel komponent sözleşmeleri ve istisnalar: [UI sahipliği](ui-components.md).

## Aşama 4 güncel durum

Yukarıdaki Aşama 2 sıra listesi tarihsel kayıttır: Aşama 3'te `global-controls.css` ve import'u kaldırılmıştı. Güncel globals sırası reset → base → global-before-text → typography → kalan globals kurallarıdır. Root layout'taki altı CSS import'unun sırası değişmedi. `@layer`, yeni `!important` veya ek override katmanı yok.

Settings bağlantı görünümü artık `components/settings/settings-link.module.css` içindedir; `.settings-links` grid yerleşimi dashboard CSS'inde kalır. Empty/error yüzeyi `components/ui/empty-state.module.css` sahibindedir. Component görseli ile sayfanın grid/flex/placement sorumluluğu ayrıdır.

Restoran AssetUpload tek desktop128px ve <=480px mobil96px sözleşmesine döner (kullanıcı onayı). Sonradan gelen 120px/130px kuralları kaldırılmıştır. Layout'a ait diğer spacing değerleri yeni evrensel bir ölçeğe zorlanmadı. 12 birebir font-size/line-height çifti mevcut typography tokenlarını kullanır; erişim sınırlı DNS kontrol istisnası değiştirilmedi.

Landing'deki mock Badge selector'ları gerçek ortak Badge class'ına değil kendi mevcut `.mockStatus` class'ına yönelir; selector specificity ve değerler aynıdır. Müşteri menüsü, QR/PDF ve runtime marka renkleri kendi sorumluluklarını korur.

Kalan global sayfa/compat sorumlulukları ve Aşama 5 borçları [sayfa denetiminde](page-design-system-audit.md) kayıtlıdır. Bu çalışma kapsamlı ölü CSS temizliği yapmaz.

## Aşama 5 — CSS teknik borç temizliği

Root import sırası ve globals içindeki reset → base → global-before-text → typography sırası korunur. `styles/compat/global-before-text.css` boş değildir: aktif global h1, ortak form yapıları ve auth viewport kuralları için kaynak sırası uyumluluğunu sürdürür. Kaldırılan welcome/preview stilleri bu sorumlulukların parçası değildir.

Select, Toast, CategoryPicker ve Feedback sahiplerinde yinelenen base tanımları birleştirildi. Feedback'in global görünüm tekrarı ve çift class specificity'si kaldırıldı; gerçek/izole computed karşılaştırmaları mevcut sonucu korur. `CurrencyInfo` native bilgi düğmesi ve tooltip'i `components/menu/currency-info.module.css` sahibindedir. Currency dialog çerçevesinin mevcut 360px deklarasyonunun ortak 540px çerçeveye yenildiği davranış değiştirilmedi; ayrı tasarım/cascade borcu olarak korunur.

Eski galeri/trial/list/skeleton stilleri yalnız kapalı kaynak bağımlılığı, dinamik class incelemesi ve uygulanabilir runtime kanıtıyla kaldırıldı. Dokümante edilmiş grid API'si, müşteri tema helper'larının ürettiği class'lar, D1–D4 stilleri ve 11 tam istisna korunur. Yeni layer, important, token veya component variant yok.

Envanter, kaldırılan her selector'ın gerekçesi, karşılaştırmalar ve kalan borçlar: [Aşama 5 raporu](css-cleanup.md).

## 21 Ekim 2026 — route girişlerinin kaynak/cascade incelemesi

Performans kapsamında root layout'lar ayrıldı. Kişisel uygulama, müşteri menüsü
ve statik tanıtım farklı document/root layout kullanır; aralarında geçiş tam belge
yüklemesidir. Böylece Next'in gezinme sonrasında koruduğu global CSS diğer
yüzeye taşınmaz. Token, selector, declaration, specificity ve mevcut stil
değerlerinde değişiklik yapılmadı.

- `styles/application.css`: eski altı root import'unun **aynı sırası**, Dine
  auth/onboarding/dashboard/preview ve boş uygulama girişinde kullanılır.
- `styles/customer.css`: tokens → globals → menu-templates. Çıkarılan üç
  dashboard dosyasının selector'ları kaynak AST'si üzerinden incelendi; panel,
  restoran düzenleyici, QR düzenleyici ve yayın dialog yerleşimleridir.
  Genel `.app-logo` ve `.ui-layout-grid` müşteri menüsü ağacının bağımlılığı değildir.
- `styles/marketing.css`: tokens → globals. Shared kontroller kendi CSS Module
  sahibinden yüklenir; müşteri demo renderer'ının CSS Module bağımlılıkları kalır.
- Üç yeni dosya **yalnız import içerir**. Guard envanterine gerekçeli giriş
  olarak kaydedilir; test exact import sırasını ve başka kural/deklarasyon
  bulunmadığını denetler. Yeni appearance istisnası, token veya baseline yoktur.
- Boş ana sayfa `(welcome)` grubuna taşındığından mevcut exact inline surface
  kaydının yalnız dosya yolu güncellenir; ifade ve kapsam aynı kalır.
- Turbopack graph chunking, 10 KB requestCost ile ilgisiz sayfa stillerinin
  tek ortak pakette birleşmesini sınırlar. Üretim tarayıcısında cascade kabulü
  ayrıca yapılır; bu ayar selector/specificity değişikliği değildir.

Bu bölüm eski “root'ta altı import” konum sözleşmesini günceller;
uygulama girişindeki göreli sıra sözleşmesi korunur.
