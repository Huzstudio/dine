# Ana sayfa Hero — 20 Ekim 2026

Kullanıcının sağladığı Figma ekran görüntüleri ve ayrı şeffaf PNG varlıkları,
`/dine` ana sayfasındaki yeni Hero'nun referansıdır. Başlık Anton Regular
400, masaüstünde 128px/128px ve -0.05em; açıklama mevcut yerel Manrope
400, 14px/22px ve -0.02em'dir. Anton yalnız bu kompozisyona next/font/local
ile yüklenir; font ve SIL OFL lisansı app/fonts/anton içindedir.
Kaynak: https://github.com/google/fonts/tree/main/ofl/anton.

Görünüm sahibi components/site/home-hero.module.css, kompozisyon sahibi
HomeHero'dur. Ana sayfa yalnız bileşeni yerleştirir. Önceki Hero'nun kullanılmayan
CSS kuralları kaldırıldı. Diğer sayfa ve dashboard kararları korunur.
Renkler mevcut merkezi tokenlardan gelir; referanstaki turuncu ve yeşil,
onaylı --color-orange ve --color-green paletine bağlanır. Palet, denetim
policy'si, istisnalar ve computed baseline değiştirilmez.

Telefon, makarna, fesleğen ve QR masa kartı kullanıcı eklerinden WebP'ye
çevrildi. Küçük ürün fotoğrafları, kullanıcının son gönderdiği ayrı biftek ve tiramisu
PNG görselleridir. Et kartının örnek ürün adı Herb Butter Steak olarak değiştirildi. Dekoratif
örnekler aria-hidden ve pointer-events:none kapsamındadır; dil seçimi,
canlı menü ve + işaretleri gerçek kontrol olarak sunulmaz. Başlık ve açıklama
gerçek HTML metnidir ve TR/EN sözlüğünü kullanır. Kayıt bağlantısı ortak
ButtonLink Large48 üzerinden /dine/auth/signup adresine, Giriş yap bağlantısı
/dine/auth/login sayfasına gider. Yeni rezervasyon veya gönderim akışı yoktur.

1100px altında görseller metnin altına taşınır; küçük mobilde aynı varlıklar
iki grupta küçültülür. Gerçek production route testi TR/EN ×
320/390/768/1280/1440px matrisinde font, tipografi ölçüleri, görsel yüklenmesi,
yatay taşma, bağlantı hedefi ve klavye odağını kontrol eder. Görsel kanıtlar
ignored test-results/public-site altında tutulur.

## Doğrulama sonucu

- Production build, TypeScript, ESLint ve değişen dosyaların Prettier kontrolü başarılı.
- Gerçek ana sayfa: 10/10 TR/EN ve viewport testi başarılı; desktop, tablet ve mobil ekran görüntüleri incelendi.
- Tasarım sistemi izole tarayıcı paketi: 206/206 başarılı.
- Genel unit paketi: 263/268 başarılı. Dört guard assertion'ı mevcut
  `.auth-visual-logo .app-logo` compat kuralına, bir button ownership assertion'ı
  mevcut `components/dashboard/sidebar.tsx` native button'ına takılır.
  `style:check` aynı compat kuralından dolayı başarısızdır; Hero'ya ait yeni ihlal yoktur.
- Genel format kontrolü değiştirilmemiş preview/menu sayfası, auth-layout ve
  experience/editor-page dosyalarında uyarı verir. Bu kaynaklar değiştirilmedi.
- Typecheck öncesinde ignored .next-dev/dev/types içindeki dört yinelenmiş
  ` 2.ts` derleme çıktısı kaldırıldı; kaynak/config değiştirilmedi.

## Yerleşim düzeltmesi

Kullanıcının ikinci referansıyla başlığın üç satırı ortak sol kenara hizalandı;
başlık bloğu içerik genişliğinde ortada kalır. Masaüstü telefon 28px sağa ve
24px aşağı, QR masa kartı 24px aşağı kaydırıldı. Tablet/mobil görsel konumları
kendi responsive kurallarıyla korunur. TR/EN × beş viewport kontrolü 10/10
başarılı; başlığın sola hizası da gerçek route testinde doğrulanır.
