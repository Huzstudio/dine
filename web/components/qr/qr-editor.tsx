'use client';
import { browserApplicationPath } from '@/lib/domains/navigation';
import { FormFeedback } from '@/components/ui/form-feedback';
import styles from './qr-controls.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { Spinner } from '@/components/ui/button';

import { useTranslations } from '@/components/i18n/provider';

import { useEffect, useState } from 'react';
import { Button, Icon, Input, Select, Text, Textarea } from '@/components/ui';
import { designFields, type QrDesign } from '@/lib/qr/designs';
import { CheckField, FormField } from '@/components/menu/form-field';
import {
  qrDesignOptions,
  QR_COLORS,
  QR_BACKGROUNDS,
  QR_LOGO_SIZES,
  qrQuery,
  type QrOptions,
} from '@/lib/qr/options';

async function exportBlob(url: string, format: 'svg' | 'png' | 'pdf', signal?: AbortSignal) {
  const response = await fetch(browserApplicationPath(url), { cache: 'no-store', signal });
  if (!response.ok) {
    const message = response.headers.get('content-type')?.startsWith('text/plain')
      ? (await response.text()).slice(0, 200)
      : 'QR oluşturulamadı. Lütfen tekrar deneyin.';
    throw new Error(message);
  }
  const expected = { svg: 'image/svg+xml', png: 'image/png', pdf: 'application/pdf' }[format];
  if (!response.headers.get('content-type')?.startsWith(expected))
    throw new Error('Oturumunuzu kontrol edip sayfayı yenileyin.');
  return response.blob();
}
export function QrEditor({
  link,
  destination,
  company,
  hasLogo,
  design = 'default',
}: {
  link: string;
  destination: string;
  company: string;
  hasLogo: boolean;
  design?: QrDesign;
}) {
  const t = useTranslations();
  const [options, setOptions] = useState<QrOptions>(() => qrDesignOptions(design, company));
  const [preview, setPreview] = useState<{ key: string; url?: string; error?: string }>();
  const [message, setMessage] = useState('');
  const [downloading, setDownloading] = useState<string>();
  const immediateQuery = qrQuery(options);
  const [query, setQuery] = useState(immediateQuery);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(immediateQuery), 200);
    return () => clearTimeout(timer);
  }, [immediateQuery]);
  const endpoint = `/dine/dashboard/apps/qr/export?${query}`;
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    exportBlob(`/dine/dashboard/apps/qr/export?${query}&format=svg`, 'svg', controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setPreview({ key: query, url });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setPreview({
            key: query,
            error: error instanceof Error ? error.message : t('QR önizlemesi alınamadı.'),
          });
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [query, t]);
  function change<Key extends keyof QrOptions>(key: Key, value: QrOptions[Key]) {
    setOptions((current) => ({ ...current, [key]: value }));
    setMessage('');
  }
  async function download(format: 'png' | 'svg' | 'pdf') {
    if (downloading || query !== immediateQuery) return;
    setDownloading(format);
    setMessage('');
    try {
      const blob = await exportBlob(`${endpoint}&format=${format}&download=1`, format);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `huzstudio-menu-qr.${format}`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(t('{0} dosyası indirildi.', { 0: format.toUpperCase() }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('Dosya indirilemedi.'));
    } finally {
      setDownloading(undefined);
    }
  }
  return (
    <div className={componentClasses(styles, 'qr-grid')}>
      <section className={componentClasses(styles, 'qr-settings')} aria-label={t('QR seçenekleri')}>
        <div className={componentClasses(styles, 'qr-section-heading')}>
          <span className={componentClasses(styles, 'qr-section-number')}>01</span>
          <div>
            <Text as="h2" variant="heading">
              {t('QR tasarımı')}
            </Text>
            <p>{t('Küçük detaylar. Size özel bir QR.')}</p>
          </div>
        </div>
        {design !== 'default' && (
          <div className={componentClasses(styles, 'qr-copy-options')}>
            {designFields(design).map(([key, label, maxLength]) => (
              <FormField key={key} id={`qr-copy-${key}`} label={t(label)}>
                <Textarea
                  id={`qr-copy-${key}`}
                  rows={key === 'description' ? 3 : 2}
                  maxLength={maxLength}
                  value={options[key]}
                  onChange={(event) => change(key, event.currentTarget.value)}
                />
              </FormField>
            ))}
          </div>
        )}
        <FormField
          id="qr-size"
          label={t('Görsel boyutu')}
          description={t(
            design === 'default'
              ? 'Keskin hücreler için çıktı en yakın tam hücre boyutuna yuvarlanır.'
              : 'Posterlerde QR hücreleri tam piksele hizalanır. Uzun bağlantılarda taranabilirlik için çıktı büyüyebilir.',
          )}
        >
          <Select
            id="qr-size"
            value={options.size}
            options={[
              { value: '256', label: design === 'default' ? '256 px' : '1020 px · Poster' },
              { value: '512', label: design === 'default' ? '512 px' : '2040 px · Poster' },
              { value: '1024', label: design === 'default' ? '1024 px' : '4080 px · Poster' },
            ]}
            onValueChange={(value) => {
              if (value === '256' || value === '512' || value === '1024') change('size', value);
            }}
          />
        </FormField>
        <FormField id="qr-module-style" label={t('Hücre stili')}>
          <Select
            id="qr-module-style"
            value={options.module_style}
            options={[
              { value: 'square', label: t('Kare') },
              { value: 'dots', label: t('Noktalı') },
              { value: 'dashes', label: t('Kesik çizgili') },
              { value: 'rounded', label: t('Yuvarlatılmış') },
            ]}
            onValueChange={(value) => {
              if (['square', 'dots', 'dashes', 'rounded'].includes(value))
                change('module_style', value as QrOptions['module_style']);
            }}
          />
        </FormField>
        <FormField id="qr-corner-style" label={t('Köşe stili')}>
          <Select
            id="qr-corner-style"
            value={options.corner_style}
            options={[
              { value: 'square', label: t('Kare') },
              { value: 'rounded', label: t('Yuvarlatılmış') },
            ]}
            onValueChange={(value) => {
              if (value === 'square' || value === 'rounded') change('corner_style', value);
            }}
          />
        </FormField>
        <FormField id="qr-corner-color" label={t('Köşe rengi')}>
          <Select
            id="qr-corner-color"
            value={options.corner_color}
            options={[
              { value: 'same', label: t('Kod rengiyle aynı') },
              ...QR_COLORS.map((value, index) => ({
                value,
                label: [
                  t('Siyah'),
                  t('Koyu yeşil'),
                  t('Lacivert'),
                  t('Mavi'),
                  t('Mor'),
                  t('Bordo'),
                  t('Kahverengi'),
                  t('Antrasit'),
                ][index],
              })),
            ]}
            onValueChange={(value) => {
              const color = QR_COLORS.find((color) => color === value);
              if (value === 'same' || color) change('corner_color', color ?? 'same');
            }}
          />
        </FormField>
        <FormField
          id="qr-color"
          label={t('Kod rengi')}
          description={t('Daha iyi tarama için koyu kod ve açık arka plan renkleri.')}
        >
          <div className={componentClasses(styles, 'qr-color-control')}>
            <span
              className={componentClasses(styles, 'qr-color-swatch')}
              style={{ background: options.color }}
              aria-hidden="true"
            />
            <Select
              id="qr-color"
              value={options.color}
              options={QR_COLORS.map((value, index) => ({
                value,
                label: [
                  'Siyah',
                  'Koyu yeşil',
                  'Lacivert',
                  'Mavi',
                  'Mor',
                  'Bordo',
                  'Kahverengi',
                  'Antrasit',
                ].map((name) => t(name))[index],
              }))}
              onValueChange={(value) => {
                const color = QR_COLORS.find((item) => item === value);
                if (color) change('color', color);
              }}
            />
          </div>
        </FormField>
        <FormField id="qr-background" label={t('Arka plan rengi')}>
          <div className={componentClasses(styles, 'qr-color-control')}>
            <span
              className={componentClasses(styles, 'qr-color-swatch')}
              style={{ background: options.background }}
              aria-hidden="true"
            />
            <Select
              id="qr-background"
              value={options.background}
              options={QR_BACKGROUNDS.map((value, index) => ({
                value,
                label: [
                  'Beyaz',
                  'Krem',
                  'Açık yeşil',
                  'Buz mavisi',
                  'Pudra',
                  'Açık gri',
                  'Scan Me zemin',
                  'Thank You sarı',
                  'Scan Here zemin',
                ].map((name) => t(name))[index],
              }))}
              onValueChange={(value) => {
                const background = QR_BACKGROUNDS.find((color) => color === value);
                if (background) change('background', background);
              }}
            />
          </div>
        </FormField>
        <FormField id="qr-margin" label={t('Kenar boşluğu')}>
          <Select
            id="qr-margin"
            value={options.margin}
            options={[
              { value: '4', label: t('Standart · 4 hücre') },
              { value: '6', label: t('Geniş · 6 hücre') },
              { value: '8', label: t('Daha geniş · 8 hücre') },
            ]}
            onValueChange={(value) => {
              if (value === '4' || value === '6' || value === '8') change('margin', value);
            }}
          />
        </FormField>
        {hasLogo ? (
          <div className={componentClasses(styles, 'qr-logo-settings')}>
            <CheckField
              name="qr-logo"
              label={t('Restoran logosunu ekle')}
              checked={options.logo === '1'}
              onChange={(checked) => change('logo', checked ? '1' : '0')}
            />
            {options.logo === '1' && (
              <FormField
                id="qr-logo-size"
                label={t('Logo boyutu')}
                labelAction={
                  <output htmlFor="qr-logo-size">{t('%{0}', { 0: options.logo_size })}</output>
                }
              >
                <Input
                  id="qr-logo-size"
                  className={componentClasses(styles, 'qr-logo-slider')}
                  type="range"
                  min="10"
                  max="20"
                  step="2"
                  value={options.logo_size}
                  onChange={(event) => {
                    const size = QR_LOGO_SIZES.find((value) => value === event.currentTarget.value);
                    if (size) change('logo_size', size);
                  }}
                />
              </FormField>
            )}
          </div>
        ) : (
          <p className={componentClasses(styles, 'menu-help')}>
            {t('Logo kullanmak için restoran bilgilerine logo ekleyin.')}
          </p>
        )}
        {design === 'default' && (
          <FormField id="qr-template" label={t('PDF baskı tasarımı')}>
            <Select
              id="qr-template"
              value={options.template}
              options={[
                { value: 'plain', label: t('Sadece QR · 100 × 100 mm') },
                { value: 'minimal', label: t('Beyaz masa kartı · 100 × 150 mm') },
                { value: 'table', label: t('Koyu masa kartı · 100 × 150 mm') },
              ]}
              onValueChange={(value) => {
                if (value === 'plain' || value === 'minimal' || value === 'table')
                  change('template', value);
              }}
            />
          </FormField>
        )}
        <Button
          variant="light"
          onClick={() => {
            setOptions(qrDesignOptions(design, company));
            setMessage('');
          }}
        >
          {t('Tasarımı sıfırla')}
        </Button>
        <p className={componentClasses(styles, 'menu-help')}>
          {t(
            'PDF’yi gerçek boyutta (%100) yazdırın. Masaya yerleştirmeden önce telefonunuzla tarayın. Tasarım seçenekleri bu oturum için geçerlidir.',
          )}{' '}
        </p>
      </section>
      <section className={componentClasses(styles, 'qr-preview')} aria-label={t('QR önizlemesi')}>
        <div className={componentClasses(styles, 'qr-preview-heading')}>
          <div className={componentClasses(styles, 'qr-section-heading')}>
            <span className={componentClasses(styles, 'qr-section-number')}>02</span>
            <Text as="h2" variant="heading">
              {t('Önizleme ve indirme')}
            </Text>
          </div>
          <span className={componentClasses(styles, 'qr-live-label')}>
            <i />
            {t('Canlı önizleme')}
          </span>
        </div>
        <div className={componentClasses(styles, 'qr-preview-stage')}>
          <div
            className={componentClasses(
              styles,
              design === 'default' ? `qr-card qr-card--${options.template}` : 'qr-poster',
            )}
          >
            {design === 'default' && options.template !== 'plain' && <strong>{company}</strong>}
            <div
              className={componentClasses(
                styles,
                design === 'default' ? 'qr-image' : 'qr-poster-image',
              )}
              aria-busy={preview?.key !== immediateQuery}
            >
              {preview?.key === query && preview.url ? (
                // A generated blob is private, temporary, and already sized; the Next image optimizer cannot fetch it.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.url}
                  width={320}
                  height={320}
                  alt={t('{0} menüsü için QR kod', { 0: company })}
                />
              ) : (
                <div
                  className={componentClasses(styles, 'qr-loading')}
                  role={preview?.key === query && preview.error ? 'alert' : 'status'}
                >
                  {!(preview?.key === query && preview.error) && (
                    <Spinner className={componentClasses(styles, '')} aria-hidden="true" />
                  )}
                  <p>
                    {preview?.key === query && preview.error
                      ? preview.error
                      : t('QR oluşturuluyor…')}
                  </p>
                </div>
              )}
            </div>
            {design === 'default' && options.template !== 'plain' && (
              <>
                <strong>{t('Menümüzü keşfedin')}</strong>
                <span>{t('Kameranızı QR koda yöneltin')}</span>
              </>
            )}
          </div>
          <span className={componentClasses(styles, 'qr-preview-caption')}>
            {company} ·{' '}
            {design === 'default'
              ? `${options.size} px`
              : `${(Number(options.size) / 256) * 1020} px · Poster`}
          </span>
        </div>
        {preview?.key === query && preview.error && (
          <Button variant="light" onClick={() => window.location.reload()}>
            {t('Tekrar dene')}{' '}
          </Button>
        )}
        <div className={componentClasses(styles, 'qr-downloads')}>
          {(['png', 'svg', 'pdf'] as const).map((format) => (
            <Button
              key={format}
              variant={format === 'pdf' ? 'blue' : 'light'}
              disabled={Boolean(downloading) || !preview?.url || preview.key !== immediateQuery}
              loading={downloading === format}
              onClick={() => void download(format)}
            >
              <Icon name="Interface_essential_Download_Outlined" size={17} />
              {format.toUpperCase()} {t('indir')}
            </Button>
          ))}
        </div>
        <div className={componentClasses(styles, 'qr-link-section')}>
          <FormField id="qr-link" label={t('Kalıcı QR bağlantısı')}>
            <div className={componentClasses(styles, 'qr-copy-field')}>
              <Input id="qr-link" value={link} readOnly />
              <Button
                variant="light"
                iconOnly
                aria-label={t('Bağlantıyı kopyala')}
                title={t('Bağlantıyı kopyala')}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    setMessage(t('Bağlantı kopyalandı.'));
                  } catch {
                    setMessage(t('Kopyalanamadı. Bağlantıyı seçip elle kopyalayabilirsiniz.'));
                  }
                }}
              >
                <Icon name="Interface_essential_Copy_Outlined" size={20} />
              </Button>
            </div>
          </FormField>
          <p className={componentClasses(styles, 'qr-target')}>
            {t('Güncel hedef:')}{' '}
            <a href={destination} target="_blank" rel="noopener noreferrer">
              {destination}
            </a>
          </p>
          <p className={componentClasses(styles, 'menu-help')}>
            {t(
              'Menü ve restoran alan adı değişse de bu QR bağlantısı aynı kalır. Yayın kapatıldığında menü erişimi kapanır.',
            )}{' '}
          </p>
        </div>
        <FormFeedback message={t(message)} />
      </section>
    </div>
  );
}
