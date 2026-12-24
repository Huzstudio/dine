# Huzstudio UI

Harici UI bağımlılığı içermeyen yerel React ve TypeScript bileşen paketi.

```tsx
import { Button, Input, NotificationDialog } from '@/components/ui';
```

- `Button`: native button özellikleri, `fullWidth` ve `loading`. Yüklenirken devre dışı kalır.
  16px radius, 4px gap, 8px 16px padding ve Manrope 16/24 kullanır.
  Altı renk: primary (siyah), light, danger (kırmızı), blue, green, purple.
  `icon` 24px ikon ekler; `iconOnly` ikon düğmesi oluşturur (erişilebilir isim zorunludur).
- `Input`: native input özellikleri ve React 19 ref desteği. Etiketleri form belirler.
  16px radius, #D8D8D8 çerçeve, 40px yükseklik ve Manrope 16/24 kullanır.
  İkonlu ve floating label varyantlarında `icon`, `endIcon`, `status`, `floatingLabel` desteklenir.
  Onaylı büyük boyut için `controlSize="large"`, müşteri teması için `surface="customer"`,
  birleşik alan için `appearance="embedded"`, para birimi için `endAdornment` kullanılır.
- `Textarea`: native textarea/ref özellikleri, büyüyebilir alan ve Input ile aynı
  `status="default|success|error"` sözleşmesi. `heightMode="bounded"` mevcut 128–240px sınırını seçer. Ayrıntılar: [Input/Textarea](../../docs/input-textarea.md).
- `Dialog`: native HTML dialog ile modal, odak sınırlaması, Escape ve dışarı tıklama desteği.
- `NotificationDialog`: başlık, açıklama ve tek kapatma düğmesi; 460px genişlik,
  48px padding, 10px gap, 16px radius. Küçük ekranlara uyarlanır.

Dialoglar `open` / `onOpenChange` ile kontrollü veya `defaultOpen` ile kontrolsüz kullanılabilir.
Dialog için erişilebilir başlık kimliği `labelledBy`, açıklama kimliği `describedBy` verilir.
Input/Textarea stilleri `input.module.css` içindedir; diğer eski ortak stiller
global uyumluluk zincirinde kalır. Yeni ortak bileşenleri bu klasöre ekleyip `index.ts` üzerinden dışa aktarın.

## Text

```tsx
<Text variant="heading" as="h1">Başlık</Text>
<Text>Standart metin</Text>
<Text variant="description">Açıklama</Text>
<Text variant="caption">Ufak açıklama</Text>
<Text variant="description" surface="dark">Koyu zeminde açıklama</Text>
```

Tipografi sistemi [01 — Typography](../../docs/typography.md) belgesinde tanımlıdır.
Manrope kullanılır. `variant`: display, h1–h6, p, label, tiny;
`tone`: regular, bold, italic. Eski heading/default/description/caption çağrıları desteklenir.

`surface="dark"` standart metni beyaz, açıklamayı #b3b3b3 yapar.
Kapsayıcıya `data-ui-surface="dark"` / `"light"` verildiğinde tüm iç metinler bu zemini
miras alır. Siyah Button bileşeni bunu otomatik uygular. Arka plan fotoğrafı veya özel
CSS rengi kullanıldığında uygun surface belirtilmelidir; piksel rengini tahmin eden JS kullanılmaz.
`as` metnin semantik HTML etiketini belirler; heading varsayılanı h2, description p, diğerleri span.

## Icon

SVG seti `public/icons/` içinde tutulur. `Icon` yalnızca kullanılan dosyayı yükler;
setin tamamı JavaScript'e veya HTML'e gömülmez. Tarayıcı aynı dosyayı tekrar kullanır.
CSS maskesi `currentColor` ile çalışır; boyut ve renk bulunduğu bileşenden kontrol edilir.

```tsx
import { Icon } from '@/components/ui';

<Icon name="trash" size={20} />
<Icon name="check" variant="filled" />
<Icon name="Folder_Folder_Outlined" label="Klasör" />
```

Kısa adlar: `add`, `close`, `trash`, `check`, `rotate`, `crop`, `refresh`.
Diğer 466 dosyaya dosya adıyla (`.svg` uzantısı olmadan) erişilir; TypeScript adları denetler.
Dekoratif ikonlar varsayılan olarak ekran okuyucudan gizlidir. Anlam taşıyan bağımsız
ikonlarda `label` kullanılır; ikon butonlarında erişilebilir isim butona verilir.
Yeni SVG ekledikten veya dosya adı değiştirdikten sonra `npm run icons:generate` çalıştırın.
Üretilen `icon-assets.ts` yalnızca tip içerir, tarayıcı paketine eklenmez.

## Select ve SelectOption

`Select` uygulamanın özel dropdown bileşenidir. Input ile aynı #D8D8D8 çerçeve,
16px radius trigger, seçeneklerde hover ve seçili durum tasarımı kullanır.

```tsx
<Select
  aria-label="Platform"
  value={platform}
  onValueChange={setPlatform}
  options={[
    { value: 'instagram', label: 'Instagram' },
    { value: 'facebook', label: 'Facebook' },
  ]}
/>
```

`defaultValue` ile kontrolsüz kullanım, `name` ile form değeri, `disabled` ile pasif
alan veya seçenek desteklenir. Listeyi `options` belirler; her seçeneğin `value`
değeri benzersiz olmalıdır. `SelectOption` aynı seçenek tasarımının bileşenidir.
Ok tuşları, Home/End, Enter/Space, Escape, Tab ve yazarak arama desteklenir.
Odak trigger üzerinde kalır; combobox/listbox ARIA ilişkileri kullanılır.

## Renkler

16 ortak renk tokenı ve PNG etiket uyuşmazlıkları [Color Styles](../../docs/colors.md) belgesindedir.
CSS içinde `var(--color-blue)` gibi kullanılır.

## Buton örnekleri

```tsx
<Button variant="purple" icon="Settings_Filled">Ayarlar</Button>
<Button icon="Settings_Filled" iconOnly aria-label="Ayarları aç" />
```

Buton ölçüleri ve renk durumları: [Buttons](../../docs/buttons.md).

## Design System v0.1

Yerel Figma dosyasına göre Input (ikon, status, floatingLabel), Avatar/AvatarGroup,
Badge, Toast ve Dropdown bileşenleri eklendi. Kaynak ölçüleri, uyarlamalar ve
önizleme sayfası [Design System](../../docs/design-system.md) içinde belgelenmiştir.

## Aşama 3 sahipliği

Güncel aile/API/sorumluluk tablosu: [Ortak UI sözleşmeleri](../../docs/ui-components.md).
ButtonLink, mevcut Next Link akışı için `navigation="client"`, native anchor için
varsayılan document davranışını kullanır. ButtonSurface dekoratif span'dır;
ButtonLabel/Content ve Spinner aynı Button module'ünü paylaşır. Checkbox artık 36×20px switch görünümü ve `role="switch"` kullanır; native form/checked/ref sözleşmesi korunur. SelectionDisclosure çoklu switch seçimlerini açılır listede toplar; Panel/Card mevcut section yüzeyleridir. Select'in `controlSize`
ve `align` seçimleri mevcut küçük dil seçicisini kapsar. Dialog `appearance`
seçenekleri standard/notification/customer'dır. Yeni global UI appearance
selector'ı eklemeyin; `npm run style:check` çalıştırın.
