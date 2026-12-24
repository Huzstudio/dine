# Mobil gezinme ve açılır panel yerleşimi

20 Ekim 2026 kullanıcı isteği: mobilde büyük görünen sidebar'ı küçültmek ve
ekran dışına taşan açılır listeleri düzeltmek.

## Sahiplik ve tasarım kararı

- Sidebar görünümü `components/dashboard/sidebar.module.css` sahibindedir.
  <=800px'de tam ekran menü yerine en fazla320px, ekranın en az40px'ini
  dışarıda bırakan sol drawer kullanılır. Bağlantılar68px/20px yerine48px/16px,
  ikonlar28px yerine24px, wordmark156px yerine96px olur. Dar/yatay ekranlarda
  drawer kendi içinde kayar; safe-area boşlukları korunur. Desktop rail değişmez.
- Drawer native modal dialog'dur. Arka içerik inert olur, body scroll kilidi
  kapanınca geri yüklenir. Escape, kapat ve backdrop dokunması çalışır; odak
  açma düğmesine döner. Desktop breakpoint'e geçince drawer kapanır.
- Dropdown, Select, CategoryPicker ve ProductFlags kendi CSS Module
  görünümlerini korur. Ortak `useFloatingPanel` yalnız ölçülen yerleşimi yönetir:
  16px ekran payı,6px tetikleyici aralığı, yatay sınırlama, gerektiğinde üst/alt
  yön değiştirme ve kullanılabilir yüksekliğe bağlı iç kaydırma.
- Native manual popover üst katmanı `overflow:hidden` parent'larda ve dialog
  içinde panelin kırpılmasını önler. Portal kullanılmaz; DOM, hidden form field,
  native checkbox değerleri ve mevcut dış tıklama/klavye davranışı korunur.
  Geometri dışında inline görünüm, yeni renk/token veya global override yoktur.
- Görsel viewport resize/scroll olayları ve ResizeObserver ile panel yerleşimi
  güncellenir. Seçenek metni uzun olduğunda panel içinde satıra bölünür.

## Kabul kapsamı

`tests/design-system/mobile.spec.ts`320/390/768/1440px panelleri, kısa/yatay
mobil drawer'ı, clipped parent, dialog içi Select, alt kenarda yukarı açılma,
klavye/focus, uzun metin, async kategori yüklenmesi ve etiket seçimlerinin
kapanıp açılınca korunmasını kapsar. İzole fixture gerçek route kabulü değildir.

Mevcut Safari oturumunda localhost kategori/ürün listesi390×844 görünümünde
mobil drawer ve ürün durumu Select'i açılarak görsel kontrol edildi; kayıt,
silme, yayınlama veya veri oluşturma yapılmadı. D1–D4 erişim ve veri kısıtları
önceki sözleşmedeki gibi açık kalır.

Doğrulama sonuçları:

- Yeni mobil matris:9/9 başarılı. Ortak computed/CSS grammar sözleşmeleri:5/5
  başarılı; baseline yenilenmedi. Diğer182 mevcut izole browser senaryosu başarılı.
- Lint, TypeScript, production build, değişen dosyaların Prettier kontrolü ve
  `git diff --check` başarılı.
- Genel unit koşumu263/268: mevcut sidebar native button envanteri ve
  `.auth-visual-logo .app-logo` compatibility kaydı nedeniyle5 hata var.
  `style:check` aynı mevcut compatibility kaydında durur. Policy/istisnalar
  değiştirilmedi.
- Genel `format:check` bu çalışma dışında kalan preview/menu sayfası,
  auth-layout ve experience/editor-page dosyalarında biçim hatası bildirir.

## Mobil tablolar — 21 Ekim 2026

Kullanıcının sağa taşan tablolar ve büyük statü rozetleri isteğiyle:

- DetailTable sahibi <=1000px kategori/ürün satırlarını başlıkla aynı grid'e
  yerleştirir. Ad, statü ve işlem düğmesi ilk satırda; tarih, fiyat ve sıralama
  kontrolleri kendi satırlarında kalır. Uzun ad/tarih/fiyat bölünebilir.
  Ürün seçimi, kategori sayısı ve sıralama düğmeleri korunur.
- Badge sahibi `compactOnMobile` API'sini sağlar. <=1000px'de metin yerine12px
  durum noktası gösterir; görünür/etkin yeşil, gizli/pasif/taslak gri olur.
  Metin DOM'da ekran okuyucular için korunur; title aynı durumu taşır. Desktop
  pill görünümü değişmez. API menü/kategori/ürün ve export statülerinde seçilir;
  yedek türü ve diğer bilgi rozetleri metinlerini korur.
- Menü, dışa aktarma ve kurtarma tablolarında <=650px sabit minimum genişlik
  kaldırılır; tarih adın altına taşınır. Native table/thead/th/td semantiği ve
  mevcut işlem/selection davranışları korunur. Toolbar filtreleri mobilde
  kendi satırına geçer; dashboard grid çocuğu daralabilir.
- Renk/token, guard policy, istisna ve computed baseline değiştirilmedi.

`mobile-tables.spec.ts` gerçek CategoryList/ProductList/DetailTable bileşenlerini
uzun adlar ve görünür/gizli durumlarla320/390/768/1000/1440px'de kontrol eder.
Native tabloların kolon düzeni ayrı salt okunur fixture ile
320/390/650/768/1440px'de doğrulanır; bu kopya markup gerçek route kabulünün
yerine geçmez. Kontroller gizlenmiş overflow'u başarı saymaz: sayfa, tablo,
hücre ve alt içerik genişlikleri de ölçülür. Ürün başlık hizası ayrıca ölçülür.

Fixture'ın contact server action import'u tarayıcı bundle'ına Next server
modülleri çekiyordu; yalnız test ortamı için gönderim yapmayan mock eklendi.
Native operasyon CSS'i fixture'da gerçek global stylesheet olarak yüklenir.

Mevcut Safari oturumu canlı domain'dedir; yerel değişiklikler bu oturumda
uygulanmadı, canlıya yayın yapılmadı. Yetkili yerel route fixture'ı bulunmadığı
için gerçek hesapta yeni görünüm kabulü açık kalır. D1–D4 sınırları korunur.

Doğrulama:25/25 hedefli tarayıcı kontrolü (mobil tablolar, etkileşimler,
computed sözleşmeler ve CSS grammar), ESLint, TypeScript, production build ve
`git diff --check` başarılı. Genel unit koşumunda mevcut native button envanteri,
`--color-orange-light` palet beklentisi ve `.auth-visual-logo .app-logo` compat
kaydı nedeniyle6 hata var. `style:check` aynı compat kaydında durur.
Genel format kontrolü mevcut auth-layout, experience/editor-page ve tokens.css
biçimlerini bildirir; bu dosyalara dokunulmadı. Değişen dosyalar Prettier ile
kontrol edildi.

## Mobil tablo devamı — ortak kontroller ve toolbar

21 Ekim 2026 takip isteği: <=600px detail-toolbar iki eşit kolon kullanır.
Arama üstte tam genişlik, durum Select'i ve kategori/ürün ekleme eylemi altta
iki eşit yarım genişliktedir. Form kendi native search ve submit semantiğini
korur; display:contents, portal veya yeni kontrol üretilmez. Sayfa yalnız grid
ve genişlik yerleşimini yönetir. Dialog ve Button görünümü sahibinde kalır.

Ürün açıklaması <=600px DetailTable sahibinde gizlenir; ürün adı, görseli,
fiyatı, statüsü, seçim ve sıralama işlemleri kalır. Desktop açıklaması korunur.
Mobil yazı/ikon bütünlüğü kararı [Typography](typography.md) ve
[UI sahipliği](ui-components.md) içinde kayıtlıdır.

Yeni tarayıcı kontrolleri320/390/600/768/1440px'de kontrollerin14/22/12px
sözleşmesini, status/ekle satırının eşit genişliğini ve aynı y koordinatını,
ürün açıklamasının responsive görünürlüğünü, Select panelini ve kategori
dialogunun açılmasını doğrular. Oturumlu yerel Safari'de gerçek ürün listesi
390×844 responsive görünümünde incelendi: açıklamalar gizli, durum/ürün ekle
satırı yan yana ve taşmasız. Kayıt/silme/yayın işlemi yapılmadı.

Aynı Safari oturumunda kategori sayfası da390×844 boyutunda doğrulandı:
durum ve Kategori ekle eşit yarım genişlikte aynı satırdadır. Bu kontrol,
önceki bölümdeki yerel oturum erişim sınırını sadece bu iki route için giderir;
D1–D4 ve diğer hesap/plan/veri senaryoları açık kalır.

## Mobil başlık eylemleri ve menü filtreleri — 21 Ekim 2026

Takip isteğiyle <=600px'de menü/kategori başlıkları iki kolon grid kullanır:
başlık solda, mevcut eylem grubu sağda ilk satırda, açıklama altta tam genişlik.
Yalnız semantik olmayan başlık sarmalayıcısı display:contents olur; form ve
landmark semantiği değiştirilmez. Menülerim'de Yayını Yönet ve yalnız+ ikonu
olan Yeni menü aynı başlık satırındadır. Menü İşlemler ve kategori Düzenle/Sil
mobilde ortak Button.mobileIcon API'sini kullanır; erişilebilir adları korunur.

Menülerim araması ve durum Select'i <=600px'de aynı satırdadır. Durum kolonu
174px yerine148px'dir; seçili Türkçe metnin kesilmemesi için daraltma bu ölçüyle
sınırlandı. Kategori tablosunun ürün sayısı kolonu72px ve başlığı nowrap olur;
başlık ve satır kolonları aynı grid'i kullanır, ad gerekirse bölünür.

40 hedefli browser testi geçti:320/390/600/768/1440px başlık hizası, kare ikon
kontrolleri, accessible name, dropdown/dialog ve Escape/focus, inline filtreler,
ürün sayısı başlığının taşmadan tek satır kalması, önceki tablo/typography ve
button sözleşmeleri. Safari390×844 gerçek menü listesi ve ürün listesinde
başlık eylemleri incelendi; veri yazılmadı. ESLint ve production build başarılı.
Genel unit273/279 ve mevcut auth compat/style hataları önceki kayıtla aynıdır;
policy/istisna/baseline değiştirilmedi. Genel formatta önceki iki dosya sürer.

## Mobil dikey boşluk ve açıklama tonu — 21 Ekim 2026

Kullanıcı isteği: Menülerim, menü içeriği, kategori içeriği ve benzer liste
sayfalarında üstteki ve başlık/filtre/tablo arasındaki fazla boşluğu kaldır.

<=800px'de mobilde zaten gizli olan ModeStrip'in28px rezerv slot'u da gizlenir
(`mode-banner.module.css` sahibi). Dashboard sayfa padding-block'u12px,
menu-page bölüm aralığı12px olur; Menülerim başlığındaki ek8px alt margin
kaldırılır. Yerleşim sahibi dashboard CSS'idir. Mobil drawer, form kontrolleri,
header eylemleri ve desktop aralıkları korunur.

Başlık altı açıklamaları ortak Text.description stilini kullanır. Menü ve
kategori içeriğinde önceki p varyantı semantik description'a geçirilir;
Menülerim'deki bütün Text'leri siyaha boyayan eski selector yalnız heading'e
daraltılır. Böylece açıklama rengi Varsayılan menü ile aynı
`--color-gray-medium-dark` olur; yeni renk/token veya page override eklenmez.

`mobile-spacing.spec.ts` gerçek Sidebar/mode slot CSS'i ve liste kompozisyonu
ile320/390/600/768/1440px matrisinde üst bar→başlık12px, başlık→filtre12px,
filtre→tablo12px mesafelerini ve üç açıklamanın Varsayılan menü ile aynı
computed renkte olduğunu kontrol eder. Diğer header/tablo/panel/computed
sözleşmeleriyle39/39 hedefli browser kontrolü geçti. Safari390×844 gerçek
kategori içeriğinde yeni aralıklar ve gri açıklama görsel olarak doğrulandı;
veri yazılmadı. Lint ve production build başarılı; önceki format/style/unit
borçları policy veya baseline değiştirilerek gizlenmedi.

Menülerim gerçek Safari391×844 görünümü de doğrulandı. Safari'nin eski global
CSS'i tuttuğu ilk navigation sonrası origin reload ile güncel paket yüklendi;
başlık eylemleri ve inline filtreler korunurken açıklama gri, bölüm aralıkları
dar ve üst bar sonrası boşluk12px. TypeScript ve değişen dosyaların format
kontrolü başarılı; genel unit273/279 sonucu önceki6 hatayla aynıdır.

## Mobil navbar sağ hizası — 21 Ekim 2026

Kullanıcı isteğiyle <=600px mobil bar'ın sağ padding'i24→16px oldu; sayfa
konteynerinin sağ kenarıyla aynıdır. Menü eylemi48px grid hücresinde end'e
hizalanır;40px butondan kalan8px artık sağa ek boşluk oluşturmaz.600–800px'de
sayfayla aynı24px kenar payı korunur. Sol padding değiştirilmedi. Görünüm/layout
sahibi sidebar.module.css'dir.

`mobile-spacing.spec.ts`320/390/600/768px'de menü butonunun sağ kenarını gerçek
sayfa konteynerinin sağ kenarıyla karşılaştırır; menü/panel kontrolleriyle14/14
browser testi başarılı. Lint/build ve değişen dosya format kontrolü başarılı;
önceki genel unit/style/format borçları değiştirilmedi.

## Dashboard yayın sayacı — 21 Ekim 2026

Kullanıcı isteğiyle <=700px istatistik grid'inde son kolon etiketin intrinsic
tek satır genişliğini korur; gereksiz sağ hücre padding'i kaldırılır. “Yayındaki
menü” nowrap olur, font ölçüsü korunur. Sahibi overview.module.css'dir.
Manrope ile gerçek kaynak CSS kullanılarak320/390/430/700/1440px tarayıcı
ölçümünde etiket tek satırda, hücre içinde ve yatay taşmasız doğrulandı.
Lint, typecheck ve build başarılı; önceki genel test/stil/format borçları sürer.

## Dashboard başlık aralıkları — 21 Ekim 2026

Kullanıcının açıklama çevresi ve buton altını daraltma isteğiyle <=700px'de
Overview başlık alt margin'i14→6px, açıklama/eylem grubu aralığı24→12px ve
butonlar/sayaç ayırıcısı aralığı28→12px olur. Sahibi overview.module.css;
desktop ölçülerine ve sayaçların tek satır davranışına dokunulmaz.
320/390/430/700px'de kaynak CSS ile tarayıcı geometri ölçümü6/12/12px aralıkları
ve yatay taşma olmadığını doğruladı;1440px desktop ölçüleri korundu.

## Mobil yayın durumu ve menü ikonu — 21 Ekim 2026

Kullanıcı isteğiyle mobil durum alanı16/24 ve8×24px padding yerine14/22 ve
4×16px padding kullanır; toplam yüksekliği40→30px olur. Menü açma ikonu
16→20px büyür; Button.iconSize API'si kullanılır,40px buton alanı korunur.
Her iki ölçü Test Modu ve Yayında durumlarında aynı geometriyi paylaşır.

## Mobil içerik satırları — 21 Ekim 2026

<=600px kategori ve ürün tabloları tek satır grid kullanır. Oluşturma tarihi,
alt sıra taşıma kontrolleri ve ürün açıklaması mobilde gizlenir. Kategori
satırında checkbox, sıra, ad, ürün sayısı, durum ve işlemler; ürün satırında
checkbox, sıra, görsel, ad, fiyat, durum ve işlemler birlikte gösterilir.
Uzun adlar ellipsis ile kısalır; bağlantının title değeri tam adı korur.
Kategori checkbox seçimi yerel görünüm durumudur; toplu kategori işlemi eklenmez.
Görünüm sahibi detail-table.module.css; >=601px mevcut satır düzeni korunur.
Toplu ürün işlem formunun üstünde 12px boşluk bulunur.

320/390/600/768px seçim ve geometri kontrolleri dahil 34 hedefli tarayıcı testi
başarılı. Lint, typecheck ve production build geçti. Önceden mevcut genel
unit/style/format hataları sürer. Bu değişiklik için gerçek oturumlu route
kabulü yapılmadı; izole tarayıcı kontrolleri gerçek ekran kabulü sayılmaz.
