# Menü ziyaret toplama

Yayınlanmış müşteri menüsünün ilk görünür açılışı aynı origin `POST /_visit`
yoluna UUID olay/menü kimliği gönderir. Cookie ve IP tarayıcı gövdesinden alınmaz;
istek IP'si analitik olayına eklenmez. Proxy yalnız müşteri domainindeki bu POST'u
imzalı iç route'a taşır;
`/sites/.../visit` doğrudan açılmaz. Origin, domain parametresinden ve adres
politikasından doğrulanır; framework rewrite sırasında Host değişebilse de
başka origin'in isteği kabul edilmez. Arka plan sekmesi görünür olana kadar
kayıt göndermez; RSC refresh/metadata/media/HEAD/prefetch kayıt oluşturmaz.

`DINE_VISIT_SIGNING_KEY` canonical base64 en az 32 rastgele byte; aynı değer API
`Visits__IngestionKey` ayarındadır. Bu sır tarayıcıya/build arg'a verilmez.
İstek başlıkları IP kaynağı olarak kullanılmaz; `x-real-ip` ve
`x-forwarded-for` ziyaret olayına kopyalanmaz. Sahte cookie imzası reddedilir;
ziyaretçi host-only HttpOnly SameSite=Strict (HTTPS'te Secure) cookie'si 30 günde
sona erer. Anonim kod kişi kimliği değildir.

Analitik 3 saniye süreyle ayrı API isteği yapar; başarısızlık menüyü durdurmaz ve
sonsuz retry yapmaz. Backend olay kimliğiyle tekrarları eler, toplam ve ayrıntıyı
atomik yazar. IP adresi kaydedilmez. Ayrıntılar 30 gün, menü toplamları süresiz
tutulur. Yönetim paneli
`/dine/visits` ayrı izinli API üzerinden bunları gösterir.

`node scripts/verify-menu-visits.mjs` production Next build'ini rastgele yerel
portta sentetik ingestion peer ile başlatır; routing, imza, cookie tekrar kullanımı,
origin ve iç route korumasını sınar. Gerçek DB sayımı Dine backend PostgreSQL
suite'inde; admin ekranı workspace `verify-dine-admin.py --visits` akışındadır.
