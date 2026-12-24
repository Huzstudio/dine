# Dine uygulama ve adres sözleşmesi

21 Ekim 2026. Üretim uygulamasının adresi **https://dine.huzstudio.com**.
Vercel ortamında `NEXT_PUBLIC_SITE_URL=https://dine.huzstudio.com` kullanılmalıdır.

## Tarayıcı adresleri ve dahili yollar

| Kullanım          | Üretim tarayıcı adresi | Dahili / yerel route     |
| ----------------- | ---------------------- | ------------------------ |
| Ana sayfa         | `/`                    | `/dine`                  |
| Panel             | `/dashboard`           | `/dine/dashboard`        |
| Giriş             | `/auth/login`          | `/dine/auth/login`       |
| OAuth dönüşü      | `/auth/callback`       | `/dine/auth/callback`    |
| E-posta doğrulama | `/auth/confirm`        | `/dine/auth/confirm`     |
| Kurulum           | `/onboarding`          | `/dine/onboarding`       |
| API               | `/api/menu/assets`     | `/dine/api/menu/assets`  |
| Taslak önizleme   | `/preview/menu/:id`    | `/dine/preview/menu/:id` |
| Basılı QR hedefi  | `/q/:qr_id`            | `/dine/q/:qr_id`         |

Dosyalar `app/dine` altında kalır. `@/app/dine/...` importları ve
`revalidatePath('/dine/...')` dosya/cache yollarıdır; toplu değiştirilmez.
Proxy, Dine hostunun temiz adresini aynı istek içinde dahili route'a rewrite eder.
Yerel geliştirme ve ortak hostlarda `/dine` mount'u korunur. Müşteri restoran
hostlarında menü `/`, yetkili görseller `/media` altında kalır.

Link/ButtonLink/client router `components/navigation/link.tsx` üzerinden,
server redirectleri `serverApplicationPath`, mutlak servis dönüş adresleri
`applicationUrl`, browser fetch adresleri `browserApplicationPath` üzerinden
üretilir. Dış OAuth sağlayıcı adreslerine dokunulmaz. Eski
`dine.huzstudio.com/dine/...` adresleri query parametrelerini koruyan 308 ile
kanonik karşılığına gider. Eski callback/QR bağlantıları ve callback allowlist
kayıtları uyumluluk için tutulur. `huzstudio.com/dine` adresinin ana web projesinden
Dine hostuna yönlendirilmesi ayrı hosting/web projesi sorumluluğudur; bu uygulama
ana site dağıtımını değiştirmez.

## Supabase Auth ve e-posta

- Site URL: `https://dine.huzstudio.com`.
- Güncel callback: `https://dine.huzstudio.com/auth/callback`.
- Güncel token doğrulama: `https://dine.huzstudio.com/auth/confirm`.
- Kayıt, tekrar doğrulama, e-posta değiştirme ve şifre sıfırlama e-postaları
  `/auth/confirm?token_hash=...&type=email|email_change|recovery` kullanır.
- Recovery doğrulaması `/auth/reset-password`, e-posta değiştirme doğrulaması
  `/dashboard/settings/account`, normal doğrulama `/dashboard` adresine gider.
- OAuth PKCE callback'i `/auth/callback` olarak kalır. Eski recovery callback
  `next=/dine/auth/reset-password` ipucu kabul edilir; keyfi dış next adresi alınmaz.
- E-posta şablonları yalnız açık listede bulunan confirm hedeflerini kullanır;
  eski callback hedefi veya bilinmeyen hedef gelirse üretim confirm adresine döner.
- Geliştirmede confirm/callback adresleri `http://localhost:3000/dine/auth/...`
  biçimindedir. Google/Apple sağlayıcısına kaydedilen Supabase
  `https://<project-ref>.supabase.co/auth/v1/callback` URI'si değişmez.

Dar kapsamlı güncelleme (SMTP/CAPTCHA/sağlayıcı secret ayarlarını değiştirmez):

```sh
node --env-file=.env.local scripts/configure-dine-path.mjs --dry-run
node --env-file=.env.local scripts/configure-dine-path.mjs
```

Script Site URL'yi, güncel ve eski exact callback izin listesini ve üç e-posta
şablonunu günceller; tekrar GET ile kaydedilen alanların eşitliğini doğrular.
Genel `npm run auth:configure` aynı URL sözleşmesini kullanır, ayrıca SMTP ve
CAPTCHA kurulumu da yaptığı için yalnız adres geçişinde gerekli değildir.

## Dil çerezi

`dine.huzstudio.com` üzerinde `dine_locale` host-only cookie `Path=/` ile kaydedilir.
Dil değiştirilirken aynı hosttaki eski `Path=/dine` cookie sona erdirilir; iki değer
birbirini gölgelemez. Yerel/ortak hostta `Path=/dine` korunur. Hesap dil tercihi,
httpOnly/secure/SameSite=Lax davranışı ve dahili layout revalidation korunur.

## Kontroller

URL geçişi unit testleri; üretim/yerel mutlak URL, server redirect, dil cookie
kapsamı, OAuth keyfi next reddi, üç OTP türü ve yeni/legacy allowlist sözleşmesini
veri yazmadan doğrular. Gerçek sağlayıcı hesabıyla giriş/e-posta teslimi ayrı
kabul adımıdır; bu görev kullanıcı hesabı oluşturmaz veya e-posta göndermez.

21 Ekim doğrulaması: Supabase Site URL, canonical callback/confirm izinleri ve üç
e-posta şablonu dar kapsamlı scriptle kaydedilip tekrar GET ile doğrulandı. Eski
izinler korundu. 24 odaklı unit ve 8 gerçek production build tarayıcı testi geçti;
build, lint, TypeScript ve format denetimleri başarılı. Genel unit koşumunda
296 testten 290'ı geçti; mevcut sidebar button envanteri, turuncu palet beklentisi
ve auth-logo compat kuralından kaynaklanan 6 tasarım denetimi hatası sürüyor.
Bu kaynaklar veya denetim istisnaları değiştirilmedi. Yeni migration gerekmez;
uygulama kaynakları için Vercel deploy gerekir. Commit/push/deploy yapılmadı.
