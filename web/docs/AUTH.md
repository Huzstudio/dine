# Kimlik doğrulama kurulumu

Üretim uygulaması **https://dine.huzstudio.com** üzerindedir. Vercel
`NEXT_PUBLIC_SITE_URL` değeri bu origin olmalıdır. Üretimde callback
`/auth/callback`, e-posta doğrulama `/auth/confirm` kullanır; yerelde
`/dine/auth/...` mount'u korunur. [Güncel adres sözleşmesi](dine-path.md).

## Ortam değişkenleri

`.env.local` içine Supabase URL ve publishable key, uygulama adresi,
`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_FROM_NAME`,
`NEXT_PUBLIC_TURNSTILE_SITE_KEY` ve `TURNSTILE_SECRET_KEY` ekleyin.

Gönderici: `noreply@huzstudio.com`. Resend üzerinde `huzstudio.com` alan adı
DNS kayıtlarıyla doğrulanmış olmalı. Resend anahtarı e-posta gönderim yetkisine sahip olmalı.
Cloudflare Turnstile widget'ında `localhost` ve yayın alan adını izinli adreslere ekleyin.

## Supabase Auth ayarları

Ortam dosyasını doldurduktan sonra:

```sh
npm run auth:configure
```

Bu komut `SUPABASE_PROJECT_REF` ve `SUPABASE_ACCESS_TOKEN` ile ilgili projede:

- Resend SMTP bağlantısını kurar (`smtp.resend.com`, 465, kullanıcı `resend`).
- E-posta ile kaydı ve zorunlu e-posta doğrulamasını etkinleştirir.
- Turnstile CAPTCHA korumasını Supabase Auth tarafında etkinleştirir.
- En az 8 karakter şifre şartını ayarlar; daha güçlü mevcut sınırı korur.
- Site URL, callback izin listesi ve Türkçe doğrulama/sıfırlama şablonlarını ayarlar.

Mevcut diğer Auth ayarları ve izinli yönlendirmeler korunur. Site URL ve üç e-posta
şablonu bu uygulama için güncellenir. Anahtarlar komut çıktısında gösterilmez.
Yayın adresi değişince `.env.local` / dağıtım ortamını güncelleyip komutu yeniden çalıştırın.
Management API token'ı yalnızca kurulumda gerekir; uygulamanın çalışma ortamına konması gerekmez.
Resend API key ve Turnstile secret Supabase'deki servis ayarlarında tutulur; uygulama
bunları istemciye göndermez. `.env.local` değişince geliştirme sunucusunu yeniden başlatın.

Manuel kurulumda Authentication ayarlarında aynı SMTP/CAPTCHA seçeneklerini etkinleştirin,
Confirm email seçeneğini açın ve `docs/emails/` şablonlarını ilgili e-postalara yapıştırın.
Turnstile'ı yalnızca forma eklemek yeterli değildir; Supabase CAPTCHA ayarı da açık olmalı.

## Akışlar

- `/auth/signup`: İsim, soyisim, e-posta, şifre, işyeri adı ve Turnstile. Başarılı kayıt sunucu sonucuna bağlı e-posta doğrulama dialogunu açar; kapatılınca giriş sayfasına yönlendirir.
- `/auth/login`: E-posta, şifre ve Turnstile. Doğrulanmamış e-posta ile giriş denemesi yeni Turnstile token’ı alıp doğrulama e-postasını otomatik yeniden gönderir; başarı dialog ile gösterilir. Gönderim hataları ve hız limitleri formda gösterilir.
- `/auth/resend`: Doğrulama e-postasını yeniden gönderme.
- `/auth/forgot-password`: Şifre sıfırlama e-postası isteme.
- `/auth/confirm`: Supabase token hash doğrulaması, e-posta bağlantısını farklı cihazda da açma.
- `/auth/callback`: PKCE callback desteği.
- `/auth/reset-password`: Geçerli oturumla şifre değiştirme.
- `/onboarding`: Kullanıcıyı tamamladığı adımlardan sonraki ilk açık adıma yönlendirir.
- `/onboarding/1`–`/onboarding/5`: Ortak step alanıyla beş ayrı, şimdilik boş kurulum sayfası.
- `/dashboard`: Sunucuda `getUser()`, e-posta doğrulaması ve onboarding tamamlanma kontrolüyle korunan başlangıç sayfası.

## Zorunlu onboarding

`auth.users.raw_app_meta_data.onboarding_completed` yalnızca boolean `true` olduğunda
uygulama erişimi açılır. Alan yoksa, false ise veya başka bir türdeyse onboarding gerekir.
Bu kalıcı Supabase kullanıcı kaydı oturumdan bağımsızdır; çıkış ve tekrar giriş bunu sıfırlamaz.
Kullanıcının değiştirebildiği `user_metadata` bu kontrol için kullanılmaz.
Proxy güncel kullanıcıyı `getUser()` ile doğrular; statik dosyalar dışında uygulama
sayfalarına doğrudan girişleri de denetler. Auth/doğrulama/şifre yenileme akışları kullanılabilir.
Tamamlamış kullanıcılar onboarding adresinden dashboard'a yönlendirilir.
Korumalı sayfalarda ve ileride uygulama verilerine erişen Server Action'larda
`requireOnboardedUser()` kullanılır. Gelecekteki veri tablolarında aynı kural RLS ile de uygulanmalıdır.

Adım ilerlemesi sunucu tarafından yönetilecek `app_metadata.onboarding_completed_steps`
alanından okunur (0–5 arası tamsayı). Eksik veya geçersiz değer 0 kabul edilir.
Tamamlanan adımlar ve ilk tamamlanmamış adım açıktır; sonraki adımlar butonda kilitlidir
ve doğrudan URL ile açılmaya çalışılırsa sunucuda ilk açık adıma yönlendirilir.
Step alanı masaüstünde solda 64px genişliğinde ve ekran yüksekliğinde,
800px ve altındaki ekranlarda üstte tam genişlikte ve 64px yüksekliğindedir.

İlk adımın işyeri bilgileri formu `saveBusinessInformation` Server Action'ıyla
kimliği doğrulanmış kullanıcının `app_metadata.business_information` alanına kaydedilir.
Başarılı kayıt ilk adımı tamamlanmış olarak işaretler ve ikinci adıma yönlendirir.
Sunucu yalnızca kendi belirlediği kullanıcı ID'sini ve doğrulanmış form alanlarını kullanır;
formdan ilerleme veya başka kullanıcı ID'si kabul edilmez. 2048 karakter açıklama sınırı
sunucuda da uygulanır. Önceki adımlara dönüldüğünde kayıtlı bilgiler gösterilir.

Diğer adım içerikleri ve onboarding'i tamamen bitirme endpoint'i henüz yoktur. Adımlar belirlendiğinde
sunucu tamamlanan bilgileri doğrulayıp bu alanı güvenilir bir yönetim işlemiyle güncellemelidir.
Tarayıcı, URL parametresi veya kullanıcı metadata'sı onboarding'i tamamlayamaz.

Oturum çerezleri `@supabase/ssr` ve Next.js proxy ile yenilenir. Auth cevapları önbelleğe
alınmaz. Turnstile token'ı Supabase Auth tarafından sunucuda doğrulanır ve her form
denemesinden sonra widget yenilenir. Turnstile alanları eksikse form gönderilemez.
Supabase Auth hız limitleri kayıt, giriş ve e-posta isteklerine uygulanır.

İsim, soyisim ve işyeri adı `auth.users.user_metadata` içinde saklanır.
Bu bilgiler yetki/rol veya işyeri sahipliği kontrolü için kullanılmaz.
Restoran tablosu ve üyelik/izin modeli henüz oluşturulmadı.
Kayıt/giriş akışları publishable key kullanır. `SUPABASE_SECRET_KEY` yalnızca
server-only yönetim istemcisinde, kimliği doğrulanmış kullanıcının onboarding
bilgilerini ve ilerlemesini kaydetmek için kullanılır; tarayıcıya aktarılmaz.

## Doğrulama

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

Servis kurulumu sonrası kendi test adresinizle kayıt olun; Resend e-postasını açın,
korumalı sayfaya erişimi, çıkışı, tekrar girişi ve şifre sıfırlamayı doğrulayın.
Gerçek kullanıcı oluşturulmadan yerel kontroller e-posta teslimatını doğrulamaz.

## Kaynaklar

- [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- [Supabase CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha)
- [Resend SMTP](https://resend.com/docs/send-with-supabase-smtp)

## Sosyal medya ve R2 görselleri

İkinci adımda platform seçimi ve link alanıyla sosyal medya satırları eklenir veya kaldırılır.
`saveSocialLinks` ilk adımın tamamlanmasını kontrol eder, bağlantıları kaydeder ve üçüncü
adıma yönlendirir. İlk adımın yeniden kaydı ikinci adımın mevcut bağlantılarını korur.
Logo ve kapak görseli yüklemeleri de ikinci adımdadır; ikinci adımda birlikte kaydedilir.
İlk adımın tekrar kaydı mevcut sosyal medya ve görsel referanslarını korur.
En fazla 15 satır ve her linkte 500 karakter desteklenir; yalnızca HTTP/HTTPS adresleri
sunucuda kabul edilir. Logo ve kapak görselleri, kullanıcı isteği doğrultusunda
Cloudflare R2 içinde tutulur (görsel depolaması için Supabase Storage yerine R2).

`.env.example` içindeki `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
ve `R2_BUCKET_NAME` değerlerini `.env.local` içine girin. Bucket adı
`huzstudio-dine-bucket`. R2 S3 API token'ına yalnızca bu bucket için Object Read & Write
yetkisi verin; genel Cloudflare API key kullanmayın. Anahtarlar tarayıcıya gönderilmez.
Bucket'ı herkese açmak gerekmez; önizlemeler bir saatlik imzalı okuma bağlantısı kullanır.
Yükleme uygulama sunucusundan yapıldığından tarayıcı–R2 CORS ayarı gerekmez.

`POST /api/onboarding/assets`, doğrulanmış oturumu ve aynı origin'i kontrol eder.
Logo PNG, JPEG, WebP veya SVG kabul eder ve en fazla 2 MB olabilir. Kapak
PNG, JPEG veya WebP kabul eder ve en fazla 5 MB olabilir. SVG sunucuda XML
olarak doğrulanır; script, olay handler’ları ve harici içerik ayıklanır. Raster dosyalarda
dosya imzası denetlenir. Raster seçiminde ortak ImageEditorDialog açılır;
sürükleme, yakınlaştırma, 90° döndürme ve kare/yatay kırpma desteklenir.
Onaylanan görüntü tarayıcıda WebP olarak işlenir ve ancak Devam et sırasında yüklenir. Anahtarlar
`<user-id>/<logo|cover>/<uuid>.<extension>` düzenindedir. Form kaydı,
kullanıcıya ait dosyanın R2 içinde var olduğunu kontrol eder; anahtar ve sosyal linkler
kalıcı işyeri bilgilerine eklenir. Görsel seçimi yalnızca cihazda önizleme oluşturur. Yüklemeler Devam et sırasında
yapılır; yükleme bitmeden adım kaydedilmez. Yeni dosyalar kullanıcı ID kök klasöründe
logo ve cover alt klasörlerine ayrılır; eski onboarding/ anahtarları okunmaya devam eder.
Kaldır butonu görselin formdaki referansını kaldırır; bucket'taki dosyayı silmez.
Kullanılmayan yüklemeler için ileride lifecycle/temizlik politikası tanımlanabilir.
R2 kimlik bilgileri doldurulmadan gerçek yükleme doğrulanamaz.

## Hesap e-postası ve şifre güvenliği (14 Ekim 2026)

Hesap e-postası ayrı formdan değiştirilir. `updateUser({email})` mevcut adresi anında değiştirmez;
Secure Email Change ile mevcut ve yeni adresin onayı beklenir. `/auth/confirm` yalnızca
izinli `email`, `recovery` ve `email_change` token türlerini kabul eder.

`node --env-file=.env.local scripts/configure-account-security.mjs` mevcut SMTP/CAPTCHA
ayarlarını değiştirmeden çift onayı, şifre/e-posta değişimi bildirimlerini ve native mevcut
şifre ayarını etkinleştirip Management API üzerinden yeniden doğrular.

Projede gözlenen GoTrue v2.197.0, native `current_password` değerini ayar açıkken bile
kontrol etmedi. Bu nedenle uygulamanın şifre değişiminde, mevcut şifre ve tek kullanımlık
Turnstile tokenıyla `signInWithPassword` çağrılır. Kullanıcı kimliği mevcut oturumla
karşılaştırılır; doğrulama oturumu kapatılır; ancak sonra şifre güncellenip tüm oturumlar
kapatılır. Yanlış şifre, CAPTCHA veya ağ hatasında şifre güncellenmez. Şifre sıfırlama
akışı e-posta recovery doğrulamasıyla ayrı kalır.

**Sağlayıcı sınırı:** Uygulama sunucusundaki bu kontrol doğrulanmıştır. Native mevcut
şifre ayarının doğrudan GoTrue API'de zorlanması için sağlayıcının destekleyen Auth sürümüne
geçmesi gerekir. Ayarın açık olması tek başına bu güvenceyi sağlamaz.

E-posta testleri gerçek kullanıcı adresleri yerine Resend'in `delivered+...@resend.dev`
test alıcılarını kullanır. Gerçek gönderilmiş onay bağlantıları Resend API'den yalnızca
bu test alıcıları için okunur; yeni adresin tek onayı yeterli değildir. CAPTCHA koruması
E2E için kapatılmaz; otomasyon altında başarılı CAPTCHA/şifre değişimi manuel kabul bekler.
