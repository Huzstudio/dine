# Müşteri menüsü — Faz 3

## Veri ve yayın sınırı

Tenant alt alan adı veya doğrulanmış özel alan adı `/` üzerinden müşteri menüsüne yönlenir. `publicRestaurant` service-role-only alan adı kaydından yalnızca yayınlanan işletme bilgileri ve sahibini okur; restoran eşleşmesini sunucuda çözer. Alan adı doğrulama token'ları ve hesap metadata'sı müşteriye aktarılmaz. Kurulumun 4. adımında yayınlanan işletme sayfası, restoran kaydı henüz oluşmasa da boş menüyle çalışmaya devam eder.

`publishedMenus` ayrı, oturumsuz publishable-key istemcisiyle `menu_publications → menu_versions` ilişkisini okur. Anon RLS yalnızca aktif restoranın güncel yayın pointer'ındaki sürümü sunar. Taslak tablo sorgusu yapılmaz; oturum açmış işletme sahibi de müşteri ekranında aynı public sınırını kullanır. Snapshot sözleşmesi doğrulanamazsa hata ekranı gösterilir; taslak veriye dönüş yapılmaz. Yeniden deneme yeni HTTP isteğiyle veriyi tekrar alır.

Menü sırası varsayılan yayın, yayınlanmış ad ve ID'ye göre deterministiktir. Varsayılan seçimi, özel önizleme ve atomik yayın yönetimi [Faz 4](menu-publication.md) ile uygulanmıştır. Faz 3 tarayıcı testleri public erişim sınırını bağımsız doğrulamak için gerçek, geçici yayın kayıtları yazar.

## Arayüz ve performans

Restoran başlığı, kare logo, kapak, tanıtım, adres, mevcut serbest metin çalışma saatleri ve güvenli HTTP(S) sosyal bağlantıları gösterilir. Menü ve kategori düğmeleri, Türkçe karakterlere duyarlı normalleştirilmiş arama ve birlikte uygulanan etiket filtreleri vardır. Tükenen ürünler ve seçenekler açıkça işaretlenir. Porsiyon fiyatları toplam, ek malzeme fiyatları ilave ücret olarak gösterilir. Sepet veya sipariş akışı yoktur.

Ürün detayı mevcut native `Dialog` kullanır; Enter, Tab ve Escape ile kullanılabilir, kapanınca odak açan düğmeye döner. Dokunma alanları en az 44 px; odak ve etiket kontrastı korunur. 390×844 ve 1440×1000 ekranlar kontrol edilmiştir.

Veri sorgusu yalnızca publication ID ve snapshot alanlarını alır; 100 yayınlık aralıklarla Supabase satır sınırını aşmadan okur. N+1 ürün/seçenek sorgusu yoktur. Menü içerikleri ilk yüklemede alınır ve görünür/çevrimiçi müşteri sekmesinde 5 saniyede bir güncellenir; kategori DOM'u ilk 24 ürünle sınırlandırılır ve kullanıcı daha fazla yükleyebilir. Arama `useDeferredValue` ile çalışır. Bu sürüm bütün yayınlanmış snapshot'ları taşıdığı için çok büyük toplam JSON payload'ları için sayısal yük/SLA testi yapılmış değildir; ihtiyaç oluştuğunda menü bazlı veri yüklemesi değerlendirilebilir.

## Görsel erişimi

Müşteriye Storage anahtarı yerine `has_image` ve `/media/product/<menu-id>/<product-id>` bağlantısı aktarılır. Logo/kapak yolları sabittir. Proxy yalnızca GET/HEAD `/` ve doğrulanan `/media` yollarını yönlendirir; doğrudan `/sites` ve yönetim yolları tenant hostunda kapalıdır.

Her görsel isteği alan adını ve ürünün **güncel yayınlanmış snapshot'ta bulunmasını** tekrar kontrol eder. `read_published_product_image` anonim RLS ile yalnız istenen ürün, üst kategori/menü bilgisi ve zamanlama ayarlarını döndürür; kullanılmayan çeviri/kampanyalar taşınmaz. Seçilen veri uygulama şemasıyla doğrulanır; tam müşteri sayfası bütün snapshot'ı doğrulamaya devam eder. Sunucu sahiplik/kind/UUID referansını doğrular. İzin verilen immutable Supabase dosyasının işlenmiş çıktısı varsa kullanır; yoksa private Storage'dan indirip işler. Key veya dış URL parametresi kabul edilmez. Gizli/taslak, başka tenant ve yayından kaldırılmış ürünlere 404; sistem veya geçersiz seçili yayın verisine 503 verilir. Yanıt `private, no-store`, `nosniff` ve `Cross-Origin-Resource-Policy: same-origin` kullanır. Önceden indirilmiş dosyanın kullanıcının cihazından silinmesi mümkün değildir; yeni istekler yeniden yetkilendirilir.

Görseller 320/640/1280 px WebP, kalite 80, en fazla 40 milyon kaynak pikseli ve 5 MB dosya sınırıyla işlenir. Mobil kapak/detay 640 px kaynak kullanır; ürünler lazy load edilir. SVG sanitize edilip rasterize edilir. Legacy R2 yalnızca doğrulanan yayınlanmış logo/kapak referansları için boyut ve süre sınırıyla okunur; toplu taşıma/silme yoktur. Supabase indirme ve sorgularında 15 saniye timeout vardır.

Next ortak image cache'ine yalnızca `/images/**` altındaki statik dosyalar alınabilir. Böylece manuel `/_next/image` isteği de korunan medya yolunu cache üzerinden yeniden sunamaz. İşlenmiş Supabase çıktılarının sunucu belleği önbelleği 24 MB / 128 kayıt / 5 dakika ile sınırlıdır; anahtarı dosya sürümü, sahip, tür, genişlik ve dönüşüm sürümünü içerir. Eşzamanlı aynı iş paylaşılır; hata/404 çıktıları ve üzerine yazılabilen legacy R2 dosyaları saklanmaz. Bu önbellek erişim kararını saklamaz, soğuk/başka Vercel instance'ında garanti edilmez. Dashboard artwork optimizasyonu ve mevcut owner görsel önizlemeleri korunur. 21 Ekim performans değişiklikleri additive RPC migration'ları gerektirir; Storage ve mevcut RLS izinleri genişletilmez. Ayrıntılar: [performans çalışması](performance.md).

## Doğrulama

- `npm test`: 58 unit testi; Türkçe arama, birleşik filtre, medya yolu/boyutu ve müşteri payload'ında anahtar gizleme dahil.
- `npm run typecheck`, `npm run lint`, production build ve değişen dosyalarda Prettier.
- `npm run test:database`, `npm run test:database:menu`: mevcut gerçek OrioleDB/RLS, pointer, taslak ve tenant regresyonları; transaction rollback.
- `npm run test:menu`: önceki 3 yönetim/güvenlik/sayfalama testi ve 2 müşteri/alan adı testi. Gerçek Chrome, gerçek HTTP ve geçici Supabase kayıtları; mock servis yok.
- Müşteri testi: logo/kapak, kategori/menü geçişi, 24 ürün/daha fazla, arama/etiket, fiyat/alerjen/seçenek, tükendi, native dialog odak/Escape, mobil/masaüstü taşma, WebP boyutu, Next optimizer reddi/statik dosya regresyonu, yayınlanmış yabancı tenant/gizli görsel reddi, taslak snapshot ayrımı, bozuk snapshot/hata/retry, unpublish ve alan adı kapatma.
- Kurulum testi: restoran provisioning öncesi işletme sayfası, pending/active özel alan adı ve bilinmeyen tenant.
- `npm run test:storage`: gerçek owner upload/private Storage/CSRF regresyonu. Fixture hesap ve nesneleri temizlenir.

Next loading boundary yanıtı stream etmeye başladıysa sonradan `notFound()` sayfası HTTP 200 ile gelebilir; kapalı alan adı testinde içerik sızmaması ve 404 ekranı ayrıca doğrulanır. Medya route'ları gerçek 404/503 kodlarını döndürür.

Fiziksel telefon, Safari/Firefox, local Docker ile sıfırdan Supabase ve bütün legacy R2 dosyaları bu fazda test edilmedi. Önceki dev dependency `braces` audit ve leaked password protection notları sürer. Yayın UI/transaction ve varsayılan menü Faz 4 ile uygulanmıştır; QR Faz 5 kapsamındadır.
