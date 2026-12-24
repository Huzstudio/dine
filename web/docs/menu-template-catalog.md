# Menü tasarım kataloğu

## Kullanım

Menü → Dil ve görünüm alanında tasarımlar ücretsiz, Premium ve mevcut tasarım gruplarına ayrılır. Ücretsiz hesap Premium kartları görebilir ancak seçemez. Ücretli aylık/yıllık aktif üyelik Editorial, Bistro ve Garden seçebilir. Editorial/Bistro için ürün görsellerini göster seçeneği görselli/görselsiz referansları karşılar. Görseli olmayan ürün metni ve fiyatı erişilebilir kalır. Kaydetmek taslağı değiştirir; müşteriye yansıması için mevcut yayın akışı kullanılır. Bu geliştirmede hiçbir müşterinin tasarımı değiştirilmedi veya yayın yapılmadı.

- Premium: **Editorial**, **Bistro**, **Garden**.
- Ücretsiz: mevcut **Klasik**, yeni **Vitrin**, **Brunch**, **Pastel**, **Sütun**, **Çizgi**.
- **Bahçe (mevcut)** aynı ID ve render davranışıyla korunur; Garden ile birleştirilmez, kaldırılmaz ve sonradan ücretli yapılmaz.

Referans dosyalar `.assets/pro-menus` ve `.assets/free-menus` içindedir. `.assets/` Git ignore kapsamındadır; hiçbir kaynak SVG/PDF/PNG uygulama/public içine kopyalanmadı. Uygulama gerçek restoran logo/kapak, kategori, ürün, fiyat ve medya verisini render eder. Referanstaki işletme logosu, iletişim, sahte ürün veya fiyatlar canlı kullanıcı verisine eklenmez. Free tasarımlar referans yaklaşımına uygundur; birebir kopya değildir.

## Tasarım sahipliği

`components/public-menu/catalog-template.tsx` ortak veri/etkileşim kompozisyonudur; CSS Module yalnız yeni müşteri tasarımlarını sahiplenir. Eski Bahçe ve Klasik render yolları korunur. Yeni katalog shell'i `data-menu-catalog` sınırıyla eski `.public-menu-page` appearance kurallarından ayrılır; seçili menü değiştiğinde legacy kuralların kapsamı otomatik geri gelir. Bu kapsam koşulları `:where` içinde olduğundan selector specificity artmaz; native ürün düğmeleri dashboard Button taklidi değildir, ürün detayını açan bağımsız müşteri etkileşimidir. Focus/keyboard, gerçek ProductDetail dialogu, kampanya fiyatı, etiketler, unavailable/featured, dil/RTL ve parça parça ürün yükleme davranışları korunur. Tablet/desktop için okuma genişliği ve Sütun/Çizgi iki kolon düzeni kullanılır.

Editorial krem/ink/muted/ayırıcı ve Bistro krem/kahverengi; Garden koyu/açık zemin ve sarı/pembe vurgu değerleri referans SVG'lerden alındı. Bu isimler `styles/tokens.css` içinde `--customer-editorial-*`, `--customer-bistro-*`, `--customer-garden-*` olarak merkezi kaynaktadır; yönetim UI paletine ek bağımsız renk yazılmaz. Free pastel/ledger yüzeyleri mevcut paletten türetilir. Guard policy yalnız kullanıcı onaylı müşteri kimlik tokenlarını ve üç dar native kontrol kaydını kapsayacak şekilde güncellendi; 11 eski global istisna genişletilmedi.

Fontlar kullanıcının bildirdiği referansa göre yerel yüklenir:

- Editorial: [Montserrat / Google Fonts](https://github.com/google/fonts/tree/main/ofl/montserrat), variable100–900 ve OFL lisansı.
- Bistro başlığı: [Bebas Neue Bold / Dharma Type](https://github.com/dharmatype/Bebas-Neue/tree/master/fonts/BebasNeue%282014%29ByFontFabric), gerçek Bold dosyası ve OFL lisansı. Sentetik bold kullanılmaz.
- Yönetim panelinin Open Sans fontu değişmedi. Garden ve mevcut Bahçe birbirinden bağımsızdır.

Gerçek içerik uzunluğu, para birimi ve eksik medya referanstaki örnek metinlerden farklı olabilir. Ücretli referans yerleşimleri/renkleri/fontları uygulanır; değişken restoran içeriğiyle bütün ekranların mutlak piksel eşitliği iddia edilmez.

## Veri ve üyelik koruması

`experience.template` on tasarım ID'sini izin listesiyle doğrular. `template_images` boolean, eski kayıtlar için varsayılan true'dur. Mevcut snapshot/export/import ve revision sözleşmesinde aynı experience nesnesi taşınır.

- Seçici: Premium radio kontrolleri Free'de disabled.
- Server action: mevcut `freeExperience` karşılaştırması sahte Premium seçimlerini RPC'ye ulaşmadan reddeder.
- Public/preview: üyelik sona ermişse `freeExperience` Premium ID'yi Klasik'e indirger; kayıtlı JSON'u değiştirmez. Mevcut Bahçe ve ücretsiz katalog tasarımları etkilenmez.
- Veritabanı: yeni row trigger doğrudan Data API, kopyalama/import/restore ve RPC yollarında yeni Premium seçimini mevcut `private.dine_owner_is_paid` üzerinden kontrol eder. Yetki `auth.users.raw_app_meta_data` kaynağındadır; user_metadata veya istemci prop'una güvenilmez. Aynı mevcut Premium alanının üyelik düşüşünden sonra ilgisiz düzenlemeyle silinmesi zorunlu tutulmaz; public görünüm yine Free'ye düşer.
- Fonksiyonun search_path'i sabittir; anon/authenticated/service_role/PUBLIC execute yetkisi verilmez. Mevcut RLS/sahiplik/revision kontrolleri değiştirilmez.

Kullanıcı migration uygulamasına açık onay verdi. `20261016161734_menu_template_catalog.sql` ve eksik template alanının Klasik varsayımını koruyan `20261016162750_menu_template_legacy_default.sql` mevcut projede uygulandı ve migration history'ye kaydedildi. Connector yetkisi olmadığı için projenin mevcut yetkili Management API yolu kullanıldı. Menü satır sayısı ve id/updated_at/experience özeti önce/sonra aynı kaldı. Hesap, abonelik, restoran veya gerçek ürün oluşturulmadı.

İlk transaction testi yeni validator/trigger'ı uygulayıp geçici tabloyla kontrol etti ve rollback yaptı. Kalıcı uygulama sonrası `{}`, Klasik, Bahçe ve ücretsiz şablonlar geçici tabloda kabul edildi; üç Premium seçenek sahipsiz/yetkisiz kullanıcıda PF001 ile reddedildi. Anon ve authenticated trigger fonksiyonunu doğrudan execute edemez. Supabase advisor connector erişimi yoktu; tam advisor raporu başarılı gibi sunulmaz.

## Doğrulama

`lib/menu/templates.test.ts`: katalog/legacy ayrımı, schema allowlist, görsel boolean, üyelik düşüşü ve kaydın mutasyona uğramaması.
`lib/billing/actions.test.ts`: sahte Free Premium seçimlerinde sıfır RPC yazımı ve ücretli kaydetme yolu.
`tests/design-system/catalog.spec.ts`: sekiz yeni tasarım ×1440/768/390/320, overflow, ürün dialogu/Escape, Free/Paid seçici, iki görselli/görselsiz sürüm ve doğru font aileleri. Yerel fixture gerçek müşteri hostname veya gerçek ödeme testi değildir; hiç veri yazmaz.

Gerçek referans SVG/PDF font eğrileri/ölçüleri ve PNG'ler yerelde incelendi. Otomatik screenshotlar `test-results` altında ignored kalır; referans artwork veya generated test kanıtı commit'e eklenmez. Bu görev commit/push veya frontend deployment yapmaz.

Son yerel doğrulama: 194/194 unit testi; 42/42 Chromium testi (dört viewport matrisi dahil); ESLint, TypeScript, style check, Prettier, production build ve `git diff --check` başarılı. Hosted CI çalıştırılmadı. Gerçek müşteri hostname/üyelik verisiyle uçtan uca kabul testi yerine salt okunur kaynak doğrulaması ve izole fixture kullanıldı.

## Geçici şablon seçimi kısıtı — 23 Ekim 2026

Kullanıcı talebiyle Dil ve görünüm seçicisinde yalnız ücretsiz Bahçe seçilebilir.
Klasik, Vitrin, Brunch, Pastel, Sütun, Çizgi, Editorial, Bistro ve Garden hem Free
hem Pro hesaplarda native disabled radio olarak görünür; kartlar soluk ve imleçleri
not-allowed durumundadır. Disabled kartlar ayar dialogunu açmaz veya seçimi
değiştirmez. Filtreler ve katalog sayıları korunur. Bu geçici UI kısıtı mevcut
kayıtlı/yayınlanmış menüleri başka tasarıma taşımaz; veri şeması, plan yetkileri
ve geçmiş tasarımların public renderer’ları korunur.
