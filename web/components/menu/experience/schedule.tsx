'use client';

import { useState } from 'react';
import { useTranslations } from '@/components/i18n/provider';
import { Button, EmptyState, Icon, Input, Select, Text } from '@/components/ui';
import { FormField } from '../form-field';
import { PriceInput } from '../price-input';
import { type MenuExperience } from '@/lib/menu/experience';
import { formatPrice, minorToDecimal } from '@/lib/menu/management';
import styles from './schedule.module.css';

const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const week = [1, 2, 3, 4, 5, 6, 0];

export function ScheduleFields({
  value,
  onChange,
  products,
  currency,
}: {
  value: MenuExperience;
  onChange: (value: MenuExperience) => void;
  products: { id: string; name: string; price_minor: number }[];
  currency: string;
}) {
  const t = useTranslations();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const matching = products.filter(
    (product) =>
      !value.campaigns.some((campaign) => campaign.product_id === product.id) &&
      product.name.toLocaleLowerCase(t.locale).includes(query.toLocaleLowerCase(t.locale)),
  );
  const pages = Math.max(1, Math.ceil(matching.length / 20));
  const current = Math.min(page, pages);
  const alwaysOpen = value.windows.length === 0;
  function addWindow(day: number) {
    if (value.windows.length >= 28) return;
    onChange({ ...value, windows: [...value.windows, { day, start: '09:00', end: '22:00' }] });
  }
  function updateWindow(index: number, field: 'start' | 'end', text: string) {
    onChange({
      ...value,
      windows: value.windows.map((window, i) =>
        i === index ? { ...window, [field]: text } : window,
      ),
    });
  }
  return (
    <section className={styles.workspace} aria-label={t('Zamanlama çalışma alanı')}>
      <div className={styles.overview}>
        <div className={styles.overviewItem}>
          <span className={styles.symbol}>
            <Icon name="Interface_essential_Calendar_Outlined" size={24} />
          </span>
          <div className={styles.overviewCopy}>
            <Text variant="description">{t('Menü görünürlüğü')}</Text>
            <Text variant="h6" tone="bold">
              {alwaysOpen ? t('Her zaman açık') : t('Haftalık plana göre')}
            </Text>
          </div>
        </div>
        <div className={styles.overviewItem}>
          <span className={styles.symbol} data-tone="neutral">
            <Icon name="Interface_essential_World_Outlined" size={24} />
          </span>
          <div className={styles.overviewCopy}>
            <Text variant="description">{t('Saat dilimi')}</Text>
            <Text variant="p" tone="bold">
              {value.timezone.replaceAll('_', ' ')}
            </Text>
          </div>
        </div>
        <div className={styles.overviewItem}>
          <span className={styles.symbol} data-tone="campaign">
            <Icon name="Comercial_Discount-2_Outlined" size={24} />
          </span>
          <div className={styles.overviewCopy}>
            <Text variant="description">{t('Ürün kampanyaları')}</Text>
            <Text variant="h6" tone="bold">
              {value.campaigns.length} <span className={styles.statSuffix}>{t('kampanya')}</span>
            </Text>
          </div>
        </div>
      </div>
      <div className={styles.columns}>
        <section className={styles.panel} aria-labelledby="weekly-schedule-title">
          <header className={styles.panelHeader}>
            <div className={styles.headingCopy}>
              <Text as="h2" variant="h6" tone="bold" id="weekly-schedule-title">
                {t('Menünün açık olduğu saatler')}
              </Text>
              <Text as="p" variant="description">
                {t('Menünüzün ne zaman görüneceğini belirleyin.')}
              </Text>
            </div>
            <Icon name="Interface_essential_Clock_Outlined" size={24} />
          </header>
          <div className={styles.timezone}>
            <FormField id="menu-timezone" label={t('Saat dilimi')}>
              <Select
                id="menu-timezone"
                aria-label={t('Saat dilimi')}
                value={value.timezone}
                options={[
                  ...new Set([
                    value.timezone,
                    'Europe/Istanbul',
                    'Europe/Berlin',
                    'Europe/London',
                    'America/New_York',
                    'UTC',
                  ]),
                ].map((zone) => ({ value: zone, label: zone }))}
                onValueChange={(timezone) => onChange({ ...value, timezone })}
              />
            </FormField>
          </div>
          <div className={styles.week}>
            {week.map((day) => {
              const ranges = value.windows
                .map((window, index) => ({ ...window, index }))
                .filter((window) => window.day === day);
              return (
                <section className={styles.day} key={day} aria-label={t(days[day])}>
                  <div className={styles.dayHeader}>
                    <div className={styles.dayName}>
                      <span className={styles.dayDot} data-open={alwaysOpen || ranges.length > 0} />
                      <Text variant="label" tone="bold">
                        {t(days[day])}
                      </Text>
                      {!ranges.length && (
                        <Text variant="tiny" className={styles.dayStatus}>
                          {alwaysOpen ? t('Her zaman açık') : t('Aralık yok')}
                        </Text>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="small"
                      icon="add"
                      iconOnly
                      aria-label={t('{0} için saat aralığı ekle', { 0: t(days[day]) })}
                      disabled={value.windows.length >= 28}
                      onClick={() => addWindow(day)}
                    />
                  </div>
                  {ranges.map((window, dayIndex) => (
                    <div className={styles.range} key={window.index}>
                      <div className={styles.timePair}>
                        {(['start', 'end'] as const).map((field) => (
                          <FormField
                            key={field}
                            id={`window-${window.index}-${field}`}
                            label={field === 'start' ? t('Başlangıç') : t('Bitiş')}
                          >
                            <Input
                              id={`window-${window.index}-${field}`}
                              type="time"
                              required
                              value={window[field]}
                              aria-label={t('{0} · {1}. aralık {2}', {
                                0: t(days[day]),
                                1: dayIndex + 1,
                                2: field === 'start' ? t('başlangıcı') : t('bitişi'),
                              })}
                              onChange={(event) =>
                                updateWindow(window.index, field, event.currentTarget.value)
                              }
                            />
                          </FormField>
                        ))}
                      </div>
                      <Button
                        variant="ghost"
                        size="small"
                        icon="trash"
                        iconOnly
                        aria-label={t('{0} · {1}. aralığı kaldır', {
                          0: t(days[day]),
                          1: dayIndex + 1,
                        })}
                        onClick={() =>
                          onChange({
                            ...value,
                            windows: value.windows.filter((_, index) => index !== window.index),
                          })
                        }
                      />
                      {window.start > window.end && (
                        <Text as="p" variant="tiny" className={styles.overnight}>
                          <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={14} />
                          {t('Ertesi güne devam eder')}
                        </Text>
                      )}
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
          <div className={styles.panelFooter}>
            <Text variant="description">
              {value.windows.length} / 28 {t('saat aralığı')}
            </Text>
            <Button
              variant="light"
              size="small"
              icon="add"
              disabled={value.windows.length >= 28}
              onClick={() => addWindow(1)}
            >
              {t('Saat aralığı ekle')}
            </Button>
          </div>
          <div className={styles.note}>
            <Icon name="Interface_essential_Information-circle_Outlined" size={18} />
            <Text as="p" variant="description">
              {t(
                'Aralık eklemezseniz menü her zaman açıktır. Geceyi aşan aralık ertesi güne devam eder; bitiş saati dahil değildir.',
              )}
            </Text>
          </div>
        </section>
        <section className={styles.panel} aria-labelledby="campaigns-title">
          <header className={styles.panelHeader}>
            <div className={styles.headingCopy}>
              <Text as="h2" variant="h6" tone="bold" id="campaigns-title">
                {t('Ürün kampanyaları')}
              </Text>
              <Text as="p" variant="description">
                {t('Doğru zamanda, özel bir fiyat sunun.')}
              </Text>
            </div>
            <Icon name="Comercial_Discount-2_Outlined" size={24} />
          </header>
          <div className={styles.campaignBody}>
            <div className={styles.productPicker}>
              <Text as="h3" variant="p" tone="bold">
                {t('Kampanyaya ürün ekle')}
              </Text>
              <div className={styles.pickerFields}>
                <FormField id="campaign-search" label={t('Ürün ara')}>
                  <Input
                    id="campaign-search"
                    type="search"
                    icon="Documents_Search-Document_Outlined"
                    aria-label={t('Kampanya ürünü ara')}
                    placeholder={t('Ürün adıyla ara')}
                    value={query}
                    onChange={(event) => {
                      setQuery(event.currentTarget.value);
                      setPage(1);
                    }}
                  />
                </FormField>
                <FormField id="campaign-product" label={t('Kampanya eklenecek ürün')}>
                  <Select
                    id="campaign-product"
                    aria-label={t('Kampanya eklenecek ürün')}
                    placeholder={t('Kampanya için ürün seçin')}
                    value=""
                    options={matching
                      .slice((current - 1) * 20, current * 20)
                      .map((product) => ({ value: product.id, label: product.name }))}
                    disabled={value.campaigns.length >= 100 || matching.length === 0}
                    onValueChange={(id) => {
                      const product = products.find((item) => item.id === id);
                      if (product)
                        onChange({
                          ...value,
                          campaigns: [
                            ...value.campaigns,
                            {
                              product_id: id,
                              label: 'Kampanya',
                              price_minor: product.price_minor,
                              starts_at: new Date().toISOString(),
                              ends_at: new Date(Date.now() + 86400000).toISOString(),
                            },
                          ],
                        });
                    }}
                  />
                </FormField>
              </div>
              {!matching.length && (
                <Text as="p" variant="description">
                  {t('Eklenebilecek ürün bulunamadı.')}
                </Text>
              )}
              {pages > 1 && (
                <div className={styles.pagination}>
                  <Button
                    variant="ghost"
                    size="small"
                    icon="Arrows-chevron_Arrow-Left_Outlined"
                    iconOnly
                    aria-label={t('Önceki ürünler')}
                    disabled={current === 1}
                    onClick={() => setPage(current - 1)}
                  />
                  <Text variant="tiny">
                    {current} / {pages}
                  </Text>
                  <Button
                    variant="ghost"
                    size="small"
                    icon="Arrows-chevron_Arrow-Right_Outlined"
                    iconOnly
                    aria-label={t('Sonraki ürünler')}
                    disabled={current === pages}
                    onClick={() => setPage(current + 1)}
                  />
                </div>
              )}
            </div>
            {value.campaigns.length === 0 && (
              <EmptyState compact>
                <span className={styles.emptySymbol}>
                  <Icon name="Interface_essential_Tag_Outlined" size={28} />
                </span>
                <Text as="h3" variant="p" tone="bold">
                  {t('İlk kampanyanızla başlayın')}
                </Text>
                <Text as="p" variant="description">
                  {t(
                    'Yukarıdan bir ürün seçin; özel fiyatını ve geçerli olacağı tarihleri belirleyin.',
                  )}
                </Text>
              </EmptyState>
            )}
            <div className={styles.campaignList}>
              {value.campaigns.map((campaign, index) => {
                const product = products.find((item) => item.id === campaign.product_id);
                return (
                  <section
                    className={styles.campaign}
                    key={campaign.product_id}
                    aria-label={product?.name ?? t('Ürün kampanyası')}
                  >
                    <div className={styles.campaignHeader}>
                      <div className={styles.headingCopy}>
                        <Text as="h3" variant="p" tone="bold">
                          {product?.name ?? t('Ürün kampanyası')}
                        </Text>
                        {product && (
                          <Text as="p" variant="description">
                            {t('Standart fiyat: {0}', {
                              0: formatPrice(product.price_minor, currency, t.locale),
                            })}
                          </Text>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="small"
                        icon="trash"
                        iconOnly
                        aria-label={t('{0} kampanyasını kaldır', { 0: product?.name ?? index + 1 })}
                        onClick={() =>
                          onChange({
                            ...value,
                            campaigns: value.campaigns.filter((_, i) => i !== index),
                          })
                        }
                      />
                    </div>
                    <div className={styles.campaignFields}>
                      <FormField id={`campaign-label-${index}`} label={t('Kampanya başlığı')}>
                        <Input
                          id={`campaign-label-${index}`}
                          value={campaign.label}
                          required
                          maxLength={80}
                          onChange={(event) =>
                            onChange({
                              ...value,
                              campaigns: value.campaigns.map((item, i) =>
                                i === index ? { ...item, label: event.currentTarget.value } : item,
                              ),
                            })
                          }
                        />
                      </FormField>
                      <FormField id={`campaign-price-${index}`} label={t('Kampanya fiyatı')}>
                        <PriceInput
                          id={`campaign-price-${index}`}
                          name={`campaign-price-${index}`}
                          initial={minorToDecimal(campaign.price_minor)}
                          currency={currency}
                        />
                      </FormField>
                      {(['starts_at', 'ends_at'] as const).map((field) => (
                        <FormField
                          key={field}
                          id={`${field}-${index}`}
                          label={field === 'starts_at' ? t('Başlangıç (UTC)') : t('Bitiş (UTC)')}
                        >
                          <Input
                            id={`${field}-${index}`}
                            type="datetime-local"
                            required
                            value={new Date(campaign[field]).toISOString().slice(0, 16)}
                            onChange={(event) => {
                              if (event.currentTarget.value)
                                onChange({
                                  ...value,
                                  campaigns: value.campaigns.map((item, i) =>
                                    i === index
                                      ? {
                                          ...item,
                                          [field]: new Date(
                                            event.currentTarget.value + 'Z',
                                          ).toISOString(),
                                        }
                                      : item,
                                  ),
                                });
                            }}
                          />
                        </FormField>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
          <div className={styles.note}>
            <Icon name="Interface_essential_Information-circle_Outlined" size={18} />
            <Text as="p" variant="description">
              {t(
                'Kampanya ürünün temel fiyatına uygulanır. Porsiyon ve ek malzeme fiyatları kendi değerlerini korur. Tarihler UTC olarak kaydedilir.',
              )}
            </Text>
          </div>
        </section>
      </div>
    </section>
  );
}
