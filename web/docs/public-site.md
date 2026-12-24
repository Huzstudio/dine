# Dine herkese açık site

16 Ekim 2026. Kapsam dashboard dışındaki ürün, destek ve güven sayfalarıdır.
Güncel çalışma kopyası esas alındı; önceki kullanıcı kaynakları, `.assets`, token
paleti ve dashboard dosyaları değiştirilmedi. Commit/push yapılmaz.

## Sayfa envanteri

| Adres                 | İçerik / etkileşim                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/dine`               | Mevcut ana sayfa korunur; ortak navigasyon/footer, mobil menü ve yeni sayfa bağlantıları. Eski sınırsız Pro iddiası mevcut ürün limitleriyle değiştirilir. |
| `/dine/features`      | Menü, görünüm, kalıcı QR, diller, zamanlama ve operasyon özellikleri. Pro ayrımı açık.                                                                     |
| `/dine/how-it-works`  | Beş adımlı kurulum/yayın/QR akışı ve yayın öncesi kontrol listesi.                                                                                         |
| `/dine/pricing`       | Free/aylık/yıllık kartlar, gerçek PLAN_LIMITS karşılaştırması ve SSS.                                                                                      |
| `/dine/templates`     | Gerçek katalogdan 6 ücretsiz + 3 premium şablon, çalışan filtreler. Legacy Bahçe yeni kayıt seçeneği gibi sunulmaz.                                        |
| `/dine/contact`       | Doğrulanmış info@huzstudio.com adresi, konu seçimi, native validation, Turnstile ve veritabanına mesaj kaydı.                                              |
| `/dine/help`          | 10 ürün rehberi, Türkçe karakterleri destekleyen arama, açılır yanıtlar ve boş sonuç durumu.                                                               |
| `/dine/about`         | Ürün yaklaşımı ve tasarım ilkeleri. Uydurma müşteri sayısı/ekip referansı yok.                                                                             |
| `/dine/security`      | Mevcut güvenlik yaklaşımı ve sorumlu bildirim kanalı; sertifika/SLA iddiası yok.                                                                           |
| `/dine/privacy`       | Veri kategorileri, mevcut sağlayıcılar, yayın verileri, saklama ve başvuru açıklaması; eksik hukuki bilgiler görünür.                                      |
| `/dine/terms`         | Kullanım, hesap, içerik, yayın, plan, QR ve hizmet sınırları; nihai ticari sözleşme olmadığı açık.                                                         |
| `/dine/refund`        | İade, iptal ve kanuni cayma hakları; Polar talep yolları, dönem sonu ve erişim etkileri.                                                                   |
| `/dine/cookies`       | Depolama envanteri, gerçek bildirim tercihi kaydetme/temizleme, kullanılmayan izleyiciler için pasif kontroller.                                           |
| `/dine/accessibility` | Klavye/semantik yaklaşım, içerik üreticisi sorumlulukları ve bildirim kanalı; sertifika iddiası yok.                                                       |

Yeni içerikler Türkçedir; ilgili site ağacı `lang="tr"` kullanır. Mevcut ana
sayfanın TR/EN altyapısı ve dil tercihi korunur. Yeni metinlerin İngilizce
lokalizasyonu ayrıca içerik işi olarak takip edilmelidir.

## Mimari

17 Ekim hukuk metni güncellemesi: yeni `/refund`, güncellenen `/terms` ve
`/privacy`, kullanıcının sağladığı Berkay Huz kimliği ve ek iade garantisi
sunulmaması kararı [hukuk metinleri notunda](legal-readiness.md) açıklanır.
Adres/telefon ve gerçek aktarım güvenceleri dâhil açık kalanlar bu belgede
izlenir. Aşağıdaki ilk teslim sayıları ve satış öncesi açıklamalar tarihseldir.
Canonical ve sitemap adresleri artık `https://dine.huzstudio.com/<slug>` olur.

- `lib/site/routes.ts`: tam public route listesi ve doğrulanmış iletişim adresi.
- `app/dine/(marketing)/<slug>/page.tsx`: 12 açık route. Genel `[slug]` yakalayıcı yok.
- `components/site`: ortak shell, header/footer/CTA, sayfa kompozisyonları,
  etkileşimler, metadata üretimi ve sahibi olan CSS Module.
- `lib/site/legal.ts`: ürün kaynaklarıyla sınırlı güven/hukuk açıklamaları.
- Native details/summary: navigasyon ve rehber açma; mevcut ButtonLink, Button,
  Input, Textarea, Select ve switch görünümlü Checkbox: tüm form kontrolleri.
- `lib/auth/onboarding.ts`: yalnız tam public adresler anonim/incomplete kullanıcıya
  açılır. Dashboard/API/nested/benzer prefix yolları korunur; auth sözleşme testi ekli.
- Token, ortak UI API, global CSS veya dashboard görünümü değişmez.
- `components/auth/auth-layout.tsx`: giriş/kayıt akışlarının ortak yasal/yardım
  bağlantıları. Submit, doğrulama veya kimlik doğrulama mantığı değişmez.
- Her sayfada title, description, canonical ve OpenGraph metadata.
  `/sitemap.xml` yalnız ana sayfa ve 12 public adres içerir.
  `/robots.txt` özel uygulama yollarını taramadan hariç tutar; robots erişim
  kontrolünün yerini tutmaz.

## Gerçek işlevler ve sınırlar

İletişim formu, sunucuda alan doğrulaması ve Cloudflare Siteverify kontrolü
ardından mesajı `public.contact_messages` tablosuna kaydeder. Turnstile sonucu,
`contact` action değeri ve istek hostname'i eşleşmelidir. Tokenlar saklanmaz.
OrioleDB tablosunda RLS etkindir; anon/authenticated rolleri doğrudan okuma veya
yazma yetkisine sahip değildir. Yalnız server secret ile kayıt yapılır.
Aynı gönderim kimliğinin tekrarı yeni kayıt oluşturmaz. Başarıda form temizlenir;
hatada alanlar korunur, her denemeden sonra Turnstile yenilenir. Bu akış e-posta
göndermez; kayıtlar Supabase yönetim panelinden incelenebilir.

Çerez bildirimi yalnız public sayfalarda bulunur. Mevcut uygulamada isteğe bağlı
analitik/reklam izleyici tespit edilmedi; pasif anahtarlar bu durumu açıklar.
`dine_cookie_preferences=necessary-v1`, `/dine`, 180 gün, SameSite=Lax ve HTTPS'te
Secure olarak kaydedilir. Temizleme yalnız bu tercihi siler, oturumu/dili silmez.
Bu kayıt, gelecekte eklenecek izleyiciler için açık rıza sayılmaz. Yeni bir araç
önce amaç/sağlayıcı/süre açıklaması ve çalıştırma öncesi gerçek tercih kapısı ister.

Şablon kartları temsili CSS illüstrasyonlarıdır; kullanıcıya birebir çıktı veya
başkasının gerçek menüsü olarak sunulmaz. Gerçek tasarım seçimi hesap içindedir.
Yeni fiyat, müşteri yorumu, uptime, sertifika, ticari unvan veya adres uydurulmadı.

## Yayına hazırlıkta sahibi tarafından tamamlanacaklar

1. Resmi sağlayıcı/veri sorumlusu kimliği, adresi ve gerekli başvuru bilgileri.
2. Kategori bazında hukuki işleme şartları, kesin saklama süreleri, aktif sağlayıcı
   sözleşmeleri, veri konumları ve aktarım mekanizmalarının hukuki incelemesi.
3. Ücretli üyeliklerin gerçek fiyatları, vergileri ve ödeme/yenileme/iptal/iade
   koşulları. Şu anda satış/ödeme başlatan sahte buton yok; Pro için iletişim sunulur.
4. Gerekirse sunucuda teslimat yapan iletişim hattı ve spam/rate-limit sözleşmesi.
5. Yeni içeriklerin İngilizce lokalizasyonu. Mevcut TR/EN ana sayfa korunur.

Referanslar: [KVKK aydınlatma yükümlülüğü](https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu-),
[KVKK çerez rehberi](https://www.kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber).
Bunlar otomatik uyumluluk veya hukuki onay anlamına gelmez.

## Doğrulama

- `npm test`: public route yetki sınırı dahil 203 test.
- `npm run test:design-system`: izole UI matrisi ve mevcut regresyonlar;
  mobil navigasyon, arama, şablon filtresi, çerez persist/temizleme, native form
  geçerliliği ve CTA buton kontratı. Gerçek hesap kabul testi değildir.
- `npm run build && npm run test:public-site`: gerçek production Next rotaları,
  anonim Chromium, 1440/768/390/320px, her genişlikte 12 sayfa; title, gerçek
  response, görüntü yükleme, yatay overflow ve screenshot kontrolleri. Ayrıca
  ana sayfa footer'ı, sitemap ve dashboard login redirect kontrolü. Veri yazan
  istekler route matrisinde bloke edilir; hesap/işletme oluşturulmaz.
- ESLint, TypeScript, style check, production build, diff whitespace ve Prettier.
- Önceki `membership.module.css` / `experience/editor-page.tsx` format borçları
  bu iş için formatlanmaz. Bu dosyalar dashboard kapsamında korunur.

İzole test ve gerçek route testinin artifact dizinleri ayrıdır; fixture bundle'ı
silerek birbirlerini bozmazlar. Baseline/snapshot otomatik yenilenmez.
Hosted CI, gerçek e-posta teslimatı, şirket/hukuk onayı ve Safari cihaz kabulü
bu yerel Chromium testleriyle başarılı kabul edilmez.

### Son yerel sonuç

203/203 unit, 88/88 izole Chromium ve 5/5 gerçek production route testi başarılı.
Son grupta 12 sayfanın dört viewport kombinasyonu (48 route/viewport kontrolü),
ana sayfa bağlantıları, dashboard login koruması, sitemap ve robots doğrulandı.
ESLint, TypeScript, style check ve production build başarılı. `git diff --check`
temiz. Genel Prettier yalnız önceden bulunan iki dosyada uyarı verir; bu görevdeki
yeni/değiştirilen dosyalar biçim kontrolünden geçer. Gerçek production screenshot
örnekleri desktop ve küçük mobilde ayrıca gözle incelendi. Hosted CI ve deployment
çalıştırılmadı; commit/push yapılmadı.

## Özellikler / Nasıl çalışır güncellemesi

Bu iki sayfanın ilk içerik ağırlıklı düzeni, ürün odaklı pazarlama kompozisyonları
ve gerçek müşteri renderer'ını kullanan salt yerel demo ile yenilendi. Güncel
kapsam, araştırma ve doğrulama sonuçları [ürün pazarlaması notundadır](product-marketing.md).
Yukarıdaki 203/88/5 değerleri ilk public-site tesliminin kaydıdır; güncel sonuç
205 unit / 95 izole tarayıcı / 6 gerçek production rota testidir.

20 Ekim 2026 — Demo ve bilgi sayfaları düzeltmeleri: genişletilmiş demo
gezinmesi sola hizalanır; ana sayfadaki kapalı demo gezinmesinin gizli etiketleri
grid yerleşimine katılmaz. Bilgi sayfalarının ortak içindekiler listesi ve bölüm
bağlantıları sabit navbar için 112px üst mesafe bırakır. Footer imza metinleri
telif bilgisinin yanında gruplanır. Fiyat karşılaştırması açıklama satırı kaldırıldı;
fiyat soruları ortak AnimatedDetails üzerinden tek açık panel grubuna alındı.
Aynı Polar URL'sini farklı etiketlerle kullanan bağlantılar URL + etiket anahtarı
kullanır. Canlı localhost kontrolünde altı bilgi sayfasının listesi navbarın
altında kaldı; ana sayfa ikon merkezlerinin sapması iki eksende 0px ölçüldü.
Fiyatlar dahil SSS regresyonu normal ve azaltılmış hareketle production rotalarında geçti.

20 Ekim 2026 — Yardım merkezi arama sonuçları useId ile ayrı bir native
akordiyon grubu kullanır; yeni yanıt açılınca önceki kapanır. Normal ve azaltılmış
hareketle production SSS testi yardım merkezi için de geçer. Yardım ve iletişim
sayfalarının giriş altı divider boşlukları masaüstünde iki yanda 32px,
küçük ekranlarda 24px olacak şekilde yalnız bu iki sayfanın yerleşiminde azaltıldı.
1440/768/390/320px localhost kontrolünde yatay taşma yoktur.
