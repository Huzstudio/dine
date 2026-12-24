# Faz 2 — Menü yönetimi

## Ekranlar

- `/dashboard/menu`: Sayfalı menü listesi; oluşturma, çoğaltma ve onaylı silme.
- `/dashboard/menu/new`: Menü adı, açıklaması, para birimi ve etkinlik durumu.
- `/dashboard/menu/[menuId]`: Menü düzenleme, kategori yönetimi, ürün listesi, sıralama ve toplu işlemler.
- `/dashboard/menu/[menuId]/products/new?category=...`: Görsel, ürün bilgileri ve seçeneklerle oluşturma.
- `/dashboard/menu/[menuId]/products/[productId]`: Ürün ve seçenek ağacını düzenleme; kategori değiştirme.

Mevcut `components/ui` bileşenleri ve dashboard tasarımı kullanılır. Yeni UI kütüphanesi yoktur. Menü listesi, kategoriler ve ürünler 20 kayıtlık sayfalarla yüklenir. Kategori seçici de sayfalıdır; API'nin satır limitinde sessiz kesilme yapılmaz.

Menü etkinliği yayın durumu değildir. Müşteri menüsü Faz 3, yayınlama UI/transaction akışı Faz 4 kapsamındadır. Faz 2 taslakları yönetir ve mevcut yayın snapshot'larını değiştirmez.

## Kod sorumlulukları

- `lib/menu/data.ts`: Kullanıcı oturumuyla, açık tenant ve üst kayıt filtreleriyle veri okuma. Listelerde gerekli sütunlar ve count/range kullanılır. Seçenekler yalnızca ürün editöründe tek ilişkili sorguyla alınır.
- `lib/menu/management.ts`: Yazılabilir sözleşmeler, para/yüzde dönüşümü, seçim limitleri ve sayfalama sabitleri.
- `app/dashboard/menu/actions.ts`: Authentication context, input validation, görsel doğrulama, RPC çağrısı ve ilgili yönetim sayfalarının revalidation'ı.
- `lib/menu/mutation-result.ts`: Beklenen doğrulama/veritabanı hataları ile beklenmeyen sistem hatalarının ayrılması.
- `components/menu`: Formlar, seçenek editörü, onay dialogları, sıralama, toplu işlemler, sayfalama ve kalıcı geri bildirimler.
- `app/api/menu/assets`: CSRF kontrolü ve gerçek gövde boyutu limitiyle ürün görseli yükleme.
- `app/api/menu/categories`: Yetkili menü için sayfalı kategori seçimi.

## Transaction ve güvenlik

Yeni RPC'ler SECURITY INVOKER ve sabit boş `search_path` kullanır. EXECUTE yalnızca authenticated rolüne verilir; anon ve service role üzerinden menü mutasyonu yapılmaz. Kullanıcı oturumunun RLS ve column grant'leri geçerliliğini korur. RPC'ler tenant kimliğini kullanıcı sahipliğinden veya RLS ile erişilebilen menüden çıkarır.

Menü ağacı işlemleri menü kimliğine bağlı transaction advisory lock ile sıralanır. Menü oluşturma/çoğaltma sırası için restoran kimliğiyle ek lock alınır; restoran tablosuna UPDATE izni verilmez. Lock'lar transaction sonunda otomatik bırakılır. Beklenen eski form/sıralama çakışmaları `PT409` ile HTTP 409 döndürür; `40001` custom iş kuralı hatası olarak kullanılmaz çünkü bazı PostgREST sürümleri bu kodda transaction'ı tekrar dener. [Supabase açıklaması](https://supabase.com/docs/guides/troubleshooting/high-cpu-and-infinite-transaction-retries-when-using-custom-error-codes-in-rpc-functions-77326b).

- **Ürün kaydetme:** Ürün ve tüm seçenek grupları/seçenekleri tek RPC içinde kaydedilir. Mevcut seçenek ağacı aynı transaction içinde değiştirilir. Herhangi bir hatada önceki ürün ve seçenekler korunur.
- **Çoğaltma:** Menü tüm kategorileri, gizli ürünleri ve seçenekleriyle kopyalanır. Yeni kimlikler üretilir; menü pasif başlar ve yayın pointer/snapshot'ları kopyalanmaz. Ürün çoğaltma seçeneklerini de kapsar. Kopya adı üretilirken emoji dahil UTF-16 karakter sınırı korunur; SQL code point sayımı yüzünden form sınırı aşılmaz.
- **Silme:** Native dialog açık sonuçları gösterir. Sunucu onay alanını, tenant'ı, kayıt kapsamını ve güncelleme zamanını doğrular. Menü silinmesi kategori/ürün/seçenekler yanında yayın sürümlerini ve pointer'ını da kaldırır. Görseller otomatik silinmez; ortak referanslar korunur ve dosya temizliği Faz 7'de yapılacaktır.
- **Düzenleme:** `updated_at` kontrolü eski formun yeni verinin üzerine yazmasını engeller. Kayıt yenilendiğinde form yeniden oluşturulabileceği için conflict/system hata mesajı layout'taki kalıcı bildirimde de gösterilir. Form key'leri kayıt kimliği ve güncelleme zamanını birlikte kullanır.
- **Sıralama:** Drag-and-drop görüntülenen sayfadaki sıralamayı atomik değiştirir; önceki sıra da doğrulanır. Yukarı/aşağı/en başa/en sona düğmeleri tüm kategori kapsamını kullanır ve sayfa sınırlarını aşabilir. Mobil/klavye kullanımı drag gerektirmez.
- **Toplu işlem:** Seçilen tüm ürünlerin aynı yetkili menüye ait olması gerekir. Eksik/yabancı/tekrarlı ID, geçersiz değer veya fiyat taşması tüm işlemi geri alır. Seçenek fiyatları değişmez.

## Fiyat ve seçenek sözleşmesi

UI fiyat metni en fazla iki ondalık basamakla, nokta veya virgülle girilir. Dönüşüm tam sayı arithmetic ile yapılır; float fiyat saklanmaz. Yüzde değişimi basis point kullanır (`10,25% = 1025`); SQL numeric arithmetic ile alt para birimine yuvarlanır.

Formlarda TRY, EUR, USD ve GBP seçilebilir; mevcut farklı bir para birimi varsa korunup seçenek olarak gösterilir. Para birimi değişikliği kur dönüşümü yapmaz.

Porsiyon/boyut grubunda tek seçim vardır ve seçenek fiyatı tam fiyattır. Ek malzeme seçeneğinin fiyatı ilave ücrettir. En fazla 20 grup ve grup başına 30 seçenek kabul edilir. Grup adı, seçenek adı/fiyatı ve minimum/maksimum seçim sınırları hem sunucu sözleşmesinde hem RPC/SQL constraint'lerinde kontrol edilir. Seçenekleri formdan kaldırma, ürün kaydedilene kadar taslak değişikliktir; Vazgeç ile iptal edilir.

## Görseller

Ürün görselleri mevcut yükleme/kırpma bileşenini kare oranla kullanır. PNG/JPEG/WebP kabul edilir; SVG ürün görseli olarak kabul edilmez. Yeni dosyalar private `menu-images` bucket'ında değişmez UUID yollarına yazılır. Tenant context ve gerçek dosya metadata'sı kayıt öncesi doğrulanır. Eski logo/kapak R2 okuma uyumluluğu korunur.

## Testler

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run test:database
npm run test:database:menu
npm run test:menu
```

`test:database` Faz 1 regresyonlarını; `test:database:menu` transaction, ilişkiler, tüm CRUD/çoğaltma işlemleri, tenant sınırları, sıralama, toplu güncelleme, eski form kontrolü ve yayın snapshot'larının korunmasını gerçek OrioleDB üzerinde doğrular. SQL fixture'ları rollback edilir.

`test:menu`, production build üzerinde gerçek Chrome ile çalışır. Playwright yalnızca dev dependency olarak sürümü sabitlenmiştir. Yerelde mevcut Chrome kullanılır; CI'da Chromium kullanılacaksa önce `npx playwright install chromium` çalıştırılıp `PLAYWRIGHT_CHANNEL=chromium` verilir.

Tarayıcı testleri geçici Supabase Auth hesaplarıyla gerçek Server Action/Storage akışlarını çalıştırır; mock backend kullanmaz. CRUD, drag-and-drop, fiyat/etiket/durum, seçenekler, görsel seçme/kırpma, silme onayı/klavye odak döngüsü, sayfalama, sayfa sınırlarını aşan sıralama, tenant saldırısı ve stale form kontrolünü kapsar. Mobil görünüm 390×844, masaüstü 1440×1000 ölçülerinde kontrol edilir. Test kullanıcıları ve dosyaları temizlenir. Trace kapalıdır; test çıktıları Git'ten hariç tutulur.

Faz 1 HTTP/Storage regresyonu için ayrıca:

```sh
npm run start -- --port 3010
npm run test:storage
```

## Operasyon notları

- Local Docker daemon kullanılabilir olmadığı için local Supabase sıfırdan başlatma testi bu fazda yapılmadı. Migration'lar bağlı OrioleDB üzerinde rollback preflight ve uygulama sonrası entegrasyon testleriyle doğrulandı.
- Fiziksel telefon veya Safari/Firefox testi yapılmadı; mobil viewport ve gerçek Chrome testi vardır.
- Önceki fazdaki leaked password protection ayarı hâlâ ayrı bir operasyon konusudur.
- `npm audit`, mevcut ESLint geliştirme zincirinde `braces` kaynaklı high uyarısı bildiriyor. Kurulu/sunulan `braces` sürümü 3.0.3; audit'in önerdiği Next ESLint 14'e major downgrade uygulanmadı. `npm audit --omit=dev` runtime bağımlılıkları için sıfır açık bildiriyor. [Güvenlik bildirimi](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm).
- Yeni liste trafiği az olduğundan unused index INFO uyarıları indeksleri kaldırma gerekçesi sayılmaz. RLS/ilişki ve sıralama indeksleri korunur.

## Anlık arama — 19 Ekim 2026

Menü, kategori, ürün ve dışa aktarma/yedekleme listelerindeki arama alanları
`useLiveListFilters` ortak hook'unu kullanır. Her input değişikliği beklemesiz
`router.replace` ile sunucu filtresini yeniler; Ara düğmesi yoktur. Arama ve
durum kontrolleri yanıt beklenirken yazılabilir/seçilebilir kalır, en son yerel
sorgu ve durum korunur. Değişiklik sayfalamayı sıfırlar, metni URL'de güvenle
encode eder; scroll ve her harf için yeni history kaydı oluşturmaz.

Arama değişikliğine bağlı React key'leri kaldırıldı; input odağı korunur.
Yedekleme seçimi sayfa/filtre anahtarına göre hâlâ sıfırlanır, fakat arama alanı
remount edilmez. Tarayıcı geri/ileri ve dış URL navigasyonu tamamlanmış filtre
props'larından tekrar gösterilir. Enter formu göndermek yerine mevcut aramayı
uygular. Yardım, çeviri, kampanya ve müşteri menüsü aramaları zaten anlıktır.

Doğrulama: 131 izole tarayıcı testi (6 yeni anlık arama senaryosu dahil), lint,
typecheck ve production build geçti. Menü/kategori/ürün gerçek localhost
sayfalarında yalnızca okuma yapan arama kontrolleri yapıldı. Unit suite 228/232
geçti; mevcut `.auth-visual-logo .app-logo` compat-growth kaydı dört guard
assertion'ını ve style:check'i engelliyor. Genel format kontrolündeki beş eski,
bu değişiklikte dokunulmayan dosya uyarısı sürüyor; değiştirilen dosyalar formatlı.
