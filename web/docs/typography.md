# 01 — Typography

Kaynak: kullanıcı tarafından sağlanan Bold, Italic ve Regular PNG referansları.
18 Ekim 2026 kullanıcı kararıyla uygulamanın font ailesi Manrope oldu.
`app/fonts/manrope/Manrope-Variable.ttf`, `next/font/local` ile uygulamadan
sunulur; tarayıcı Google Fonts isteği yapmaz. Kaynak ve lisans:
https://github.com/google/fonts/tree/main/ofl/manrope (SIL OFL 1.1).
Font ağırlık aralığı 200–800; tasarım stilleri Regular 400 ve Bold 700.
Manrope ailesinde italik dosya bulunmadığından Italic 400 tarayıcı tarafından
sentezlenir. Mevcut tipografi boyutları, satır yükseklikleri ve komponent API'leri korunur.

Aile root layout'tan `--font-manrope` ile aktarılır; body, sürükleme önizlemesi
ve izole Design System fixture'ı aynı yerel fontu kullanır. Denetim policy'sindeki
runtime font adı bu kullanıcı kararı kapsamında `--font-open-sans` yerine
`--font-manrope` olarak güncellenir; computed baseline ve istisnalar değiştirilmez.
Kendi fontunu tanımlayan müşteri menüsü şablonları mevcut kimliklerini korur.

| Stil    | Boyut | Satır yüksekliği |
| ------- | ----- | ---------------- |
| display | 64px  | 72px             |
| h1      | 56px  | 64px             |
| h2      | 48px  | 56px             |
| h3      | 40px  | 48px             |
| h4      | 32px  | 40px             |
| h5      | 24px  | 32px             |
| h6      | 20px  | 28px             |
| p       | 16px  | 24px             |
| label   | 14px  | 22px             |
| tiny    | 12px  | 20px             |

Her ölçü regular, bold ve italic stillerinde kullanılabilir:

```tsx
<Text variant="h5" tone="bold">Restoran bilgileri</Text>
<Text variant="p">Açıklama</Text>
<Text variant="label" tone="italic">Yardımcı metin</Text>
```

Semantik HTML etiketi `as` ile ayrıca seçilebilir; label stili varsayılan olarak
span üretir. Gerçek form etiketi için `as="label"` ve `htmlFor` kullanılır.
Mevcut çağrılar korunur: heading → h5/bold, default → p/regular,
description → label/regular, caption → tiny/regular. `heading` mevcut h2 etiketini korur.

İtalik PNG'deki tekrarlanan “Bold / 64px / 72px” etiketleri örneklerle ve sağdaki
ölçülerle uyuşmuyor. İtalik stiller için sağdaki boyut/satır yüksekliği sütunları
ve görseldeki regular italic örnekler esas alındı. PNG'ler responsive ölçek,
letter-spacing veya renk tokenları belirtmiyor; bu değerler uydurulmadı.
Ekrana özel mevcut responsive ölçüler sonraki sayfa geçişlerinde ele alınacak.

## Önceki Open Sans doğrulaması (tarihsel kayıt)

- TypeScript, ESLint ve production build başarılı.
- Mevcut 73 unit test başarılı.
- Chrome giriş ekranı: 1440px ve 390px genişliklerde Open Sans normal fontu
  yüklendi; yatay taşma gözlenmedi. İtalik font giriş ekranında kullanılmadığı için
  bu kontrolde yüklenmedi; tüm ekranların görsel kabulü sonraki geçişlere aittir.

## 21 Ekim 2026 — uygulama tipografi bütünlüğü

Kullanıcı kararı: form kontrolleri yanlarındaki varsayılan butonla aynı yazı
ölçüsünü kullanır. Normal40px kontroller14/22, kompakt32px kontroller12/20,
büyük48px kontroller16/22 olur. Input, Textarea, Select, Select seçenekleri ve
seçim disclosure'ları kendi component sahiplerinde bu sözleşmeye bağlanır.
Normal alan radius'u medium Button gibi12px'dir; floating56px ve customer48px
boyutları korunur. Bu karar önceki16px normal Input sözleşmesinin yerini alır.

Yönetim metin hiyerarşisi: sayfa başlığı24/32, bölüm başlığı20/28, ana metin ve
kontrol14/22, tarih/yardımcı bilgi12/20. Yönetim ekranlarındaki10/11/13/15/17/23px
ara ölçüler mevcut ölçek tokenlarına taşınır; public menü şablonları, marka
illüstrasyonları ve pazarlama sayfalarının görsel tipografisi kendi sahibinde kalır.
Açıkça p/h1…h6 seçilen içerik stilleri semantik ölçülerini korur.
Computed baseline otomatik üretilmez; kabul testinde sadece bu karara ait
font, satır yüksekliği, radius ve bunlardan türeyen padding beklentileri açıkça
ifade edilir. İlgisiz renk, fokus, durum ve geometri beklentileri korunur.

Kabul: tüm izole browser koşumu221/222. Kalan eski contact testi artık
bulunmayan “E-posta taslağı oluştur” eylemini bekliyor; bu görev iletişim
formunun davranışını değiştirmez. Normal/kompakt/büyük kontroller, klavye,
fokus, disabled/error durumları ve CSS grammar sözleşmeleri geçti. Yerel
Safari'de kategori/ürün listesi390×844 ve ürün listesinin desktop görünümü
incelendi. Mobil toolbar eşit genişlikte, açıklamalar gizli ve yatay taşma yok.

ESLint, TypeScript, production build ve diff kontrolü başarılı. Genel unit
koşumu273/279: mevcut native button envanteri, orange palet beklentisi ve auth
compat kaydı kaynaklı6 hata sürer. Style guard aynı mevcut auth compat kaydını
bildirir. Genel format kontrolünde bu çalışmanın dışında kalan auth-layout ve
experience/editor-page dosyaları kalır; değişen dosyalar formatlandı.
