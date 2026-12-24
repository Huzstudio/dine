export type LegalPageSlug = 'privacy' | 'terms' | 'refund' | 'security' | 'accessibility';
export type LegalSection = {
  title: string;
  paragraphs: string[];
  items?: string[];
  links?: { label: string; href: string }[];
};
export const LEGAL_UPDATED_AT = '19 Ekim 2026';
// Owner-supplied identity; unresolved launch details are tracked in docs/legal-readiness.md.
export const LEGAL_CONTENT: Record<LegalPageSlug, LegalSection[]> = {
  privacy: [
    {
      title: 'Veri sorumlusu ve kapsam',
      paragraphs: [
        'Dine, Huzstudio markası altında Berkay Huz tarafından sunulan dijital menü hizmetidir. Hesap, abonelik, destek ve hizmet güvenliği için yürütülen kişisel veri işleme faaliyetlerinin veri sorumlusu Berkay Huz’dur. İletişim ve başvuru adresi: info@huzstudio.com.',
        'Bu metin hesap sahiplerini, site ziyaretçilerini ve menü ziyaretçilerini bilgilendirir. Restoranların kendi amaçlarıyla menülerine ekledikleri kişisel veriler bakımından ilgili restoranın sorumlulukları saklıdır; Dine bu içeriklerin teknik olarak saklanmasını ve yayımlanmasını sağlar. Restoranın kendi veri kullanımıyla ilgili taleplerde ilgili restorana da başvurabilirsiniz.',
      ],
    },
    {
      title: 'Toplanan veriler ve toplama yöntemleri',
      paragraphs: [
        'Veriler; kayıt ve giriş ekranları, hesap ve restoran formları, yüklenen dosyalar, destek e-postaları, tarayıcı istekleri ve abonelik bildirimleri üzerinden elektronik ortamda elde edilir. Google veya Apple ile giriş seçildiğinde, sağlayıcının paylaştığı hesap tanımlayıcısı, e-posta ve profil bilgileri alınabilir.',
      ],
      items: [
        'Hesap ve iletişim: ad, soyad, e-posta, kullanıcı kimliği ve giriş için gerekli kimlik doğrulama kayıtları.',
        'Restoran ve içerik: işletme adı, iletişim bilgileri, menüler, ürünler, görseller, alan adı ve yayın tercihleri.',
        'Abonelik: Polar müşteri ve abonelik kimlikleri, plan, ödeme/abonelik durumu ve dönem tarihleri. Tam kart numarası ve kart güvenlik kodu Dine tarafından alınmaz veya saklanmaz.',
        'Teknik ve destek kayıtları: IP adresi, tarayıcı/cihaz bilgileri, oturum ve güvenlik kayıtları ile bize gönderdiğiniz yazışmalar.',
      ],
    },
    {
      title: 'İşleme amaçları ve hukuki sebepler',
      paragraphs: [
        'Kişisel veriler amaçla bağlantılı, sınırlı ve ölçülü olarak işlenir. KVKK’nın 5. maddesindeki işleme şartları, ilgili faaliyetin niteliğine göre uygulanır. Gerekli bir işleme şartı bulunmayan isteğe bağlı işlemler için ayrıca açık rıza alınması gerekir; bu metni okumak açık rıza vermek anlamına gelmez.',
      ],
      items: [
        'Hesap oluşturma, oturum açma, menü yönetimi/yayınlama ve abonelik erişimi: sözleşmenin kurulması veya ifası için gerekli olma.',
        'Destek taleplerini ve uyuşmazlıkları yönetme: talebe göre sözleşmenin ifası veya bir hakkın tesisi, kullanılması ya da korunması.',
        'Yetkisiz erişimi ve kötüye kullanımı önleme, hizmet hatalarını inceleme: temel hak ve özgürlüklere zarar vermemek kaydıyla meşru menfaat.',
        'Yetkili makam talepleri ve zorunlu kayıt yükümlülükleri: kanunlarda açıkça öngörülme veya hukuki yükümlülüğün yerine getirilmesi.',
      ],
    },
    {
      title: 'Herkese açık menü içerikleri',
      paragraphs: [
        'Yayımladığınız restoran iletişim bilgileri, menü içerikleri ve görseller, alan adınız veya QR bağlantınız üzerinden herkesçe görüntülenebilir. Bu alanlara yalnızca paylaşmaya yetkili olduğunuz bilgileri ekleyin. Dine özel nitelikli kişisel veri yüklemenizi talep etmez.',
        'Yayını durdurmak veya içeriği silmek, üçüncü kişilerin daha önce aldığı ekran görüntülerini, kopyaları veya arama motoru önbelleklerini kendiliğinden kaldırmaz.',
      ],
    },
    {
      title: 'Hizmet sağlayıcılar ve diğer alıcılar',
      paragraphs: [
        'Yeni uygulamada hesap ve kimlik işlemleri Huzstudio .NET servisleriyle, ürün verileri PostgreSQL ve görseller yapılandırılan R2 depolamasıyla yönetilir. Cloudflare bot koruması, Resend işlem e-postaları ve Polar ödeme hizmetleri yapılandırıldıkları ortamlarda kullanılır. Barındırma ve DNS/TLS sağlayıcısı dağıtım ortamına göre belirlenir.',
        'Polar, ödeme işlemlerinde kayıtlı satıcı (Merchant of Record) olarak kendi amaçları ve yükümlülükleri kapsamında da veri işler. Ödeme ekranına verdiğiniz bilgiler Polar’ın gizlilik bildirimine tabidir. Dine, abonelik erişimini yönetmek için gerekli durum bildirimlerini alır. Veriler ayrıca kanuni şartlar oluştuğunda yetkili kurumlara veya hukuki taleplerin yönetimi için gerekli kişilere aktarılabilir.',
      ],
      links: [
        {
          label: 'Polar gizlilik bildirimi',
          href: 'https://polar.sh/legal/privacy',
        },
      ],
    },
    {
      title: 'Yurt dışına aktarım',
      paragraphs: [
        'Kullanılan uluslararası altyapı ve ödeme hizmetlerine bağlı olarak veriler Türkiye dışında da işlenebilir. Bu hizmetlerin kullanımı, verilerin yalnız Türkiye’de saklandığı anlamına gelmez.',
        'Yurt dışına aktarım bakımından KVKK’nın 9. maddesindeki şartlar ve uygulanabilen diğer veri koruma kuralları geçerlidir. Aktarım yapılan hizmetler, veri konumları ve aktarıma ilişkin güvenceler hakkında info@huzstudio.com üzerinden bilgi isteyebilirsiniz. Bu metin, yurt dışına aktarıma yönelik bir açık rıza beyanı değildir.',
      ],
    },
    {
      title: 'Saklama ve silme',
      paragraphs: [
        'Hesap ve restoran içerikleri hizmetin sunulması için gerekli süre boyunca; abonelik kayıtları ödeme/erişim yönetimi, hukuki yükümlülükler ve hakların korunması için gerekli süre boyunca saklanır. Teknik kayıtların saklanmasında güvenlik amacı, olay inceleme ihtiyacı ve kullanılan sağlayıcının kayıt döngüsü dikkate alınır.',
        'Hesap ayarlarından yapılan silme ve dondurma işlemleri kayıtlı e-postaya gönderilen kodla doğrulanır. Kalıcı silme onaylandığında erişim ve yayın kapanır; hesap ve restoran içerikleri silinir. Dondurmada 14 gün içinde yeniden giriş yapılmazsa geri dönüş kapanır ve ilk günlük otomatik temizlikte hesap silinir. Hesabın kapatılması veya silme talebi üzerine kimlik ve yetki kontrolü yapılır. İşleme sebebi sona eren veriler silinir, yok edilir veya anonim hâle getirilir; zorunlu saklama ya da devam eden uyuşmazlıklar nedeniyle tutulması gereken kayıtlar ilgili amaçla sınırlı kalır. Yedeklerden temizleme, ilgili yedekleme döngüsüne bağlı olabilir. Polar’ın kendi kayıtlarının saklanması ayrı gizlilik bildirimine tabidir.',
      ],
    },
    {
      title: 'Haklarınız ve başvuru',
      paragraphs: [
        'KVKK’nın 11. maddesi kapsamında verilerinizin işlenip işlenmediğini ve amacına uygun kullanılıp kullanılmadığını öğrenme, bilgi isteme, yurt içi/yurt dışı alıcıları öğrenme, eksik veya yanlış verileri düzelttirme, kanuni şartlarla silme/yok etme ve bu işlemlerin alıcılara bildirilmesini isteme haklarınız vardır. Münhasıran otomatik analizle aleyhinize sonuç doğmasına itiraz edebilir, hukuka aykırı işleme nedeniyle zararınız varsa giderilmesini talep edebilirsiniz.',
        'Başvurunuzu tercihen hesabınızda kayıtlı e-posta adresinden info@huzstudio.com adresine, “Kişisel veri başvurusu” konusuyla iletin. Adınızı, talebinizi ve yanıt için iletişim bilginizi belirtin. Kanunun ve ilgili başvuru usullerinin gerektirdiği kimlik teyidi istenebilir; parola veya kart bilgisi göndermeyin.',
        'Usulüne uygun başvurular, niteliğine göre mümkün olan en kısa sürede ve en geç 30 gün içinde sonuçlandırılır. Başvuru ücretsizdir; ayrıca maliyet gerektiren işlemlerde yalnız Kurulun belirlediği tarife uygulanabilir. Kurula şikâyet dâhil kanuni başvuru yollarınız saklıdır.',
      ],
      links: [
        {
          label: 'KVKK aydınlatma yükümlülüğü',
          href: 'https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu-',
        },
      ],
    },
    {
      title: 'Çerezler ve değişiklikler',
      paragraphs: [
        'Oturum, güvenlik ve dil tercihleri için gerekli tarayıcı depolamaları kullanılır. Bu metin sürümünde Dine’in kendi sitesinde isteğe bağlı reklam veya analitik izleyici etkin değildir. Polar’ın ödeme ekranındaki veri ve çerez kullanımı kendi bildiriminde açıklanır.',
        'Veri işleme faaliyetlerinde önemli değişiklik olduğunda bu sayfa ve gerektiğinde ilgili bilgilendirme kanalları güncellenir. Yeni bir işlem için ayrıca rıza gerekiyorsa, yalnız metni güncellemek rıza yerine geçmez.',
      ],
      links: [
        {
          label: 'Çerez tercihleri',
          href: '/dine/cookies',
        },
      ],
    },
  ],
  terms: [
    {
      title: 'Hizmet sağlayıcısı ve koşulların kapsamı',
      paragraphs: [
        'Dine, Huzstudio markası altında Berkay Huz tarafından sunulur. Hizmetle ilgili iletişim adresi info@huzstudio.com’dur. Dine; restoran ve benzeri işletmelerin dijital menü hazırlaması, yönetmesi, yayımlaması ve QR kodla paylaşması için kullanılan çevrimiçi bir yazılımdır.',
        'Bu koşullar Dine kullanımını düzenler. Dine esas olarak işletmelere yöneliktir; bir işlemin tüketici işlemi olup olmadığı fiilî amacına ve uygulanabilir hukuka göre belirlenir. Zorunlu tüketici ve kişisel veri koruma hakları bu koşullarla kaldırılamaz.',
      ],
    },
    {
      title: 'Hesap, yetki ve güvenli kullanım',
      paragraphs: [
        'Kayıt bilgilerinizin doğru ve güncel olması, hesabı kullanmaya ve temsil ettiğiniz işletme adına işlem yapmaya yetkili olmanız gerekir. Oturum bilgilerinizi koruyun; yetkisiz erişim şüphesini gecikmeden destek adresine bildirin.',
        'Başka hesaplara izinsiz erişmek, güvenlik önlemlerini aşmak, zararlı yazılım veya spam yayımlamak, hukuka aykırı içerik barındırmak ve hizmeti başkalarının kullanımını engelleyecek biçimde kullanmak yasaktır. Teknik güvenlik sınırları ile hesabınıza uygulanan plan kotaları geçerlidir.',
      ],
    },
    {
      title: 'İçeriğiniz ve kullanım hakkı',
      paragraphs: [
        'Menü, fiyat, alerjen, fotoğraf, logo ve bağlantıları yayımlama hakkına sahip olmalı; içerikleri doğru ve güncel tutmalısınız. İçeriklerinizin hakları sizde kalır. Dine’e yalnız hizmeti sunmak için gerekli saklama, çoğaltma, teknik dönüştürme ve seçtiğiniz kanallarda yayımlama yetkisi verirsiniz.',
        'Restoranın ürünleri, gıda bilgileri ve restoran-misafir arasındaki işlemler ilgili restoranın sorumluluğundadır. Dine bu işlemlerin satıcısı değildir. Dine yazılımının ve markasının hakları ilgili hak sahiplerine aittir; abonelik bu hakları devretmez.',
      ],
    },
    {
      title: 'Planlar, ücretlendirme ve otomatik yenileme',
      paragraphs: [
        'Ücretsiz plan ve Dine Pro’nun kapsamı, kullanım sınırları ve güncel fiyatları ilgili plan/üyelik ekranında açıklanır. Pro aylık veya yıllık dönemlerle sunulur. Ücretsiz deneme yoktur. Vergi, para birimi, tahsil edilecek toplam tutar ve yenileme dönemi ödeme onayından önce gösterilir; satın almadan önce bu bilgileri kontrol edin.',
        'Ücretli abonelik iptal edilmedikçe seçilen dönem sonunda otomatik yenilenir ve yeni dönemin ücreti tahsil edilir. Ücretli erişim, başarılı ödeme ve abonelik doğrulamasına bağlıdır. Fiyat veya aboneliği etkileyen önemli değişiklikler yürürlüğe girmeden önce uygulanabilir bildirim kurallarına göre açıklanır; geçmiş ödemeler geriye dönük değiştirilmez.',
      ],
    },
    {
      title: 'Polar üzerinden satın alma',
      paragraphs: [
        'Sipariş ve ödeme süreci çevrimiçi yetkili satıcımız Polar üzerinden yürütülür. Polar, bu siparişlerin kayıtlı satıcısıdır (Merchant of Record); ödeme, faturalandırma, ödeme desteği ve iadeleri kendi alıcı koşulları kapsamında yönetir. Dine’in kullanımı ve ürün desteği için Berkay Huz ile info@huzstudio.com üzerinden iletişim kurabilirsiniz.',
        'Ödeme sırasında gösterilen Polar alıcı koşulları işlem için ayrıca geçerlidir. Tam kart bilgilerinizi Dine’e veya destek e-postalarına göndermeyin.',
      ],
      links: [
        {
          label: 'Polar alıcı koşulları',
          href: 'https://polar.sh/legal/checkout-buyer-terms',
        },
        {
          label: 'Polar ödeme desteği',
          href: 'mailto:support@polar.sh',
        },
      ],
    },
    {
      title: 'İptal, iade ve abonelik sonu',
      paragraphs: [
        'Abonelik, Polar’ın işlem e-postasındaki yönetim bağlantısından veya Polar ödeme desteğinden iptal edilebilir. İptal kural olarak mevcut ücretli dönemin sonunda yürürlüğe girer ve sonraki yenilemeyi durdurur. Hesabı kullanmamak, menüyü yayından kaldırmak veya özel alan adını ayırmak aboneliği iptal etmez.',
        'İptal ve ödeme iadesi ayrı işlemlerdir. İade ve cayma talepleri aşağıdaki politikada açıklanır. Ücretli dönem sona erdiğinde Pro özelliklerine erişim sona erer ve Free plan sınırları uygulanır; bu durum hesabın veya tüm içeriklerin aynı anda silineceği anlamına gelmez. Hesap ayarlarındaki doğrulanmış dondurma veya silme işlemi, tamamlanmadan önce otomatik yenilemeyi durdurur. İptal tamamlanamazsa işlem tamamlanmış sayılmaz ve hata gösterilir.',
      ],
      links: [
        {
          label: 'İade ve iptal politikası',
          href: '/dine/refund',
        },
        {
          label: 'Gizlilik ve kişisel veriler',
          href: '/dine/privacy',
        },
      ],
    },
    {
      title: 'Hesabı dondurma ve kalıcı silme',
      paragraphs: [
        'Hesap ayarlarından, kayıtlı e-postaya gönderilen tek kullanımlık kodla hesabınızı dondurabilir veya kalıcı olarak silebilirsiniz. Kalıcı silme doğrulandığında erişim ve yayın kapanır; hesap ve restoran içerikleri silinir. İşlem geri alınamaz. Silmeden önce ihtiyacınız olan içerikleri dışa aktarmanız gerekir.',
        'Dondurma anından itibaren 14 günlük süre başlar. Süre dolmadan yeniden başarılı giriş yapmak hesabı yeniden etkinleştirir. 14 gün dolduğunda geri dönüş kapanır ve hesap ilk günlük otomatik temizlikte kalıcı olarak silinir. Dondurma ücretli abonelik süresini durdurmaz veya uzatmaz. Otomatik yenileme kapatılır ve geri dönüşte kendiliğinden yeniden açılmaz.',
        'Aylık plandan yıllığa geçişte mevcut ödenmiş dönem sonuna 12 takvim ayı eklenir; mevcut abonelik yıllık olarak değiştirilir. O anda tahsil edilecek tutar ve yeni yenileme tarihi ayrı onay ekranında gösterilir. Ödeme başarılı olmadan yıllık erişim eklenmez.',
        'Hesabın gönüllü olarak dondurulması veya silinmesi, kullanılmayan abonelik süresi için kendiliğinden iade ya da ek süre hakkı oluşturmaz. Ancak kanuni cayma, ayıplı hizmet, iade ve itiraz haklarınız ile Polar’ın uygulanan iade koşulları saklıdır. Devam eden borçlar ve kanuni saklama yükümlülükleri hesap silmeyle kendiliğinden ortadan kalkmaz.',
      ],
      links: [
        { label: 'Polar iade politikası', href: 'https://polar.sh/legal/checkout-buyer-terms' },
      ],
    },
    {
      title: 'Alan adı, QR ve hizmetin kullanılabilirliği',
      paragraphs: [
        'Özel alan adının kullanım hakkı ve DNS yönetim yetkisi sizde olmalıdır. Alan adı, internet erişimi ve üçüncü taraf servislerin durumu menüye erişimi etkileyebilir. QR kodunuzu baskı öncesinde ve yayın/alan adı değişikliklerinden sonra kontrol edin; hesabın, yayının veya ilgili özelliklerin kapanması erişimi etkileyebilir.',
        'Bakım, teknik hata veya sağlayıcı kesintileri yaşanabilir; ayrıca kararlaştırılmış bir hizmet seviyesi taahhüdü yoktur. Bununla birlikte bu açıklama, hizmetin kararlaştırılan niteliklerde sunulmasına ilişkin zorunlu yükümlülükleri veya ayıplı/eksik hizmet nedeniyle sahip olduğunuz hakları kaldırmaz.',
      ],
    },
    {
      title: 'Kısıtlama, sorumluluk ve uyuşmazlıklar',
      paragraphs: [
        'Hukuka aykırı kullanım, güvenlik riski veya ciddi sözleşme ihlalinde gerekli ve ölçülü erişim önlemleri alınabilir. Hukuken ve teknik olarak mümkün olduğunda gerekçe ve çözüm yolu bildirilir. Hatalı kısıtlama, hesap kapatma veya içerik erişimi talepleri için destek adresine yazabilirsiniz.',
        'Tarafların sorumluluğu uygulanabilir mevzuata göre belirlenir. Bu koşullar kast, ağır kusur veya kanunen sınırlandırılamayan sorumluluğu ortadan kaldırmaz. Uyuşmazlıklarda öncelikle info@huzstudio.com üzerinden çözüm aranabilir; bu başvuru zorunlu yasal başvuru haklarınızı engellemez. Tüketici sıfatıyla işlem yapan kişilerin ilgili tüketici hakem heyetlerine ve mahkemelere başvuru hakları saklıdır.',
      ],
    },
    {
      title: 'Koşulların güncellenmesi',
      paragraphs: [
        'Güncel sürüm bu sayfada yayımlanır. Abonelik veya kullanım haklarını esaslı biçimde etkileyen değişiklikler, uygulanabilir bildirim ve onay kurallarına göre iletilir. Yalnız siteyi ziyaret etmek, yeni ücretlere veya kanunen ayrıca onay gerektiren değişikliklere onay verdiğiniz anlamına gelmez.',
      ],
    },
  ],
  refund: [
    {
      title: 'Politikanın kapsamı',
      paragraphs: [
        'Bu politika, Berkay Huz tarafından Huzstudio / Dine adıyla sunulan aylık ve yıllık Dine Pro aboneliklerinin iptal, cayma ve iade taleplerini açıklar. Ücretsiz plan için abonelik bedeli tahsil edilmez; ücretli planlarda ücretsiz deneme sunulmaz.',
        'Ek bir koşulsuz para iade garantisi sunmuyoruz. Bu tercih kanuni haklarınızı, ayıplı veya sunulmayan hizmete ilişkin haklarınızı ve Polar’ın işlem için geçerli alıcı/iade koşullarını sınırlandırmaz.',
      ],
    },
    {
      title: 'Aboneliği iptal etme',
      paragraphs: [
        'Polar’ın satın alma e-postasındaki abonelik yönetim bağlantısını açıp iptal seçeneğini kullanın veya support@polar.sh üzerinden iptal talebi gönderin. İşlem sonucunu ve yürürlük tarihini kontrol edin. İptal genellikle ücretli dönemin sonunda uygulanır; sonrasında yenileme yapılmaz.',
        'İptal, içinde bulunduğunuz dönemin bedelini kendiliğinden iade etmez. Kullanmayı bırakmak veya Dine hesabınızı kapatmayı istemek yerine abonelik iptalini ayrıca tamamlayın. Yardım için info@huzstudio.com adresine yazabilirsiniz.',
      ],
      links: [
        {
          label: 'Polar abonelik ve ödeme desteği',
          href: 'mailto:support@polar.sh',
        },
      ],
    },
    {
      title: 'Yasal cayma ve iade hakları',
      paragraphs: [
        'Tüketici sıfatıyla yapılan ve cayma hakkı kapsamına giren Türkiye’deki mesafeli hizmet sözleşmelerinde, kural olarak sözleşmenin kurulduğu tarihten başlayan 14 günlük cayma süresi geçerlidir. Sözleşmenin niteliğine, hizmetin ifasına ve geçerli biçimde alınmış onaylara bağlı kanuni istisnalar bulunabilir. Her dijital hizmette cayma hakkının otomatik olarak kaybedildiği kabul edilmez.',
        'Başka ülkelerde yaşayan tüketiciler için bulundukları yerdeki emredici koruma hükümleri ve Polar’ın ülkeye özgü koşulları da uygulanabilir. Ticari/mesleki amaçla yapılan işlemlerle tüketici işlemlerinin kapsamı farklı olabilir. Kanuni bir hakkın kullanılması, gönüllü iade değerlendirmesine veya destek ekibinin takdirine bağlı değildir.',
      ],
    },
    {
      title: 'Talebi nasıl iletebilirsiniz?',
      paragraphs: [
        'İade veya cayma talebinizi Polar makbuzundaki destek bağlantısından ya da support@polar.sh üzerinden iletebilirsiniz. Ürünle ilgili sorununuzu ve talebinizi info@huzstudio.com adresine de gönderebilirsiniz. Yasal bildirim yöntemleriniz saklıdır.',
        'Talebinizde satın alma e-postanızı, varsa işlem/sipariş numarasını, işlem tarihini ve ne talep ettiğinizi belirtin. Bir cayma hakkını kullanırken kanunen gerekmedikçe gerekçe göstermeniz istenmez. Parola, tam kart numarası veya kart güvenlik kodu göndermeyin.',
      ],
      links: [
        {
          label: 'Polar üzerinden iade talebi',
          href: 'mailto:support@polar.sh',
        },
      ],
    },
    {
      title: 'Değerlendirme ve ödemenin geri verilmesi',
      paragraphs: [
        'Polar satışın kayıtlı satıcısıdır ve iadeyi ödeme sistemi üzerinden yürütür. Talepler uygulanabilir kanunlar, ürünün iade koşulları ve Polar alıcı koşulları çerçevesinde değerlendirilir; talep göndermek tek başına iade garantisi oluşturmaz. Önemli teknik sorun veya sunulmayan hizmet varsa çözüm/iade talebinizi bize ve Polar’a iletin.',
        'Geri ödeme mümkün olduğunda ilk ödeme yöntemiyle yapılır. Süreçte ilgili yasal süreler ve Polar’ın işlem için geçerli politikası uygulanır; banka veya ödeme sağlayıcısındaki hesaba yansıma süresi değişebilir.',
      ],
      links: [
        {
          label: 'Polar iade politikası ve ülkeye özgü kurallar',
          href: 'https://polar.sh/legal/checkout-buyer-terms',
        },
        {
          label: 'Polar alıcı koşulları',
          href: 'https://polar.sh/legal/checkout-buyer-terms',
        },
      ],
    },
    {
      title: 'İade sonrasında erişim ve veriler',
      paragraphs: [
        'Hesabı dondurma veya silme kendiliğinden iade talebi oluşturmaz; kullanılmayan süre için ek gönüllü iade garantisi verilmez. Kanuni haklarınız ve Polar iade politikasındaki uygulanabilir haklarınız saklıdır. İade edilen satın almaya bağlı ücretli kullanım hakkı, iade ve abonelik durumuna göre sona erebilir. Gelecekteki tahsilatları durdurmak istiyorsanız aboneliğin iptal edildiğini de kontrol edin. İade veya iptal, kişisel verilerin tümünün kendiliğinden silinmesi anlamına gelmez; hesap ve veri talepleri gizlilik metnindeki kanaldan yapılabilir.',
      ],
      links: [
        {
          label: 'Gizlilik ve kişisel veri talepleri',
          href: '/dine/privacy',
        },
        {
          label: 'Kullanım koşulları',
          href: '/dine/terms',
        },
      ],
    },
    {
      title: 'İletişim ve politikanın güncellenmesi',
      paragraphs: [
        'Ürün sağlayıcısı: Berkay Huz — Huzstudio / Dine. İletişim: info@huzstudio.com. Sorununuz çözülemezse uygulanabilir tüketici başvuru yollarını veya diğer yasal yolları kullanabilirsiniz.',
        'Bu sayfanın işlem tarihinde geçerli sürümünü saklayabilirsiniz. Sonraki değişiklikler geçmiş işlemlerden doğan zorunlu haklarınızı ortadan kaldırmaz.',
      ],
    },
  ],
  security: [
    {
      title: 'Güvenlik, ürünün bir parçası',
      paragraphs: [
        'Dine’de hesap erişimi, restoran verileri ve ziyaretçilere açık menüler ayrı sorumluluklar olarak ele alınır. Güvenlik sayfası mevcut teknik yaklaşımı açıklar; bağımsız denetim sertifikası veya sözleşmesel hizmet seviyesi beyanı değildir.',
      ],
    },
    {
      title: 'Hesap ve erişim sınırları',
      paragraphs: [
        'Kimlik doğrulama merkezi Huzstudio Auth üzerinden OIDC Authorization Code ve PKCE ile yapılır. Dine kendi oturum çerezini kullanır; kimlik, organizasyon üyeliği ve ürün erişimi sunucuda doğrulanır. Restoran içerikleri organizasyon sınırları içinde yetkilendirilir.',
        'Güçlü ve benzersiz bir parola kullanın, paylaşmayın ve ortak cihazlarda oturumu kapatın. Destek görüşmelerinde parolanız istenmez.',
      ],
    },
    {
      title: 'İçerik ve medya',
      paragraphs: [
        'Yüklemelerde dosya türü ve boyut kısıtlamaları uygulanır. Önizleme ve yayındaki menü erişimleri aynı şey değildir; yayın kararı ayrıca yönetilir.',
        'Ziyaretçilerin erişeceği menüye yalnızca paylaşmak istediğiniz bilgileri ekleyin. QR kodunuzu ve dış bağlantıları baskıdan önce doğrulayın.',
      ],
    },
    {
      title: 'Geliştirme ve kalite kontrolleri',
      paragraphs: [
        'Kaynakta TypeScript, birim testleri, stil sahipliği denetimleri ve tarayıcı kontrolleri bulunur. Ortak UI ve merkezi token mimarisi değişikliklerin izlenebilir olmasını destekler.',
        'Otomatik testler tüm güvenlik risklerini ortadan kaldırmaz. Penetrasyon testi sonucu, SOC 2/ISO sertifikası, 7/24 operasyon veya belirli bir erişilebilirlik yüzdesi bu sayfada iddia edilmez.',
      ],
    },
    {
      title: 'Güvenlik açığı bildirin',
      paragraphs: [
        'Şüpheli bir durum veya güvenlik açığı bulursanız info@huzstudio.com adresine “Güvenlik bildirimi” konusuyla yazın. Etkilenen adresi, gözleminizi ve zararsız tekrar adımlarını paylaşın.',
        'Başka kullanıcı verilerine erişmeyin; kayıt değiştirmeyin, servis kesintisi yaratmayın veya açıkları kamuya açık biçimde istismar etmeyin. Bu bilgilendirme, izinsiz test yapma yetkisi ya da bir ödül programı taahhüdü değildir.',
      ],
    },
  ],
  accessibility: [
    {
      title: 'Hedefimiz',
      paragraphs: [
        'Dine’in hem restoran yöneticileri hem menüyü görüntüleyen misafirler için anlaşılır ve kullanılabilir olmasını hedefliyoruz. Bu bir uygunluk sertifikası değil, tasarım ve geliştirme yaklaşımımızın açıklamasıdır.',
      ],
    },
    {
      title: 'Klavye ve yardımcı teknolojiler',
      paragraphs: [
        'Ortak kontrollerde semantik HTML, etiket ilişkileri, görünür odak durumları ve klavye etkileşimleri kullanılır. Bu sitede içeriğe geç bağlantısı ve başlık hiyerarşisi bulunur.',
        'Tarayıcı yakınlaştırmasını kullanabilirsiniz. Yerleşimler küçük ekranlara uyarlanır; hareket azaltma tercihleri dikkate alınır.',
      ],
    },
    {
      title: 'İçeriğinizin rolü',
      paragraphs: [
        'Menü içeriklerini sade bir dille hazırlayın. Anlamı yalnızca renkle iletmeyin, ürün açıklamalarını okunabilir tutun ve restoran renklerinizi yeterli kontrastla seçin.',
        'Kullanıcının seçtiği şablon, renk, görsel ve metinler son deneyimi etkiler. Tüm müşteri içerikleri ve üçüncü taraf akışları için tam erişilebilirlik iddiasında bulunmuyoruz.',
      ],
    },
    {
      title: 'Geri bildirim',
      paragraphs: [
        'Bir engelle karşılaşırsanız info@huzstudio.com adresine sayfa adresini, kullandığınız cihazı/tarayıcıyı ve varsa yardımcı teknolojiyi yazın. Sorunu anlamamızı sağlayacak kısa adımlar ekleyin. Parola veya hassas bilgi göndermeyin.',
      ],
    },
  ],
};
