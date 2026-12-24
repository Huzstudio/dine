'use client';
import styles from './social-links-fields.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { ButtonContent } from '@/components/ui/button';

import { useTranslations } from '@/components/i18n/provider';

import { useRef, useState } from 'react';
import Link from '@/components/navigation/link';
import { Button, Input, Select, Text, Icon } from '@/components/ui';
import { SOCIAL_PLATFORMS, type SocialLink } from '@/lib/auth/social-links';

type Row = { id: number; platform: SocialLink['platform']; url: string };
export function SocialLinksFields({
  initialLinks = [],
  limit = 1,
  showPlanLink = false,
}: {
  initialLinks?: SocialLink[];
  limit?: number;
  showPlanLink?: boolean;
}) {
  const t = useTranslations();
  const [rows, setRows] = useState<Row[]>(
    initialLinks.length
      ? initialLinks.map((link, id) => ({ ...link, id }))
      : [{ id: 0, platform: 'Instagram', url: '' }],
  );
  const nextId = useRef(rows.length);
  function addRow() {
    setRows((current) => [...current, { id: nextId.current++, platform: 'Instagram', url: '' }]);
  }
  return (
    <fieldset
      className={componentClasses(styles, 'onboarding-form-section onboarding-social-section')}
      aria-labelledby="social-heading"
    >
      <div className={componentClasses(styles, 'restaurant-section-heading')}>
        <span className={componentClasses(styles, 'restaurant-section-index')}>04</span>
        <Text variant="heading" as="h2" id="social-heading">
          {t('Sosyal medya ve bağlantılar')}
        </Text>
        <Text variant="description" className={componentClasses(styles, 'menu-help')}>
          {t('Menünüzden daha fazlası. Sosyal hesaplarınız ve web siteniz bir arada.')}
        </Text>
      </div>
      <div className={componentClasses(styles, 'restaurant-section-body')}>
        <div className={componentClasses(styles, 'restaurant-link-allowance')}>
          <span>
            {limit === 1 ? 'FREE' : 'PRO'}{' '}
            <span>
              · {rows.filter((row) => row.url.trim()).length} / {limit === 1 ? '1' : t('Sınırsız')}
            </span>
          </span>
          {showPlanLink && limit === 1 && (
            <Link href="/dine/dashboard/membership">
              {t('Planları karşılaştır')} <span aria-hidden="true">↗</span>
            </Link>
          )}
        </div>
        <input
          type="hidden"
          name="social_links"
          value={JSON.stringify(
            rows
              .filter((row) => row.url.trim())
              .map(({ platform, url }) => ({ platform, url: url.trim() })),
          )}
        />
        {rows.map((row) => (
          <div className={componentClasses(styles, 'onboarding-social-row')} key={row.id}>
            <Select
              aria-label={t('Sosyal medya platformu')}
              value={row.platform}
              options={SOCIAL_PLATFORMS.map((platform) => ({ value: platform, label: platform }))}
              onValueChange={(value) =>
                setRows((current) =>
                  current.map((item) =>
                    item.id === row.id
                      ? { ...item, platform: value as SocialLink['platform'] }
                      : item,
                  ),
                )
              }
            />
            <Input
              type="url"
              aria-label={t('{0} bağlantısı', { 0: row.platform })}
              value={row.url}
              maxLength={500}
              placeholder="https://..."
              onChange={(event) =>
                setRows((current) =>
                  current.map((item) =>
                    item.id === row.id ? { ...item, url: event.target.value } : item,
                  ),
                )
              }
            />
            <Button
              variant="light"
              className={componentClasses(styles, 'onboarding-icon-button restaurant-remove-link')}
              aria-label={t('{0} satırını kaldır', { 0: row.platform })}
              onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))}
            >
              <Icon name="trash" size={16} />
            </Button>
          </div>
        ))}
        <Button variant="light" onClick={addRow} disabled={rows.length >= limit}>
          <ButtonContent>
            <Icon name="add" size={16} />
            {t('Bağlantı ekle')}{' '}
          </ButtonContent>
        </Button>
      </div>
    </fieldset>
  );
}
