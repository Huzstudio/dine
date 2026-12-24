'use client';
import { useTranslations } from '@/components/i18n/provider';
import { useId, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Icon } from '@/components/ui/icon';
import { MenuBrowser } from '@/components/public-menu/menu-browser';
import { decimalToMinor } from '@/lib/menu/management';
import { numericPrice, displayPrice } from '@/lib/menu/price-input';
import { sampleMenu } from '@/lib/site/demo-menu';
import type { MenuTemplate } from '@/lib/menu/templates';
import { DemoSidebar } from './demo-sidebar';
import styles from './product-marketing.module.css';
const STAGES = [
  {
    id: 'restaurant',
    name: 'Restoranınız',
    label: '01 · Restoranınızı tanıtın',
    title: 'İlk izlenim, size ait.',
    body: 'İşletme bilgileriniz, logonuz ve kapağınız menünüzün kimliğini oluşturur. Bu örnekte işletme adını değiştirin.',
  },
  {
    id: 'menu',
    name: 'Menü',
    label: '02 · İçeriğinizi hazırlayın',
    title: 'Menünüzün kontrolü sizde.',
    body: 'Ürün, kategori ve fiyatları tek yerden yönetin. Örnek ürün adını veya fiyatını değiştirin; sağdaki menüye anında yansısın.',
  },
  {
    id: 'design',
    name: 'Tasarım',
    label: '03 · Görünümü seçin',
    title: 'Aynı içerik. Başka bir karakter.',
    body: 'İçeriğinizi yeniden girmeden tasarım seçin. Sağdaki önizleme, Dine’in gerçek müşteri menüsü bileşenini kullanır.',
  },
  {
    id: 'qr',
    name: 'QR kod',
    label: '04 · Kontrol edin ve paylaşın',
    title: 'Masaya gelmeye hazır.',
    body: 'Gerçek hesabınızda taslağı kontrol edip yayınlayın. Kalıcı QR bağlantısını istediğiniz baskı tasarımıyla paylaşın.',
  },
] as const;
export function ProductDemo({ walkthrough = false }: { walkthrough?: boolean }) {
  const t = useTranslations();

  const id = useId();
  const [stage, setStage] = useState<(typeof STAGES)[number]['id']>(
    walkthrough ? 'restaurant' : 'menu',
  );
  const [name, setName] = useState('Mola'),
    [editedProduct, setProduct] = useState<string | null>(null),
    [price, setPrice] = useState('180'),
    [minor, setMinor] = useState(18000),
    [template, setTemplate] = useState<MenuTemplate>('editorial');
  const product = editedProduct ?? t('Günün çorbası');
  const item = STAGES.find((item) => item.id === stage)!;
  const available = STAGES;
  let priceValid = true;
  try {
    decimalToMinor(price);
  } catch {
    priceValid = false;
  }
  const menu = sampleMenu({
    name: name.trim() || 'Mola',
    product: product.trim() || t('Günün çorbası'),
    price: minor,
    template,
    locale: t.locale,
  });
  const changeStage = (next: typeof stage) => setStage(next);
  const current = available.findIndex((item) => item.id === stage);
  return (
    <section
      id="product-demo"
      className={styles.demo}
      aria-label={t(walkthrough ? 'Adım adım Dine demosu' : 'Etkileşimli ürün demosu')}
    >
      <div className={styles.demoTop}>
        <div>
          <span className={styles.demoDot} />
          <span>{t('Etkileşimli ürün demosu')}</span>
        </div>
        <span>{t('Örnek veriler · Hesap gerekmez')}</span>
      </div>
      <div className={styles.demoBody}>
        <DemoSidebar stage={stage} onStageChange={changeStage} />
        <div className={styles.demoEditor}>
          <span className={styles.kicker}>{t(item.label)}</span>
          <h3>{t(item.title)}</h3>
          <p>{t(item.body)}</p>
          <div className={styles.editorFields}>
            {stage === 'restaurant' && (
              <>
                <div className={styles.demoField}>
                  <label htmlFor={`${id}-restaurant`}>{t('İşletme adı')}</label>
                  <Input
                    id={`${id}-restaurant`}
                    value={name}
                    maxLength={50}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>
                <div className={styles.identityStrip}>
                  <span className={styles.restaurantInitial} aria-hidden="true">
                    {(name || 'M').slice(0, 1).toLocaleUpperCase(t.locale)}
                  </span>
                  <div>
                    <strong>{name || 'Mola'}</strong>
                    <small>{t('Güzel bir mola için.')}</small>
                  </div>
                </div>
              </>
            )}
            {stage === 'menu' && (
              <>
                <div className={styles.demoField}>
                  <label htmlFor={`${id}-product`}>{t('Örnek ürün adı')}</label>
                  <Input
                    id={`${id}-product`}
                    value={product}
                    maxLength={70}
                    onChange={(event) => setProduct(event.target.value)}
                  />
                </div>
                <div className={styles.demoField}>
                  <label htmlFor={`${id}-price`}>{t('Örnek fiyat')}</label>
                  <Input
                    id={`${id}-price`}
                    inputMode="decimal"
                    value={displayPrice(price, t.locale)}
                    endAdornment={<span>₺</span>}
                    aria-invalid={!priceValid || undefined}
                    aria-describedby={`${id}-price-help`}
                    onChange={(event) => {
                      const value = numericPrice(event.target.value, t.locale);
                      setPrice(value);
                      try {
                        setMinor(decimalToMinor(value));
                      } catch {
                        /* Incomplete decimal: preserve the last valid preview. */
                      }
                    }}
                  />
                </div>
                <p className={styles.localNote} id={`${id}-price-help`}>
                  {t(
                    priceValid
                      ? 'Bu değişiklikler yalnızca bu demoda görünür; kaydedilmez veya yayınlanmaz.'
                      : 'Fiyatı tamamlayın. Önizlemede son geçerli fiyat korunur.',
                  )}
                </p>
              </>
            )}
            {stage === 'design' && (
              <>
                <div className={styles.demoField}>
                  <label htmlFor={`${id}-template`}>{t('Menü tasarımı')}</label>
                  <Select
                    id={`${id}-template`}
                    value={template}
                    options={[
                      { value: 'garden', label: 'Garden · Pro' },
                      { value: 'editorial', label: 'Editorial · Pro' },
                      { value: 'bistro', label: 'Bistro · Pro' },
                    ]}
                    onValueChange={(value) => {
                      if (['garden', 'editorial', 'bistro'].includes(value))
                        setTemplate(value as MenuTemplate);
                    }}
                  />
                </div>
                <div className={styles.designChoice} aria-hidden="true">
                  <span>{t('İçerik korunur')}</span>
                  <Icon name="check" size={16} />
                  <span>{t('Görünüm değişir')}</span>
                </div>
                <p className={styles.localNote}>
                  {t(
                    'Pro tasarımlar burada incelenebilir; gerçek hesabınızda ücretli üyelik gerektirir.',
                  )}{' '}
                </p>
              </>
            )}
            {stage === 'qr' && (
              <>
                <div className={styles.printMini}>
                  <Image
                    src="/images/site/demo-qr.png"
                    alt={t('Dine ana sayfasını açan örnek QR kod')}
                    width={110}
                    height={110}
                  />
                  <div>
                    <strong>{t('Menüyü keşfet.')}</strong>
                    <small>PNG · SVG · PDF</small>
                    <span>{t('Kalıcı bağlantı')}</span>
                  </div>
                </div>
                <p className={styles.localNote}>
                  {t(
                    'Bu örnek QR yalnız Dine ana sayfasını açar. Gerçek hesabınızda QR, restoranınızın yayındaki menüsüne bağlanır.',
                  )}{' '}
                </p>
              </>
            )}
          </div>
          {walkthrough && (
            <div className={styles.demoActions}>
              <Button
                variant="light"
                disabled={current === available.length - 1}
                onClick={() => changeStage(available[current + 1].id)}
              >
                {t('Sonraki adım')} <span aria-hidden="true">→</span>
              </Button>
            </div>
          )}
        </div>
        <div className={styles.demoGuest}>
          <div className={styles.guestLabel}>
            <span className={styles.demoDot} />
            <span>{t('Misafirinizin ekranı')}</span>
          </div>
          <div className={styles.phone}>
            <div className={styles.phoneNotch} aria-hidden="true" />
            <div className={styles.phoneViewport} aria-label={t('Canlı menü önizlemesi')}>
              <MenuBrowser
                embedded
                headingAs="h2"
                key={`${template}-${t.locale}`}
                menus={[menu]}
                at="2026-10-16T12:00:00Z"
                preview
                branding={{
                  name: name || 'Mola',
                  title: t('Güzel bir mola için.'),
                  hasLogo: false,
                  hasCover: false,
                }}
              />
            </div>
          </div>
          <span className={styles.previewCaption}>
            {t('Canlı önizleme ·')}{' '}
            {template === 'bistro' ? 'Bistro' : template === 'garden' ? 'Garden' : 'Editorial'}
          </span>
        </div>
      </div>
    </section>
  );
}
