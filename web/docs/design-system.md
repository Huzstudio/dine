# Huzstudio Design System v0.1

Güncel sahiplik ve otomatik kabul sözleşmesi: [Aşama 6 kalıcı koruma](design-system-guardrails.md). Aşağıdaki kaynak değerleri ve önceki test sayıları tarihsel kayıttır. Güncel Input/Search/Textarea, NotificationDialog ve asset ölçüleri ilgili komponent sözleşmelerinde korunur. Toast kalıcılığı ve currency dialog çelişkileri ürün kararı bekler; bu belge onları otomatik olarak çözmez.

Kaynak: 14 Ekim 2026 tarihinde sağlanan yerel `.fig` dosyası.
Dosyanın ZIP içindeki Kiwi şeması ve düğüm verileri geçici bir araç dizininde
çözüldü. Uygulamaya parser veya yeni runtime bağımlılığı eklenmedi.
Kaynak özeti ve dosya SHA-256 değeri `design-system-source.json` içinde.

Merkezi token dosyası ve görünümü koruyan Aşama 1 geçişinin kapsamı:
[Design token altyapısı](design-system-tokens.md). Aşağıdaki tasarım referansları
bu geçişte değiştirilmemiştir.

Aşama 2 global stil sorumlulukları ve korunması gereken kaynak sırası:
[CSS mimarisi](css-architecture.md).

Input/Textarea için Aşama 3.1 kontrollü ilk grup ve açık kalan kullanım alanları:
[Input/Textarea sözleşmesi](input-textarea.md).

## Uygulama

- 18 Ekim 2026 kullanıcı kararıyla ortak font ailesi Manrope; mevcut 10 tipografi
  ölçüsü korunur. Yerel variable font 200–800 ağırlıklarını destekler; italik
  tarayıcı tarafından sentezlenir. Ayrıntılar: [Typography](typography.md).
- 19 Ekim 2026 kullanıcı isteğiyle renkler yeni SVG paletine bağlandı; [74 renk ve rol eşlemeleri](colors.md). Buton varyantları korunur.
- Input: 400px tasarım örneği, responsive genişlik, 40px yükseklik, 16px radius,
  #D8D8D8 border; ikonlu, sağ ikonlu, disabled, error, success ve floating label.
  Native ref/name/value/onChange/form davranışları korunur. Floating label 56px.
  Dosyada 40px toplam yükseklik ile 12px dikey padding birlikte yazılmıştır;
  native input'ta 24px metin ve 1px border için 7px dikey padding uygulanır.
- Textarea aynı kenarlık/radius sistemini kullanır, büyüyebilir.
- Select: mevcut combobox klavye ve seçim davranışı korunur; dropdown 12px
  radius, 8px padding, 0/8/32px yüzde 10 siyah shadow; seçenek 14/22, 8px radius.
- Dropdown: aynı panel ve seçenek stilleri; ArrowUp/Down, Home/End, Escape,
  disabled, dışarı tıklama ve odak geri dönüşü. İşlemler gerçek callback alır.
- Avatar: 48px, yuvarlak, 12px durum işareti ve 8px badge ikonu; grup üst üste
  yerleşir. Gerçek src/name prop'ları ve görsel hatasında isim baş harfleri.
  Dosyadaki örnek kişi fotoğrafları uygulama kullanıcıları gibi gösterilmez.
- Badge: default, black, red, green, blue; 9999px radius, 12/20px padding,
  12px metin. Menü durum rozetleri ortak ölçülere bağlandı.
- Toast: #0C1414 zemin, 16px radius, 16px dikey padding, 24px durum ikonu,
  başlık/açıklama ve kapatma. Menü işlem sonuçları bu bileşeni kullanır;
  hata bildirimi sayfa yenileme işlemini korur, otomatik kaybolmaz.
- Dialog: kaynak 460px genişlik / 48px padding / 16px radius mevcut
  NotificationDialog'da korunur; Escape ve odak yönetimi değiştirilmez.
- Grid: desktop 12×80px + 16px gutter (1136px), tablet 8×80px (752px),
  mobile 4×64px (304px). `.ui-layout-grid` responsive sütunları sunar.
- Dashboard: #202628 zeminli 64px ikon şeridi, 24px ikonlar, 40px düğmeler;
  genişletilebilir etiketler. Tüm mevcut ekranlar için bölüm bağlantıları
  genişletilmiş sol menüde korunur; mobilde de sol gezinme kullanılır.
- Restoran bilgileri: 40/72px desktop içerik boşluğu, 32/40 başlık,
  128px kare logo ve kapak alanı; mobil ölçülere uyarlanır.

Kaynak dosyadaki örnek sayfalar, ürünün tüm işlevlerini içermiyor. Örneklerde
olmayan QR editörü, müşteri menüsü, saatler, ürün seçenekleri ve güvenlik/hata
akışları mevcut ortak bileşenleri kullanır. Ana sayfadaki Test Modu şeridi kullanıcının sonraki isteğiyle eklendi ve
gerçek yayın durumuna bağlandı; demo sayaç veya örnek işletme verileri kullanılmaz.
E-posta sağlayıcısının dış şablonları ve kullanıcının mevcut `public/brand/`
çalışması bu değişiklikte değiştirilmez. Dine logosu kaynak vektör yollarından 24×24 SVG olarak çıkarıldı ve boş AppLogo
alanına bağlandı. Tüm örnek ekranlarla piksel düzeyinde karşılaştırma henüz doğrulanmadı.

## Bileşen önizlemesi

Bileşen önizleme sayfası kullanıcının isteğiyle kaldırıldı. Ortak UI bileşenleri
uygulamada kullanılmaya devam eder; etkileşim ve erişilebilirlik kontrolleri
gerçek menü, ürün ve Settings akışlarında E2E testlerle doğrulanır.

Güncel ortak komponent stilleri `components/ui/*.module.css`, feature
kompozisyonları kendi CSS Module dosyalarındadır. Token kaynağı
`styles/tokens.css`; global dosyalar layout, müşteri template ve kilitli
uyumluluk sorumluluklarını korur. Ayrıntılar: [UI sahipliği](ui-components.md). Supabase şeması, yayınlama,
QR kalıcı bağlantı, authentication/authorization veya storage kuralları değişmez.

## Doğrulama

- TypeScript, ESLint, production build başarılı.
- 73 unit test başarılı.
- Mevcut 9 Chrome E2E testi başarılı: CRUD, pagination, public menü, publish,
  QR export, tenant isolation, profil ve restoran ayarları.
- Yeni E2E: input value/error/disabled, dropdown klavye/focus/disabled,
  dialog Escape, toast kapatma, rail genişletme, Select klavye, 1440/768/390px
  genişliklerde yatay taşma kontrolü başarılı.
- Kaynak logosu raster önizlemeyle incelendi. Figma servisindeki edit erişimi
  hâlâ kapalı; tüm sayfaların Figma render'larıyla piksel karşılaştırması yapılmadı.
- Kaynak dosyanın email örneği uygulamanın mevcut auth akışına yeni servis
  şablonu olarak gönderilmedi. Tarayıcı doğrulama dialogu mevcut bileşeni kullanır.

Ana sayfa ve navbar kaldırma güncellemesi: [Dashboard ana sayfa](dashboard-home.md).
