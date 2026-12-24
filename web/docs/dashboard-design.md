# Dashboard tasarımı ve kontrollü yayın

Kaynak: kullanıcının 14 Ekim 2026 tarihinde paylaştığı dört PNG ve 11 madde.

## Uygulama

- Dashboard layoutu ortak sayfa paddingini, test/yayın şeridini, yayın dialogunu
  ve bildirim sağlayıcısını yönetir. Sayfalar aynı masaüstü/mobil ritmini kullanır.
- Menü detayında inline menü formu ve yayın paneli kaldırıldı. Menü bilgileri
  listeyle aynı dialogda düzenlenir; kategori ve ürün listeleri ayrı ekranlardır.
- Kategori/ürün arama ve görünürlük filtreleri sunucuda, SQL sayfalamasından önce
  uygulanır. Yüzde/alt çizgi literal arama olarak escape edilir. Filtreli alt
  kümede sıralama kapatılır; tam liste sıralaması ve toplu ürün işlemleri korunur.
- Kategori ürün sayıları tek ilişkili sorguyla, ürün önizleme URL'leri tek toplu
  Storage çağrısıyla alınır. Gizli ürünler yalnızca yetkili yöneticiye gösterilir.
- Ürün formu dar, tek akışlı tasarımı kullanır; seçenek grupları, alerjenler,
  etiketler, fiyat doğrulaması ve görsel kırpma/yükleme korunur.
- Alan adı sayfasında gerçek alt alan adı ve özel domain durumu gösterilir.
  Domain bağlama, doğrulama, adres değişikliği onayı ve kaldırma korunur.
- Dialoglar merkezi `.ui-dialog` yüzeyini, boşluklarını ve responsive sınırlarını
  kullanır. Native dialog odağı, Escape ve klavye tuzağı korunur.
- Toastlar masaüstünde sidebarın sağında 24px boşlukla sol altta, mobilde ekranın
  altında tam genişlikte görünür. 3 saniye sonra kapanır; hover ve klavye odağı
  süreyi durdurur. Ayrılınca yeni 3 saniye başlar; tıklama hemen kapatır.
- Sidebar Mağaza bağlantısı kaldırıldı. Eski `/dashboard/store` yer imleri ana
  sayfaya yönlendirilir. Kurulum tamamlanınca genel bakış ana sayfada görünür.

## Kurulum ve yayın sınırı

Kurulum adımları: restoran kimliği/iletişim, görünür ürün içeren etkin menü,
logo/kapak/açıklama, etkin alan adı. Menü hazırlığı kategori ve menü ilişkilerini
kontrol eder; farklı menülerdeki ilgisiz kayıt sayıları yeterli sayılmaz.

%100, yayına hazır olmayı ifade eder. Otomatik yayın yapılmaz. Banner dialogu
kurulum eksiklerini, menü seçimini, önizlemeyi ve açık yayın onayını sunar.
Menü seçimi sayfalıdır. Detay sayfasında o menü otomatik seçilir.

Publish Server Action, güncel doğrulanmış kullanıcı metadata'sından kurulumu
tekrar kontrol eder ve açık onay ister. Mevcut transactional Supabase RPC,
RLS, tenant sınırları, source_token ve revision çakışma koruması korunur.
Başarıda dashboard/public görünüm yenilenir; yayın geçmişi ve taslak/public
snapshot ayrımı değişmez. Yayından kaldırma ayrıca onaylanır. Dialog içinde
sunucu hataları görünür; kullanıcı sessiz başarısızlıkla karşılaşmaz.

Yeni migration veya veri taşıma gerekmedi. Kullanıcının mevcut
`app/design-system.css` değişiklikleri bu çalışmanın commitine dahil edilmez.
Ortak uyarlamalar `app/dashboard-design.css` içindedir.

## Doğrulama

- TypeScript, ESLint, değişen dosyalar için Prettier ve production build başarılı.
- 79 unit test başarılı.
- Chrome'da 14 E2E senaryosu aynı son build üzerinde başarılı.
- WebKit'te 3 E2E senaryosu başarılı: kurulum/yayın/masaüstü-mobil toast,
  kategori/ürün dropdownı ve Settings, menü oluşturma/düzenleme/görüntüleme.
- Yeni test, açık dialogdaki kurulum sonradan eksiltilince Server Action'ın
  yayını reddettiğini; vazgeçmenin yayın kaydı oluşturmadığını; onay sonrası
  anonim menünün erişilebilir olduğunu doğrular.
- Mevcut testler CRUD, toplu işlem, sıralama, sayfalama, görsel yükleme/kırpma,
  public/preview sınırları, yayın yarışları, RLS/tenant izolasyonu, QR çıktıları,
  domain değişimi ve profil/iletişim yönetimini doğrular.
- Referans sayfaların masaüstü/mobil PNG çıktıları gözle incelendi. Gizli file
  inputunun yanlışlıkla %100 genişlik almasıyla oluşan yatay taşma kökten
  düzeltildi; taşma overflow:hidden ile gizlenmedi.
- Test hesapları ve görselleri temizlendi; kalan E2E hesabı sayısı 0.

Gerçek DNS/Vercel sağlayıcısında yeni domain oluşturulmadı; mevcut provider
akışı korundu. Bu çalışma veri migration'ı veya otomatik yayın yapmaz.

## İkinci arayüz düzenlemesi

- Boş kategori ürün sayısında 0 gösterilmez. Kategori başlıkları ve satır
  hücreleri aynı kolon ölçülerini kullanır; sayılar statüye kaymaz.
- Kategori satırındaki tek ikonlu dropdown: görüntüle, düzenle, sil.
  Düzenleme mevcut CategoryForm dialogunu ve silme onayını paylaşır.
- Ürün ekle bağlantısının underline'ı ve yeni ürün ekranının geri bağlantısı
  kaldırıldı. Ürün formu masaüstünde içeriğin %75'i, mobilde %100'üdür;
  görsel yükleme alanı 200px kareye genişletildi.
- Etiketler/durum gerçek bir checkbox popup'ıdır; dış tıklama/Escape ile kapanır.
  Kapalı durumdaki seçili alanlar formda korunur ve gerçek kayıtla doğrulanır.
- Seçenek grubu ekleme başlığın sağında aynı satırdadır; dar ekranda satır kırılır.
- Entegrasyon ve tasarım sistemi sayfaları kaldırıldı. Bileşen galerisi yerine
  E2E kontrolleri gerçek uygulama akışlarında yapılır.
- Uygulamalar ve Hizmetler içeriği kaldırıldı; eski URL Settings'e yönlenir.
- Sidebar Settings → Hesap / Şifre ve güvenlik. Bu alt sayfalar sidebarın
  restoran/menü/QR/domain bağlantılarını tekrar etmez.
- Profil güncelleme ve mevcut şifre değiştirme Server Action'ı korunur.
  Şifre eşleşme hatasında alanlar silinmez; başarıda mevcut oturum kapatma ve
  giriş ekranına yönlendirme akışı çalışır. Captcha ayarları değiştirilmez.
- Yayına Geç yazısı pill metniyle aynı font ölçüsündedir; hover yalnızca underline.

### İkinci düzenlemenin doğrulaması

79 unit test, Chrome'daki 14 E2E senaryosu ve WebKit'teki 3 ilgili senaryo
başarılı. Safari checkbox odağı nedeniyle Escape'in body üzerinde kalabildiği
durum gerçek WebKit testinde yakalanıp düzeltildi; son değişiklikten sonra
ilgili Chrome CRUD/arayüz senaryoları da tekrar geçti. Gerçek Server Action
yanıtının beklenmesi gereken toast testi backend gecikmelerinde 30 saniyeye
kadar bekler; başarı gerçekleşmeden dialog kapanmış sayılmaz.

Yeni E2E: boş kategori sayısı, kolon hizası, dropdown klavye/işlemleri, checkbox
seçimlerinin gerçek kayıtta korunması, formun %75 genişliği, 200px yükleme alanı,
başlık/buton hizası, Settings masaüstü/mobil, kaldırılan sayfalarda 404, anonim
ayar erişiminin reddi, şifre eşleşmesi ve alanların korunması, başarılı şifre
güncellemesi ve oturumun kapanması. Masaüstü/mobil Settings ve ürün popup
görselleri incelendi. Kalan test hesabı sayısı 0.
