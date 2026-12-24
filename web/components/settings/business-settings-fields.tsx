'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useState } from 'react';
import { Button, Input, Select, Text } from '@/components/ui';
import { CheckField, FormField } from '@/components/menu/form-field';
import { SocialLinksFields } from '@/components/onboarding/social-links-fields';
import styles from './business-settings-fields.module.css';
import { WEEKDAYS } from '@/lib/auth/restaurant-settings';
import type { BusinessInformation } from '@/lib/auth/business-information';

const MAX_PHONE_DIGITS = 15;
const MAX_PHONE_RAW_LENGTH = 30;

function sanitizePhoneInput(value: string) {
  const hasCountryPrefix = value.trimStart().startsWith('+');
  const digits = value.replace(/\D/g, '').slice(0, MAX_PHONE_DIGITS);
  return `${hasCountryPrefix ? '+' : ''}${digits}`;
}

export function BusinessSettingsFields({
  business,
  disabled = false,
  paid = false,
  socialLimit = 1,
}: {
  business?: BusinessInformation;
  disabled?: boolean;
  paid?: boolean;
  socialLimit?: number;
}) {
  const t = useTranslations();
  const [phone, setPhone] = useState(() => sanitizePhoneInput(business?.contact_phone ?? ''));
  const [enabled, setEnabled] = useState(Boolean(business?.opening_hours.length));
  const [days, setDays] = useState(
    WEEKDAYS.map((_, day) => {
      const saved = business?.opening_hours.find((item) => item.day === day);
      return saved
        ? { ...saved, all_day: !saved.closed && saved.all_day }
        : {
            day,
            closed: false,
            all_day: false,
            opens: '09:00',
            closes: '22:00',
          };
    }),
  );
  const [closures, setClosures] = useState(business?.special_closures ?? []);
  return (
    <fieldset disabled={disabled} className="settings-fields">
      <fieldset className="onboarding-form-section">
        <div className="restaurant-section-heading">
          <span className="restaurant-section-index">03</span>
          <Text as="h2" variant="heading">
            {t('İletişim ve konum')}
          </Text>
          <p className="menu-help">
            {t('Bir telefon, bir yol tarifi. Misafirleriniz size kolayca ulaşsın.')}
          </p>
        </div>
        <div className="restaurant-section-body restaurant-contact-fields">
          <FormField id="contact-phone" label="Telefon">
            <Input
              id="contact-phone"
              name="contact_phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={MAX_PHONE_RAW_LENGTH}
              pattern="[+]?[0-9]{7,15}"
              value={phone}
              onChange={(event) => setPhone(sanitizePhoneInput(event.currentTarget.value))}
            />
          </FormField>
          <FormField id="contact-email" label={t('İletişim e-postası')}>
            <Input
              id="contact-email"
              name="contact_email"
              type="email"
              maxLength={254}
              defaultValue={business?.contact_email}
            />
          </FormField>
          <FormField id="map-url" label={t('Google Maps konum bağlantısı')}>
            <Input
              id="map-url"
              name="map_url"
              type="url"
              maxLength={500}
              defaultValue={business?.map_url}
              placeholder="https://maps.app.goo.gl/..."
            />
          </FormField>
        </div>
      </fieldset>
      <SocialLinksFields showPlanLink limit={socialLimit} initialLinks={business?.social_links} />
      <fieldset
        disabled={!paid}
        hidden={!paid}
        className="onboarding-form-section restaurant-schedule-section"
      >
        <div className="restaurant-section-heading">
          <span className="restaurant-section-index">05</span>
          <Text as="h2" variant="heading">
            {t('Günlük çalışma saatleri')}
          </Text>
        </div>
        <div className="restaurant-section-body">
          <p className="menu-help">
            {t(
              'Türkiye saati. Geceyi aşan kapanış, ertesi gün olarak gösterilir. Menü erişim saatleri Dil ve görünüm bölümünden ayrıca ayarlanır.',
            )}{' '}
          </p>
          <CheckField
            name="schedule-enabled"
            label={t('Gün bazında saatleri kullan')}
            checked={enabled}
            onChange={setEnabled}
          />
          <input type="hidden" name="opening_hours" value={JSON.stringify(enabled ? days : [])} />
          {enabled &&
            days.map((day, index) => (
              <div className={styles.day} key={day.day}>
                <div className={styles.dayHeading}>
                  <strong>{t(WEEKDAYS[day.day])}</strong>
                  <Select
                    aria-label={`${t(WEEKDAYS[day.day])} — ${t('Çalışma durumu')}`}
                    value={day.closed ? 'closed' : day.all_day ? 'all-day' : 'hours'}
                    options={[
                      { value: 'hours', label: t('Saat aralığı') },
                      { value: 'all-day', label: t('24 saat açık') },
                      { value: 'closed', label: t('Kapalı') },
                    ]}
                    onValueChange={(mode) =>
                      setDays((values) =>
                        values.map((item, i) =>
                          i === index
                            ? { ...item, closed: mode === 'closed', all_day: mode === 'all-day' }
                            : item,
                        ),
                      )
                    }
                  />
                </div>
                {!day.closed && !day.all_day ? (
                  <div className={styles.times}>
                    <FormField id={`opens-${index}`} label={t('Açılış')}>
                      <Input
                        id={`opens-${index}`}
                        type="time"
                        aria-label={t('{0} açılış', { 0: t(WEEKDAYS[index]) })}
                        value={day.opens}
                        required
                        onChange={(event) =>
                          setDays((values) =>
                            values.map((item, i) =>
                              i === index ? { ...item, opens: event.target.value } : item,
                            ),
                          )
                        }
                      />
                    </FormField>
                    <FormField id={`closes-${index}`} label={t('Kapanış')}>
                      <Input
                        id={`closes-${index}`}
                        type="time"
                        aria-label={t('{0} kapanış', { 0: t(WEEKDAYS[index]) })}
                        value={day.closes}
                        required
                        onChange={(event) =>
                          setDays((values) =>
                            values.map((item, i) =>
                              i === index ? { ...item, closes: event.target.value } : item,
                            ),
                          )
                        }
                      />
                    </FormField>
                  </div>
                ) : (
                  <p className={styles.status}>
                    {t(day.closed ? 'Bu gün hizmet verilmiyor.' : 'Gün boyunca açık.')}
                  </p>
                )}
              </div>
            ))}
        </div>
      </fieldset>
      <fieldset
        disabled={!paid}
        hidden={!paid}
        className="onboarding-form-section restaurant-schedule-section"
      >
        <div className="restaurant-section-heading">
          <span className="restaurant-section-index">06</span>
          <Text as="h2" variant="heading">
            {t('Özel kapanış günleri')}
          </Text>
        </div>
        <div className="restaurant-section-body">
          <input type="hidden" name="special_closures" value={JSON.stringify(closures)} />
          {!closures.length && <p className="menu-help">{t('Özel kapanış günü eklenmedi.')}</p>}
          {closures.map((day, index) => (
            <div className="settings-closure" key={index}>
              <Input
                type="date"
                aria-label={t('Kapanış {0} tarihi', { 0: index + 1 })}
                value={day.date}
                required
                onChange={(event) =>
                  setClosures((items) =>
                    items.map((item, i) =>
                      i === index ? { ...item, date: event.target.value } : item,
                    ),
                  )
                }
              />
              <Input
                aria-label={t('Kapanış {0} açıklaması', { 0: index + 1 })}
                value={day.reason}
                maxLength={120}
                placeholder={t('Örn. resmi tatil')}
                onChange={(event) =>
                  setClosures((items) =>
                    items.map((item, i) =>
                      i === index ? { ...item, reason: event.target.value } : item,
                    ),
                  )
                }
              />
              <Button
                variant="danger"
                aria-label={t('Kapanış {0} kaldır', { 0: index + 1 })}
                onClick={() => setClosures((items) => items.filter((_, i) => i !== index))}
              >
                {t('Kaldır')}{' '}
              </Button>
            </div>
          ))}
          <Button
            variant="light"
            disabled={closures.length >= 50}
            onClick={() => setClosures((items) => [...items, { date: '', reason: '' }])}
          >
            {t('Kapanış günü ekle')}{' '}
          </Button>
        </div>
      </fieldset>
    </fieldset>
  );
}
