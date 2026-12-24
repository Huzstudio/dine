# Dashboard ana sayfa

Kaynak: kullanıcının 14 Ekim 2026 tarihinde verdiği ana sayfa PNG referansı.

- Üst navbar ve yatay bölüm gezinmesi kaldırıldı; eski Navbar bileşeni silindi.
- Solda 64px koyu ikon menüsü, ana sayfa/mağaza/menüler bağlantıları,
  altta profil ve ayarlar bağlantıları bulunur. Genişletme düğmesi diğer
  sayfalara erişim sağlar; mobilde de menü solda kalır.
- Üstte ince şerit ve sağda Test Modu etiketi; içerikte Deneme Modundasın /
  Yayına Geç bağlantısı, başlık, koyu kurulum kartı ve açılabilir adımlar vardır.
- Typography sayfasında belirlenen Open Sans korunur. Referans görseldeki
  yinelenen 02 numarası üçüncü adımda 03 olarak düzeltilir; 4. yayın adımı
  sayfanın devamındadır.

## Gerçek durum ve işlemler

Ana sayfa mevcut `dashboardSummary` sorgularını kullanır. Yeni database çağrısı,
şema, mock veri veya tenant parametresi eklenmedi. Server Component olarak
çalışır; restaurant ve user verisi mevcut `requireRestaurant` yetki kontrolünden
geçer. İlerleme yüzdesi dört tamamlanma koşulundan hesaplanır:

1. Restoran adı. Telefon, iletişim e-postası ve logo isteğe bağlıdır.
2. Menü, kategori ve ürün bulunması.
3. Geçerli restoran bilgileriyle varsayılan görünüm hazırdır. Restoran açıklaması, logo ve kapak görseli isteğe bağlıdır; bunlar eklenmeden yayın yapılabilir.
4. Aktif menü adresinde yayınlanan menü bulunması.

Test Modu burada yayına hazır olmayan menü durumunu gösterir; ücretli plan veya
abonelik durumu değildir. Aktif adres ve yayın olduğunda Yayında gösterilir.
Yayına Geç mevcut menü/yayın yönetimine gider; tek tıklamayla otomatik yayınlamaz.
Menü özelleştirme açıklaması mevcut görsel/menü sıralama/QR renk düzenleme
akışlarına bağlanır; yeni bir menü tema editörü eklendiği izlenimi verilmez.

## Doğrulama

- TypeScript, ESLint ve production build başarılı.
- İlerleme ve eksik/geçersiz işletme verisi için 2 unit test; toplam 75 test başarılı.
- Ana sayfa: başlangıç ilerlemesi, Test Modu, Yayına Geç bağlantısı, adım açma,
  1280px/390px görünüm, taşma ve mobil navigasyon E2E kontrolü.
- Mevcut bileşen etkileşim testi; profil, restoran bilgileri, domain ve tenant
  sınırları için ayarlar testi yeni navigasyona göre güncellendi.

Sonuç: ana sayfa, bileşenler ve ayarlar için üç E2E testi başarılı.
1280×832 masaüstü ve 390×844 mobil PNG çıktıları görsel olarak incelendi.
