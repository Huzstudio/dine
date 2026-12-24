'use client';
import { ButtonLink } from '@/components/ui/button';

import { useId, useState } from 'react';
import { Button, Dialog, Icon, Input, Text } from '@/components/ui';
import { useTranslations } from '@/components/i18n/provider';
import type { PlanUsage } from '@/lib/billing/usage';
import styles from './plan-upgrade-dialog.module.css';

export function PlanUpgradeDialog({
  open,
  onOpenChange,
  usage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  usage: PlanUsage;
}) {
  const t = useTranslations();
  const title = useId();
  const description = useId();
  const group = useId();
  const [plan, setPlan] = useState<'monthly' | 'annual'>('monthly');
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      labelledBy={title}
      describedBy={description}
      className={styles.dialog}
    >
      <Button
        variant="light"
        iconOnly
        size="small"
        className={styles.close}
        aria-label={t('Pencereyi kapat')}
        onClick={() => onOpenChange(false)}
      >
        <Icon name="close" size={18} />
      </Button>
      <header className={styles.heading}>
        <Text as="h2" id={title}>
          {t(usage.paid ? 'Menü sınırına ulaştınız' : 'Yeni menülere yer açın.')}
        </Text>
        <p id={description}>
          {t(
            usage.paid
              ? 'Planınızdaki {0} menü hakkını kullandınız. Yeni bir menü için kullanmadığınız bir menüyü kaldırabilirsiniz.'
              : 'Ücretsiz planınızdaki {0} menü hakkını kullandınız. Daha fazla menü için size uygun Pro planını seçin.',
            { 0: usage.limit },
          )}
        </p>
      </header>
      {!usage.paid && (
        <>
          <fieldset className={styles.plans}>
            <legend className="menus-visually-hidden">{t('Üyelik dönemi')}</legend>
            {(['monthly', 'annual'] as const).map((value) => (
              <label key={value} className={styles.plan} data-selected={plan === value}>
                <Input
                  type="radio"
                  name={group}
                  value={value}
                  checked={plan === value}
                  onChange={() => setPlan(value)}
                  className={styles.radio}
                />
                <span className={styles.planCopy}>
                  <strong>{t(value === 'monthly' ? 'Aylık üyelik' : 'Yıllık üyelik')}</strong>
                  <span>
                    {t(value === 'monthly' ? 'Aylık ödeme dönemi' : 'Yıllık ödeme dönemi')}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <ul className={styles.features}>
            {['Sınırsız menü', 'Özel alan adı', 'Çok dilli menü'].map((feature) => (
              <li key={feature}>
                <Icon name="check" size={15} />
                {t(feature)}
              </li>
            ))}
          </ul>
        </>
      )}
      <footer className={styles.footer}>
        <ButtonLink
          navigation="client"
          variant="primary"
          className={`${styles.action}`}
          href={
            usage.paid ? '/dine/dashboard/membership' : `/dine/dashboard/membership?plan=${plan}`
          }
        >
          {t(
            usage.paid
              ? 'Üyeliği yönet'
              : plan === 'monthly'
                ? 'Aylık planı incele'
                : 'Yıllık planı incele',
          )}
          <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={17} />
        </ButtonLink>
      </footer>
    </Dialog>
  );
}
