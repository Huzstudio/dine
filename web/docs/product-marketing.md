# Özellikler ve Nasıl çalışır — ürün pazarlaması

16 Ekim 2026. Kapsam yalnız bu iki public sayfanın anlatımı, görsel yapısı ve
salt yerel demosudur. Dashboard, backend, üyelik yetkileri veya gerçek müşteri
verileri değiştirilmez. Önceki public-site çalışmaları korunur.

## Tasarım ve içerik planı

Hedef ziyaretçi: menüsünü günlük olarak güncelleyen restoran/kafe işletmecisi.
İlk soruları: “Neyi kolaylaştırıyor?”, “Gerçekte nasıl görünüyor?”, “Başlamak
ne gerektiriyor?”, “Hangileri ücretsiz, hangileri Pro?”.

Özellikler akışı:

1. Menü güncelleme ve masadaki deneyimi birleştiren somut değer önerisi.
2. Örnek ürünü değiştirme → sonucu görme → gerçek müşteri menüsünü açma.
3. Düzenle/önizle/yayınla ayrımının anlaşılır açıklaması.
4. Görünüm, kalıcı QR, diller ve zamanlama için görselli, farklı ölçekli paneller.
5. Pro'nun anlamlı yükseltme nedenleri ve gerçek fiyat karşılaştırmasına bağlantı.
6. Ücretsiz plan, şablon ve kapsam itirazlarını yanıtlayan SSS; kayıt çağrısı.

Nasıl çalışır akışı:

1. İlk menüden ilk taramaya giden yolun görsel özeti.
2. Restoran → Menü → Tasarım → Yayın/QR adımlarının net sorumlulukları.
3. Kullanıcının kendisinin ilerletebildiği dört aşamalı demo.
4. Yayın ve baskı öncesi gerçek kontrol listesi, SSS ve kayıt çağrısı.

Primary CTA kayıt adresine, secondary CTA sayfa içindeki demoya gider. Pro CTA
fiyat karşılaştırmasına ve iletişime gider. Satış fiyatları açıklanmamışken sahte
ödeme/satın alma akışı eklenmez. Uydurma müşteri logosu, yorum, dönüşüm yüzdesi,
süre tasarrufu veya sipariş/POS yeteneği iddiası yoktur. Tasarımın dönüşüm oranını
artırdığı ölçülmüş değildir; bunu göstermek gerçek trafik ve analitik deneyi ister.

## Görsel araştırma

- [Mohab Marwan — Restaurant SaaS features](https://dribbble.com/shots/26160105-Features-Section-All-in-One-Restaurant-SaaS): özellikleri uzun metin listesi yerine ürün görselleriyle ilişkilendirme yaklaşımı.
- [Sahin Alom — SaaS Bento style](https://dribbble.com/shots/23942992-SaaS-Landing-Page-Bento-style): farklı ağırlıklardaki paneller ve bölüm hiyerarşisi üzerine referans.

Araştırma kompozisyon fikirleri içindir. Bu çalışmalardaki görseller, metinler,
logolar veya paletler uygulamaya kopyalanmadı. Mevcut Open Sans, Dine paleti,
merkezi tokenlar ve ortak kontroller kullanıldı. QR ve müşteri şablonları mevcut
ürün kimliği kapsamında korunur. Yeni token/istisna/bağımlılık eklenmedi.

## Demo sözleşmesi

- `components/site/product-marketing.tsx`: server-rendered anlatım ve görsel paneller.
- `components/site/product-demo.tsx`: React state içinde kalan örnek düzenleme,
  tasarım seçimi, adım ilerleme ve gerçek menü önizlemesi.
- `lib/site/demo-menu.ts`: tamamen sentetik, sabit kimlikli CustomerMenu verisi;
  hesap ID, storage key veya kullanıcı içeriği içermez.
- Tam önizleme mevcut `MenuBrowser` / `CatalogTemplate` / `ProductDetail` ve
  `Dialog` bileşenlerini kullanır. Bunların kaynakları değiştirilmez. Ürün
  ayrıntıları, nested dialog Escape ve focus dönüşü mevcut API ile çalışır.
- Mini telefon ve baskı görselleri illüstrasyondur; tam menünün gerçek renderer
  olduğu ayrıca belirtilir. Dashboard görünümü pazarlamaya uyarlanmış bir
  kompozisyondur; gerçek hesaba iframe veya özel ekran görüntüsü bağlanmaz.
- Fiyat girişi mevcut numericPrice/displayPrice/decimalToMinor sözleşmelerini
  kullanır. Eksik ondalıkta son geçerli önizleme korunur; açıklama ve aria-invalid
  gösterilir. Gerçek fiyat kaydı veya hesaplama sözleşmesi değişmez.
- Demodaki Pro tasarımı incelemek hesap üyeliğini değiştirmez ve ücretli
  kaydetme/yayınlama yetkisi sağlamaz. Hiçbir server action çağrılmaz.
- `public/images/site/demo-qr.png`: yerel qrcode paketiyle oluşturulan örnek;
  yalnız `https://huzstudio.com/dine` adresini açar. Restoran QR'si gibi sunulmaz.
- `product-marketing.module.css` yalnız bu feature'ın sahibidir; ortak Input,
  Button, Select ve Dialog iç görünümüne override yazılmaz.
- Site skip link'i odaksızken görsel olarak gizlidir; focus ile kullanılabilir.

## Doğrulama

İzole tarayıcı matrisi: 1440 / 768 / 390 / 320px; ürün/fiyat değişikliğinin gerçek
önizlemeye geçişi, ürün dialogu, nested Escape, focus dönüşü, premium tasarım
önizlemesi, QR görseli ve dört aşamalı kurulum. Örnek verinin gerçek menü şemasına
uyumu ve örnek QR'nin yalnız ana sayfayı açması için unit testleri vardır.

Gerçek production Next rotalarında dört viewport, metadata ve overflow matrisi
korunur. Ek anonim test canlı demo → gerçek customer renderer ve adım geçişini
kontrol eder; non-GET/HEAD/OPTIONS istekleri engellenir. Gerçek ürün verisi yazılmaz.
İzole kontroller gerçek hesap/dashboard kabulü olarak raporlanmaz.

## Son sonuç

205/205 unit testi, 95/95 izole Chromium testi ve 6/6 gerçek production rota testi
başarılıdır. Demo matrisi dört viewport'ta çalışır; eksik fiyat girişinde son geçerli
fiyatın korunması ve aria-invalid açıklaması da kontrol edilir. Gerçek rota
matrisi 12 public sayfayı 1440/768/390/320px'de açar; alt sayfa görsellerinin lazy
loading'i scroll ile tetiklenerek gerçekten yüklendikleri doğrulanır. Anonim
production demo testi gerçek müşteri renderer'ını da açar; veri yazmaz.

ESLint, TypeScript, stil denetimi, production build ve diff whitespace kontrolü
başarılıdır. Yeni/değiştirilen dosyalar Prettier'den geçer. Genel format kontrolü,
önceki membership CSS ve experience editor-page dosyalarındaki iki uyarıyı
bildirmeye devam eder; bunlar bu iş için değiştirilmedi. Ekran görüntüleri gerçek
production rota çıktılarıyla masaüstü ve mobilde incelendi.

Kayıt veya satın alma dönüşümü ölçülmedi. Hosted CI, ödeme başlatma, gerçek müşteri
hesabı ve fiziksel QR baskısı bu yerel kontrollerin kapsamında değildir. Mevcut
D1–D4 kayıtları bu pazarlama demosu nedeniyle kapanmış sayılmaz. Commit/push yoktur.

## 20 Ekim 2026 — Özellik vitrini yenilemesi

“Güzel görünür. İşinizi kolaylaştırır.” başlığının altındaki dört eşit panel,
`components/site/feature-showcase.tsx` ve kendi CSS Module sahibi altında yeniden
kuruldu. Tam genişlikte sıcak nötr bir tasarım vitrini, koyu QR baskı sahnesi,
çeviri örneği ve tam genişlikte zaman çizelgesi kullanılır. Manrope ana metinleri
mevcut editoryal serif tokenıyla eşleşir. Yeni palet, token, ortak kontrol
varyantı veya denetim istisnası yoktur. Eski panel CSS'i kaldırılmıştır.

Mevcut Editorial/Bistro/Garden SVG'leri ürünün tasarım örnekleridir; ücretsiz
şablon sayısı katalogdan hesaplanır. Bu üç örneğin ücretsiz olduğu iddia edilmez.
QR mevcut Dine ana sayfası örneğidir. Dil ve zamanlama sahneleri dekoratif,
statik ürün anlatımıdır; otomatik çeviri veya sipariş yeteneği iddiası eklenmez.
Çeviriler mevcut i18n sözlüğüne bağlanır. Harici görsel veya bağımlılık eklenmedi.
[Dribbble restoran/SaaS araştırması](https://dribbble.com/search/saas-restaurant)
kompozisyon keşfi için incelendi; referans artwork'ü kopyalanmadı.

Gerçek localhost route'unda 1440/768/390/320px görsel inceleme ve yatay taşma
kontrolü uygulandı. Dashboard ve D1–D4 kabul sınırları korunur.

Bu revizyonun doğrulaması: ESLint, TypeScript ve production build geçti. Mevcut
8 gerçek public rota/hero tarayıcı testi geçti; ek salt okunur canlı kontrol
TR'de 1440/768/390/320px, EN'de 1440/390px için görsel yükleme, taşma ve klavye
odağını doğruladı. Ekranlar ignored `test-results/feature-showcase/` altındadır.
Değiştirilen dosyaların format kontrolü geçti.

Genel test paketi 259/266 geçti. Kalan yedi hata bu bölüm dışındaki mevcut
sidebar native kontrol envanteri, turuncu token/palet uyuşmazlığı, auth logo
compat kaydı ve i18n provider test çözümlemesindedir. `style:check` aynı auth logo
compat kaydında durur. İzole tasarım sistemi sunucusu mevcut Next server/i18n
bağlantısında `@opentelemetry/api`/`node:stream` derleme hatasıyla başlayamadı.
Genel format kontrolünde diğer çalışma dosyalarında 18 uyarı vardır; bu
revizyonda denetim policy'si, fixture adaptörleri veya ilgisiz dosyalar değiştirilmedi.

20 Ekim 2026 — SSS akordiyonları: her `Faq` örneği `useId()` ile ayrı bir native
`details[name]` grubu oluşturur. Yeni soru açılınca açık soru kapanır; açık soruya
tekrar basılınca tümü kapalı kalabilir. `AnimatedDetails` dışarıdan/native grup
kapanışında bekleyen animasyonu iptal eder; eski açılma animasyonu tamamlanıp
kapanmış soruyu yeniden açamaz. Ortak komponentin grup atanmamış kullanımları
bağımsız kalır. Canlı özellikler ve nasıl çalışır rotalarında normal/azaltılmış
hareket, hızlı ardışık açılış, Enter ve Space kontrol edildi. Kalıcı regresyon
`tests/public-site/faq.spec.ts` içindedir.
