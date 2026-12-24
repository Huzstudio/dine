# Bahçe şablonu — 23 Ekim 2026 referansı

Kullanıcının sağladığı `Yapıştırılan metin.txt` içindeki MMO'S HTML/CSS,
Bahçe şablonunun yeni görsel kaynağıdır. Önceki “mevcut tasarım korunur”
açıklamasının yerine bu açık tasarım isteği geçer.

- Yazı tipleri Archivo Black 400 ve Roboto Condensed 400/500/600/700;
  aynı Google Fonts dosyaları uygulamada yerel sunulur.
- Kâğıt genişliği 440px; dış boşluk 7vh/18px, >=900px için 9vh/7vw,
  <=480px için 10px yatay boşluk. Kategori min-height 100svh.
- Kapak 100svh; kart min(88vw,440px), min(82svh,820px), min-height520px;
  <=480px yükseklik80svh. Logo altta ve kartın kullanılabilir genişliğinde.
- Başlık/kategori aralıkları, font ölçüleri ve breakpointler kaynak CSS ile aynıdır.
  Sticky başlık taşmadan tek satıra sığar, kategoriyle renk değiştirir ve iletişimde gizlenir.
- Kaynak paleti: ink #171815, paper #f0eee7, muted #686963,
  dark-muted #b9bab3, accent #fefe02, pink #ff00a8. Renklerin sahibi tokens.css;
  doku ve gölge renkleri de merkezi tokenlardır. Kontrol paneli renkleri etkilenmez.
- Ürünler kaynak gibi başlık/açıklama/fiyat satırlarıdır; tam sayı fiyatlar
  ondalıksız gösterilir. Açıklamalar kırpılmaz. Aynı ek seçenek grubu kategorinin
  bütün ürünlerinde varsa liste sonunda bir kez gösterilir; ürün detayları korunur.
- Şablon diğer işletmelerin kendi kaydedilmiş logosunu, ürünlerini ve iletişim
  bilgilerini kullanır. MMO'S verileri şablon içine sabitlenmez.
- Yukarı dön kontrolü kaynak gibi sayfa sonu görünürken belirir; azaltılmış
  hareket tercihi korunur. Dil seçenekleri yalnız birden fazla dil varsa görünür.

Bu kaynak incelemesi Bahçe'ye ait CSS, customer renk tokenları ve dekoratif
kontrol sorumluluğunun kontrollü değişikliğine dayanak oluşturur. Ortak dashboard
Button/Dialog API'si, diğer şablonlar, yayınlama ve veritabanı yetkileri değişmez.
Guard baseline/istisnaları otomatik olarak yenilenmez.

Kaynak metin SHA-256: `68a0c1b61488304b9843009bc319b09c779407f987fd62a48fe2eaab3b43ebaf`. İzole test kopyası yalnız
uzak font/logo adreslerini yerel kaynaklara yönlendirir ve yapıştırılmış
DOM'un ikinci kez üretilmesini önler. Referansın CSS ölçüleri değiştirilmez.

## Aynı gün: kategori başlığı ve kaydırma düzeltmesi

Sonraki kullanıcı isteği önceki tek satır ve ortak başlık davranışını değiştirir:
her kategorinin tek bir semantik başlığı bulunur ve bu başlık kendi kategorisi
boyunca CSS `position: sticky` ile sabit kalır. Uzun adlar kelime sınırlarından
alt satıra geçer; yazı küçültme/ölçüm döngüsü yoktur. Kategori içinde ayrıca bir
ikinci başlık gösterilmez.

Kaydırmada bütün ürün ağacını güncelleyen state ve her karede font/layout
okuyan scroll listener kaldırıldı. IntersectionObserver yalnız kategori sınırında
mobil tema rengini günceller. feTurbulence dokuları küçük PNG döşemelerine önceden
çevrilir; tek bir sayfa boyu blend katmanı yerine kategori boyunda katmanlar
kullanılır. Doku üretimi: `node scripts/design-system/generate-bahce-textures.mjs`.
Önceki HTML'nin başlık/piksel karşılaştırması bu açık yeni davranış için kabul
ölçütü değildir; kapak geometrisi ve font/palet sözleşmesi korunur. Yeni kabul:
320/390/768/1440px'te sarılma, tek başlık, native sticky geçişi, taşma olmaması ve
120 karelik masaüstü kaydırmada JS layout okumalarının sıfır olması.

## Ürün detay penceresi seçeneği

Bahçe görünüm ayarlarında ücretsiz kullanılabilen “Ürün detay penceresi” switch’i
`bahce.show_product_details` alanını kaydeder. Varsayılanı açıktır; eski kayıtlar
ve yayınlanmış menüler aynı davranışı sürdürür. Kapalıyken ürünler düğme yerine
statik article satırlarıdır; tıklama veya klavye ile detay penceresi açılmaz.
Diğer şablonların ürün etkileşimi değişmez. Ayar mevcut kaydetme ve güncellemeleri
yayınlama akışına dahildir; arşiv aktarımında korunur.

`20261023100913_bahce_product_details_toggle.sql` mevcut Supabase deneyim
doğrulayıcısına yalnız bu boolean alanı ekler; null, metin ve bilinmeyen alanlar
reddedilir. Kabul: 320/1440px’te switch’in iki durumunun kaydedilmesi, kapalı
menüde 123 statik ürün ve açık menüde çalışan detay penceresi.

## 26 Ekim: tüketici bilgisi ve alerjen kodları

Kullanıcının yeni kaynağı `https://yalibahcemudanya.com.tr/menu/` içindeki
`assets/js/compliance.js` ve `assets/js/menu.js` dosyalarıdır. Ürün adlarının
yanındaki 1–14 değerleri alerjen kodlarıdır. Bahçe, yalnız ürünün kayıtlı
`allergens` alanındaki tanınan beyanları numaraya eşler; ad veya içerikten alerjen
tahmin etmez. Bilinmeyen beyanlar mevcut metin alanında korunur.

Sol alttaki erişilebilir bilgi kontrolü ve numara düğmeleri aynı tüketici bilgi
penceresini açar. Ortak customer Dialog yüzeyi, Escape, odak döngüsü ve kapatınca
odak dönüşü kullanılır. Ürün detay ayarı kapalıyken bilgi penceresi çalışır; açıkken
ürün adı ve alerjenler kardeş düğmelerdir, iç içe button üretilmez. Referansa ait
küçük numara/dekoratif bilgi kontrollerinin sahibi Bahçe komponentidir; dashboard
Button görünümü değiştirilmez. Native kontrol envanterindeki dar eklemeler bu
kullanıcı isteğine dayanır; guard policy/baseline yenilenmez.

14 kodun açıklamaları ve çapraz temas bilgilendirmesi TR/EN sunulur. Pencere
istekle açılır; ürün sayfasını ilk yüklemede engellemez. Başka işletmelere
Yalıbahçe tarifleri veya otomatik enerji/alerjen çıkarımı eklenmez.
