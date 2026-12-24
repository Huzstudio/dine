# Google ve Apple ile giriş / kayıt

Giriş ve kayıt ekranları aynı Supabase OAuth PKCE akışını kullanır. Sağlayıcı dönüşünde mevcut hesabın oturumu açılır. İşletme kurulumu tamamlanmış hesap panele, kurulumu eksik hesap onboarding ekranına gider. Yeni sosyal hesap, ad/soyad ve işyeri bilgisini şifresiz tamamlamak üzere `/auth/signup` (üretim Dine alan adı) ekranına gider. Kayıt bilgileri tamamlanınca mevcut onboarding akışı devam eder.

Profil bilgileri yalnız ekran yönlendirmesinde kullanılır. İşletme erişimini açan `app_metadata.onboarding_completed` kontrolü korunur. Supabase aynı doğrulanmış e-posta için desteklediği otomatik kimlik eşlemesini yürütür; uygulama e-posta adresiyle ayrı bir hesap araması veya manuel birleştirme yapmaz. Apple kullanıcısı e-postasını gizlerse Apple relay adresi farklı bir hesap kimliği olabilir.

## Sağlayıcı kurulumu

17 Ekim 2026 kontrolünde bağlı projede Google ve Apple kapalıydı. Çalışır uçtan uca giriş için aşağıdaki kurulum gerekir; kod değişikliği sağlayıcıları kendiliğinden etkinleştirmez.

1. Supabase → Authentication → URL Configuration altında Site URL `https://dine.huzstudio.com` olmalıdır. Redirect URLs listesinde `https://dine.huzstudio.com/auth/callback` ve `https://dine.huzstudio.com/auth/confirm` bulunmalıdır. Geliştirmede `http://localhost:3000/dine/auth/callback` ve `/dine/auth/confirm` kullanılır. Eski exact callback adresleri mevcut bağlantılar için korunur. Dar kapsamlı güncelleme: `node --env-file=.env.local scripts/configure-dine-path.mjs`. `NEXT_PUBLIC_SITE_URL` Vercel üzerinde `https://dine.huzstudio.com` olmalıdır. Ayrıntılar: [adres sözleşmesi](dine-path.md).
2. Google Auth Platform üzerinde web OAuth istemcisi oluşturun. Supabase Dashboard'un gösterdiği `https://<project-ref>.supabase.co/auth/v1/callback` adresini Google Authorized redirect URIs listesine ekleyin. Client ID ve Client Secret değerlerini Supabase → Authentication → Providers → Google alanına kaydedip sağlayıcıyı etkinleştirin. Temel `openid`, e-posta ve profil kapsamları yeterlidir.
3. Apple Developer üzerinde Sign in with Apple etkin App ID, ilişkili web Services ID ve key oluşturun. Alan adını ve Supabase callback adresini Apple tarafına kaydedin. Services ID ve üretilmiş OAuth secret değerini Supabase Apple sağlayıcısına kaydedip etkinleştirin. Web OAuth için Apple secret yenileme süresini takip edin; Supabase dokümanı altı ayda yenileme gereğini belirtir.
4. Gizli anahtarları `NEXT_PUBLIC_` değişkenlerine veya repoya eklemeyin. OAuth sağlayıcı secret değerleri Supabase tarafında kalır.

Kaynaklar: [Google kurulumu](https://supabase.com/docs/guides/auth/social-login/auth-google), [Apple kurulumu](https://supabase.com/docs/guides/auth/social-login/auth-apple), [kimlik eşleme](https://supabase.com/docs/guides/auth/auth-identity-linking).

## Gerçek sağlayıcı kabulü

Sağlayıcılar açıldıktan sonra her iki sağlayıcı için giriş ekranından yeni hesap → kayıt tamamlama; giriş ekranından mevcut hesap → panel/kurulum; kayıt ekranından yeni hesap → kayıt tamamlama; kayıt ekranından mevcut hesap → panel/kurulum senaryolarını kontrol edin. İptal, süresi dolmuş/tekrar kullanılmış callback ve geçersiz kayıt alanlarını da kontrol edin. Bu kontrol gerçek sağlayıcı hesabı gerektirir; otomatik testler yeni harici hesap oluşturmaz.
