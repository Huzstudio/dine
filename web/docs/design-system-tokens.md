# Güncel palet — 19 Ekim 2026

Kullanıcının `02 - Color Styles.svg` dosyası önceki 20 renk paletinin yerini aldı.
74 kaynak primitive ve mevcut rol eşlemeleri: [colors.md](colors.md).
`styles/tokens.css` tek merkezi kaynaktır; eski semantik/komponent adları yeni
palete alias olarak bağlanır. Aşağıdaki aşama kayıtları tarihseldir.

# Design token altyapısı — Aşama 1

Tasarım referansı [Design System](design-system.md), [renkler](colors.md),
[tipografi](typography.md) ve [butonlar](buttons.md) belgeleridir.
Bu geçiş yeni bir tasarım veya onaylanmış yeni bir komponent varyantı oluşturmaz.

## Kaynak ve yükleme sırası

`styles/tokens.css`, mevcut 20 `--color-*` tokenını, 20 tipografi tokenını ve
4 layout tokenını değerlerini ve isimlerini değiştirmeden bir araya getirir.
Kök layout bu dosyayı mevcut global stillerden önce yükler. Diğer beş global
CSS dosyasının birbirine göre sırası ve mevcut komponent selector'ları korunur.
`data-ui-surface="light|dark"` metin mirası da aynı selector'larla bu kaynaktadır.

Semantik tokenlar mevcut ortak UI rollerini adlandırır:

- `--ui-surface-*`: varsayılan, hafif, disabled ve toast yüzeyleri.
- `--ui-border-*`: mevcut kontrol kenarlığı ve hata/başarı durumları.
- `--ui-action-*`: mevcut primary/light buton yüzeyleri, hover ve metinleri.
- `--ui-text-*`: mevcut placeholder, disabled, yardımcı metin ve feedback renkleri.
- `--ui-focus-ring`, `--ui-select-border-expanded`: mevcut farklı odak/açık durum renkleri.
- `--ui-option-hover`, `--ui-dialog-backdrop`, `--ui-shadow-*`: mevcut seçim ve overlay rolleri.

Renkli buton varyantlarının mevcut `--color-*` referansları geçerlidir;
bu aşamada tüm uygulamanın semantik token geçişi tamamlanmış değildir.
Spacing/radius ölçekleri, komponent API değişiklikleri ve sayfa geçişleri sonraki
onaya tabidir. Her yerel ölçü için token veya yeni varyant oluşturulmamıştır.

## Birebir korunan mevcut değerler

| Rol                             | Önce                           | Şimdi                                        |
| ------------------------------- | ------------------------------ | -------------------------------------------- |
| Primary buton                   | `--color-black`                | `--ui-action-primary` → aynı token           |
| Kontrol border                  | `--color-gray-light-medium`    | `--ui-border-default` → aynı token           |
| Focus outline                   | `#111111`                      | `--ui-focus-ring` → `#111111`                |
| Feedback hata metni             | `#a32121`                      | `--ui-text-error` → `#a32121`                |
| Feedback başarı metni           | `#17653e`                      | `--ui-text-success` → `#17653e`              |
| Select açık border              | `#0055ff`                      | `--ui-select-border-expanded` → `#0055ff`    |
| Caption / Select yardımcı metni | `#888888`                      | `--ui-text-muted` → `#888888`                |
| Koyu yüzey açıklaması           | `#b3b3b3`                      | `--ui-text-description-dark` → `#b3b3b3`     |
| Description fallback            | `#666666`                      | `--ui-text-description-fallback` → `#666666` |
| Body metni                      | `#202020`                      | `--ui-page-text` → `#202020`                 |
| Dialog backdrop                 | `rgb(0 0 0 / 40%)`             | `--ui-dialog-backdrop` → aynı değer          |
| Select / Dropdown gölgesi       | `0 8px 32px rgb(0 0 0 / 10%)`  | `--ui-shadow-popover` → aynı değer           |
| Mevcut global dialog gölgesi    | `0 20px 80px rgb(0 0 0 / 16%)` | `--ui-shadow-dialog` → aynı değer            |

Referans paletten farklı mevcut UI renklerinin buraya alınması, onları yeni bir
tasarım kararı olarak onaylamaz. Amaç mevcut cascade ve görünümü bu aşamada
korumaktır. Özellikle `#111111` siyaha, `#a32121` kırmızıya veya `#17653e`
yeşile yaklaştırılmamıştır. Yüzeylerin scoped metin mirası ve
`--ui-button-hover-background` üzerinden yapılan mevcut override'lar korunur.

## Bilinen çelişkiler: bu aşamada çözülmez

- Bildirim dialogu belgede 460px / 48px iken `.ui-dialog.ui-dialog` kuralı
  540px / 40px uygular. Bu kural ve ölçüleri korunmuştur.
- Restoran ve QR input override'ları belgelenmiş 16px radius yerine 10px kullanır.
  Override'lar kaldırılmamış veya yeni bir varyant olarak kabul edilmemiştir.
- Dashboard dialog yüzeyi ile Klasik koyu müşteri dialogu cascade'i çakışır.
- Restoran asset alanının küçük ekran kuralları sonraki polish kurallarıyla yarışır.
- Toast belgesi hata bildirimini otomatik kapanmaz diye anlatır; mevcut `Toast`
  kodu bütün varyantlar için 3 saniyelik timer kurar. Davranış değiştirilmemiştir.

Bu çelişkiler sonraki komponent/sayfa aşamasında görsel referans ve açık kapsam
onayıyla ele alınmalıdır; token geçişi bunları sessizce düzeltmez.

## Bu aşamada korunmuş özel renk sorumlulukları

Restoranların doğrulanan runtime renkleri (`--public-brand`, `--bahce-*`),
QR/PDF çıktı paletleri, bayraklar, logolar, pazarlama çizimleri ve e-posta
şablonları değiştirilmemiştir. Bu değerler yönetim paneli paletine eşitlenmez.
CSS dışı çıktılar için ileride oluşturulacak adaptör, mevcut çıktı sözleşmesini
korumalıdır; bu aşamada yeni bir sunucu paleti veya business logic eklenmez.

## Doğrulama sınırı

Temel kontroller: lint, TypeScript, mevcut 121 unit test, production build ve
değişen dosyaların biçim kontrolüdür. Başlangıçtaki iki Prettier hatası
`components/billing/plan-upgrade-dialog.module.css` ve `components/ui/select.tsx`
dosyalarındadır; bu dosyalar bu çalışma kapsamında değiştirilmez.

Kaynak karşılaştırması tokenları çözerek selector, media query, deklarasyon
sırası, `!important` ve eski değerlerin korunmasını kontrol eder. Bu statik
kanıt, erişilemeyen ekranların tarayıcıda doğrulandığı anlamına gelmez.
Erişilebilir auth ve landing ekranlarının önce/sonra görüntüleri ve computed
style kayıtları ayrı doğrulama artefaktlarıdır. Harici CAPTCHA'nın dinamik içeriği
uygulamanın görsel eşitlik ölçümünden ayrı değerlendirilir.

## Palet standardizasyonu — 16 Ekim 2026

Son kullanıcı onayıyla uygulama UI renklerinin tek taban paleti bu belgenin
başındaki mevcut 20 `--color-*` rengidir. Daha önce literal renkleri korumak
amacıyla eklenen `--ui-legacy-*` / `--customer-legacy-*` adları kaldırılmıştır.
UI tarafında palet dışı bağımsız renk tanımlanmaz. Aynı semantik role sahip
mevcut `--ui-*` adları korunur, değerleri bu paletten türetilir. Saydam gölge,
overlay ve grid çizgileri `color-mix(in srgb, var(--color-*), transparent)`
üzerinden oluşturulur; eski opacity oranları korunur.

Bu değişiklik mevcut tonları bilinçli olarak onaylı palete yaklaştırır.
Örneğin üyelik alt metnindeki eski #76837a artık gray-medium-dark kullanır.
Yeni renk üretmek yerine gri metin/yüzey/border ve renkli durumlar mevcut
palet kaynaklarını kullanır. Komponent geometrisi, selector sorumluluğu ve
business logic bu çalışmanın kapsamı değildir.

Müşteri menüsü/şablon kimliği için 14 mevcut sabit renk `--customer-*` adlarıyla
açık istisna olarak korunmuştur. Bu renkler dashboard paleti değildir; tema
örnekleri ve Bahçe kimliği mevcut değerlerini korur. Runtime kullanıcı renkleri,
logolar ve CSS dışı QR/PDF renkleri değiştirilmez. Bu istisnaları genel UI
stilinde yeni renk üretmek için kullanmayın.

`tests/ui/css-colors.test.mjs`, CSS'te token dosyası dışındaki renk literallerini
ve UI tokenlarında palet dışı HEX/RGB değerlerini reddeder. Yeni legacy token
oluşturulması da test hatasıdır. URL ve content metinleri kapsam dışıdır.

Önceki aşamalardaki birebir renk koruma tabloları tarihsel kayıttır; son palet
standardizasyonu kararı bu tonların korunması kararının yerine geçer.

## Aşama 4 ek not

Kullanıcının `b028c36` commit'inde eklediği `--color-orange-hover` korunur; palette karşı çalışan testin eski izin listesi güncellenir. Token dosyası Aşama 4 tarafından değiştirilmez. Ana kök route'taki sabit beyaz yüzey `--ui-surface-default` ile birebir eşleşir. Kaynak taramasında uygulama CSS'inde token kaynağı dışında renk literali yoktur; TSX'teki QR çıktıları, bayraklar, onboarding konfeti illüstrasyonu ve müşteri varsayılan marka rengi ayrı sorumluluklardır.
