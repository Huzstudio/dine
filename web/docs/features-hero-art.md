# Özellikler hero görseli — 17 Ekim 2026

Kullanıcı mevcut mavi zemin, yörüngeler ve üç menü kartı yerine daha el yapımı
bir görsel istedi; masaüstündeki Illustrations klasörünün kullanımına ve
optimizasyonuna izin verdi. Ana başlık, CTA, ürün demosu ve diğer sayfalar korunur.

Yeni kompozisyonun sahibi `components/site/feature-hero-art.*` dosyalarıdır.
Organik açık kâğıt alanı, serbest çizilmiş vektör ok/çizgiler ve italik editoryal
notlar menü panosunu çerçeveler. Yeni ortak kontrol veya kontrol görünümü
override'ı yoktur. Renkler mevcut merkezi palette bağlıdır; yalnız notlar için
merkezi `--text-editorial-family` font yığını eklenir. Tamamı dekoratif olan görsel
kompozisyon erişilebilirlik ağacından saklanır; canlı ürün demosu altta kalır.

Kaynaklar: kullanıcının `8496233.png` menü panosu (1.999.621 byte) ve
`ceef09ba-39f3-447f-b972-6e389b94a9e0.png` tarama simgesi (6.411.338 byte).
Asıllar değiştirilmeden, alpha korunarak sırasıyla 960px ve 320px WebP
çıktıları üretildi; orijinal PNG dosyaları repoya eklenmedi. Next Image responsive
kaynakları kullanılır. Görsel alanında animasyon veya yeni istemci JS yoktur.

Kompozisyon ilhamı: [Dribbble — Yammi Yammi](https://dribbble.com/shots/23689814-Yammi-Yammi-design-site-for-cafe)
ve [restoran menüsü referansları](https://dribbble.com/search/restaurant-menu).
Referans görselleri kopyalanmadı; kullanıcıya ait dosyalarla özgün kompozisyon yapıldı.

Kabul: 320/390/768/1440px boyutlarında gerçek özellikler route'u ve izole ürün
pazarlama matrisi; görsellerin yüklenmesi, yatay taşma, CTA ve ürün demosu
etkileşimleri kontrol edilir. Genel D1–D4 sınırlamaları bu görsel değişiklikle kapanmaz.

20 Ekim 2026 yerleşim düzeltmesi: kullanıcı hero'nun daha yukarı taşınmasını
istedi. Yalnız özellikler hero'sunun üst padding'i masaüstünde 92→36px,
1100px altında 64→32px, 800px altında 56→32px ve mobilde 44→24px yapıldı.
Metin ve artwork birlikte yükselir; Nasıl çalışır hero'su korunur. Gerçek route
1440/768/390/320px'de kontrol edildi; taşma yok. Dosya formatı ve TypeScript
geçti. Genel build/lint, eşzamanlı public-menu çalışmalarındaki `use client`
direktif sırası nedeniyle başarısız; stil denetimi önceki auth logo compat
kaydında duruyor. Bu yerleşim değişikliği o dosyalara müdahale etmez.
