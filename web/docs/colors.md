# 02 — Color Styles

19 Ekim 2026 kullanıcı isteğiyle önceki paletin yerini sağlanan `02 - Color Styles.svg` aldı.
Değerler PNG örneklemesinden değil SVG içindeki 159×69 swatch rect fill değerlerinden çıkarıldı.
Kaynak SHA-256 ve 74 kesin primitive token: [color-styles-source.json](color-styles-source.json).

Bütün renk tanımları `styles/tokens.css` içindedir. Siyah/beyaz ve 18 renk ailesinin
Light, Dark, Increased Contrast Light ve Increased Contrast Dark değerleri tanımlıdır.

| Aile (`--color-` öneki) | Light   | Dark    | Contrast Light | Contrast Dark |
| ----------------------- | ------- | ------- | -------------- | ------------- |
| gray-1                  | #8E8E92 | #8E8E92 | #6C6C70        | #AEAEB2       |
| gray-2                  | #AEAEB2 | #636366 | #8E8E92        | #7C7C80       |
| gray-3                  | #C7C7CB | #48484A | #AEAEB2        | #545456       |
| gray-4                  | #D1D1D5 | #3A3A3C | #BCBCBF        | #444446       |
| gray-5                  | #E5E5E9 | #2C2C2E | #D8D8DC        | #363638       |
| gray-6                  | #F2F2F6 | #1C1C1E | #EBEBF2        | #242426       |
| red                     | #FF022D | #FF2038 | #FF001D        | #FF535F       |
| orange                  | #FF8500 | #FF8B00 | #D54900        | #FF9A42       |
| yellow                  | #FFC900 | #FFD300 | #AA6700        | #FFDE00       |
| green                   | #00CA48 | #00D543 | #008C21        | #00DD57       |
| mint                    | #00CCB3 | #00DEC3 | #008875        | #00E3CB       |
| teal                    | #00C7D3 | #00D6E3 | #00839B        | #00E1EF       |
| cyan                    | #00C4EC | #00D7FF | #0080B3        | #34DCFF       |
| blue                    | #008BFF | #0094FF | #0070FC        | #27BBFF       |
| indigo                  | #6354FE | #697DFF | #5849E6        | #A5AAFF       |
| purple                  | #DD11E8 | #EF0FFA | #C01CC9        | #F987FF       |
| pink                    | #FF004F | #FF005A | #FC0048        | #FF82C6       |
| brown                   | #B47D58 | #BF8860 | #9C6B4C        | #E5A371       |

Örnek adlar: `--color-blue-light`, `--color-blue-dark`,
`--color-blue-contrast-light`, `--color-blue-contrast-dark`; gri ölçeği
`--color-gray-1-light` … `--color-gray-6-contrast-dark`.

## Aktif UI eşlemesi

Mevcut komponent ve semantik token adları korunur. Varsayılan UI Light değerlerini
kullanır; Dark/Contrast primitive’lerinin tanımlanması otomatik tema değişimi eklemez.
Artırılmış kontrast sütunları hover durumu değildir. Hover, aktif rengin %90 ve
siyahın %10 karışımıdır. Yeni bir sabit hover paleti oluşturulmaz.

| Mevcut token                | Yeni kaynak                     |
| --------------------------- | ------------------------------- |
| `--color-gray-light`        | `--color-gray-6-light`          |
| `--color-gray-light-medium` | `--color-gray-4-light`          |
| `--color-gray-medium`       | `--color-gray-1-light`          |
| `--color-gray-medium-dark`  | `--color-gray-1-contrast-light` |
| `--color-gray-dark`         | `--color-gray-5-dark`           |
| `--color-red`               | `--color-red-light`             |
| `--color-orange`            | `--color-orange-light`          |
| `--color-yellow`            | `--color-yellow-light`          |
| `--color-green`             | `--color-green-light`           |
| `--color-mint`              | `--color-mint-light`            |
| `--color-teal`              | `--color-teal-light`            |
| `--color-cyan`              | `--color-cyan-light`            |
| `--color-blue`              | `--color-blue-light`            |
| `--color-indigo`            | `--color-indigo-light`          |
| `--color-purple`            | `--color-purple-light`          |
| `--color-pink`              | `--color-pink-light`            |
| `--color-brown`             | `--color-brown-light`           |
| `--color-sidebar`           | `--color-gray-6-dark`           |
| `--color-toast`             | `--color-gray-6-dark`           |
| `--color-option-hover`      | `--color-gray-6-light`          |

Sidebar ve toast için Gray 6 Dark (#1C1C1E), body metni için Gray 5 Dark
(#2C2C2E), yardımcı metin için Gray 1 Contrast Light (#6C6C70) seçildi.
Beyaz yüzeyler ve siyah primary korunur; müşteri menü kimliği, runtime marka
renkleri, QR/PDF çıktıları ve logolar kendi sözleşmelerini sürdürür.

## Denetim kaynağı incelemesi

`design-system-guard-policy.json/literalTokens` yalnız bu 74 SVG primitive’i ve
mevcut müşteri kimliği tokenlarını kabul eder. Eski UI literal izinleri kaldırıldı.
Renk testi primitive değerlerini manifestle birebir karşılaştırır; alias ve
semantik UI tokenlarında palet dışı literal kullanımı hâlâ yasaktır.

`computed-baseline.json` üzerinde yalnız yukarıdaki alias eşlemelerinden çıkan
dokuz eski RGB değeri yeni RGB değerleriyle kontrollü değiştirildi. Font, geometri,
state, opacity ve shadow beklentileri değiştirilmedi; baseline tarayıcı sonucundan
yeniden üretilmedi. Bu değişiklik açık kullanıcı palet isteğinin kabul ölçüsüdür.

İncelenen RGB geçişleri (yalnız bu değerlerin baseline karşılıkları değişti):

| Önce    | Yeni    | Rol                     |
| ------- | ------- | ----------------------- |
| #323232 | #2C2C2E | Ana metin               |
| #D8D8D8 | #D1D1D5 | Border / disabled yüzey |
| #F4F4F4 | #F2F2F6 | Hafif yüzey             |
| #202628 | #1C1C1E | Sidebar                 |
| #E33E38 | #FF022D | Hata                    |
| #646464 | #6C6C70 | Yardımcı metin          |
| #41D33E | #00CA48 | Başarı                  |
| #ECEEF1 | #F2F2F6 | Seçenek hover           |
| #969696 | #8E8E92 | Muted / placeholder     |

## Doğrulama

121/121 izole tarayıcı testi; 10/10 renk, sahiplik ve CSS kontrolü; lint,
TypeScript, production build ve değişen dosyaların format kontrolü geçti.
Genel unit paketi 225/229: dört guard assertion'ı daha önce de var olan
`.auth-visual-logo .app-logo` compat kaydına takılıyor; `style:check` aynı nedenle
başarısız. Genel format kontrolünde değiştirilmemiş sekiz dosya uyarısı sürüyor.
Bu görev o kaynakları veya istisnalarını değiştirmez.

Mevcut yetkili oturumla gerçek dashboard/örnek toast salt okunur açıldı.
Tarayıcıda toast zemini rgb(28,28,30), başarı ikonu rgb(0,202,72), aktif blue
#008BFF olarak doğrulandı. Desktop ve mobil ortak geometri, mevcut tema
örnekleri ve semantik durumlar izole matris içinde geçti. Yeni hesap, Pro/DNS
ve gerçek müşteri hostname kabulü için önceki D1–D4 sınırları sürer.

19 Ekim 2026 Button SVG güncellemesi: ortak butonların hover renkleri SVG'deki
Contrast Light değerlerine bağlandı; pressed için SVG'den birebir çıkarılan 12
renk `--color-{name}-pressed` primitive'leri olarak merkezi kaynağa eklendi.
Bu kullanıcı referansına bağlı genişlemenin kaydı [buttons.md](buttons.md)
ve [button-source.json](button-source.json) dosyalarındadır. İlk paletin 74
primitive'i aynen korunur; aktif buton durumları bu ek kaynakla tanımlanır.
