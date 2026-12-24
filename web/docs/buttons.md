# 04 — Ortak Button sözleşmesi

19 Ekim 2026 kullanıcı isteği, açık ölçüler ve `04 - Buttons.svg` önceki buton
sözleşmesinin yerine geçer. Kaynak SHA-256, boyutlar ve SVG durum renkleri:
[button-source.json](button-source.json).

| Boyut               | Yükseklik | Padding yatay / dikey | Radius | Yazı / satır | İkon | Gap |
| ------------------- | --------- | --------------------- | ------ | ------------ | ---- | --- |
| small               | 32        | 12 / 7                | 8      | 12 / 20      | 14   | 6   |
| medium (varsayılan) | 40        | 16 / 10               | 12     | 14 / 22      | 16   | 8   |
| large               | 48        | 20 / 12               | 14     | 16 / 22      | 20   | 8   |
| xlarge              | 56        | 24 / 16               | 16     | 18 / 22      | 20   | 10  |

Ölçüler px, font Manrope regular'dır. Padding kullanıcı metnindeki yatay/dikey
sırasıyla alınır. Small/Medium padding ve satır yüksekliği toplamı sabit
kutu yüksekliğini 2px aşar; verilen sabit yükseklik esas alınır ve flex merkezleme
satırı kesmeden ortalar. Yükseklik `border-box` olarak uygulanır. İkon düğmeleri
aynı yükseklikte karedir; SVG'nin XL ikon örneğindeki 52 yerine kullanıcının
belirttiği 56 uygulanır.

## Tek sahip

`Button`, `ButtonLink`, `ButtonSurface` aynı `data-ui-button-size` ve ortak
`button.module.css` kurallarını kullanır. `size` verilmezse Medium'dur.
Eski `compact/default` Button size adları kaldırıldı; önceki compact eylemler
`small` kullanır. Link gerçek anchor olarak kalır; decorative Surface span'dir.
Boyut tokenlarının tek kaynağı `styles/tokens.css` altındaki dört scoped
`data-ui-button-size` grubudur. Sayfalar yalnız konum, genişlik ve akış belirler;
font, padding, radius, yükseklik, ikon ölçüsü veya durum rengi override etmez.

İkon prop'u, children içindeki Icon, SVG ve marka görselleri aynı boyut tokenını
kullanır. Icon, buton dışında eski size prop'unu kullanmaya devam eder.
`iconOnly`, `fullWidth`, ref, form, submit, download, navigation/prefetch,
loading/disabled, klavye ve erişilebilir isim davranışları korunur.

## Renk ve durumlar

primary/white/light/ghost ve SVG'deki red (danger alias'ı), orange, yellow,
green, mint, teal, cyan, blue, indigo, purple, pink, brown ortak varyantlardır.
Light zemin Gray 5 Light (#E5E5E9), hover Gray 4 Light, pressed Gray 3 Light'dır.
Primary siyah, hover Gray 5 Dark, pressed Gray 6 Dark'dır. Renkli butonlar
aktif Light paleti, SVG'deki Contrast Light hover ve SVG'den birebir çıkarılmış
12 yeni pressed rengi kullanır. Renkler yalnız tokens.css içindedir. Hover
150ms ease-out, pressed 80ms ease-out; reduced motion'da geçiş kapalıdır.
Disabled opacity 0.45 ve native disabled; loading düğmeyi devre dışı bırakır.
Focus halkası ve aria-pressed/aria-current seçili işareti ortak bileşendedir.
Tema otomatik değiştirilmez; Dark palet primitive'leri önceki kaynaktan hazırdır.

## Uygulama geçişi ve inceleme

Landing, dashboard, üyelik, QR, form, sosyal giriş, alan adı/DNS, toast,
modal kapatma, sıralama, onboarding adımları, dil seçimi ve hesap menüsü
eylemleri ortak Button ailesini kullanır. Arama submit'i erişilebilir,
klavyeyle odaklanınca görünen ortak Button'dır. Görsel yükleme kutusu yalnız
önizleme/drag-drop alanıdır; seçme ve kaldırma eylemleri standart Button'dır.
Çıkış açıklaması buton dışında bilgi metni olarak korunur.

Ürün kartı tüm içeriğiyle açılabilen katalog öğesidir; Select/option ise form
seçim kontrolüdür. Bunlar işlem butonu yerine kendi semantik komponentleri ve
müşteri tema sözleşmeleriyle kalır. Navigasyon linkleri de metin/menü linkidir;
buton görünümlü bağlantılar yalnız ButtonLink kullanır.

Kaldırılan sayfa görünüm kurallarının featureCompositions/localProperties ve
nativeControls borçları silindi. Genel istisnalarda yalnız bağımsız domain Badge
kaydı kaldı; Button için yeni istisna yoktur. Literal izin listesine yalnız
kullanıcının SVG'sindeki 12 yeni pressed primitive eklendi ve renk testi
bu değerleri kaynak manifestle doğrular.

Computed baseline yalnız dört standart Medium probe'un radius12/font14/line22/
padding10 ve light zemin Gray 5 Light beklentileri için elle güncellendi.
Bütün diğer ölçüler ve state beklentileri korundu; render sonucundan baseline
üretilmedi. Bu kontrollü değişiklik yeni kullanıcı sözleşmesinin incelemesidir.
Önceki D1–D4 erişim sınırları veri/hesap üretilerek aşılmaz.

## Doğrulama — 19 Ekim 2026

125/125 tasarım sistemi tarayıcı testi geçti. Son demo/pricing, mobile navigation
ve hesap menüsü değişikliklerinden sonra 10 ve 17 testlik ilgili paketler de
tekrar geçti. Boyut matrisi 1440/390/320px'te Button/Link/Surface, normal ve
ikon-only boyutlarını; ayrıca varsayılan Medium, tam ikon ölçüsü, hover/pressed,
klavye submit ve busy/disabled durumlarını doğrular. 33 ilgili unit/sahiplik testi,
lint, TypeScript ve production build başarılıdır.

Gerçek dashboard ve restoran formunda mevcut oturumla salt okunur doğrulama
yapıldı. Kaydet, görsel seç, bağlantı ekle/sil ve gezinme eylemlerinde Medium
40px / radius12 / 14px metin / gap8; görsel kaldırmada Small32 / radius8 /
12px metin / gap6 ölçüldü. Mobil menü açılıp kapatıldı, hiçbir kayıt/üyelik/
medya işlemi gönderilmedi. Dev sunucusundaki eski SSR modül önbelleği yeniden
başlatılarak temizlendi; yeniden yüklemede hydration uyarısı kalmadı.

Tam unit paketinde daha önce mevcut dört guard assertion'ı
`.auth-visual-logo .app-logo` compat kaydından dolayı başarısızdır;
`style:check` aynı mevcut kayda takılır. Genel format kontrolünde değiştirilmemiş
beş dosya uyarısı sürer. Bunları bastırmak için guard/baseline gevşetilmedi.

## Açılır işlem menüleri

Kategori seçicisi tetikleyicisi ve seçenekleri `contentAlign="between"` kullanır.
Button sahibi metni sola, sondaki ok/seçim ikonunu sağa hizalar; varsayılan
`center` diğer butonların mevcut hizasını korur.

Kullanıcı isteğiyle `role="menuitem"` olan ortak Button içerikleri sola hizalanır.
İkon ve metin aynı sol padding ile başlar; normal, disabled ve danger seçenekleri
aynı hizayı kullanır. Kural Button sahibindedir ve tüm Dropdown kullanımlarında
geçerlidir. Diğer eylemlerin varsayılan ortalı hizası korunur.

## Spinner merkezleme düzeltmesi — 20 Ekim 2026

Loading halkası `inset: 0; margin: auto` ile mutlak olarak ortalanır.
Merkezleme için translate kullanılmaz: bağımsız rotate animasyonu translate
vektörünü de döndürüp halkayı merkezden kaydırıyordu. Dönüş süresi, halka
ölçüsü ve reduced-motion davranışı korunur. Animasyonun beş farklı zamanında
halka merkezinin düğme merkeziyle aynı kaldığı tarayıcıda doğrulanır.

## Üyelik dönem seçimi — 23 Ekim 2026

Kullanıcının ekran referansına göre MembershipCheckout, beyaz seçili zeminini
korurken `selectionIndicator="none"` ile kalıcı seçili halkasını kapatır.
Bu kontrollü Button API'sinin varsayılanı `ring` olarak kalır; `aria-pressed`
ve klavye `:focus-visible` işareti korunur. Görünüm Button sahibindedir.
Checkout sahibi ayırıcıyı açık gri tokenına bağlar, onay satırını ana eylemin
altında tiny tipografi ve gri metinle gösterir. Yasal bağlantılar aynı yardımcı
metin tonunu, alt çizgisiz görünümü ve görünür klavye odağını kullanır.

Kabul: mevcut Safari oturumunda gerçek üyelik ekranı önbelleksiz yenilenerek
aylık/yıllık seçim, açık ayırıcı, buton altındaki küçük gri onay ve alt çizgisiz
yasal bağlantılar görsel olarak doğrulandı. Ödeme başlatılmadı. İzole checkout
paketinin 10 testi (1440/390/320px, klavye odağı ve ödeme mock akışları) geçti.
Lint, TypeScript, production build ve değişen dosyaların format kontrolü geçti.
Genel unit paketi 299/305: mevcut sidebar native-button envanteri, orange
palette eşlemesi ve auth-logo compat-growth bağımlı dört assertion başarısız.
Style kontrolü aynı auth-logo kaydında, genel format sidebar.tsx üzerinde
başarısız; görev dışındaki bu dosyalar ve guard policy değiştirilmedi.
