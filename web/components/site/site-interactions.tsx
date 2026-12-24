'use client';
import { useTranslations } from '@/components/i18n/provider';
import { AnimatedDetails } from '@/components/ui/animated-details';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import Link from '@/components/navigation/link';
import { Button, ButtonLink } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { CONTACT_TOPICS } from '@/lib/site/contact';
import { Turnstile } from '@/components/auth/turnstile';
import { submitContact } from '@/app/dine/(marketing)/contact/actions';
import { MENU_TEMPLATES } from '@/lib/menu/templates';
import styles from './site.module.css';
const CONSENT_COOKIE = 'dine_cookie_preferences';
function saveCookiePreference() {
  document.cookie = `${CONSENT_COOKIE}=necessary-v1; Path=/dine; Max-Age=15552000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  window.dispatchEvent(new Event('dine-cookie-preferences'));
}
export function CookieNotice() {
  const t = useTranslations();

  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const sync = () =>
      setVisible(
        !document.cookie.split('; ').some((item) => item === `${CONSENT_COOKIE}=necessary-v1`),
      );
    sync();
    window.addEventListener('dine-cookie-preferences', sync);
    return () => window.removeEventListener('dine-cookie-preferences', sync);
  }, []);
  if (!visible) return null;
  return (
    <aside className={styles.notice} aria-label={t('Çerez bilgilendirmesi')} lang={t.locale}>
      <strong>{t('Tercihleriniz size ait.')}</strong>
      <p>
        {t(
          'Dine, oturum ve dil tercihleri için gerekli depolamayı kullanır. Bu sitede isteğe bağlı analitik veya reklam çerezi etkin değildir.',
        )}{' '}
      </p>
      <div className={styles.actions}>
        <Button
          onClick={() => {
            saveCookiePreference();
            setVisible(false);
          }}
        >
          {t('Anladım')}{' '}
        </Button>
        <Link href="/dine/cookies">{t('Çerez tercihlerini incele')}</Link>
      </div>
    </aside>
  );
}
export function CookiePreferences() {
  const t = useTranslations();

  const [status, setStatus] = useState('');
  return (
    <div>
      <div className={styles.cookieRow}>
        <div>
          <h3>{t('Zorunlu depolama')}</h3>
          <p>
            {t(
              'Güvenli giriş, oturumun sürdürülmesi, dil seçimi ve bu bildirimin hatırlanması için kullanılır. Hizmetin çalışması için gereklidir.',
            )}{' '}
          </p>
        </div>
        <Checkbox checked disabled aria-label={t('Zorunlu depolama her zaman açık')} />
      </div>
      <div className={styles.cookieRow}>
        <div>
          <h3>{t('Analitik')}</h3>
          <p>
            {t(
              'Bu sitede isteğe bağlı analitik izleyici etkin değil. Şu anda toplanacak bir analitik tercihi bulunmuyor.',
            )}{' '}
          </p>
        </div>
        <Checkbox checked={false} disabled aria-label={t('Analitik kullanılmıyor')} />
      </div>
      <div className={styles.cookieRow}>
        <div>
          <h3>{t('Reklam ve pazarlama')}</h3>
          <p>
            {t(
              'Reklam profili oluşturmak veya siteler arası takip yapmak için çerez yerleştirilmiyor.',
            )}{' '}
          </p>
        </div>
        <Checkbox checked={false} disabled aria-label={t('Reklam çerezleri kullanılmıyor')} />
      </div>
      <div className={styles.actions}>
        <Button
          onClick={() => {
            saveCookiePreference();
            setStatus(
              'Tercihiniz bu tarayıcıda 180 gün için kaydedildi. İsteğe bağlı izleme etkinleştirilmedi.',
            );
          }}
        >
          {t('Tercihlerimi kaydet')}{' '}
        </Button>
        <Button
          variant="light"
          onClick={() => {
            document.cookie = `${CONSENT_COOKIE}=; Path=/dine; Max-Age=0; SameSite=Lax`;
            window.dispatchEvent(new Event('dine-cookie-preferences'));
            setStatus(
              'Yalnızca bu çerez bildirimi tercihi silindi. Oturumunuz ve dil tercihiniz korunur.',
            );
          }}
        >
          {t('Bildirim tercihini temizle')}{' '}
        </Button>
      </div>
      <FormFeedback message={status} />
    </div>
  );
}
export function ContactForm() {
  const t = useTranslations();

  const [topic, setTopic] = useState<string>(CONTACT_TOPICS[0]);
  const [captchaToken, setCaptchaToken] = useState('');
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const submissionId = useRef<string | null>(null);
  const submitting = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !captchaToken) return;
    submitting.current = true;
    setPending(true);
    setResult(null);
    const element = event.currentTarget;
    const form = new FormData(element);
    submissionId.current ??= crypto.randomUUID();
    form.set('id', submissionId.current);
    form.set('topic', topic);
    form.set('captchaToken', captchaToken);
    try {
      const outcome = await submitContact(form);
      setResult(outcome);
      if (outcome.success) {
        element.reset();
        setTopic(CONTACT_TOPICS[0]);
        submissionId.current = null;
      }
    } catch {
      setResult({ success: false, message: 'Mesajınız kaydedilemedi. Lütfen tekrar deneyin.' });
    } finally {
      setCaptchaToken('');
      setRevision((value) => value + 1);
      submitting.current = false;
      setPending(false);
    }
  }
  return (
    <form className={styles.form} onSubmit={submit} aria-busy={pending}>
      <div className={styles.two}>
        <div className={styles.field}>
          <label htmlFor="contact-name">{t('Adınız')}</label>
          <Input id="contact-name" name="name" autoComplete="name" required maxLength={100} />
        </div>
        <div className={styles.field}>
          <label htmlFor="contact-email">{t('E-posta adresiniz')}</label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </div>
      </div>
      <div className={styles.field}>
        <label htmlFor="contact-business">
          {t('İşletme adı')} <span className={styles.muted}>{t('(isteğe bağlı)')}</span>
        </label>
        <Input id="contact-business" name="business" autoComplete="organization" maxLength={160} />
      </div>
      <div className={styles.field}>
        <label htmlFor="contact-topic">{t('Nasıl yardımcı olabiliriz?')}</label>
        <Select
          id="contact-topic"
          value={topic}
          onValueChange={setTopic}
          options={CONTACT_TOPICS.map((value) => ({ value, label: t(value) }))}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="contact-message">{t('Mesajınız')}</label>
        <Textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          maxLength={3000}
          rows={5}
          heightMode="bounded"
          placeholder={t('İhtiyacınızı birkaç cümleyle anlatın.')}
        />
      </div>
      <p className={styles.formNote}>
        {t(
          'Parola, ödeme bilgisi veya hassas kişisel veri paylaşmayın. Bilgileriniz talebinize yanıt vermek için güvenli şekilde kaydedilir.',
        )}{' '}
        <Link href="/dine/privacy">{t('Gizlilik hakkında')}</Link>
      </p>
      <div>
        <Turnstile key={revision} action="contact" onToken={setCaptchaToken} />
        <Button type="submit" loading={pending} disabled={!captchaToken || pending}>
          {t('Mesajı gönder')}
        </Button>
      </div>
      <FormFeedback
        message={result ? t(result.message) : null}
        error={result?.success === false}
        event={revision}
      />
    </form>
  );
}
export const HELP_ARTICLES = [
  {
    category: 'Başlangıç',
    title: 'İlk menümü nasıl oluştururum?',
    body: 'Ücretsiz hesap açtıktan sonra restoran bilgilerinizi tamamlayın. Menüler bölümünde menü oluşturun; kategorileri, ürünleri, fiyatları ve varsa görselleri ekleyin. Önizlemeyle kontrol edip yayınınızı yönetebilirsiniz.',
  },
  {
    category: 'Yayın',
    title: 'Taslak ile yayındaki menü arasındaki fark nedir?',
    body: 'Düzenlemelerinizi taslakta hazırlayabilirsiniz. Misafirlerin göreceği içerik yayınlama adımında güncellenir. Değişiklikten sonra yayını kontrol edin; yalnızca kaydetmek ile yayınlamak aynı işlem değildir.',
  },
  {
    category: 'QR kod',
    title: 'Fiyatları değiştirince QR kodu tekrar bastırmalı mıyım?',
    body: 'Dine kalıcı QR bağlantısı restoranınıza aittir. Menü veya alan adı değişse de bu bağlantı aynı kalır. İçeriği güncelleyip yayınlayın; basılı QR kodunuzu tekrar oluşturmanız gerekmez. Yayın kapalıysa menü erişimi de kapanır.',
  },
  {
    category: 'QR kod',
    title: 'QR kodumu baskıya nasıl hazırlarım?',
    body: 'QR tasarımını seçin, metin ve renkleri düzenleyin, canlı önizlemeyi kontrol edin. PNG, SVG veya PDF olarak indirin. Açık zemin üzerinde koyu kod tercih edin, kenar boşluklarını koruyun ve baskıyı masaya yerleştirmeden önce telefonla tarayın.',
  },
  {
    category: 'Tasarımlar',
    title: 'Şablon değiştirince ürünlerim silinir mi?',
    body: 'Şablonlar mevcut restoran ve menü içeriğini kullanır. Tasarım seçimi ürün verilerini silmez. Seçtiğiniz şablonun görünüm ayarlarını düzenleyin, önizleyin ve ardından yayınlayın.',
  },
  {
    category: 'Üyelik',
    title: 'Ücretsiz planın sınırları nedir?',
    body: 'Ücretsiz planda 1 menü, menü başına 6 kategori, kategori başına 10 ürün ve 1 sosyal bağlantı bulunur. Pro için güncel sınırları ve özellikleri Planlar ve fiyatlar sayfasından inceleyebilirsiniz.',
  },
  {
    category: 'Üyelik',
    title: 'Pro üyeliği nasıl alabilirim?',
    body: 'Ücretli planların satış fiyatları henüz açıklanmadı. Özel alan adı, çok dil, premium şablonlar ve diğer Pro ihtiyaçlarınız için info@huzstudio.com adresine ulaşın. Bu sitede ödeme alınmaz.',
  },
  {
    category: 'Diller',
    title: 'Çok dilli menüde çeviriler nasıl çalışır?',
    body: 'Pro menülerde kullanılacak dilleri ve varsayılan dili seçebilirsiniz. İçerik çevirileri ayrıca düzenlenir. Bir dili kapatmak mevcut çevirilerini silmez. Çevirisi bulunmayan içerik varsayılan dil veya mevcut ürün metniyle gösterilir.',
  },
  {
    category: 'Alan adı',
    title: 'Kendi alan adımı kullanabilir miyim?',
    body: 'Özel alan adı Pro özelliğidir. Alan adı size ait olmalıdır; DNS ve doğrulama adımlarını yönetim panelindeki yönlendirmelerle tamamlayın. DNS yayılımı nedeniyle değişikliğin görünmesi zaman alabilir.',
  },
  {
    category: 'Hesap',
    title: 'Parolamı unuttum, ne yapmalıyım?',
    body: 'Giriş sayfasındaki Şifremi unuttum bağlantısını kullanın. Kayıtlı e-posta adresinizi girin ve gelen yönergeleri izleyin. E-postayı bulamazsanız spam klasörünü kontrol edin. Parolanızı destek ekibiyle paylaşmayın.',
  },
];
export function HelpSearch() {
  const t = useTranslations();
  const accordionGroup = useId();

  const [query, setQuery] = useState('');
  const visible = HELP_ARTICLES.filter((item) =>
    `${t(item.title)} ${t(item.body)} ${t(item.category)}`
      .toLocaleLowerCase(t.locale)
      .includes(query.toLocaleLowerCase(t.locale)),
  );
  return (
    <>
      <div className={styles.field}>
        <label htmlFor="help-search">{t('Nasıl yardımcı olabiliriz?')}</label>
        <Input
          id="help-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('QR kod, yayınlama, diller...')}
        />
      </div>
      <p role="status" className={styles.formNote}>
        {visible.length} {t('rehber bulundu')}{' '}
      </p>
      {visible.map((item) => (
        <AnimatedDetails key={item.title} name={accordionGroup} className={styles.faq}>
          <summary>{t(item.title)}</summary>
          <p>
            <strong>{t(item.category)}</strong> — {t(item.body)}
          </p>
        </AnimatedDetails>
      ))}
      {!visible.length && (
        <div className={styles.callout}>
          {t('Aradığınız konuda bir rehber bulamadık. Farklı bir kelime deneyin veya')}{' '}
          <Link href="/dine/contact">{t('bize yazın')}</Link>.
        </div>
      )}
    </>
  );
}
export function TemplateGallery() {
  const t = useTranslations();

  const [tier, setTier] = useState('all');
  const templates = MENU_TEMPLATES.filter(
    (item) => item.tier !== 'legacy' && (tier === 'all' || item.tier === tier),
  );
  return (
    <>
      <div className={styles.filters} role="group" aria-label={t('Tasarım filtresi')}>
        {[
          ['all', 'Tümü'],
          ['free', 'Ücretsiz'],
          ['paid', 'Premium'],
        ].map(([value, label]) => (
          <Button
            key={value}
            variant={tier === value ? 'primary' : 'light'}
            aria-pressed={tier === value}
            onClick={() => setTier(value)}
          >
            {t(label)}
          </Button>
        ))}
      </div>
      <div className={styles.grid}>
        {templates.map((item) => (
          <article key={item.id} className={styles.feature} data-testid="public-template">
            <div className={styles.templateArt} data-theme={item.id} aria-hidden="true">
              <div className={styles.mini}>
                <b>{t('MENÜ')}</b>
                <p>
                  {t('Günün lezzetleri')}
                  <small>{t('Özenle hazırlanan tabaklar')}</small>
                </p>
                <p>
                  {t('Kahve & sohbet')}
                  <small>{t('Küçük bir mola')}</small>
                </p>
                <p>
                  {t('Tatlı bir bitiş')}
                  <small>{t('Güzel anlara')}</small>
                </p>
              </div>
            </div>
            <p className={styles.templateNote}>{t('Temsili tasarım illüstrasyonu')}</p>
            <h3>{t(item.name)}</h3>
            <p>{t(item.description)}</p>
            <p>
              <strong>{t(item.tier === 'paid' ? 'Dine Pro' : 'Ücretsiz')}</strong>
            </p>
            <ButtonLink
              href={item.tier === 'paid' ? '/dine/pricing' : '/dine/auth/signup'}
              variant="light"
            >
              {t(item.tier === 'paid' ? 'Pro özelliklerini incele' : 'Ücretsiz başla')} ↗
            </ButtonLink>
          </article>
        ))}
      </div>
    </>
  );
}
