'use client';
import { useId } from 'react';
import { useTranslations } from '@/components/i18n/provider';
import { AnimatedDetails } from '@/components/ui/animated-details';
import { PLAN_LIMITS } from '@/lib/billing/plans';
import Link from '@/components/navigation/link';
import { ButtonLink } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { ProductDemo } from './product-demo';
import { SiteCta } from './site-shell';
import styles from './product-marketing.module.css';
import { FeatureHeroArt } from './feature-hero-art';
import { FeatureShowcase } from './feature-showcase';
function Actions({
  secondary = 'Ürünü deneyimle',
  href = '#product-demo',
}: {
  secondary?: string;
  href?: string;
}) {
  const t = useTranslations();

  return (
    <div className={styles.actions}>
      <ButtonLink href="/dine/auth/signup" variant="primary">
        {t('Ücretsiz menümü oluştur')} <span aria-hidden="true">↗</span>
      </ButtonLink>
      <a href={href} className={styles.secondaryLink}>
        {t(secondary)}
        <span aria-hidden="true"> ↓</span>
      </a>
    </div>
  );
}
function SectionIntro({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  const t = useTranslations();

  return (
    <div className={styles.sectionIntro}>
      <span className={styles.kicker}>{t(eyebrow)}</span>
      <h2>{t(title)}</h2>
      {body && <p>{t(body)}</p>}
    </div>
  );
}
function Reassurance() {
  const t = useTranslations();

  return (
    <ul className={styles.reassurance}>
      {['Ücretsiz başlangıç', 'Misafirler için indirme gerekmez', 'Masaüstü ve mobil yönetim'].map(
        (text) => (
          <li key={text}>
            <Icon name="check" size={14} />
            {t(text)}
          </li>
        ),
      )}
    </ul>
  );
}
function OutcomeStrip() {
  const t = useTranslations();

  return (
    <div className={styles.outcomes}>
      {[
        ['İçerik', 'Bir yerde düzenleyin.'],
        ['Kimlik', 'Kendiniz gibi görünün.'],
        ['Paylaşım', 'Her masaya ulaştırın.'],
      ].map(([label, title], i) => (
        <div key={label}>
          <span>
            0{i + 1} / {t(label)}
          </span>
          <strong>{t(title)}</strong>
        </div>
      ))}
    </div>
  );
}
function ProSection() {
  const t = useTranslations();

  return (
    <section className={styles.proSection}>
      <div>
        <span className={styles.kicker}>{t('BİR SONRAKİ ADIM / DINE PRO')}</span>
        <h2>
          {t('İşletmeniz büyüdüğünde,')} <br />
          {t('menünüz de alan kazansın.')}{' '}
        </h2>
        <p>
          {t(
            'Ücretsiz planla başlayın. Daha fazla içerik, kendi alan adınız veya çok dil gerektiğinde Pro seçeneklerini inceleyin.',
          )}{' '}
        </p>
        <div className={styles.actions}>
          <ButtonLink href="/dine/pricing" variant="light">
            {t('Planları karşılaştır')} <span aria-hidden="true">↗</span>
          </ButtonLink>
          <Link href="/dine/contact" className={styles.proContact}>
            {t('İhtiyacınızı konuşalım →')}{' '}
          </Link>
        </div>
        <small>{t('Ücretli planların satış fiyatları henüz açıklanmadı.')}</small>
      </div>
      <div className={styles.proList}>
        {[
          ['01', 'Kendi adresiniz.', 'Restoranınıza ait özel alan adı.'],
          [
            '02',
            'Daha fazla içerik.',
            t('{menus} menü, menü başına {categories} kategori.', {
              menus: PLAN_LIMITS.monthly.menus,
              categories: PLAN_LIMITS.monthly.categories,
            }),
          ],
          ['03', 'Daha az tekrar.', 'Excel / CSV içe aktarma.'],
          ['04', 'Daha kişisel bir deneyim.', 'Premium şablonlar ve çok dilli menü.'],
        ].map(([number, title, body]) => (
          <div key={number}>
            <span>{number}</span>
            <div>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
            </div>
            <Icon name="check" size={18} />
          </div>
        ))}
      </div>
    </section>
  );
}
function Faq({ workflow = false }: { workflow?: boolean }) {
  const t = useTranslations();
  const accordionGroup = useId();

  const questions = workflow
    ? [
        [
          'Başlamak için ne hazırlamalıyım?',
          'Restoran adınız, güncel menü ve fiyatlarınız yeterli bir başlangıçtır. Logo ve kapak görselini ekleyebilir, içerikleri daha sonra tamamlayabilirsiniz. Ücretsiz hesap oluştururken e-posta doğrulaması gerekir.',
        ],
        [
          'Düzenlediğim her şey anında yayına çıkar mı?',
          'Hayır. Gerçek hesabınızda düzenlemeler taslakta hazırlanır. Önizleme ve yayınlama ayrı adımlardır; ziyaretçilerinizin göreceği içeriği yayın kararınız belirler. Bu sayfadaki demo ise hiçbir veri kaydetmez.',
        ],
        [
          'Misafirlerimin uygulama indirmesi gerekiyor mu?',
          'Hayır. Misafirleriniz QR kodu taradığında veya bağlantıyı açtığında menü tarayıcıda görüntülenir. Menü görüntülemek için Dine hesabı oluşturmazlar.',
        ],
        [
          'Menü hazırlandıktan sonra neyi kontrol etmeliyim?',
          'Fiyatları, ürün açıklamalarını, yayın durumunu ve restoran bilgilerinizi kontrol edin. QR kodunuzu basmadan önce gerçek telefonlarla tarayın; küçük ekranlarda da menünüze göz atın.',
        ],
      ]
    : [
        [
          'Ücretsiz planla gerçek bir menü yayınlayabilir miyim?',
          t(
            'Evet. Ücretsiz planda {menus} menü, {categories} kategori ve kategori başına {products} ürün hazırlayabilir, ücretsiz tasarımlardan birini seçebilir ve kalıcı QR kodunuzla paylaşabilirsiniz.',
            {
              menus: PLAN_LIMITS.free.menus,
              categories: PLAN_LIMITS.free.categories,
              products: PLAN_LIMITS.free.productsPerCategory,
            },
          ),
        ],
        [
          'Dine sipariş veya ödeme alıyor mu?',
          'Burada gösterilen ürün; dijital menü hazırlama, yayınlama ve QR ile paylaşma deneyimine odaklanır. Bu sayfa masa siparişi, kasa/POS veya ödeme alma özelliği vaat etmez.',
        ],
        [
          'Şablon değiştirmek ürünlerimi etkiler mi?',
          'Şablonlar mevcut içeriğinizi kullanır. Ürünlerinizi yeniden girmeniz gerekmez. Yeni tasarımı önizleyin, ayarlarını kontrol edin ve hazır olduğunuzda yayınlayın.',
        ],
        [
          'Hangi özellikler Pro gerektiriyor?',
          'Premium şablonlar, çok dilli menü, özel alan adı, menü zamanlama, kampanyalar, çalışma saatleri ve içe aktarma Pro kapsamındadır. Güncel sınırlar Planlar ve fiyatlar sayfasında yer alır.',
        ],
      ];
  return (
    <section className={styles.faqSection}>
      <SectionIntro
        eyebrow="AKLINIZDA SORU KALMASIN"
        title={t('Başlamadan önce.')}
        body="Küçük ayrıntıları da açıkça konuşalım."
      />
      <div>
        {questions.map(([title, body]) => (
          <AnimatedDetails key={title} name={accordionGroup} className={styles.faq}>
            <summary>
              {t(title)}
              <span aria-hidden="true">＋</span>
            </summary>
            <p>{t(body)}</p>
          </AnimatedDetails>
        ))}
        <Link className={styles.helpLink} href="/dine/help">
          {t('Diğer sorular için yardım merkezi')} <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  );
}
export function FeaturesMarketing() {
  const t = useTranslations();

  return (
    <div className={styles.marketing}>
      <section className={styles.featureHero}>
        <div>
          <span className={styles.kicker}>{t('DINE / DİJİTAL MENÜ DENEYİMİ')}</span>
          <h1>
            {t('Menünüz değişsin.')} <br />
            {t('Özeniniz')} <span>{t('aynı kalsın.')}</span>
          </h1>
          <p>
            {t(
              'Fiyat güncellemesinden ilk QR taramasına kadar. Menünüzü tek yerden yönetin; markanıza yakışan bir deneyimi her masaya taşıyın.',
            )}{' '}
          </p>
          <Actions />
          <Reassurance />
        </div>
        <FeatureHeroArt />
      </section>
      <div className={styles.wrap}>
        <OutcomeStrip />
        <section className={styles.productSection}>
          <SectionIntro
            eyebrow="OKUMAKTAN FAZLASINI YAPIN"
            title={t('Bir değişiklik yapın. Farkı görün.')}
            body="Örnek ürünün adını veya fiyatını değiştirin. Tasarımlar arasında geçin; değişiklikleri misafirinizin menüsünde anında görün."
          />
          <ProductDemo />
        </section>
        <section className={styles.editorialSection}>
          <div>
            <span className={styles.kicker}>{t('GÜNLÜK İŞİ HAFİFLETEN BİR AKIŞ')}</span>
            <h2>
              {t('Bir fiyat değişikliği')} <br />
              {t('bütün gününüzü almasın.')}{' '}
            </h2>
          </div>
          <div>
            <p>
              {t(
                'Yeni bir ürün eklemek, bir açıklamayı düzeltmek, kategorileri yeniden sıralamak. Dine, menünüzdeki günlük değişiklikleri tek bir çalışma alanında toplar.',
              )}{' '}
            </p>
            <div className={styles.publishFlow}>
              <span>
                01 <strong>{t('Düzenleyin')}</strong>
              </span>
              <i>→</i>
              <span>
                02 <strong>{t('Önizleyin')}</strong>
              </span>
              <i>→</i>
              <span>
                03 <strong>{t('Yayınlayın')}</strong>
              </span>
            </div>
            <small>
              {t(
                'Önce taslağı hazırlayın. Misafirinizin ne zaman göreceğine siz karar verin.',
              )}{' '}
            </small>
          </div>
        </section>
        <section className={styles.bentoSection}>
          <SectionIntro
            eyebrow="HER AYRINTI AYNI DENEYİMİN PARÇASI"
            title={t('Güzel görünür. İşinizi kolaylaştırır.')}
            body="Menünüz yalnızca bir liste olmasın. Kimliğinizi taşısın, kolay paylaşılsın ve günlük akışınıza uyum sağlasın."
          />
          <FeatureShowcase />
        </section>
        <ProSection />
        <Faq />
      </div>
      <SiteCta />
    </div>
  );
}
const workflowSteps = [
  [
    '01',
    'İşletmenizi tanıtın.',
    'Adınız, iletişim bilgileriniz ve görsellerinizle başlayın.',
    'Restoran bilgileri',
  ],
  [
    '02',
    'Lezzetlerinizi ekleyin.',
    'Kategorileri ve ürünleri düzenleyin; fiyatları güncelleyin.',
    'Menü yönetimi',
  ],
  [
    '03',
    'Kendiniz gibi görünün.',
    'Şablonu seçin, ayarları tamamlayın ve menüyü önizleyin.',
    'Dil ve görünüm',
  ],
  [
    '04',
    'Kontrol edin. Paylaşın.',
    'Menünüzü yayınlayın, QR kodunuzu indirin ve tarayarak deneyin.',
    'Yayın & QR',
  ],
];
export function HowItWorksMarketing() {
  const t = useTranslations();

  return (
    <div className={styles.marketing}>
      <section className={styles.workflowHero}>
        <div>
          <span className={styles.kicker}>{t('İLK MENÜDEN İLK TARAMAYA')}</span>
          <h1>
            {t('İşin mutfağı sizde.')} <br />
            <span>{t('Dijitali Dine’da.')}</span>
          </h1>
          <p>
            {t(
              'Restoranınızı tanıtın. Menünüzü hazırlayın. Görünümü seçip yayınlayın. İlk adımı atmak için teknik bir ekibe ihtiyacınız yok.',
            )}{' '}
          </p>
          <Actions secondary="Adımları deneyin" />
          <Reassurance />
        </div>
        <div className={styles.journeyArt} aria-hidden="true">
          <div className={styles.journeyHead}>
            <span>{t('DINE / BAŞLANGIÇ ROTASI')}</span>
            <strong>{t('Güzel bir başlangıç.')}</strong>
          </div>
          {workflowSteps.map(([number, title], index) => (
            <div key={number} className={styles.journeyRow}>
              <b>{number}</b>
              <span>{t(title)}</span>
              <i>{index === 3 ? '↗' : '↓'}</i>
            </div>
          ))}
          <div className={styles.journeyFooter}>
            <Icon name="check" size={16} /> {t('Hazır olduğunuzda, her masada.')}{' '}
          </div>
        </div>
      </section>
      <div className={styles.wrap}>
        <section className={styles.workflowIntro}>
          <span className={styles.kicker}>{t('SİZİN HIZINIZDA İLERLEYEN BİR KURULUM')}</span>
          <h2>
            {t('Her adımda')} <br />
            {t('kontrol sizde.')}{' '}
          </h2>
          <p>
            {t(
              'Bir kerede tamamlamak zorunda değilsiniz. İçeriğinizi hazırlayın, taslağı gözden geçirin ve doğru zamanda yayına alın.',
            )}{' '}
          </p>
        </section>
        <div className={styles.stepGrid}>
          {workflowSteps.map(([number, title, body, owner]) => (
            <article key={number}>
              <span className={styles.stepNumber}>{number}</span>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
              <small>{owner}</small>
            </article>
          ))}
        </div>
        <section className={styles.productSection}>
          <SectionIntro
            eyebrow="SIRADAKİ ADIMI GÖRÜN"
            title={t('Birlikte, adım adım.')}
            body="Aşağıdaki demoda işletme adını, ürünleri ve görünümü değiştirin. Gerçek bir hesap açmadan ürünün akışını tanıyın."
          />
          <ProductDemo walkthrough />
        </section>
        <section className={styles.launchSection}>
          <div>
            <span className={styles.kicker}>{t('YAYIN ÖNCESİ SON BAKIŞ')}</span>
            <h2>
              {t('İlk misafirinizden önce,')} <br />
              {t('kendiniz misafir olun.')}{' '}
            </h2>
            <p>
              {t(
                'Menüyü telefonunuzda açın. Fiyatları, açıklamaları ve bağlantıları kontrol edin. Basılı QR kodu masaya koymadan önce mutlaka tarayın.',
              )}{' '}
            </p>
            <Link href="/dine/help" className={styles.secondaryLink}>
              {t('QR ve yayın rehberlerini inceleyin ↗')}{' '}
            </Link>
          </div>
          <div className={styles.checklist}>
            {[
              ['İçerik tamam.', 'Ürünler, fiyatlar, açıklamalar.'],
              ['Görünüm hazır.', 'Logo, mobil ekran ve okunabilirlik.'],
              ['Bağlantı doğru.', 'Yayın durumu ve QR taraması.'],
            ].map(([title, body]) => (
              <div key={title}>
                <span>
                  <Icon name="check" size={20} />
                </span>
                <div>
                  <strong>{t(title)}</strong>
                  <p>{t(body)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <Faq workflow />
      </div>
      <SiteCta />
    </div>
  );
}
