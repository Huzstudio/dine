# Önizleme ve yayınlama — Faz 4

## Kullanıcı akışı

Menü düzenleyicide **Önizleme ve yayın** paneli taslak/yayın durumunu, son yayın zamanını, sürümünü, yayınlanmamış değişiklikleri ve varsayılan menüyü gösterir. Yayınlama, güncellemeleri yayınlama, varsayılan seçimi ve onaylı yayından kaldırma gerçek Server Action/RPC işlemleridir. Menü kartları durum ve son yayın zamanını tek toplu sorguyla alır.

Önizleme `/preview/menu/<menu-id>` adresinde restoran sahibinin oturumuyla açılır. Müşteri menüsünün `RestaurantHeader`, `MenuBrowser`, `ProductDetail` ve restoran bilgileri bileşenlerini kullanır. Yalnızca kaydedilen taslak gösterilir; gizli kategoriler/ürünler müşteriyle aynı şekilde filtrelenir. Pasif menü de önizlenebilir, fakat yayınlanamaz. Restoran başlığında mevcut hesap işletme bilgileri kullanılır; işletme ayarlarının önceki yayın davranışı korunur.

Önizleme ve yayın formdaki kaydedilmemiş alanları almaz. Menü ve kategori düzenlemeleri taslaktır. Yayındaki menüde ürün formunu kaydetmek, ürün ve seçeneklerle birlikte menünün kaydedilmiş taslağını aynı transaction içinde yeniden yayınlar; ayrıca Yayınla gerekmez. Bu işlem menünün diğer kaydedilmiş taslak değişikliklerini de kapsar. Yayın kontrolleri başarısızsa ürün kaydı da geri alınır ve hata gösterilir. Henüz yayınlanmamış veya yayından kaldırılmış menüde ürün kaydı yalnızca taslak olarak kalır. Taslak menüyü pasifleştirmek yayındaki sürümü otomatik kapatmaz; erişimi kapatmak için **Yayından kaldır** kullanılır.

## Önemli dosyalar

- `app/dashboard/menu/publication-actions.ts`: doğrulanmış Server Action ve revalidation.
- `components/menu/publication-panel.tsx`: yayın durumu, kontroller, varsayılan ve onay dialogu.
- `app/preview/menu/[menuId]`: özel müşteri görünümü ve oturum korumalı medya.
- `lib/menu/publication.ts` / `publication-data.ts`: veri sözleşmesi, kontroller ve owner veri erişimi.
- `lib/menu/public-data.ts`: anonim current snapshot okumasında varsayılan sırası.
- `supabase/tests/menu_publication.sql` / `menu_publication_scale.sql`: yetki, atomiklik, Unicode/UUID ve büyük ağaç testleri.
- `tests/menu/publication.spec.ts`: gerçek özel önizleme/yayın UI ve eşzamanlı RPC senaryoları.

## Veritabanı sözleşmesi

Dört additive migration publication metadata'sını ve son snapshot sorgusunu kurar:

- `20261014055724_menu_publication_transactions.sql`
- `20261014061626_optimize_menu_publication_snapshot.sql`
- `20261014062501_materialize_menu_snapshot_aggregates.sql`
- `20261014064948_harden_publication_snapshot_contract.sql`

Mevcut tablolar/snapshot'lar silinmez; RLS ve doğrudan yazma izinleri genişletilmez. `menu_publications` alanları: `is_default`, son yayın taslağının `source_token` değeri ve `revision`. Partial unique index restoran başına en fazla bir varsayılan menüye izin verir; varsayılan işaretçisi yalnızca yayındaki kayıtta olabilir.

`read_menu_draft` oturum/RLS ile sahip olunan ağacı tek MVCC statement içinde okur. Her katmanda sıralı, açık alan listeli snapshot ve tam taslak içerik/kimlik/sıra/timestamp verisinin deterministik MD5 kontrol değeri üretilir. MD5 bir yetkilendirme sırrı değildir; auth/tenant kontrolünden ayrı bir optimistic concurrency işaretidir. Sadece menünün `updated_at` değerini karşılaştırmak ürün/seçenek değişikliklerini kaçıracağından bütün ağaç kapsanır. Taslak kontrol değeri yayın metadata'sından bağımsızdır.

`change_menu_publication` public RPC **SECURITY INVOKER** olarak yalnızca authenticated rolüne açıktır. Immutable snapshot tablolarına client yazma izni vermemek için mutation gövdesi API'ye açılmayan `private` schema'da dar bir **SECURITY DEFINER** helper kullanır. Helper her çağrıda `auth.uid()`, Auth kaydının güncel e-posta doğrulaması/trusted onboarding metadata'sı ve açık restoran sahipliği kontrolünü yapar. Sabit boş search_path ve açık EXECUTE revoke/grant vardır; kullanıcı metadata'sı yetki kaynağı değildir. İstemci restaurant ID, snapshot, sürüm ID veya Storage anahtarı göndermez.

İşlem sırası restoran advisory lock → menü advisory lock → menü row lock → publication row lock şeklindedir. Bu sıra mevcut menü kaydetme/çoğaltma akışlarıyla uyumludur. Yayın sırasında beklenen taslak kontrol değeri ve publication revision yeniden karşılaştırılır. Snapshot, monoton sürüm numarası ve current pointer tek transaction'da yazılır. Validation/çatışma durumunda hiçbir yeni sürüm veya kısmi pointer kalmaz. Beklenen çakışmalar `PT409`, yayınlama gereksinimleri `PT422` kullanır; custom `40001` retry sorunu tekrar oluşturulmaz.

İlk yayın varsayılan olur. Başka menüyü varsayılan yapma ve varsayılanı yayından kaldırırken kalan bir yayını seçme atomiktir. Kardeş yayın metadata'sı değiştiğinde revision da ilerler; eski panel yanlış menüyü kapatamaz. Varsayılan menü tamamen silinmişse public görünüm yayındaki ad/ID sırasına döner; sonraki yayın veya açık seçim varsayılanı tekrar belirler. Varsayılan/kapama işlemleri sürüm oluşturmaz; son yayın tarihi ve immutable geçmiş korunur. Mevcut onaylı menü silme işlemi kendi FK cascade davranışını korur.

## Yayın kontrolleri

- Etkin menü, aktif restoran alan adı ve yayınlanan işletme kaydı.
- En az bir görünür kategoride görünür ürün.
- Alanların müşteri sözleşmesiyle uyumlu uzunluğu; Unicode UTF-16/boşluk ve RFC UUID sınırları da kontrol edilir. Doğrudan API ile oluşturulmuş geçersiz kimlik veya boş alerjen yayınlanamaz.
- Seçenek grubu/tercih sayıları, porsiyonda tek seçim ve karşılanabilir minimum seçim. Tükenmiş ürünün seçenekleri okunabilir kalır.
- Ürün görselinin doğru tenant referansında ve private Storage metadata'sında bulunması, WebP MIME ve dosya boyutu.

UI hızlı kontrolleri gösterir; RPC aynı sınırı bağımsız uygular. İşlem pending iken düğmeler kilitlenir, ilgili eylemin loading durumu gösterilir. Hata başarı gibi ele alınmaz; eski form ve sistem hataları layout bildiriminde kalır. Boş dashboard footer'ı yalnızca menü ekranlarında gizlenerek yeni yayın düğmelerini örtmesi engellenir; diğer sayfa footer işlemleri korunur.

## Medya, erişim ve cache

Önizleme görselleri `/preview/menu/<menu-id>/media/...` altında, aynı verified restaurant guard ve sahip olunan görünür ürün/kategori kontrolüyle gelir. Public medya yoluna taslak key aktarılmaz; signed URL müşteriye veya önizleme payload'ına gönderilmez. Sayfa `noindex/nofollow`; medya `private, no-store`, `nosniff`, `noindex/noarchive` ve same-origin resource policy kullanır. Anon kullanıcı girişe yönlenir, yabancı tenant kayıt/görsel alamaz. Görsel işleme ve legacy logo/kapak okuması mevcut sunucu reader'ını paylaşır.

Public sayfa ve medya güncel publication pointer'ını her istekte okur; cache'ten taslak/yayından kaldırılmış görsel sunulmaz. Next image optimizer yalnızca statik `/images/**` dosyalarına açıktır. Mutasyonlar menü layout'u, ilgili düzenleyici/önizleme ve site layout'unu revalidate eder. Açık müşteri sekmesi görünür ve çevrimiçiyken 5 saniyede bir route verisini yeniler; sekmeye geri dönüldüğünde veya bağlantı geri geldiğinde de günceller. Devam eden yenileme sırasında yeni istek başlatılmaz. Arama, açık ürün detayı ve kaydırma korunur; özel taslak önizlemesi periyodik sorgu yapmaz. Önceden indirilmiş içeriği kullanıcının cihazından silme iddiası yoktur.

## Doğrulama ve performans

- `npm test`: 62 unit testi.
- `npm run typecheck`, `npm run lint`, değişen dosyalarda Prettier, production build.
- `npm run test:database`, `npm run test:database:menu`, `npm run test:database:publication`: gerçek OrioleDB/RLS/CRUD ve publication rollback testleri.
- `npm run test:menu`: 7 gerçek Chrome E2E senaryosu; eski 5 senaryo ve yeni 2 yayın/önizleme senaryosu birlikte geçti. Son performans/UI düzeltmesinden sonra yeni 2 senaryo ayrıca tekrar geçti.
- `npm run test:storage`: owner upload/WebP/private bucket/CSRF/tenant regresyonu geçti.
- Önizleme ve medyaya anon/yabancı erişim, gerçek UI ürün düzenlemesinin yayından ayrılması, güncel fiyat/seçenek, varsayılan geçişi, iptal/onaylı unpublish, geçmişin korunması, stale draft/publication ve iki eşzamanlı RPC'den yalnızca birinin commit etmesi doğrulandı.
- Auth kaydının doğrulaması/onboarding durumu değiştiğinde eski JWT metadata'sına güvenilmediği SQL testinde doğrulandı.
- 390×844 ve 1440×1000 görünümü ve yatay taşma kontrol edildi; ekran görüntüleri incelendi.
- Fixture hesapları ve ürün Storage nesneleri temizlendi; fixture hesap ve orphan product object sayısı 0 olarak ayrıca kontrol edildi.

`npm run test:database:publication-scale` 50 kategori, 1.000 ürün, 1.000 seçenek grubu ve 3.000 tercih üzerinde snapshot/yayın bütünlüğünü doğrular. Seyrek istatistiklerde planner'ın inline JSON aggregate'larını nested loop içinde tekrar hesaplaması giderildi: her JSON katmanı MATERIALIZED ile bir kez üretilir. Son bağlı DB ölçümü snapshot **675,69 ms**, yayın **1.260,40 ms**; yalnızca DB içi, tek işlem ölçümüdür. Trafik yükü/SLA taahhüdü değildir. Optimizasyonlarda eski/yeni payload ve kontrol değeri eşitliği ayrı rollback preflight ile doğrulandı; source değişmeden mevcut yayın dirty işaretlenmez.

## Sınırlar

Fiziksel telefon, Safari/Firefox, local Docker ile sıfırdan Supabase ve gerçek eşzamanlı müşteri trafik/SLA testi yapılmadı. Çok büyük toplam snapshot payload'ları için Faz 3'teki sınır sürer. Storage nesneleri immutable, client yazma/silme kapalıdır; ileri dosya temizliği yayın/geçmiş referanslarını dikkate almalıdır (Faz 7). QR üretimi/kalıcı bağlantı Faz 5 kapsamındadır.

Son Supabase advisor kontrolünde yeni schema güvenlik/performance WARN/ERROR yok; önceki [leaked password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) uyarısı sürer. Önceki dev dependency audit ve service-role-only tablo/unused index INFO notları değişmedi.

Yetki kararları için [Supabase database functions](https://supabase.com/docs/guides/database/functions#security-definer-vs-invoker), cache API için kurulu Next.js `node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md` esas alındı.

## Tek görünür menü ve yeniden etkinleştirme

14 Ekim 2026 ürün kararıyla bir restoranın aynı anda yalnızca bir menüsü müşterilere açıktır.
`20261014151933_exclusive_menu_activation.sql` mevcut varsayılanı korur; diğer yayınların
sadece erişim bayraklarını kapatır. Taslaklar, ürünler ve immutable sürümler silinmez.
Partial unique index, servis veya eşzamanlı işlemlerde de iki açık yayın oluşmasını engeller.

`publish` diğer yayını kapatıp yeni snapshot'ı tek etkin menü yapar. `activate` son
yayınlanmış sürümü açar; sonradan yapılan taslak düzenlemelerini yayınlamaz. İlk kez
etkinleştirme, kurulum ve yayın doğrulamalarından geçen açık yayın onayıdır. Tenant advisory
lock, sahiplik/verified onboarding kontrolü ve beklenen revision işlemi tek transaction'da
korur. `unpublish` daha önce pasifleştirilen menüyü kendiliğinden açmaz. Mevcut `default`
RPC operasyonu geriye uyumluluk için korunur; UI tek etkin yayın kullandığı için ayrı bir
varsayılan değiştirme düğmesi göstermez.

Menülerim durum filtresi taslağın `is_active` bayrağı yerine gerçek yayın erişimini sorgular.
Yayına geçme onayı dialog içinde kalır; kurulum eksikleri açılışta ve pencereye dönüldüğünde
sunucudan yenilenir. Yayın sonrasında turuncu deneme alanı kalkar, yeşil Yayında işareti ve
ayrı yayın yönetimi düğmesi görünür.
