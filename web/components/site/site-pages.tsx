import { translator } from '@/lib/i18n/translate';
import type { Locale } from '@/lib/i18n/config';
import { AnimatedDetails } from '@/components/ui/animated-details';
import { PlanAction } from '@/components/billing/plan-action';
import { PlanPrice } from '@/components/billing/plan-price';
import { FeaturesMarketing, HowItWorksMarketing } from './product-marketing';
import Link from '@/components/navigation/link';
import { PLAN_LIMITS } from '@/lib/billing/plans';
import { PUBLIC_PAGES, CONTACT_EMAIL, type PublicPage } from '@/lib/site/routes';
import { LEGAL_CONTENT, LEGAL_UPDATED_AT, type LegalPageSlug } from '@/lib/site/legal';
import { CookiePreferences, ContactForm, HelpSearch, TemplateGallery } from './site-interactions';
import { SiteCta } from './site-shell';
import styles from './site.module.css';
export function MenuIllustration({ locale = 'tr' }: { locale?: Locale }) {
  const t = translator(locale);
  return (
    <div className={styles.menuArt} aria-hidden="true">
      <div className={styles.mini}>
        <b>{t('MENÜ')}</b>
        <p>
          {t('Günün tabağı')}
          <small>{t('Mevsimden ilhamla')}</small>
        </p>
        <p>
          {t('Bir fincan kahve')}
          <small>{t('Yeni bir başlangıç')}</small>
        </p>
        <p>
          {t('Tatlı bir ara')}
          <small>{t('Paylaşınca güzel')}</small>
        </p>
      </div>
      <div className={`${styles.mini} ${styles.darkMini}`}>
        <b>DINE</b>
        <p>
          {t('İyi yemek.')}
          <small>{t('Güzel bir deneyim.')}</small>
        </p>
        <p>
          {t('Size ait bir menü.')}
          <small>{t('Her ekranda.')}</small>
        </p>
        <p>
          {t('Her masada.')}
          <small>{t('Özenle.')}</small>
        </p>
      </div>
    </div>
  );
}
const comparison = [
  ['Menü sayısı', String(PLAN_LIMITS.free.menus), String(PLAN_LIMITS.monthly.menus)],
  [
    'Menü başına kategori',
    String(PLAN_LIMITS.free.categories),
    String(PLAN_LIMITS.monthly.categories),
  ],
  [
    'Kategori başına ürün',
    String(PLAN_LIMITS.free.productsPerCategory),
    String(PLAN_LIMITS.monthly.productsPerCategory),
  ],
  [
    'Sosyal bağlantı',
    String(PLAN_LIMITS.free.socialLinks),
    String(PLAN_LIMITS.monthly.socialLinks),
  ],
  ['Kalıcı QR ve QR tasarımları', 'Dahil', 'Dahil'],
  ['Ücretsiz menü şablonları', 'Dahil', 'Dahil'],
  ['Premium menü şablonları', '—', 'Dahil'],
  ['Çok dilli menü ve çeviriler', '—', 'Dahil'],
  ['Özel alan adı', '—', 'Dahil'],
  ['Çalışma saatleri ve özel günler', '—', 'Dahil'],
  ['Excel / CSV içe aktarma', '—', 'Dahil'],
  ['Menü zamanlama ve kampanyalar', '—', 'Dahil'],
];
function Pricing({ locale = 'tr', guest = false }: { locale?: Locale; guest?: boolean }) {
  const t = translator(locale);
  return (
    <>
      <div className={styles.grid}>
        {[
          [
            'Ücretsiz',
            'İlk menünüz için sağlam bir başlangıç.',
            'Ücretsiz',
            'Abonelik ücreti yok.',
            'free',
          ],
          [
            'Dine Pro · Aylık',
            'Menünüze daha fazla alan ve esneklik.',
            '',
            'Aylık ödeme. İptal edilene kadar otomatik yenilenir.',
            'monthly',
          ],
          [
            'Dine Pro · Yıllık',
            'Pro özellikleri, yıllık üyelik seçeneğiyle.',
            '',
            'Yıllık ödeme. İptal edilene kadar otomatik yenilenir.',
            'annual',
          ],
        ].map(([title, description, price, note, plan]) => (
          <article
            className={`${styles.feature} ${styles.plan} ${plan === 'monthly' ? styles.featured : ''}`}
            key={plan}
          >
            <span className={styles.number}>
              {plan === 'free' ? t('BAŞLAMAK İÇİN') : t('GELİŞMİŞ İHTİYAÇLAR İÇİN')}
            </span>
            <h2>{t(title)}</h2>
            <p>{t(description)}</p>
            <div className={styles.price}>
              {plan === 'free' ? t(price) : <PlanPrice period={plan as 'monthly' | 'annual'} />}
            </div>
            <p>{t(note)}</p>
            <ul>
              {(plan === 'free'
                ? [
                    '1 menü · 6 kategori',
                    'Kategori başına 10 ürün',
                    'Ücretsiz tasarımlar',
                    'Kalıcı QR bağlantısı',
                    '1 sosyal bağlantı',
                  ]
                : [
                    '50 menü · menü başına 100 kategori',
                    'Kategori başına 200 ürün',
                    'Premium tasarımlar ve çok dil',
                    'Özel alan adı, zamanlama ve kampanyalar',
                    'Excel / CSV içe aktarma',
                  ]
              ).map((item) => (
                <li key={item}>{t(item)}</li>
              ))}
            </ul>
            <PlanAction
              guest={guest}
              plan={plan as 'free' | 'monthly' | 'annual'}
              variant={plan === 'monthly' ? 'blue' : 'light'}
            />
          </article>
        ))}
      </div>
      <div className={styles.callout}>
        {t(
          'Aylık ve yıllık Pro aynı özellik sınırlarını paylaşır. Fiyatlar bulunduğunuz ülkeye göre gösterilir; nihai tutar ve vergiler ödeme ekranında belirtilir. Abonelik iptal edilene kadar otomatik yenilenir.',
        )}{' '}
      </div>
      <section className={styles.section} id="comparison">
        <div className={styles.sectionHeading}>
          <span className={styles.eyebrow}>{t('AYRINTILARI KARŞILAŞTIRIN')}</span>
          <h2>{t('İhtiyacınıza uygun alan.')}</h2>
          <p>{t('Belirsiz “sınırsız” vaatler yerine, mevcut ürün sınırları.')}</p>
        </div>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('Özellik')}</th>
                <th scope="col">{t('Ücretsiz')}</th>
                <th scope="col">Dine Pro</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map(([title, free, pro]) => (
                <tr key={title}>
                  <th scope="row">{t(title)}</th>
                  <td>{t(free)}</td>
                  <td>{t(pro)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={styles.section}>
        <h2>{t('Planlarla ilgili sorular')}</h2>
        {[
          [
            'Ücretsiz planla gerçek bir menü yayınlayabilir miyim?',
            'Evet. Ücretsiz plan sınırları içinde menünüzü hazırlayabilir, yayınlayabilir ve kalıcı QR bağlantısıyla paylaşabilirsiniz.',
          ],
          [
            'Fiyatlar nasıl belirleniyor?',
            'Plan fiyatları Polar ürün kataloğundan alınır. Nihai tutar ve vergiler satın alma onayından önce ödeme ekranında belirtilir. Fiyat yüklenmezse sayfayı yenileyebilir veya ödeme ekranındaki güncel tutarı inceleyebilirsiniz.',
          ],
          [
            'Yıllık üyelikte farklı özellikler var mı?',
            'Aylık ve yıllık üyelik aynı özellikleri sunar; ödeme ve otomatik yenileme dönemleri farklıdır. Aylıktan yıllığa geçerken mevcut ödenmiş döneminizin sonuna 12 ay eklenir.',
          ],
        ].map(([question, answer]) => (
          <AnimatedDetails key={question} name="pricing-questions" className={styles.faq}>
            <summary>{t(question)}</summary>
            <p>{t(answer)}</p>
          </AnimatedDetails>
        ))}
      </section>
    </>
  );
}
function Contact({ locale = 'tr' }: { locale?: Locale }) {
  const t = translator(locale);
  return (
    <section className={`${styles.two} ${styles.section} ${styles.supportSection}`}>
      <div>
        <div className={styles.sectionHeading}>
          <h2>{t('Birlikte netleştirelim.')}</h2>
          <p>
            {t(
              'Ne yapmak istediğinizi anlatın. Ürün, kurulum, plan veya teknik bir konuda bize yazabilirsiniz.',
            )}{' '}
          </p>
        </div>
        <ContactForm />
      </div>
      <aside className={styles.contactPanel}>
        <span className={styles.eyebrow}>{t('DOĞRUDAN İLETİŞİM')}</span>
        <h2>{t('Merhaba demek için.')}</h2>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        <p>
          {t(
            'E-posta uygulamanız açılmıyorsa bu adresi kopyalayıp kendi e-posta hizmetinizden yazabilirsiniz.',
          )}{' '}
        </p>
        <hr />
        <h3>{t('Destek mi arıyorsunuz?')}</h3>
        <p>
          {t(
            'Kurulum, QR, yayınlama ve üyelik sorularının yanıtlarını rehberlerde bulabilirsiniz.',
          )}
        </p>
        <Link href="/dine/help">{t('Yardım merkezine git →')}</Link>
        <p>
          {t(
            'Güvenlik bildirimlerinde konuya “Güvenlik bildirimi”, veri taleplerinde “Gizlilik başvurusu” yazabilirsiniz.',
          )}{' '}
        </p>
        <Link href="/dine/security">{t('Güvenlik yaklaşımımız →')}</Link>
      </aside>
    </section>
  );
}
function About({ locale = 'tr' }: { locale?: Locale }) {
  const t = translator(locale);
  return (
    <>
      <div className={styles.showcase}>
        <div>
          <span className={styles.eyebrow}>{t('HUZSTUDIO TARAFINDAN')}</span>
          <h2>
            {t('İyi bir menü,')} <br />
            {t('iyi bir karşılamadır.')}{' '}
          </h2>
          <p>
            {t(
              'Dine, restoranların dijital vitrininin de masadaki deneyim kadar özenli olması gerektiği fikriyle geliştiriliyor. Daha anlaşılır araçlar, daha tutarlı görünümler ve daha az tekrar eden iş.',
            )}{' '}
          </p>
        </div>
        <MenuIllustration locale={locale} />
      </div>
      <section className={styles.section}>
        <div className={styles.sectionHeading}>
          <h2>{t('Ürünü şekillendiren ilkeler.')}</h2>
          <p>{t('Gösterişli vaatlerden önce, günlük işlerde karşılığı olan ayrıntılar.')}</p>
        </div>
        <div className={styles.grid}>
          {[
            [
              'Sade ama eksiksiz',
              'Menü yönetimi, tasarım ve paylaşımı birbirine bağlayan anlaşılır bir akış. İhtiyacınız olmayan karmaşa yerine, işinize yarayan araçlar.',
            ],
            [
              'Markanıza alan açan',
              'Dine görünür olmaktan çok restoranınızın görünür olmasını önemser. İçeriğiniz, görselleriniz ve renkleriniz deneyimin merkezindedir.',
            ],
            [
              'Tutarlı bir temel',
              'Ortak bileşenler ve merkezi tasarım sistemiyle yeni özellikler eklenirken aynı ürün dilini korumayı hedefliyoruz.',
            ],
          ].map(([title, body], i) => (
            <article className={styles.feature} key={title}>
              <span className={styles.number}>0{i + 1}</span>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
            </article>
          ))}
        </div>
      </section>
      <div className={styles.callout}>
        {t(
          'Dine gelişmeye devam ediyor. Bir öneriniz veya restoranınızın çözülmesini istediğiniz bir ihtiyacı varsa',
        )}{' '}
        <Link href="/dine/contact">{t('birlikte konuşalım →')}</Link>
      </div>
    </>
  );
}
function CookiesPage({ locale = 'tr' }: { locale?: Locale }) {
  const t = translator(locale);
  return (
    <div className={styles.legalLayout}>
      <nav className={styles.toc} aria-label={t('Çerez bölümleri')}>
        <a href="#preferences">{t('Tercihler')}</a>
        <a href="#storage">{t('Depolama envanteri')}</a>
        <Link href="/dine/privacy">{t('Gizlilik açıklaması →')}</Link>
      </nav>
      <div className={styles.legalBody}>
        <section id="preferences">
          <h2>{t('Sizin tarayıcınız. Sizin tercihleriniz.')}</h2>
          <p>
            {t(
              'Bu sitede isteğe bağlı analitik veya reklam izleyici etkin değildir. Aşağıdaki anahtarlar mevcut durumu gösterir; kullanılmayan bir takip sistemi için izin toplanmaz.',
            )}{' '}
          </p>
          <CookiePreferences />
        </section>
        <section id="storage">
          <h2>{t('Hangi bilgiler tarayıcıda tutulur?')}</h2>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t('Kullanım')}</th>
                  <th scope="col">{t('Amaç / süre')}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{t('Dine oturum çerezleri')}</th>
                  <td>
                    {t(
                      'Dine oturumu en fazla 5 dakika, giriş akışı en fazla 10 dakika sürer. Merkezi kimlik oturumu auth uygulamasında ayrı yönetilir.',
                    )}{' '}
                  </td>
                </tr>
                <tr>
                  <th scope="row">dine_locale</th>
                  <td>{t('Dil tercihinizi hatırlar. 1 yıl boyunca tutulur.')}</td>
                </tr>
                <tr>
                  <th scope="row">dine_cookie_preferences</th>
                  <td>
                    {t(
                      'Bu bildirimin incelendiğini hatırlar. /dine kapsamı, 180 gün, SameSite=Lax; HTTPS bağlantıda Secure.',
                    )}{' '}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            {t(
              'Tarayıcı ayarlarınızdan çerezleri silebilir veya engelleyebilirsiniz. Oturum çerezlerini engellemek giriş yapmanızı ya da hesabı kullanmanızı etkileyebilir. “Bildirim tercihini temizle” hesabınızdan çıkış yapmaz ve diğer çerezleri silmez.',
            )}{' '}
          </p>
        </section>
        <section>
          <h2>{t('İleride değişirse')}</h2>
          <p>
            {t(
              'İsteğe bağlı bir analiz veya pazarlama aracı eklenirse, araç etkinleştirilmeden önce amaçları, sağlayıcısı ve tercih kontrolleri ayrıca açıklanmalıdır. Bu sayfa mevcut olmayan araçları izin verilmiş kabul etmez.',
            )}{' '}
          </p>
          <a
            href="https://www.kvkk.gov.tr/Icerik/7353/Cerez-Uygulamalari-Hakkinda-Rehber"
            target="_blank"
            rel="noreferrer"
          >
            {t('KVKK çerez uygulamaları rehberi ↗')}{' '}
          </a>
        </section>
      </div>
    </div>
  );
}
function LegalPage({ slug, locale = 'tr' }: { slug: LegalPageSlug; locale?: Locale }) {
  const t = translator(locale);
  const sections = LEGAL_CONTENT[slug];
  return (
    <>
      <div className={styles.legalLayout}>
        <nav className={styles.toc} aria-label={t('Bu sayfada')}>
          <strong>{t('BU SAYFADA')}</strong>
          {sections.map((item, i) => (
            <a key={item.title} href={`#section-${i + 1}`}>
              {t(item.title)}
            </a>
          ))}
        </nav>
        <div className={styles.legalBody}>
          {sections.map((item, i) => (
            <section key={item.title} id={`section-${i + 1}`}>
              <h2>{t(item.title)}</h2>
              {item.paragraphs.map((p) => (
                <p key={p}>{t(p)}</p>
              ))}
              {item.items && (
                <ul>
                  {item.items.map((line) => (
                    <li key={line}>{t(line)}</li>
                  ))}
                </ul>
              )}
              {item.links && (
                <ul>
                  {item.links.map(({ href, label }) => (
                    <li key={`${href}:${label}`}>
                      {href.startsWith('/') ? (
                        <Link href={href}>{t(label)}</Link>
                      ) : (
                        <a href={href} target="_blank" rel="noreferrer">
                          {t(label)} ↗
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <div className={styles.callout}>
            {t('Sorularınız için')} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{' '}
            {t('adresine ulaşabilirsiniz.')}{' '}
            <Link href="/dine/contact">{t('İletişim seçenekleri →')}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
const intros: Record<PublicPage, [string, string]> = {
  features: ['RESTORANINIZIN DİJİTAL ÇALIŞMA ALANI', 'Bir menüden fazlası.\nTek bir yerde.'],
  'how-it-works': ['FİKİRDEN İLK TARAMAYA', 'Menünüzü hazırlayın.\nGerisini sadeleştirin.'],
  pricing: ['SİZİN HIZINIZDA BÜYÜYEN', 'Küçük bir başlangıç.\nDaha fazla olasılık.'],
  templates: ['İLK İZLENİM, SİZE AİT', 'Menünüzün\nkarakterini bulun.'],
  contact: ['BİR MESAJLA BAŞLAYALIM', 'Sizi dinliyoruz.'],
  help: ['DINE REHBERİ', 'İyi bir başlangıç için\ndoğru yerdesiniz.'],
  about: ['RESTORANLAR İÇİN, ÖZENLE', 'Teknoloji arka planda.\nMisafirperverlik ön planda.'],
  security: ['GÜVEN MERKEZİ', 'Güven, ayrıntılarda\nbaşlar.'],
  privacy: ['VERİLERİNİZ HAKKINDA', 'Gizlilik, açıkça.'],
  terms: ['HİZMETİN KULLANIM ÇERÇEVESİ', 'Kullanım koşulları.'],
  refund: ['ABONELİĞİNİZ HAKKINDA', 'İade ve iptal politikası.'],
  cookies: ['KONTROL SİZDE', 'Çerez tercihleri.'],
  accessibility: ['DAHA FAZLA KİŞİ İÇİN', 'Herkese daha yakın\nbir deneyim.'],
};
export function PublicPageContent({
  slug,
  locale = 'tr',
  guest = false,
}: {
  slug: PublicPage;
  locale?: Locale;
  guest?: boolean;
}) {
  const t = translator(locale);
  if (slug === 'features') return <FeaturesMarketing />;
  if (slug === 'how-it-works') return <HowItWorksMarketing />;
  const [eyebrow, title] = intros[slug];
  return (
    <>
      <section
        className={`${styles.hero} ${slug === 'help' || slug === 'contact' ? styles.supportHero : ''}`}
      >
        <span className={styles.eyebrow}>{t(eyebrow)}</span>
        <h1>
          {t(title)
            .split('\n')
            .map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
        </h1>
        <p>{t(PUBLIC_PAGES[slug].description)}</p>
        {['security', 'privacy', 'terms', 'refund', 'accessibility', 'cookies'].includes(slug) && (
          <div className={styles.formNote}>
            {t('Son güncelleme:')}{' '}
            {['privacy', 'terms', 'refund'].includes(slug)
              ? t(LEGAL_UPDATED_AT)
              : t('16 Ekim 2026')}
          </div>
        )}
      </section>
      <div className={styles.wrap}>
        {slug === 'pricing' && <Pricing locale={locale} guest={guest} />}
        {slug === 'templates' && (
          <>
            <TemplateGallery />
            <div className={styles.callout}>
              {t(
                'Kartlar temsili illüstrasyonlardır. Gerçek görünüm, restoranınızın içeriğine ve şablon ayarlarına göre değişir.',
              )}{' '}
            </div>
          </>
        )}
        {slug === 'contact' && <Contact locale={locale} />}
        {slug === 'help' && (
          <section className={`${styles.section} ${styles.supportSection}`}>
            <HelpSearch />
            <div className={styles.callout}>
              {t('Yanıtınızı bulamadınız mı?')}{' '}
              <Link href="/dine/contact">{t('Bize ulaşın →')}</Link> ·{' '}
              <Link href="/dine/auth/forgot-password">{t('Parolamı unuttum')}</Link>
            </div>
          </section>
        )}
        {slug === 'about' && <About locale={locale} />}
        {slug === 'cookies' && <CookiesPage locale={locale} />}
        {(slug === 'security' ||
          slug === 'privacy' ||
          slug === 'terms' ||
          slug === 'refund' ||
          slug === 'accessibility') && <LegalPage slug={slug} locale={locale} />}
      </div>
      {['features', 'how-it-works', 'pricing', 'templates', 'about', 'help'].includes(slug) && (
        <SiteCta />
      )}
    </>
  );
}
