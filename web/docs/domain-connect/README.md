# Huzstudio Cloudflare Domain Connect hazırlığı

Şablonun sağlayıcısı `huzstudio.com` (Huzstudio), servisi `website` olarak tanımlıdır. Dine dahil aynı A/CNAME ve TXT doğrulama yapısını kullanan Huzstudio uygulamaları bu şablonu paylaşabilir. Uygulama adresi ve doğrulama değerleri her bağlantı için ayrı gönderilir. Farklı DNS kayıt türlerine ihtiyaç duyan uygulamalar için ayrı servis şablonu gerekir. Her uygulama kendi domain sahipliği kontrolünü ve güvenli imza üretimini sunucuda yapmalıdır.

Uygulama API tokenı istemez. Cloudflare kullanan, henüz doğrulanmamış bir domain için **Domaini bağla** düğmesi Cloudflare'ye yönlendirir. Kurulum tablosu doğrudan gösterilir; manuel/otomatik mod düğmeleri yoktur. Başka DNS sağlayıcısında kullanıcı bu tabloda kalır. Doğrulanmış domain yeniden yönlendirilmez.

Şu anda Huzstudio'ya ait Domain Connect şablonu Cloudflare’de onaylanmadığı ve sunucu imza anahtarı yapılandırılmadığı için yönlendirme Cloudflare'nin DNS kayıtları ekranına gider. Bu bağlantı Cloudflare’de hesap/domain seçtirir; seçilen domainin DNS > Records ekranına devam edilir. Bu ekran kayıtları kendiliğinden eklemez. Buton tıklamasında yeni sekme açılır; sunucu kayıt ve DNS kontrolünü tamamlayınca Cloudflare adresi bu sekmede açılır. Mevcut uygulama sekmesi ve DNS tablosu korunur. Yeni sekme engellenirse `target="_blank"` bağlantısından tekrar açılabilir. Otomatik ekleme için aşağıdaki harici kurulum gereklidir.

1. `huzstudio.com.website.json` dosyasını [Domain Connect Templates](https://github.com/Domain-Connect/Templates) deposunda yayımlayıp Cloudflare'ye şablon onboarding başvurusu yapın. Kullanıcı şablon için [PR #2347](https://github.com/Domain-Connect/Templates/pull/2347) açtı. Cloudflare başvuru e-postası henüz gönderilmedi.
2. En az 2048 bit RSA anahtarı üretin. Özel anahtarı yalnız `DOMAIN_CONNECT_PRIVATE_KEY` sunucu secret'ına ekleyin; repoya veya tarayıcıya koymayın.
3. Açık anahtarın iki TXT parçası 15 Ekim 2026 tarihinde DNS’te doğrulandı. Yeni anahtar kurulurken public anahtarı Domain Connect biçiminde `_dcpubkeyv1.domainconnect.huzstudio.com` TXT kaydında yayımlayın (`p=1,a=RS256,d=<SPKI DER base64>`; kayıt 255 karakteri geçerse `p=2` vb. parçalara ayırın). Cloudflare başvurusuna bu FQDN'yi, şablon bağlantısını ve Huzstudio SVG logosunu ekleyin. A/CNAME kayıtları için **DNS only / proxied=false** talep edin.
4. `NEXT_PUBLIC_SITE_URL` değerini gerçek uygulama HTTPS adresine ayarlayın. Şablon Cloudflare'de onaylanıp test edildikten sonra `DOMAIN_CONNECT_ENABLED=true` yapın. `DOMAIN_CONNECT_KEY_ID` varsayılanı `_dcpubkeyv1`'dir.

Sunucu şablon desteğini Cloudflare'nin sabit API adresinde kontrol eder. Destek yoksa, anahtar eksik/hatalıysa veya kayıtlar şablona sığmıyorsa manuel Cloudflare ekranına döner. İmzalı senaryoda yalnız gerekli kayıt grupları gönderilir: bir A/CNAME, Huzstudio sahiplik TXT'si ve en fazla dört Vercel TXT kaydı. Başka zone'a ait kayıtlar reddedilir. MX/e-posta kayıtları şablona dahil değildir. Son DNS değişikliklerini Cloudflare kendi onay ekranında gösterir.

Cloudflare dönüşünde uygulama mevcut oturumun kayıtlı domainini yeniden kontrol eder. URL'deki başarı/hata değerleri aktivasyon kanıtı değildir; Huzstudio TXT sahipliği, Vercel doğrulaması ve DNS kontrolü hâlâ zorunludur.

Kaynaklar: [Cloudflare Domain Connect](https://developers.cloudflare.com/dns/reference/domain-connect/), [Domain Connect senkron akış ve imza standardı](https://github.com/Domain-Connect/spec/blob/master/Domain%20Connect%20Spec%20Draft.adoc).
