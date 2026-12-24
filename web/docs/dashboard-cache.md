# Dashboard ziyaret önbelleği

Ana sayfa, Menülerim, menü içeriği, kategori içeriği, ürün düzenleme,
restoran bilgileri, QR liste/düzenleyici ve alan adı sayfaları ziyaret sonrası
30 dakika (1800 saniye) Next client router belleğinde yeniden kullanılabilir.
Sayfa bazında `unstable_dynamicStaleTime` kullanılır; kurulu Next.js sürümünün
page config şeması ve RSC yanıtındaki `d` alanı bu seçeneği destekler.
Deneysel API olduğu için Next yükseltmesinde entegrasyon testi çalıştırılmalıdır.
Global staleTimes değiştirilmez: müşteri menüsü, auth, ödeme/güvenlik ve operasyon
sayfaları bu uzun süreye dahil değildir. LocalStorage/IndexedDB veya paylaşılan
sunucu veri önbelleği eklenmez; mevcut oturum/RLS kontrolleri korunur.

Bu süre anlık senkronizasyon garantisi değildir. Başka cihaz veya sekmede yapılan
bir değişiklik mevcut sekmede 30 dakikaya kadar eski görünebilir. Tam yenileme
veya router.refresh güncel sunucu yanıtını alır. Bellek tahliyesi veya belge
navigasyonu önbelleği daha erken bırakabilir; bu, kalıcı çevrimdışı depolama değildir.

Menü mutation'ları ana sayfa sayaçlarını, menü listesini ve ilgili menünün alt
sayfalarını revalidatePath ile geçersiz kılar. Restoran ve yayın mutation'ları
zaten dashboard layout'unu yeniler. Başarılı logout, cookie temizliğinin ardından
kök layout'u revalidate eder ve login'e yönlendirir; eski hesap payload'ı tekrar
kullanılmaz. Oturum süresi uzatılmaz, router.refresh çağrıları engellenmez.

Doğrulama: `node scripts/cache/verify-dashboard.mjs` geçici, izole bir Next
production uygulaması kurar; Supabase'e bağlanmaz veya üretim verisi yazmaz.
Gerçek istemci router'ında Chromium/WebKit ile ziyaretin tekrar kullanılması, 29. dakikada cache hit, 31. dakikada yeni render, mutation sonrası yenilenme
ve logout→farklı hesap girişinde önceki verinin kullanılmaması kontrol edilir.
Bu test gerçek oturumlu uygulama route kabulünün yerine geçmez.
