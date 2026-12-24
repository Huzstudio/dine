# Input / Textarea sözleşmesi — Aşama 3.1 ilk grup

Bu belge `docs/design-system.md`, `design-system-source.json` içindeki Inputs
referansları ve mevcut token mimarisini esas alır. Yeni palet veya tasarım dili
tanımlamaz. **Aşama 3.1'in bütün kullanım alanları tamamlanmış değildir.**

## Bileşen sahipliği

`components/ui/input.module.css`, metin Input ve Textarea'nın taban görünümü,
placeholder/disabled/focus/error/success durumları, ikonlu shell ve floating
label stillerinin sahibidir. Input ve Textarea bu modülü doğrudan kullanır.
Mevcut `ui-input`, `ui-textarea`, shell class adları uyumluluk için korunur.
Sayfa yerleşimi ve form validation akışı bileşenin dışındadır.

Merkezi değer kaynağı `styles/tokens.css` değişmedi. Font ölçüleri mevcut
`--text-p-size`, `--text-p-line-height`, `--text-tiny-size`; kontrol renkleri
mevcut semantic tokenlar üzerinden gelir. Yeni token, size veya variant yok.

| Özellik        | Sözleşme                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------ |
| Normal Input   | Responsive genişlik, 40px yükseklik, 16px radius, 1px ortak border, 7px/16px padding             |
| Typography     | Manrope 16/24 regular; font ailesi uygulama temelinden miras alınır                              |
| İkonlu Input   | 24px varsayılan ikon, 16px gap, ortak 16px shell radius ve yatay padding                         |
| Floating label | 56px toplam yükseklik; 6px dikey shell padding; 12/18 label; 24px iç input                       |
| Textarea       | Aynı border/radius/typography; min-height 112px, 12px dikey padding, native rows ve dikey resize |
| Focus          | Mevcut 2px outline / 3px offset korunur; ikonlu shell focus-within kullanır                      |
| Disabled       | Mevcut disabled yüzey/metin tokenları ve native disabled/fieldset davranışı                      |
| Error/success  | Mevcut `--ui-border-error` / `--ui-border-success`; error öncelikli                              |

Figma kaynak özetindeki 40px toplam yükseklik ile 12px dikey padding çelişkisi,
ana Design System belgesindeki mevcut 7px native input uyarlamasıyla çözülmüş
referanstır. Bu aşamada yeniden yorumlanmadı. İkonlu shell focus rengi mevcut
black tokenı, düz alan focus rengi mevcut focus-ring tokenıdır; belgelerde bu
ikisini birleştiren karar yoktur. Sessiz renk değişikliği yapılmadı. Yeni hover
veya active rengi uydurulmadı.

## Props ve davranış

Input API değişmedi: native input/ref özellikleri, `icon`, `endIcon`,
`iconSize`, `status`, `floatingLabel`. Etiketi form sağlar; floating label native
label ile input'u sarar. Dekoratif ikonlar ekran okuyucudan gizlidir.

Textarea native API'sine yalnız `status?: 'default' | 'success' | 'error'`
eklendi. Input ile aynı şekilde `aria-invalid=true|'true'` veya error status
hata görünümünü önceler. `grammar`/`spelling` gibi diğer ARIA değerleri korunur.
`status` DOM'a bilinmeyen attribute olarak aktarılmaz; `data-status` kullanılır.
Name, id, form, required, pattern, rows, maxLength, controlled/uncontrolled
value, ref ve handler'lar korunur. Validation ve business logic değiştirilmez.

Checkbox/radio/range/file/color, mevcut Input API'sinde native kullanım olarak
korunur. Henüz metin alanının CSS Module'üne geçirilmez. Select de eski
`ui-input` tabanına bağımlıdır. Bu kullanımlar için eski global değerleri koruyan
geçici `:where(...)` kapsamı vardır; `:where` specificity eklemez. Select ve bu
native kontrollerin standardizasyonu yapılmış sayılmaz.

## Bilinçli düzeltmeler

- Restoran metin alanları: radius 10→16, border mevcut özel renkten ortak
  tokena, desktop font 14→16. Textarea line-height 21→24; rows=4 alanının
  yüksekliği 112→122 olur ve alt içerik desktop'ta 10px ilerler.
- QR bağlantı Input'u: radius 10→16, ortak border, desktop font 13→16.
- Restoran/QR mobil metin alanlarını yamayan font override'ı devreden çıkar;
  komponentin 16px tabanı kullanılır. Native tipler ve Select eski görünümünü korur.
- Sosyal metin alanlarının mobil 12px font/12px yatay padding override'ı
  kaldırılır. Restoranın mevcut mobil fontu 16px kalır; iç padding 12→16 olur.
- Floating label: inline baseline taşması giderilir; ölçülen 56.5px → belgelenen
  56px. Diğer ikonlu alanlar 40px kalır.

## Açık kalan Aşama 3.1 işleri

Bu ilk grup, tüm page override'larının kaldırıldığı iddiasında bulunmaz.
Aşağıdakiler envantere alındı; kontrolsüz yeni varyant kabul edilmedi:

- Alan adı birleşik alanı: dış suffix, border/focus/availability sahipliği ve
  iç input padding'i. Kontrollü bir birleşik alan sözleşmesi ve güvenli baseline gerekir.
- PriceInput: currency slot'u ve iç padding. Form parse/validation davranışına
  dokunmadan komponent sahipliği değerlendirilmeli.
- Public search: mevcut 48px yükseklik ve dark customer tema renkleri.
  Kullanılan Bahçe önizlemesinde bu Input render edilmez; klasik/dark gerçek
  kullanım için güvenilir referans yok. Tema renkleri korunur, 48px otomatik
  onaylı varyant sayılmaz.
- Auth focus offset'i, mobil onboarding sosyal yerleşimi, product textarea
  min/max sınırları ve filtre ikon tonu. Mevcut sayfa override'ları ayrıca
  takip edilir; bunların hepsi bu ilk grupta çözülmüş sayılmaz.
- Pro planla açılan çalışma saatleri ve yeni hesap onboarding akışlarının
  gerçek ekran durumları bu mevcut test hesabıyla doğrulanmadı.

Bu alanlarda riskli değişiklik öncesinde kullanıcı tarafından yetkilendirilmiş
görsel referans veya yeterli eşdeğer doğrulama gereklidir. Yeni hesap açılmaz,
plan/veri değiştirilmez ve CAPTCHA atlatılmaz. Bu açık işler kapanmadan Aşama
3.2'ye geçiş önerilmez.

## Doğrulama yöntemi

30 kullanım dosyası / 63 JSX çağrısı ve 60 ilgili CSS kuralı değişiklikten önce
envantere alındı. Gerçek mevcut test hesabıyla localhost restoran, QR, menü
filtreleri ve menü düzenleme dialogu desktop/mobil kayıtları karşılaştırılır.
İzole ortam gerçek bileşenleri, mevcut CSS'i ve fontu kullanır; uygulamaya yeni
preview rotası veya bağımlılık eklenmez. İzole ortam gerçek ekran testi yerine geçmez.

Yeni sekiz unit sözleşme testi `npm test` içine dahildir. Native props/ref,
handler aktarımı, ARIA/error önceliği, floating label/ikon markup'ı, Textarea
state API'si ve sabit renk/important eklenmemesi denetlenir. Tarayıcıda label ve
ref focus, controlled onChange, maxLength, native required ve disabled fieldset
kontrol edilir. Teknik ve görsel sonuçlar Aşama 3.1 sonuç raporunda kayıtlıdır.

## Aşama 3.1 kontrollü devam — onaylı ölçüler ve kompozisyon

Kullanıcı, mevcut Classic search 48px yüksekliğinin ve product Textarea
128–240px sınırlarının korunmasını ve ortak API ile belgelenmesini açıkça
onayladı. Yukarıdaki ilk grup API/açık iş listesi tarihsel kayıttır; bu bölüm
son durumu açıklar. Aşama 3.1 bütünüyle kapanmış değildir.

| API                   | Varsayılan | Sorumluluk                                                                                                                                                                                                             |
| --------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Input `controlSize`   | `default`  | `default`: 40px; `large`: 48px (ikonlu shell iç kontrolü 46px). Native HTML `size` özelliği değişmez. Floating label'ın kendi 56px sözleşmesi korunmalıdır; large ile birlikte kullanılmaz.                            |
| Input `surface`       | `default`  | `customer`: mevcut `--public-text` / `--public-surface` mirası; token fallback'leri mevcut ortak değerlerdir. Mevcut Classic dark kullanımı seçer, light kendi eski rengini korur. Disabled ortak durumunu korur.      |
| Input `appearance`    | `default`  | `embedded`: birleşik kontrol için bordersız iç alan ve 6px dikey padding; dış frame border ve focus'u sahiplenmek zorundadır. Standalone kullanım için değildir.                                                       |
| Input `endAdornment`  | yok        | Para birimi gibi etkileşimsiz son içerik. Düz Input'ta 48px sağ rezerv ve 16px sağ konum; ikonlu/floating shell'de mevcut flex slot'u. Etkileşimli düğme için kullanılmaz. Açıklama id/ARIA ilişkisini çağıran sağlar. |
| Textarea `heightMode` | `default`  | `default`: min 112px; `bounded`: min 128px, max 240px, overflow-y auto. Native rows/resize ve validation korunur.                                                                                                      |

ProductForm'un üç CountedTextarea çağrısı `heightMode="bounded"` seçer.
CountedTextarea bu görsel seçimi aktarır; sayaç, değer, validation ve handler
kodları değişmez. MenuBrowser yalnız mevcut non-editorial search alanında
`controlSize="large"` seçer; dark durumda `surface="customer"` kullanır.
Müşterinin tema/marka renkleri yönetim paneli paletine eşlenmez.

PriceInput'un parse/format/hidden form değeri akışı değişmez. Currency span'ı
aynı id ve aria-label ile `endAdornment` içine taşınır; görünüm Input'a aittir.
DomainForm özel bir bileşik kontroldür. `domain-form.module.css` dış frame,
suffix ve alanın flex yerleşimini sahiplenir; iç alan `appearance="embedded"`
kullanır. Dış yükseklik 42px, iç yükseklik 40px ve suffix 14px korunur.
Mevcut availability border ve suffix renk eşlemeleri değiştirilmez. Availability
success artık focus ring'i gizlemez; bu erişilebilirlik düzeltmesidir.

Auth için sayfa focus offset'i 2px yerine ortak 3px olur. Birbirini ezen clamp
ve 40px auth height kuralları kaldırılır; uygulanan 40px tabanı değişmez.

### Korunan borç ve doğrulama sınırı

- `app/globals.css`: `.onboarding-domain-field .ui-input` 40px / 6px kuralı,
  mevcut test hesabında kabul testi yapılamayan custom-domain dialoguna da
  uygulanıyor. Birleşik alan modüle taşındı, ancak bu kalan selector tahminle
  kaldırılmadı. Düz custom-domain alanı için ortak 7px padding'e dönülmesi
  gerçek dialog doğrulaması gerektirir.
- `app/design-system.css`: `.menus-list-filters .ui-input-shell > .ui-icon`
  mevcut gray-medium tonu korunur. Bu tonun belgelenmiş genel ikon tonu ile
  ilişkisi açık bir tasarım kararı değildir; yeni variant üretilmedi.
- Pro saat/kapalı günler ve yeni hesap onboarding gerçek akışları doğrulanmadı.
  Bu alanlarda yerleşim override'ları değiştirilmedi.
- Gerçek mevcut menü Bahçe şablonudur; Classic light/dark search yalnız izole
  gerçek komponent + mevcut tema CSS'iyle doğrulandı. Bu, gerçek menü kabul
  testinin yerine geçmez. Yeni hesap/restoran/veri üretilmedi veya kaydedilmedi.

`tests/ui/input-ownership.test.mjs`, sayfa CSS'inde yeni text Input/Textarea
padding/border/font/focus/height override'larını yakalayan dar bir denetimdir.
Yukarıdaki iki açık selector açıkça istisnadır; native non-text kontroller,
Select uyumluluğu, reset font mirası ve layout değerleri kapsam dışında kalır.
Bu bir genel CSS/CI standardizasyonu değildir; mevcut npm test zincirinde çalışır.

## Son kalite kontrolü — 16 Ekim 2026

Floating label, `controlSize="large"` ile birlikte istendiğinde floating
sözleşmesi önceliklidir: iç alan 24px, dış shell 56px kalır. Normal large
search 48px değişmez. `surface="customer"` ikonlu shell'e de uygulanır;
ikon ve trailing içerik müşteri metin rengini miras alır. Native input/ref
özellikleri ve disabled/error/success sözleşmesi değişmez.

Kullanıcı menü filtre ikonunda ortak Input tonunu açıkça onayladı. Bu nedenle
`.menus-list-filters .ui-input-shell > .ui-icon` kaldırıldı; genel shell
`--color-gray-dark` tonunu sağlar. Bu bir A sınıfı bilinçli düzeltmedir.
Önceki açık iş listelerindeki bu ikon maddesi kapanmıştır.

Özel domain dialogu için `.onboarding-domain-field .ui-input` borcu korunur.
Test istisnası yalnız `height:40px; padding-block:6px` deklarasyonlarının tam
listesini kabul eder; genişletilirse test hata verir. Gerçek özel domain alanına
veri/plan değişikliği yapmadan erişilebildiğinde bu istisna yeniden ele alınır.
Classic light/dark gerçek ekran, yeni hesap onboarding ve Pro saat/kapalı gün
kabul testleri erişim kapsamı olarak D kategorisinde kayıtlıdır. İzole testler
bu kabul testlerinin yerine geçmez. Koşullu kapanış kullanıcının kararını gerektirir.

### 20 Ekim 2026 kullanıcı kararı

Form sonuçları ve alan doğrulama hataları ortak toast'a taşındı. Geçersiz alan
sınırı ve `aria-invalid` korunur; `aria-describedby` hedefi gerektiğinde gizli
metin olarak kalır. Görünür hata paragrafları formun altına yerleştirilmez.
