# QR menü veri ve güvenlik mimarisi

## Kapsam

Faz 1, veri modeli, erişim güvenliği ve depolama altyapısını kurar. Menü yönetimi ekranları Faz 2'de; müşteri menüsü Faz 3'te; yayınlama işleminin transaction/RPC uygulaması Faz 4'te geliştirilecektir. Bu belge bu akışların tamamlandığını iddia etmez.

## Mevcut mimariyle uyum

Next.js App Router, strict TypeScript, Zod, Supabase Auth ve yerel `components/ui` korunur. Yeni dependency eklenmedi. Mevcut onboarding ve restoran profili `app_metadata.business_information` üzerinden çalışmaya devam eder; alan adı kaydı ve yayınlanan restoran profili değiştirilmedi.

`restaurants` tablosu tenant kimliğini oluşturur. İlk sürümde bir kullanıcı bir restoranın sahibidir (`owner_id` unique). Ekip/çoklu şube yönetimi için şimdiden rol sistemi kurulmaz; bunlar Faz 8'in kapsamıdır.

Kurulumu tamamlanmış mevcut hesaplar migration ile restoran kaydına bağlanır. Yeni hesaplar, Supabase Auth'taki sunucu tarafından yönetilen `raw_app_meta_data.onboarding_completed` alanı true olduğunda trigger ile bağlanır. Kullanıcının düzenleyebildiği `user_metadata` yetki kaynağı değildir. Trigger yinelenen güncellemelerde yeni restoran oluşturmaz.

## Tablolar

| Tablo                | Sorumluluk                                                        |
| -------------------- | ----------------------------------------------------------------- |
| `restaurants`        | Kullanıcı ile tenant kimliğini ilişkilendirme                     |
| `menus`              | Menü taslağı, para birimi, sıralama ve aktiflik                   |
| `menu_categories`    | Menüye bağlı kategoriler ve görünürlük                            |
| `menu_products`      | Fiyat, görsel referansı, içerik, alerjen, etiket, stok/görünürlük |
| `menu_option_groups` | Porsiyon veya ek malzeme grubu, seçim sınırları                   |
| `menu_options`       | Seçenek adı, fiyatı, bulunabilirliği ve sıralaması                |
| `menu_versions`      | Sürümlü yayın snapshot'ları                                       |
| `menu_publications`  | Menünün mevcut yayın sürümü ve yayın durumu                       |

Fiyatlar tam sayı alt para birimiyle (`price_minor`) saklanır; TRY için 12500 = 125,00 TL. Porsiyon seçeneğinin fiyatı mutlak fiyat, ek malzeme seçeneğinin fiyatı ürün fiyatına ektir. Bu sözleşme Faz 2 arayüzlerinde korunmalıdır.

Composite foreign key'ler kategori/ürün/seçeneklerin başka tenant'a veya yanlış menüye bağlanmasını engeller. Kimlik, tenant ve oluşturulma zamanı güncellenebilir form sözleşmesine dahil değildir; Data API column grant'leri de tenant ve timestamp değişikliklerini sınırlar. Tüm ilişki sütunları uygun indekslerle desteklenir.

Silme davranışı: Menü silinmesi kategorileri, ürünleri, seçenekleri ve yayın kayıtlarını; kategori silinmesi ürünleri ve seçenekleri siler. Sonraki arayüz fazında bu sonuçlar onay ekranında açıkça gösterilmelidir. Dosyalar otomatik silinmez; dosya temizliği Faz 7'de referans kontrolüyle yapılacaktır.

## Yetkilendirme

- Menü verisi için oturumlu Supabase istemcisi kullanılır; yönetim sorguları service role ile çalıştırılmaz.
- `requireRestaurant()` doğrulanmış ve onboarding'i tamamlanmış kullanıcıdan tenant kimliğini elde eder.
- Taslak tablolarda SELECT, INSERT, UPDATE ve DELETE için ayrı RLS politikaları bulunur.
- UPDATE politikaları hem USING hem WITH CHECK kullanır.
- Restoran sahipliği istemciden değiştirilemez veya oluşturulamaz.
- Anonim rol taslak tablolara erişemez.
- Snapshot ve yayın pointer'ı için istemci yazma izni yoktur. Gelecekteki yayınlama işlemi doğrulanmış sunucu sınırı içinde uygulanmalıdır.
- Public sürüm erişimi yalnızca aktif yayın pointer'ının gösterdiği sürüm için ve restoranın alan adı yayını aktifken mümkündür.
- Restoran sahibi kendi eski sürümlerini okuyabilir. Başka kullanıcı yalnızca erişime açık mevcut sürümü okuyabilir.

`private.restaurant_is_public()` yalnızca public erişime izin verilip verilmediğini belirten boolean döndürür. Private alan adı tablosunun verification token gibi alanlarını açmamak için sabit `search_path` kullanan dar kapsamlı SECURITY DEFINER fonksiyonudur. Public erişim kararı olduğu için giriş gerektirmez; tenant yönetimi yetkisi vermez ve API'ye açık schema'da bulunmaz. Diğer yeni fonksiyonlar SECURITY INVOKER'dır.

## Taslak ve yayın ayrımı

Normalize tablolar düzenlenebilir taslağı tutar. `menu_versions.snapshot`, `schema_version: 1` sözleşmesiyle üretilmiş kopyayı tutar. Public okuma taslak tablolarla birleştirme yapmaz.

`buildMenuSnapshot()` gizli kategorileri/ürünleri çıkarır, sıralamayı uygular ve açık bir alan listesiyle yalnızca müşteri verisini üretir. Sahip kimlikleri, ilişki alanları ve iç sıralama/görünürlük alanları snapshot'a taşınmaz. Tükenmiş ürünler bulunabilirlik bilgisiyle kalır. Dönen snapshot, taslak nesnelerinin sonradan değişmesinden etkilenmez.

Faz 4'te snapshot oluşturma ve yayın pointer'ının değiştirilmesi tek transaction içinde, tenant ve menü yetkisi doğrulanarak yapılmalıdır. Şu an yayınlama UI/RPC'si yoktur.

## Depolama geçişi

Yeni yüklemeler iki private Supabase bucket kullanır:

- `restaurant-assets`: `<user_id>/<logo|cover>/<uuid>.<webp|svg>`
- `menu-images`: `<restaurant_id>/product/<uuid>.webp`

Kaydedilen Supabase referansı `supabase/` öneki taşır. Önceki R2 referansları bu öneki taşımaz; `assets.ts` provider'ı açıkça ayırır. R2 için yeni yükleme kodu kaldırıldı; mevcut görsellerin önizleme ve doğrulama kodu korundu. Hiçbir R2 dosyası taşınmadı veya silinmedi. Eski görseller kullanıldığı sürece sunucudaki R2 okuma erişimi korunmalıdır.

Yüklemeler dosya boyutu/türü, gerçek raster decode ve SVG sanitizasyonundan geçen sunucu koduyla yapılır. Multipart gövdenin gerçek boyutu Content-Length olmasa da sınırlanır. Client INSERT/UPDATE/DELETE Storage politikası yoktur; böylece dosya doğrulaması doğrudan API yüklemesiyle atlanamaz. Yeni UUID yolları kullanılır; yayınlanan dosya üzerine yazılmaz.

Sahip önizlemeleri kullanıcı oturumu/RLS ile imzalanır; URL süresi 3600 saniyedir. Bucket'lar public değildir. Ürün görseli yükleme/doğrulama servisi, `requireRestaurant()` ile elde edilmiş sunucu context'ini kullanır. Faz 2'de ürün formuna bağlanmıştır.

**Public müşteri görselleri:** Faz 3'te yalnızca erişime açık snapshot referansları sunulmalıdır. Mevcut önizleme signer'ı public uç noktaya dönüşmemelidir. İmzalı URL'ler süreleri dolana kadar geçerli olduğundan yayından kaldırma için anında görsel erişimi kesilmesi isteniyorsa public servis her istekte yayın erişimini doğrulamalıdır.

## Tipler ve doğrulama

`lib/supabase/database.types.ts`, bağlı projenin public schema'sından Supabase CLI ile üretilir. SSR, browser, admin ve proxy istemcileri bu tipi kullanır.

```sh
npm run db:types
npm run typecheck
```

`lib/menu/validation.ts` yazılabilir veri sözleşmelerini, `snapshot.ts` public sürüm sözleşmesini tanımlar. SQL constraint'leri aynı kritik sınırları veritabanında korur. Dosya varlığı ve tenant'a ait olması ürün kaydından önce `verifyProductImage()` ile doğrulanmalıdır.

## Doğrulama

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run test:database
```

SQL entegrasyon testi iki tenant, trusted onboarding provisioning, SELECT/INSERT/UPDATE/DELETE sınırları, foreign key'ler, fiyat/etiket/alerjen sınırları, snapshot erişimi, yayından kaldırma, private bucket'lar ve cascade davranışını gerçek veritabanında doğrular. Tüm fixture verileri transaction sonunda rollback edilir.

HTTP/Storage testi için ayrı terminalde production sunucusu çalıştırılır:

```sh
npm run start -- --port 3010
npm run test:storage
```

Bu test geçici iki Auth hesabı oluşturur, e-posta göndermeden oturum açar, gerçek route üzerinden görsel yükler, önizleme/CSRF/tenant isolation/private bucket kontrollerini yapar ve restoran sayfasını açar. Test hesapları ve yüklenen görseller temizlenir. Testler yalnızca `.env.local` ile tanımlanmış ve ref/URL eşleşmesi doğrulanmış projeyi hedeflemelidir.

## Doğrulanmamış veya sonraki faza ait noktalar

- Docker daemon çalışmadığı için local Supabase sıfırdan başlatma testi yapılmadı. Migration'lar bağlı PostgreSQL 17/OrioleDB üzerinde preflight ve uygulama sonrası testlerle doğrulandı.
- Gerçek tarayıcıda dosya seçici/kırpma etkileşimi bu fazda otomatik test edilmedi; mevcut tasarım ve component davranışları korundu. HTTP yükleme ve sunucu render kontrolü yapıldı.
- Yeni dosyalar private Supabase Storage'dadır; eski R2 görsellerinin tamamının canlı önizlemesi toplu olarak test edilmedi.
- Mevcut restoran profili güncellemesi Auth metadata ve `published_business` için ayrı işlemler yapar. Hata kullanıcıya bildirilir; bu eski akış transaction garantisi taşımaz. Menü yayınlaması aynı deseni kullanmamalıdır.
- Mevcut Auth hesabında leaked password protection kapalı. [Supabase parola güvenliği](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) ayarı ayrıca ele alınmalıdır; bu çalışmada ücretli özellik veya plan değişikliği yapılmadı.
- `onboarding_domains` için policy yok advisor bildirimi, tablo anon/authenticated erişiminden tamamen kapalı ve yalnızca service role kullanıldığı için bilinçli bir durumdur. [Advisor açıklaması](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).
- Yeni tablolar henüz UI trafiği almadığından unused index INFO bildirimleri normaldir; ilişki/sıralama indeksleri korunur. [Advisor açıklaması](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index).

## Faz 2 ilerlemesi

Menü yönetimi UI, Server Action, transaction RPC ve test sözleşmeleri için
[menü yönetimi](menu-management.md) belgesine bakın.
