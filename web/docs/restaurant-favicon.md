# Restoran sekme ikonu

Logo yükleme API’si mevcut logo kaydına ek olarak 16/32/48/64 piksel PNG kareleri içeren bir ICO üretir. Orijinal logo mevcut Supabase Storage akışında kalır; türetilmiş ICO kullanıcı isteği doğrultusunda R2’ye `USER_ID/favicon/SHA256_LOGO_KEY.ico` yoluyla, `image/x-icon` içerik türünde yazılır. Sunucuda mevcut R2 ayarları gereklidir. ICO yazımı başarısızsa yükleme başarılı sayılmaz ve yeni Supabase logo nesnesi kaldırılır.

Müşteri sayfası yalnız yayımlanmış restoran logosundan `/media/favicon.ico?v=SHA256_LOGO_KEY` metadata bağlantısını üretir. Bu yol host/aktif domain/yayımlanmış işletme üzerinden yetkilendirilir; ham storage yolları ve R2 erişim anahtarları tarayıcıya aktarılmaz. Eski bir logo sürümünün adresi 404 döner. Logo olmayan restoran için ikon tanımlanmaz.

Önceden yüklenmiş logoların ICO’su ilk yetkili favicon isteğinde oluşturulup R2’ye kaydedilir. Bu işlem orijinal logoyu veya kayıtlı restoran verisini değiştirmez. R2 türevleri orijinal logo anahtarıyla değişir; eski türevler yeni logo olarak sunulmaz. Mevcut Supabase görsel temizleyicisi R2 türevlerini silmez; R2 nesne temizliği ayrıca yönetilir.

Doğrulama: ICO başlığı ve tüm karelerin bağımsız çözülmesi, şeffaf kenarlar, kullanıcı sınırı; gerçek yükleme API’si → R2 nesnesi → müşteri ikon yanıtı ve eski logoların üretimi için entegrasyon testi.
