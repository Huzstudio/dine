# Menülerim — tablo tasarımı

Kaynak: kullanıcının boş ve dolu liste için sağladığı iki PNG referansı.

- 40/72px desktop içerik boşluğu; başlık/açıklama ve sağda siyah Yeni menü.
- Ana sayfayla ortak Test Modu şeridi ve deneme/yayın bağlantısı bileşenleri.
  Yayına Geç liste doluyken bir menünün yayın yönetimine, boşken oluşturma ekranına gider.
- Menü adı arama alanı, ortak beyaz zeminli, ince kenarlıklı etkin/pasif/tümü Select filtresi, açık gri tablo başlığı.
- Ad, durum, oluşturulma tarihi ve ikonla açılan satır işlemleri.
- Etkin/pasif menü ayarı ile yayında/taslak durumu ayrı gösterilir;
  varsayılan menü bilgisi korunur. Oluşturulma tarihi gerçek created_at alanıdır;
  tr-TR ve Europe/Istanbul ile tutarlı sunucu formatı kullanılır.
- Satır menüsü mevcut düzenleme, çoğaltma ve onaylı silme akışlarını kullanır.
- Boş ve sonuçsuz filtre durumları ortalanmış açıklamayla gösterilir.
- Mobilde filtreler alt alta; tablo kendi kapsayıcısında yatay kaydırılabilir.

## Veri ve güvenlik

`q` ve `status` filtreleri URL'de tutulur; sayfalama bunları korur, yeni filtre
ilk sayfaya döner. Arama yazıldıkça uygulanır; Enter ve mobil klavyenin arama tuşu da mevcut sorguyu uygular.
Arama 120 karakterle sınırlıdır; SQL LIKE yüzde, alt çizgi ve ters slash
karakterleri literal arama için escape edilir. Sorgu Supabase `.ilike` ile
parametreli filtre olarak oluşturulur; istemciden SQL/operator/tenant alınmaz.
Kaynak: https://supabase.com/docs/reference/javascript/ilike

Mevcut requireRestaurant/RLS ve restaurant_id filtresi korunur. Arama ve etkinlik
filtreleri SQL sayfalamasından önce uygulanır; tüm kayıtlar client'a yüklenmez.
Liste tek sorgu, yayın bilgilerinin alınması tek toplu sorgudur; N+1 eklenmez.
Yayın banner'ı için yalnızca yayımlanan menü sayısı ve mevcut alan adı kaydı
okunur. Timeout ve mevcut error boundary korunur; migration gerekmez.

Filtre navigasyonu sürerken kontroller kullanılabilir kalır; ortak anlık arama
hook’u en son sorgu ve durum seçimini birlikte korur.
Mevcut kartlara bağlı E2E seçicileri semantik tablo satırlarına uyarlanır;
CRUD, sayfalama, yayınlama ve tenant kontrollerinin kapsamı korunur.

## Doğrulama

- TypeScript, ESLint, Prettier ve production build başarılı.
- 77 unit test başarılı; yeni filtre testleri sınırlar, özel karakterler ve
  sayfalama URL'lerinin korunmasını doğrular.
- Son kapsamlı koşuda 11 mevcut E2E geçti. Mobil taşma düzeltmesinden sonra
  yeni liste E2E testi ayrıca geçti; toplam 12 farklı E2E senaryosu doğrulandı.
- Yeni test: boş/dolu tablo, etkinlik filtresi, yüzde karakterli arama, yabancı
  restoran menüsünün görünmemesi, silme onayı/vazgeç, gerçek çoğaltma,
  1280px ve 390px görünüm.
- Mobil taşmanın kaynağı olan absolute ekran okuyucu başlığı için tablo
  kapsayıcısı positioning context yapıldı; taşma overflow:hidden ile gizlenmedi.
- Boş, dolu ve mobil PNG çıktıları görsel olarak incelendi.
- Geçici test hesapları temizlendi; kalan E2E hesabı sayısı 0.

## Menü oluşturma ve düzenleme dialogları

Yeni menü ve satırdaki Menüyü düzenle aynı `MenuFormDialog` bileşenini kullanır.
Düzenleme, mevcut ad/açıklama/para birimi/etkinlik değerleriyle açılır; kaydetme
mevcut saveMenu işlemini ve updated_at çakışma kontrolünü korur. Başarıda dialog
kapanır ve liste yenilenir. Görüntüle seçeneği düzenlemenin üstündedir ve mevcut
menü detay/yönetim ekranına gider. Vazgeç ve Escape mevcut Dialog davranışını kullanır.

## Safari açılır menü düzeltmesi

Safari/WebKit, menü öğesine basıldığında blur olayında boş relatedTarget
bildirebiliyor. Bu durumda menüyü kapatmak öğeyi click çalışmadan kaldırıyordu.
Dropdown yalnızca bilinen dış odak hedefinde kapanır; dış pointerdown ve Escape
ile kapatma korunur.

- WebKit üzerinde hata düzeltmeden önce yeniden üretildi.
- WebKit ve Chrome'da iki ilgili E2E testi geçti: oluşturma, düzenleme/kaydetme,
  görüntüleme, dropdown/dialog klavye kullanımı, dış tıklama ve mobil gezinme.
- Mobil test, gezinme drawer'ını açıp kapatarak mevcut tasarıma uyarlandı.
- TypeScript, ESLint ve production build geçti.
- Tekrar çalıştırma: `npx playwright install webkit`, ardından
  `npm run test:menu:webkit` (mevcut yerel E2E ortamı ve production build gerekir).

## Ortak Select görünümü — 19 Ekim 2026

Kullanıcının kategori listesi referansı doğrultusunda mavi/pill filtre görünümü
Select sahibinden kaldırıldı. Menü ve yedekleme dahil tüm filtreler kategori/ürün
listeleriyle aynı 40px yükseklik, 16px radius, beyaz yüzey, ince kenarlık ve koyu
metin kullanır. Sayfaya özel görünüm override’ı yoktur; dropdown ve klavye
etkileşimleri korunur.

## Ürün listesinde isteğe bağlı görsel sütunu

Görüntülenen ürünlerde kullanılabilir görsel önizlemesi yoksa ürün görseli
başlığı ve grid sütunu kaldırılır. Karma listede görselsiz ürünün hücresi boş
kalır; gri placeholder veya erişilebilirlik ağacında sahte görsel üretilmez.
Masaüstü, tablet ve mobilde ad/fiyat/durum/işlem hizaları korunur.
