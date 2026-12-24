# Ortak UI sahipliği — Aşama 3

Referanslar: [Design System](design-system.md), [Buttons](buttons.md),
[Input/Textarea](input-textarea.md), [Typography](typography.md),
[renkler](colors.md). Tek token kaynağı `styles/tokens.css`.

## Sözleşme ve sahipler

| Aile                                                  | Sahip                                                | Kontrollü seçimler / korunan davranış                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                                                | components/ui/button.tsx + button.module.css         | Altı mevcut variant, fullWidth, loading, disabled, icon/iconOnly. Normal 40px minimum, 8/16 padding, 16px radius, 16/24 metin. Native form/ref/callback ve klavye davranışı korunur.                                                                                                                                                                                                                                                                     |
| ButtonLink                                            | button.tsx + aynı module                             | Gerçek anchor; variant/fullWidth. `navigation="client"` mevcut Next Link kullanımlarını; varsayılan document eski native anchor kullanımlarını korur. Href/target/rel/download native özellikleri korunur.                                                                                                                                                                                                                                               |
| ButtonSurface / ButtonLabel / ButtonContent / Spinner | button.tsx + aynı module                             | Mevcut dekoratif yüzey ve içerik slot'ları; Surface span olarak kalır, nested button oluşturmaz. Spinner Select ve mevcut yükleme alanlarınca da kullanılır.                                                                                                                                                                                                                                                                                             |
| Input/Textarea ve native kontrol tabanı               | input.module.css                                     | Aşama3.1 sözleşmesi korunur. 48px arama ve 128–240px bounded Textarea değişmez. Select artık native Input compatibility selector'ına bağımlı değildir. Native file/range/color/radio tiplerinin önceki tabanı Input sahibine taşındı.                                                                                                                                                                                                                    |
| Checkbox                                              | checkbox.tsx + checkbox.module.css                   | 36×20px switch görünümü, role=switch. Checked/defaultChecked, ref, required, disabled, name/value/event aynı native input'a aktarılır. Native checkbox form davranışı korunur; kare checkbox görünümü kullanılmaz.                                                                                                                                                                                                                                       |
| Radio                                                 | Input native tabanı + mevcut plan seçim kompozisyonu | Kullanılan billing radio'nun 16px ölçü ve kullanıcı renkleri kendi feature module'ünde korunur; yeni kullanılmayan Radio/Switch ailesi üretilmedi.                                                                                                                                                                                                                                                                                                       |
| Select/SelectOption                                   | select.module.css                                    | Mevcut kontrollü/kontrolsüz value, hidden form field, loading/disabled, listbox/combobox, Arrow/Home/End/Enter/Escape/typeahead. `controlSize=compact` mevcut 32px dil seçicisi, `align=end` mevcut sağ panel hizası içindir. Default40/16 radius. `appearance=filter` geriye uyumlu bir alias olarak kalır; kullanıcı kararıyla ayrı mavi/pill görünümü kaldırılmıştır. Tüm Select’ler ortak beyaz zemin/ince kenarlık/16px radius görünümünü kullanır. |
| Dropdown                                              | dropdown.module.css                                  | Aynı mevcut API, disabled item atlama, callback, Escape/focus dönüşü, dışarı tıklama. Panel12px/8px padding ve mevcut semantic shadow tokenı.                                                                                                                                                                                                                                                                                                            |
| Dialog                                                | dialog.module.css                                    | `appearance=standard` mevcut 540px/40px genel çerçeve; mobil24px. `notification` belgelenen460/48 ve kullanıcı onaylı10px gap; <=380px eski notification32/24 uyarlaması. `customer` aynı önceki genel çerçeve geometrisini korur, dashboard yüzey/metin rengini uygulamaz. Native modal/focus trap/Escape/dışarı tıklama değiştirilmez.                                                                                                                 |
| NotificationDialog                                    | aynı dialog module                                   | Yukarıdaki notification sözleşmesini seçer; rastgele class selector'larıyla ölçü yönetmez. Önceki ortak shadow/metin tokenları korunur.                                                                                                                                                                                                                                                                                                                  |
| Badge                                                 | badge.module.css                                     | Mevcut default/black/red/green/blue; 12px metin, 12/20 padding, pill radius. Gerçek menü/kategori/ürün/export durumları artık aynı bileşeni kullanır. Landing illüstrasyonu bağımsız mock surface olarak korunur.                                                                                                                                                                                                                                        |
| Toast                                                 | toast.module.css                                     | Mevcut renk/icon/title/description/close state'leri ve responsive yüzey. Konum ve responsive kurallar da toast.module.css sahibindedir. Mevcut timer/pause ve onDismiss davranışı değiştirilmedi.                                                                                                                                                                                                                                                        |
| Avatar / AvatarGroup                                  | avatar.module.css                                    | 48px, 12px status işareti, grup overlap; mevcut src/fallback/name davranışı.                                                                                                                                                                                                                                                                                                                                                                             |
| Panel / Card                                          | panel.module.css                                     | Mevcut gerçek section yüzeyleri. Dashboard Panel önceki border0/padding0 grid; QR Card mevcut border/padding/flex ve700px responsive sözleşmesi. Public ProductCard farklı sorumluluk, birleştirilmedi.                                                                                                                                                                                                                                                  |
| DetailTable                                           | components/menu/detail-table.module.css              | Mevcut kategori/ürün grid kolonları, responsive liste yüzeyleri; sırala/drag iş mantığı aynı. Native menü tablosu semantic table olarak kalır.                                                                                                                                                                                                                                                                                                           |
| Sidebar/navigation/tooltip                            | components/dashboard/sidebar.module.css              | Rail, expansion, active, tooltip, mobil drawer, reduced-motion ve plan kimliği aynı sahibinde. Foundation dashboard-shell layout global kalır.                                                                                                                                                                                                                                                                                                           |
| Popover/özel kompozisyonlar                           | product-flags/category-picker/sortable module'leri   | Mevcut event/focus/pagination/selection akışları; gerçek ortak olmayan sorumluluklar tek yeni Popover'a zorlanmadı.                                                                                                                                                                                                                                                                                                                                      |
| AssetUpload/ImageEditor                               | kendi feature module'leri                            | Native file gizleme, crop grid, stage/controls ve asset yüzeyleri; renk/işlem algoritması aynı. AssetGrid iki mevcut layout çağrısını paylaşır.                                                                                                                                                                                                                                                                                                          |
| Onboarding/Logout/Feedback/QR                         | kendi feature module'leri                            | Onaylı özel kompozisyonlar ve layout kendi sahibine taşındı; genel Button'un yeni sayfa varyantları oluşturulmadı.                                                                                                                                                                                                                                                                                                                                       |

## Renkler ve istisnalar

Yeni sabit renk veya palet yok. Mevcut hover/state/shadow tokenları korunur.
Müşteri/QR/PDF/marka renkleri dashboard renklerine eşlenmez. Restoran/QR Button
ölçü/radius/font sapmaları ve Select10px/özel padding override'ları ortak
sözleşmeye dönüştürülür; kullanıcının mevcut özel beyaz/border eşlemeleri korunur.

Global ve sayfa CSS Module ortak kontrol görünümünde kalan on bir tam istisna
[ui-style-exceptions.json](ui-style-exceptions.json) içindedir: özel domain
method/DNS kontrolleri, sosyal bağlantı eklemedeki korunan renkler ve Bahçe dil
butonunun özel müşteri sunumu; landing illüstrasyonu/mobil eylemlerindeki üç mevcut stil kaydı. Bunlar genel variant ilanı değildir. Selector,
media koşulları ve deklarasyon listesi sabittir; değişiklik ya da yeni istisna
somut tasarım gerekçesi gerektirir. Aşama3.1 domain Input istisnası ayrıca
Input sahiplik testinde kilitlidir. Native billing/QR kontrollerinin yerel
kompozisyonları kendi sahiplerinde kalır.

## Kalıcı denetim

`npm run style:check` ve `npm test` içindeki ownership testleri yeni global
Button/Select/Dialog/Dropdown/Toast/Badge/Avatar iç görünüm override'larını
reddeder; width/flex/margin/placement layout olarak serbesttir. Input/Textarea
ayrı dar denetime tabidir. Stale istisna da hata verir. Bunlar statik CSS
kontrolleridir; bütün JSX inline style'larını veya her semantik selector
kombinasyonunu anlayan bir genel linter iddiası yoktur.

Yeni UI'dan önce mevcut ortak API araştırılır. Yeni varyant ancak birden fazla
sayfaya taşınabilir, belgeli ihtiyaç için eklenir; per-page variant üretilmez.

## Doğrulama sınırları ve davranış çelişkisi

Gerçek mevcut hesapta menü, restoran, QR, ürün/kategori popover, navigation ve
Bahçe müşteri ürün dialogu kontrol edilir. İzole matrix gerçek komponentleri
kullanır; Next Image/Link ve çeviri provider fixture'ları yalnız bu izole
ortamın altyapısıdır, gerçek navigation/medya kabulü yerine geçmez.

Kabul edilmiş D1–D4 (gerçek Classic light/dark search, yeni hesap onboarding,
Pro saat/kapalı gün ve özel domain dialogu) sürer. Plan/veri/kullanıcı üretilmez.
Bu alanları etkileyen yeni görsel kararlar erişim veya eşdeğer referans gerektirir.

Eski Design System belgesindeki “hata toast otomatik kaybolmaz” cümlesi mevcut
Toast implementasyonuyla çelişir: kaynak tüm varyantlar için 3000ms timer
kullanır ve hover/focus'ta durdurur. Bu aşamada bildirim işlevini değiştirmemek
için mevcut timer korundu. Hata bildiriminin kalıcılığı ayrı ürün/davranış
kararıdır; stil standardizasyonu kapsamında sessizce değiştirilmedi.

## Aşama 4 sayfa uygulamaları

- `SettingsLink` (`components/settings/settings-link.tsx`): Settings ve Operations navigasyonunun mevcut link/ikon/başlık/açıklama yüzeyi; yalnız blue/purple mevcut tonları. Gerçek Next Link semantiğini korur. `SettingsAction` aynı module yüzeyini native submit button ile paylaşır; çıkış satırının ikon, başlık, açıklama, chevron ve responsive ölçüleri diğer ayar satırlarıyla aynıdır. Form action korunur.
- `EmptyState` (`components/ui/empty-state.tsx`): mevcut section tabanlı boş/hata yüzeyi, mevcut `compact` yoğunluğu. İçerik, heading hiyerarşisi, aria/role/ref ve eylemler çağıranda kalır; reload veya veri işlemi üretmez.
- Dashboard'daki 11 eski buton bağlantısı mevcut `ButtonLink` API'sini kullanır. `ui-button-link` link sunumunun alt çizgisini ve 16/24 regular tipografisini sahiplenir; yeni bir varyant değildir. Müşteri iletişim/preview bağlantıları ve erişilemeyen Pro import kompozisyonu bu geçişe zorlanmaz.
- Yayın paneli durumları ve öne çıkan ürün etiketi mevcut Badge'i kullanır. Yayın düğmesinin disabled durumu standart Button opacity sözleşmesine bağlıdır; validation/disabled koşulları aynıdır.
- Sahiplik denetimi eski `menus-status-badge`, `publication-submit`, `domain-connect-button` alias'larını da denetler. Aşama 4'te bulunan üç mevcut domain kuralı D4 olarak tam imzayla kilitlidir; onaylı yeni varyant değildir. Önceki sekiz istisnanın kapsamı genişletilmemiştir.

Sayfa bazında sonuçlar ve kalan sınırlar: [Aşama 4 denetimi](page-design-system-audit.md).

`ButtonLink.prefetch`, mevcut client Link kullanımının prefetch opt-out bilgisini korur; document navigation anchor'ına iletilmez.

## Aşama 5 — mevcut API'leri koruyan stil temizliği

`Select`, `Toast`, `CategoryPicker` ve `MenuFeedbackProvider` aynı public API/state/interaction sözleşmesini sürdürür; yalnız mükerrer veya sonradan koşulsuz ezilen CSS deklarasyonları temizlenir. Feedback root'u tek sahibin tek base selector'ını kullanır; yüksek specificity ile global override bastırılmaz. Toast3000ms timer çelişkisi bu aşamada değiştirilmez.

`CurrencyInfo` native bilgi düğmesinin24px ölçü/focus/tooltip görünümü kendi CSS Module'ündedir; dialog açma/kapama callback'leri aynı. Dialogun legacy çerçeve deklarasyonları kapsamlı bir görünüm kararı alınmadan taşınmaz. Bütün mevcut kilitli istisnalar ve renk sorumluluk envanteri korunur.

## Menü demosu ve geniş önizleme — 17 Ekim 2026

Kullanıcının ürün demosu isteğiyle Dialog'un `appearance="preview"` API'si
720px genişlik, 24px radius, sıfır iç padding ve viewport'a bağlı maksimum
boyut sağlar. Çerçeve görünümü yalnız dialog.module.css sahibindedir; toolbar ve
scroll alanı feature yerleşimidir. Native modal, Escape ve focus trap korunur.

DemoSidebar, LandingWorkspace'in açılma davranışını kullanan özel bir gezinme
kompozisyonudur. Native button kullanımı incelendi: genişletme `aria-expanded`
ve `aria-controls`, bölüm seçimi `aria-pressed`, dar durumda erişilebilir isim ve
klavye odağı içerir. Bu kontroller ortak Button varyantı değil, gezinme öğeleridir;
shared ui-* hook'larını tekrar etmezler. Reduced motion geçişleri kaldırır.

ProductDemo'nun telefon ve modal görünümleri aynı MenuBrowser/CatalogTemplate
kodunu, aynı örnek içeriği ve seçilen premium template'i kullanır. Menü görünümü
feature CSS'iyle restyle edilmez; telefon yalnız scroll viewport sağlar.
Modal açıldığında arka plandaki kopya unmount edilir; sabit menu/product dialog
ID'leri çakışmaz. Örnek veri kullanıcı hesabına yazılmaz. Menü/Tasarım/QR üst
sekmeleri kaldırıldı; tüm bölümler sidebar'dan erişilebilir. Önizleme varsayılanı
Editorial, diğer premium seçenekler Bistro ve Garden'dır.

Demo düzeltmesi: Dar sidebar etiketlerinin intrinsic genişliği sıfırlanır;
nav/button min-width:0 ve width sınırları hover yüzeyini ray içinde tutar.
Wordmark'ın görünür sembolü ile 22px ikonlar aynı merkezde hizalanır.
`MenuBrowser.embedded` yalnız görsel önizleme yerleşimi içindir: catalog sayfası
viewport yüksekliği yerine 510px minimumla içeriğe göre uzar; Garden kapağı
bu bağlamda 360px minimum kullanır. Sağ demo içinde ayrı scroll yoktur.
Kullanıcının ince ayırıcı isteği catalog sahibinde editorial kategori çizgisini
2px'ten 1px'e indirir; aynı şablon önizleme ve gerçek sayfada tutarlıdır.
Vejetaryen etiketi yalnız sentetik örnek menü verisinden çıkarıldı.

Son kullanıcı isteğiyle “Tam menüyü önizle” eylemi ve ayrı müşteri menüsü
modal akışı kaldırıldı. Yalnız bu akış için eklenmiş Dialog preview görünümü
ve feature modal stilleri de kaldırıldı. Sağdaki canlı şablon önizlemesi ve
adım adım demodaki “Sonraki adım” korunur.

## Ortak genel site üst alanı

Ana sayfa ve tüm MarketingPage route'ları aynı sunucu `SiteChrome` bileşenini
kullanır. Her istekte doğrulanan Supabase kullanıcısı varsa restoran logosu veya
Dine işaretiyle dashboard bağlantısı; anonim veya geçersiz oturumda ortak giriş
ve kayıt eylemleri gösterilir. Desktop ve mobil gezinme aynı accountContent'i
alır. Banner her iki route ailesinde de aynı bileşen, çeviri ve CSS sahibindedir.
Ana sayfanın eski oturum/logo sorgusu ve banner/account görünüm kopyası kaldırıldı.

SiteShell'in chrome slot'u gerçek route'ta SiteChrome alır; oturumsuz izole
komponent fixture'ı ortak banner/header'ın anonim görünümünü kullanır.
Testler sunucu bileşeninde anonim/geçerli/reddedilmiş oturumu, logo hatasında
fallback'i ve route'lar arasında aynı banner/nav görünümünü kapsar. Gerçek
kullanıcı oturumu oluşturulmaz ve hesap verisine yazma yapılmaz.

## Genel site profil menüsü

Profil işareti ortak Dropdown'un opsiyonel `avatar` içeriğini kullanır. Bu
trigger'ın 44px dairesel görünümü dropdown.module.css sahibindedir; eski
site.accountMark görünümü kaldırılmıştır. Mevcut normal Dropdown trigger'ı ve
ArrowUp/Down, Home/End, Escape, dışarı tıklama ve odak geri dönüşü korunur.

SiteAccountMenu masaüstü ve mobilde aynı hesap eylemlerini sunar: Kontrol paneli,
Menülerim, Hesap ayarları, Yardım merkezi ve Çıkış yap. Navigasyon Next router
üzerinden gerçek route'lara gider. Çıkış mevcut `logout` Server Action'ını
çağırır; işlem sırasında trigger devre dışıdır, hata kullanıcıya gösterilir.
Logo yüklenemezse Dine simgesine dönülür. Fixture testindeki çıkış işlemi yalnız
bellekte DOM işareti yazar; hiçbir gerçek kullanıcı oturumu sonlandırılmaz.

### Ayarlar satırı hover davranışı

Kullanıcı isteğiyle ayarlar bağlantıları ve çıkış eylemi normal durumda şeffaftır; hassas işaretçi hover durumunda aynı `--ui-action-light` zemini gösterir. LogoutOption, SettingsAction üzerinden ayar satırlarının ortak yüzeyini kullanır. Sayfaya özgü hover değişkeni ve metin rengi override kaydı kaldırıldı; kalan yerleşim sözleşmesi korunur. Klavye focus halkası değişmez.

### Galeri plan rozetleri

`components/ui/plan-badge.tsx` QR ve menü şablonu galerilerinin ortak Free/Pro
rozetidir. Mevcut QR görünümündeki 24px radius, 6px/14px padding ve 12px yazı
korunur; Free sidebar zeminini, Pro mavi tokenı kullanır. Konumu galeriler yönetir:
QR'da sağ üst, menü şablonunda sol üst 12px. Menü kartının altındaki eski tier ve
üyelik uyarısı kaldırılmıştır. Native radio disabled/checked ve plan kontrolü
korunur; rozet, erişilebilir kart etiketinin parçasıdır.

### Galeri plan filtreleri

`GalleryPlanFilter` menü şablonları ve QR galerisi için aynı All/Premium/Free
kontrolünü kullanır. Mevcut ortak Button varyantları ve aria-pressed korunur;
grup yüzeyi bileşenin CSS Module'ündedir. 19 Ekim 2026 kullanıcı düzeltmesiyle dış radius, Medium buton radius tokenı + 4px iç boşluk olarak hesaplanır (12 + 4 = 16px); eski 28px pill kaldırılmıştır. Sayılar tüm katalogdan
hesaplanır; QR'da All 7, Premium 6, Free 1'dir. Filtre yalnız görünen kartları
değiştirir, ücretli erişim kararını veya seçilmiş menü tasarımını değiştirmez.

## Üyelik ve hesap yaşam döngüsü — 17 Ekim 2026

PlanAction gerçek ButtonLink üzerinden oturum/plan hedefini üretir. Yasal onaylar
Checkbox, kod girişi Input, kapanış teyidi Dialog ve işlemler mevcut Button
varyantlarını kullanır. AccountLifecycle'daki iki native hidden input görsel
kontrol değildir; yalnız sunucuda tekrar doğrulanan işlem ve challenge kimliğini
taşır. Yeni global renk, kontrol varyantı veya görünüm istisnası eklenmedi.

## Ortak toast altyapısı — 19 Ekim 2026

Kullanıcı isteğiyle bütün toastların tek görünüm, yerleşim ve davranış sahibi
`components/ui/toast.tsx` / `toast.module.css` oldu. Desktop sidebar dar/geniş
ofsetleri ve mobil safe-area kuralları bu module'de; dashboard/sidebar/feature
CSS toastı override etmez. Geniş sidebar açıkken toast genişliği kalan viewport'a
sığar. Default dahil bütün varyantların padding'i aynıdır; başarı/hata ikonları
ve semantik renkleri korunur.

`ToastProvider`, `app/dine/layout.tsx` içinde LocaleProvider altında bir kez
mount edilir. İşlemler `useToast()(message, error?)` ile yalnız mesajı ve hata
bilgisini iletir; başlık, çeviri, yenileme eylemi ve tek aktif toast ortak
sağlayıcıdadır. Menü mutation hook'u aynı API'yi kullanır; alan hatalarının
inline kalması korunur. Yeni mesaj öncekinin yerini alır ve süreyi sıfırlar;
route alt ağacı remount olduğunda bildirim kaybolmaz. Tüm varyantlarda mevcut
3000ms timer, hover/focus pause ve tıklayarak kapatma davranışı korunur.

Eski feedback wrapper/CSS kaldırıldı. Yenileme düğmesinin eski 32px minimum ve
6px/12px padding ölçüsü Button sahibindeki genel `size="compact"` API'sine
aktarıldı; toast içinde Button görünüm override'ı yoktur. Sidebar mobil toast
ve feedback Button policy borçları kaynakları kaldırıldığı için elle silindi;
policy kapsamı genişletilmedi, baseline yenilenmedi.

Doğrulama: Beş viewport'ta (1440/820/800/390/320) dar/geniş sidebar için aynı
host/konum, başarı-hata mesaj değişimi, tek aktif toast, çocuk ekran remount'u,
kapatma, tekrar mesajda timer sıfırlama ve hover/klavye focus pause toplam altı
izole browser testiyle geçti. Tasarım sistemi browser paketinin tamamı 121/121
geçti. Ortak komponent/sahiplik kontrollerinde 25 test,
lint, TypeScript ve production build başarılı; değişen dosyalar format kontrolünden
geçti. Gerçek dashboard ve menü route'ları mevcut oturumla salt okunur açıldı;
gerçek veri işlemiyle toast tetiklenmedi. Genel `style:check` ve dört unit guard
assertion'ı mevcut `.auth-visual-logo .app-logo` compat kaydına; genel format
kontrolü değiştirilmemiş sekiz dosyaya takılıyor. İlgisiz kaynaklar ve baseline'lar
bu görevde düzeltilmedi.

Geliştirme ortamında `/dine/dashboard?toastPreview=1` ortak hostta örnek bir
başarı toastı açar. Yalnız bu önizlemenin otomatik kapanması kapalıdır; kullanıcı
kapatabilir ve gerçek işlem sonucu örneğin yerini alır. Production ortamında
parametre etkisizdir; normal bildirimlerin 3000ms davranışı değişmez.

## Ortak buton tasarımı — 19 Ekim 2026

Güncel kaynak [buttons.md](buttons.md) ve kullanıcının `04 - Buttons.svg`
dosyasıdır. Button/Link/Surface dört boyut paylaşır; varsayılan Medium40,
Small32/Large48/XL56. Eski sayfa/feature Button görünüm sapmaları ve bunların
istisnaları kaldırılmıştır. İkonlar da boyut tokenını kullanır; toast, onboarding,
QR ve domain akışları aynı aileyi kullanır. Önceki bu belgede geçen korunmuş
Button40/16-radius/compact ölçüleri tarihsel kayıttır. Tasarım sistemi tokenları
ölçülerin sahibidir, Button module görünümü uygular, sayfa yalnız yerleşir.

### Gömülü ödeme çerçevesi — 19 Ekim 2026

`Dialog` için `appearance="embedded"`, Polar'ın güvenli iframe içeriğine ayrılan
viewport boyutundaki çerçevedir. Ortak sahibi border/padding olmadan tam ekran
geometrisini ve mevcut backdrop tokenını yönetir. Standard, notification ve
customer varyantlarının görünümü değişmez. `EmbeddedCheckout`, native modalın
focus/Escape davranışını korur; ödeme işlenirken kapanmayı engeller. Feature
CSS'i ortak Dialog/Button görünümünü override etmez; yükleme/hata kartı ve
iframe yerleşimi kendisine aittir. Kaynak pencere ve origin doğrulaması, süre
sınırı ve kaldırıldığında message listener temizliği feature sorumluluğundadır.

## 20 Ekim 2026 — Form sonuçları

Kullanıcı kararıyla form hata ve onay sonuçları form içinde görünmez;
`FormFeedback` ortak `ToastProvider` üzerinden bildirim üretir. Alanların
`aria-invalid` ve gizli hata açıklamaları korunur. Dialog'lar `useToastLayer`
ile native modal alt ağacını bildirir; provider toast'ı bu hedefe portal eder.
Toast manual popover ile üst katmanda kalır, modal açıkken de etkileşimlidir.
Kapanışta hedef uygulama köküne döner. Yükleme/durum içeriği ve form yardım
metinleri işlem sonucu bildirimi olarak kullanılmaz.

## 20 Ekim 2026 — Switch, seçim ve hareket

Kullanıcının yeni kararıyla Checkbox varsayılan olarak 36×20 switch kalır;
`appearance="checkbox"` 18×18 kare seçimdir. Ürün toplu/satır seçimi, dışa
aktarma seçimleri, dil/etiket çoklu seçimi ve açık onay kutuları kare görünümü
kullanır. Gerçek ayar açma/kapatma kontrolleri switch kalır. Kare görünümde
role checkbox, switch görünümünde role switch vardır; native input/ref,
klavye, disabled, form ve indeterminate korunur. Checkbox kendi native
input'unu render eder; Input'un nativeControl tabanı görünümünü ezmez.
Kapalı track ve beyaz thumb farklı tokenlardan gelir.

Çalışma saatlerinin sahibi business-settings-fields: her gün tek Select ile
Saat aralığı / 24 saat açık / Kapalı seçer. Kapalı ve all_day birlikte
üretilemez; saatler mod değiştirirken korunur. Kayıt API'si değişmez. Eski
çelişkili kayıt yalnız formda kapalı olarak gösterilir, veritabanına otomatik yazılmaz.

AnimatedDetails native details/summary erişilebilirliğini koruyarak her iki yönde
240ms yükseklik animasyonu yapar; hızlı ters tıklama devam eden hareketi iptal
eder. Dashboard başlangıç adımları, site FAQ ve müşteri menüsü araçlarında
paylaşılır. SmoothScrollLink hash/odak davranışını korur. Dialog, Dropdown,
Select ve seçim paneli giriş hareketi kendi module'ündedir. Button basma ve
switch geçişleri de sahiplerindedir. Reduced-motion tercihi bu hareketleri
kapatır. PageLoading görünümü kendi module'ünde; 64/240px sidebar ofsetiyle
kalan beyaz alana ortalanır, <=800px mobilde viewport'u ortalar.

Ürün select-all, DetailTableHead'in ilk hücresinde Sıra'nın solundadır;
görünür ayrı etiket kaldırıldı, erişilebilir adı korunur. Kısmi seçim çizgiyle
gösterilir. Mobilde seçim ve sıra başlığı erişilebilir kalır.

## 20 Ekim 2026 — Liste yoğunluğu ve bağlantı tutarlılığı

Kullanıcının ekran görüntüleri ve açık isteğiyle kategori/ürün DetailTable
satırlarının dikey padding'i 24px'ten 12px'e, iki satır arasındaki grid gap'i
16px'ten 8px'e indirildi. Yatay gap 16px ve Small32 sıralama kontrolleri korunur.
Ürün görsel kolonu 104px yerine gerçek görselle aynı 64px; işlem kolonu üç
buton yerine ortak Dropdown'un 40px ikon düğmesidir. Kolonlar başlık ve satırda
aynıdır. Düzenle ürün editörüne gider; Çoğalt mevcut işlem ve plan sınırını,
Sil mevcut onay dialogunu kullanır. Mobilde mevcut wrap ve klavye sıralaması sürer.

ProductFlags içindeki görünür/mevcut/öne çıkan alanları, etiketlerle aynı
`appearance="checkbox"` API'sini kullanır. Native name/defaultChecked ve
FormData davranışı değişmez. Diğer ayar switch'leri bu kararın kapsamında değildir.
Hesap menüsündeki çıkış seçeneği diğer seçenekler gibi ghost görünümündedir.
Dashboard başlangıç adımlarının başlıkları mevcut black tokenına bağlandı.

Landing'in `.details` ve `.account` metin linki renk kuralları ortak buton
ailesini dışlar; böylece mavi ButtonLink normal/hover/pressed durumlarında
beyaz yazısını kendi sahibinden alır. Site ve çerez bildiriminin düz linkleri
çevre rengini kullanır; hover alt çizgisi ve klavye focus işareti korunur.
Tarayıcı fixture'ı native checkbox gönderimini, mobil/desktop liste yoğunluğunu,
ürün menüsünün klavye davranışını, edit yönlendirmesini ve silme onayını
backend'e yazmadan doğrular. Gerçek dashboard route'u mevcut anonim yerel
context'te girişe yönlenir; bu fixture gerçek hesap kabulü değildir.

## 20 Ekim 2026 — Tek mobil site menüsü

Kullanıcı isteğiyle <=900px site navbarında yazılı “Menü +” details kontrolü
kaldırıldı. SiteAccountMenu mobil modda ortak Dropdown'un 40px menü ikonlu
trigger'ını kullanır. Site bağlantıları ve oturum açıksa hesap işlemleri tek
listeye eklenir; içeride ikinci Dropdown veya hesap avatarı bulunmaz. Ziyaretçi
aynı listede yardım, giriş ve kayıt işlemlerini görür. Yardım bağlantısı bir kez
yer alır. SiteChrome mevcut hesap sonucunu signedIn boolean prop'uyla iletir;
yeni auth sorgusu eklenmez. Desktop hesap menüsü korunur.

Panelin radius, padding, shadow, row, hover/focus, Escape ve viewport içinde
kaydırma davranışları ortak Dropdown sahibinden gelir. Eski mobileNav panel
stilleri kaldırıldı; site modülü yalnız responsive gösterim ve navbar yerleşimini
yönetir. Test matrisi 320/390/768px, anonim/mevcut hesap, tek panel, ikon-only
trigger, düz seçenek sırası, End/Escape ve dışarı tıklamayı kapsar.

## 20 Ekim 2026 — Mobil ikon yönü ve sabit navbar

Kullanıcının seçtiği `Interface_essential_Menu-1_Outlined` mobil navbar
ikonudur; Dropdown'un `iconRotation={90}` API'siyle yatay menü çizgilerine
döndürülür. Dönüş yalnız trigger ikonuna uygulanır; seçenek ikonları etkilenmez.
Diğer Dropdown kullanımlarında varsayılan yön 0'dır.

SiteHeader kendi module'ünde `position: sticky; top: 0` kullanır. Navbar mobil
ve desktop'ta ekranın üstünde kalır, duyuru bandı normal akışta kayar. Ortak
surface tokenı arka plandaki içerikle örtüşmeyi önler; z-index 40, çerez ve
popover katmanlarının altındadır. Testler ikon kaynağını/yönünü, scroll sonrası
header konumunu ve sabit navbar altındaki mobil dropdown'u doğrular.

## 20 Ekim 2026 — Masaüstü hesap ikonu

Kullanıcı açıklamasıyla yalnız sağ üstteki hesap/restoran logosu kaldırıldı.
SiteAccountMenu masaüstünde de `Interface_essential_Menu-1_Outlined` ve
`iconRotation={90}` kullanır. Soldaki Dine logosu, yatay site bağlantıları ve
masaüstü hesap menüsünün seçenekleri korunur. Mobil tek liste davranışı aynı
kalır. Mobil/desktop testleri tetikleyicide görsel/logo bulunmadığını, ikonun
kaynağını ve dönüşünü, klavye gezinmesini ve hesap işlemlerini doğrular.

## 20 Ekim 2026 — Navbar menü butonu şeffaflığı

SiteAccountMenu `triggerVariant="ghost"` kullanır. Dropdown bu kontrollü
prop'u trigger Button'a aktarır; verilmezse mevcut light/white varsayılanları
korunur. Böylece yalnız navbar menü butonunun normal arka planı şeffaftır;
ortak ghost hover, focus ve pressed davranışı korunur.

## 20 Ekim 2026 — Yalnız navbar ikonunun 20px olması

SiteAccountMenu `triggerIconSize={20}` kullanır. Dropdown yalnız trigger
Icon'a bu ölçüyü aktarır; Icon'un `inheritButtonSize={false}` kontrollü API'si
sabit ölçüyü buton boyutundan bağımsız uygular. Varsayılan inheritance korunur;
diğer butonlar ve dropdown seçenek ikonları kendi mevcut ölçülerinde kalır.
Navbar düğmesi Medium40, ikonu 20×20px ve 90 derece dönük kalır.

## 21 Ekim 2026 — kontrol ve metin bütünlüğü

Kullanıcının tüm uygulamada tutarlı tipografi isteği, normal Input/Textarea/
Select/disclosure'ı medium Button ile14/22 ve12px radius sözleşmesinde birleştirir.
Token sahibi `styles/tokens.css`; görünüm sahipleri mevcut CSS Module'leridir.
Select option14/22, compact Select12/20/8px radius, large Input16/22/14px radius
kullanır. Floating dış çerçeve56/16px; customer menü search16/24/16px görünümü
korunur. Input'un varsayılan dekoratif ikonu16px'dir.

Text `default` artık14/22'dir; açıkça seçilen `p`16/24 kalır. Dashboard'un
miras alınan metni14/22'dir. Yönetim sayfa başlıkları24/32/bold; bölüm başlıkları
20/28 ve yardımcı metinler12/20 ölçeğine bağlanır. Üyelik/fatura/alan adı,
restoran/QR, menü/varlık yönetimi ve dashboard sahiplerinde ara font ölçüleri
merkezi tipografi tokenlarını kullanır. Pazarlama ve müşteri şablonları kendi
tasarım sorumluluklarını sürdürür.

Bu açık tasarım kararı `contracts.spec.ts` içinde yalnız ilgili adlandırılmış
kontrollerin font/line-height/radius beklentilerini değiştirir. Computed baseline,
policy ve istisna envanteri yeniden üretilmez. `live-search.spec.ts` aynı12px
radius ve14px metin beklentisini bütün liste filtrelerinde denetler.

## 21 Ekim 2026 — mobil başlık eylemleri

Kullanıcının mobilde metin yerine ikon isteğiyle Button `mobileIcon?: IconName`
API'si eklendi. <=600px'de mevcut boyut tokenının kare ikon butonunu kullanır;
etiket görsel olarak gizlenir, erişilebilir isim DOM/aria-label ile korunur.
Desktop metni aynı kalır; yalnız mobil için eklenen ikon desktop'ta gizlidir.
Mevcut `icon` varsa tekrar ikon üretilmez. Dropdown aynı API'yi tetikleyiciye
aktarır. Menü İşlemler, Yeni menü, kategori Düzenle/Sil bu kontrollü API'yi
kullanır; callback, native dialog ve keyboard/focus akışları değişmez.

## 21 Ekim 2026 — bağımsız buton ikon ölçüsü

Mobil navbar menü ikonu için kullanıcı16→20px istedi. Button `iconSize="large"`
API'si ikon/SVG/spinner ölçüsünü20px seçer; mevcut buton yüksekliği ve tıklama
alanı korunur. Varsayılan ikon ölçüleri ve diğer Button kullanımları değişmez.
Görünüm Button sahibindedir; sidebar CSS'ine shared kontrol override'ı eklenmez.

### Dropdown açılış odağı

Dropdown ilk/son seçeneğe ve kapanışta tetikleyiciye odak verirken
`preventScroll: true` kullanır. Native top-layer popover içinde odak almak,
Safari'de tablonun kaydırılmasına ve ardından panelin yeniden sola
konumlanmasına yol açmamalıdır. Ok tuşlarıyla liste içi gezinmenin normal
kaydırma davranışı korunur. 390/1440px testleri açılış odağını ve 1,2 saniye
sonra tetikleyici/panel yatay konumunun sabit kaldığını kontrol eder.

Dropdown paneli `document.body` portalında native top layer olarak açılır.
Böylece Safari'de tablo hücresinin konumlandırma/çizim bağlamı paneli etkilemez.
Portal dış tıklama ve blur kontrollerine dahildir; Escape ve odak iadesi korunur.
Açılış efekti yalnız opacity kullanır; transform değişimi yoktur. Önceki
reduced-motion testine ek olarak animasyon açıkken tablo hücresinde bulunan
trigger'ın panel hizası 1,2 saniye boyunca kontrol edilir. Chromium ve WebKit
kontrolleri gerçek oturumlu Safari kabulünün yerine geçmez.

### Mevcut sayfaya tekrar gezinme

Ortak `components/navigation/link.tsx` içindeki Link ve ApplicationAnchor,
normal sol tıklamada hedef URL tarayıcının mevcut URL'siyle tamamen aynıysa
gezinmeyi iptal eder. Böylece Sidebar, marka bağlantıları ve ButtonLink
aynı davranışı paylaşır. onClick callback'i çalışır; örneğin mobil çekmece
kapanabilir. Query değişikliği, hash/bölüm bağlantısı, download, farklı target,
modifier tuşları ve başka adrese gezinme korunur. Aktif üst gezinme işareti
alt sayfadan üst sayfaya dönüşü engellemez; karşılaştırma gerçek href ile yapılır.
Bu davranış router.refresh veya veri kaydetme sonrası router çağrılarını değiştirmez.
İzole testler ortak/özel host path çözümü, taslak korunması, Enter aktivasyonu
ve tarayıcı bağlantı istisnalarını kontrol eder.
