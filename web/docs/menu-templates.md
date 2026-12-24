# Hazır menü şablonları

## Bahçe görünümü — 23 Ekim 2026

Kullanıcının verdiği MMO'S HTML'si yeni görsel kaynaktır; aşağıdaki 15–16 Ekim
tasarım açıklamaları tarihsel kayıttır. Güncel ölçüler, renkler, fontlar ve kaynak
incelemesi [Bahçe referans sözleşmesinde](bahce-reference.md) tanımlıdır.
Logo kapak kartının altındadır; logo varken ad/başlık ikinci kez yazılmaz.
Ürün listesi metin odaklıdır; görseller ürün detayında kalır. Bütün kategori
ürünleri gösterilir. Tek dilde bayrak kontrolü bulunmaz. Eski varsayılan turkuaz,
okuma/doğrulama sırasında referanstaki pembeye dönüşür; diğer özel renkler korunur.

## Güncel katalog — 16 Ekim 2026

Ücretsiz ve Premium tasarımlar artık [menü tasarım kataloğunda](menu-template-catalog.md) açıklanır. Editorial, Bistro ve Garden ücretli üyelik gerektirir. Mevcut Bahçe korunur; aşağıdaki “yalnız Bahçe gösterilir” açıklaması önceki sürümün tarihsel kaydıdır.

Menü detayı → **Dil ve görünüm** → **Hazır menü şablonu** alanından tasarım seçilir. **Ayarları kaydet** ardından **Önizle** ile gerçek restoran içeriği kontrol edilir. Müşteri menüsüne yansıması için ayrıca yayınlamak gerekir. Yeni faz başlatılmadı.

## Tasarımlar

Şablon seçicisinde şimdilik yalnız **Bahçe** gösterilir; **Klasik** seçeneği gizlidir.

- **Klasik:** Mevcut kart/liste, marka rengi ve açık/koyu tema korunur. Şablon alanı bulunmayan eski taslak ve yayınlar bu görünümle açılır.
- **Bahçe:** [Yalıbahçe menüsü](https://yalibahcemudanya.com.tr/menu/) referans alındı. Tam ekran kapak, ortalanmış logo, menüye geçiş bağlantısı, sırayla koyu/açık kategori zeminleri, sarı/turkuaz başlıklar, kaydırmayla değişen sabit kategori başlığı, 52 px yuvarlak görseller ve sağa hizalı fiyatlar kullanır. Masaüstünde de dar, okunabilir menü sütunu korunur. Restoranın kendi logo/kapak görselleri kullanılır; referans işletmenin marka ve ürün içerikleri kopyalanmaz. Projenin Open Sans fontu korunur.

Bahçe'nin koyu/açık zemin yerleşimi korunur; **Bahçe renkleri** bölümünden iki vurgu rengi değiştirilebilir; Klasik'e dönünce önceki marka/tema/yerleşim ayarları korunur. Bahçe'de menü adı/açıklaması, arama ve etiket filtreleri gösterilmez. Kapakta yalnız desteklenen dillerin bayrak düğmeleri bulunur; dil değişimi mevcut çeviri ve RTL akışını kullanır. Alt bölümde restoran ayarlarındaki Instagram hesapları, adres, diğer bağlantılar ve iletişim bilgileri renkli ikonlarla satır satır gösterilir. Ürün detayı, içerik, alerjen, porsiyon ve ek malzeme bilgileri mevcut gerçek verilerden gelir; kalori veya hukuki bilgilendirme metni uydurulmaz. Eksik görsel, ürünün metnine erişimi engellemez.

## Veri ve güvenlik

Bahçe seçildiğinde **Bahçe karşılama alanı** seçenekleri açılır: kapak görseli, logo, restoran adı, kısa başlık ve açıklama ayrı ayrı gösterilip gizlenebilir. Seçimler `experience.bahce` içinde boolean görünürlük alanları ve doğrulanan altı haneli hex vurgu renkleriyle saklanır; şablon değiştirildiğinde korunur. Eski menülerde mevcut görünüm korunur (açıklama kapalı, diğer alanlar açık). Yüklenmemiş görseller için boş yer ayrılmaz. Restoran logo ve kapak yüklemeleri isteğe bağlıdır; kurulum ve yayın hazırlığı bu görsellere bağlı değildir.

`experience.template`, `classic | bahce` izin listesiyle TypeScript ve PostgreSQL tarafında doğrulanır. Alan eski kayıtlarda isteğe bağlıdır; mevcut kayıtlar topluca güncellenmez. `20261015033259_menu_design_templates.sql` yalnız mevcut validator fonksiyonuna bu alanı ekler. Yetkiler, RLS, sahiplik ve revision kontrolü değişmez. Seçim mevcut immutable yayın snapshot'ına, JSON yedeğine ve kurtarma akışına dahil olur. Taslak seçimin değiştirilmesi yayınlanmış menüyü etkilemez.

İstemciye restoranın Storage anahtarları gönderilmez; yalnız ad, başlık, görsel varlık bayrakları ve yetkili göreli medya adresleri kullanılır. Zamanlama, fiyat kampanyası, dil/RTL ve yayın kapıları mevcut ortak veri akışında kalır. Ortak `ProductCard` farklı şablonlarda fiyat/etiket mantığının tekrarlanmasını önler. Bahçe her kategorinin ilk 24 ürününü getirir, devamı düğmeyle açılır.

## Doğrulama — 15 Ekim 2026

- 103 unit testi; typecheck, ESLint, production build.
- Migration transaction içinde operasyon SQL testleriyle önceden doğrulandı, ardından hedef projeye uygulandı ve aynı testler yeniden geçti. Bilinmeyen/null şablonlar reddedildi; yedekten geri yüklenen menü şablonu korudu.
- Chrome'da altı E2E senaryosu: mevcut public menü, onboarding sınırı, dil/kampanya, CSV/Excel/JSON, güvenli görsel temizliği ve şablon seçimi.
- Şablon senaryosu panelden kaydetme, özel önizleme, eski yayının korunması, yeniden yayınlama, ürün detayı ve 1440/390/320 px taşma kontrollerini kapsar. Bayraklarla dil değişimi, Bahçe'de başlık/arama alanlarının bulunmaması ve Instagram/adres bağlantıları da denetlenir. Klasik tasarımın başlık ve arama alanı korunur.
- Security advisor yeni ERROR/WARN bildirmedi; önceki sızdırılmış şifre koruması WARN kaydı sürer.

Canlı kullanıcıların menü şablonu değiştirilmedi; tasarım yönetim panelinden seçilebilir. Fiziksel cihaz kabulü yapılmış sayılmaz.

## Şablon seçicisinin gerçek görselleri — 17 Ekim 2026

Dil ve görünüm ekranındaki on kart ve bannerdaki Bistro/Editorial/Garden artık
müşteri menüsünün gerçek MenuBrowser bileşeninden alınmış WebP görüntüleridir.
Aynı sentetik Mola örnek menüsü kullanılır; hesap/ürün verileri görsellere girmez.
Yerleşim, font ve kategori stilleri yeniden çizilmez. Garden/Bahçe için kategori
alanı, Sütun için iki sütunlu desktop görünümü yakalanır; diğerleri 390px mobil
viewport kullanır. Banner görselleri mevcut döndürülmüş kompozisyonda yer alır.

Kaynak `tests/design-system/catalog-fixture.tsx` içindeki `catalog=thumbnail`
modudur. Yenilemek için önce `node scripts/design-system/preview.mjs`, ardından
`node scripts/design-system/generate-template-previews.mjs` çalıştırılır.
Çıktılar `public/images/menu/templates/` altındadır. Müşteri menüsünün görünümü
değiştiğinde bu görüntüler de yeniden oluşturulmalıdır. Seçim, filtre, ücretli
üyelik kilitleri ve kaydetme/yayın akışı korunur.

Doğrulama: 214 unit testi, 50 Chromium katalog/seçici testi; 1440/768/390/320px
şablon görsel yüklenmesi ve taşma kontrolleri. ESLint, TypeScript, style check,
production build ve değişen dosyaların format kontrolü başarılı. Genel format
kontrolündeki görev dışı mevcut uyarılar değiştirilmez. Safari'deki mevcut
restoranın Dil ve görünüm ekranında gerçek görüntülerin yüklenmesi gözlendi;
örnek içerik gerçek restoran hesabına kaydedilmedi.
