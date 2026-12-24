'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { Checkbox } from '@/components/ui/checkbox';

import { useTranslations } from '@/components/i18n/provider';

import styles from './domain-form.module.css';
import { useDomainDialogState } from './domain-dialog-state';
import { unstable_rethrow } from 'next/navigation';
import { useActionState, useEffect, useState, useTransition } from 'react';
import { Button, Dialog, Input, Text } from '@/components/ui';
import {
  checkSubdomain,
  prepareCustomDomain,
  saveDomain,
  verifyCustomDomain,
} from '@/app/dine/onboarding/domain-actions';
import * as managementActions from '@/app/dine/dashboard/apps/domains/actions';
import { dineSubdomainSchema, type DomainSetup } from '@/lib/domains/validation';

const defaultActions = {
  checkSubdomain,
  prepareCustomDomain: (value: string, confirmed?: boolean) => {
    void confirmed;
    return prepareCustomDomain(value);
  },
  saveDomain,
  verifyCustomDomain,
};
export function DomainForm({
  initialSubdomain,
  platformDomain,
  platformDomainOverrides = {},
  initialDomain,
  configured,
  onboarding = true,
  paid = false,
  showDomainTrigger = true,
}: {
  initialSubdomain: string;
  platformDomain: string;
  platformDomainOverrides?: Record<string, string>;
  initialDomain: string;
  configured: boolean;
  onboarding?: boolean;
  paid?: boolean;
  showDomainTrigger?: boolean;
}) {
  const t = useTranslations();
  const actions = onboarding ? defaultActions : managementActions;
  const localDialogState = useState(false);
  const sharedDialogState = useDomainDialogState();
  const [domainDialogOpen, setDomainDialogOpen] = sharedDialogState ?? localDialogState;
  const [subdomain, setSubdomain] = useState(dineSubdomainSchema.parse(initialSubdomain));
  const currentPlatformDomain = platformDomainOverrides[subdomain] ?? platformDomain;
  const [availability, setAvailability] = useState<{
    value: string;
    available?: boolean;
    error?: string;
  }>({ value: dineSubdomainSchema.parse(initialSubdomain), available: true });
  const [domain, setDomain] = useState(initialDomain);
  const [setup, setSetup] = useState<DomainSetup>();
  const [error, setError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  async function copyDns(value: string, field: string) {
    setCopyMessage('');
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(t('{0} kopyalandı.', { 0: field }));
    } catch {
      setCopyMessage(t('Kopyalanamadı. Metni seçip elle kopyalayabilirsiniz.'));
    }
  }
  const [busy, startTransition] = useTransition();
  const [state, submit, pending] = useActionState<{ error?: string; success?: string }, FormData>(
    actions.saveDomain,
    {},
  );
  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      if (!dineSubdomainSchema.safeParse(subdomain).success) {
        setAvailability({ value: subdomain, available: false });
        return;
      }
      try {
        const result = await actions.checkSubdomain(subdomain);
        if (current) setAvailability({ value: subdomain, ...result });
      } catch {
        if (current)
          setAvailability({ value: subdomain, error: t('Uygunluk kontrolü yapılamadı.') });
      }
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [subdomain, actions, t]);
  function run(
    action: () => Promise<{ setup?: DomainSetup; error?: string }>,
    providerTab?: Window | null,
  ) {
    setError('');
    startTransition(async () => {
      try {
        const result = await action();
        if (result.setup) setSetup(result.setup);
        setError(result.error ?? '');
        if (providerTab) {
          if (!result.error && result.setup?.providerUrl)
            providerTab.location.replace(result.setup.providerUrl);
          else providerTab.close();
        }
      } catch (error) {
        providerTab?.close();
        unstable_rethrow(error);
        setError(t('İşlem tamamlanamadı. Tekrar deneyin.'));
      }
    });
  }
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('domain_connect') !== '1') return;
    let current = true;
    actions
      .verifyCustomDomain()
      .then((result) => {
        if (!current) return;
        setDomainDialogOpen(true);
        if (result.setup) setSetup(result.setup);
        setError(result.error ?? '');
      })
      .catch(() => {
        if (current) {
          setDomainDialogOpen(true);
          setError(t('Bağlantı kontrol edilemedi. Tekrar deneyin.'));
        }
      });
    return () => {
      current = false;
    };
  }, [actions, t, setDomainDialogOpen]);
  const checking = availability.value !== subdomain;
  const valid = !checking && availability.available === true;
  return (
    <div className="onboarding-business-form onboarding-domain-form">
      <form
        id="onboarding-domain-form"
        className="onboarding-form-section onboarding-subdomain-section"
        action={submit}
      >
        {!onboarding && (
          <>
            <input type="hidden" name="expected_subdomain" value={initialSubdomain} />
            {subdomain !== initialSubdomain && (
              <div className="domain-disconnect-confirmation">
                <Checkbox
                  appearance="checkbox"
                  id="subdomain-change-confirmed"

                  name="confirmed"
                  value="yes"
                  required
                />
                <label htmlFor="subdomain-change-confirmed">
                  {t(
                    'Eski doğrudan bağlantının değişmesini onaylıyorum. Kalıcı QR bağlantım korunur.',
                  )}{' '}
                </label>
              </div>
            )}
            {state.success && <FormFeedback message={state.success} event={state} />}
          </>
        )}
        <Text as="h2" variant="heading">
          {t('İşyerinizin adresi')}{' '}
        </Text>
        <div className="onboarding-domain-field">
          <Text as="label" htmlFor="subdomain" variant="default">
            {t('Subdomain')}{' '}
          </Text>
          <input type="hidden" name="subdomain" value={subdomain} />
          <div
            className={`onboarding-domain-input ${styles.compound}`}
            data-available={valid ? true : undefined}
          >
            <Input
              id="subdomain"
              appearance="embedded"
              className={styles.field}
              name="subdomain_base"
              value={subdomain.endsWith('-dine') ? subdomain.slice(0, -5) : subdomain}
              maxLength={58}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              required
              disabled={pending || busy}
              onChange={(event) => {
                setSubdomain(`${event.target.value.toLowerCase().replace(/-dine$/, '')}-dine`);
              }}
              aria-describedby="subdomain-status"
            />
            <span className={styles.suffix}>
              {t('-dine.')}
              {currentPlatformDomain}
            </span>
          </div>
          <Text
            id="subdomain-status"
            variant="description"
            aria-live="polite"
            hidden={!checking && !valid}
          >
            {checking
              ? t('Kontrol ediliyor…')
              : valid
                ? t('{0}.{1} seçilebilir.', { 0: subdomain, 1: currentPlatformDomain })
                : ''}
          </Text>
          {!checking && !valid && (
            <FormFeedback
              message={
                availability.error ||
                t('Bu adres kullanılıyor veya geçersiz. Başka bir adres girin.')
              }
              error
              event={availability}
            />
          )}
        </div>
        {state.error && <FormFeedback message={state.error} error event={state} />}
      </form>
      {showDomainTrigger && (
        <Button
          variant={onboarding ? 'light' : 'primary'}
          className={onboarding ? undefined : 'domain-connect-button'}
          fullWidth
          disabled={pending || busy || !paid}
          onClick={() => {
            setDomainDialogOpen(true);
            if (configured && initialDomain && domain === initialDomain && !setup)
              run(actions.verifyCustomDomain);
          }}
        >
          {t('Kendi domaininizi bağlayın')}{' '}
        </Button>
      )}
      {!paid && (
        <Text variant="description" className="menu-help">
          {t('Özel alan adı bağlama ücretli üyeliğe özeldir.')}
        </Text>
      )}
      <Dialog
        open={domainDialogOpen}
        onOpenChange={(open) => {
          setDomainDialogOpen(open);
        }}
        labelledBy="custom-domain-title"
        describedBy="custom-domain-description"
        className="notification-dialog onboarding-custom-domain-dialog"
      >
        <section className="onboarding-form-section" aria-label={t('Özel domain')}>
          <Text id="custom-domain-title" as="h1" variant="heading" className="notification-title">
            {t('Kendi domaininizi bağlayın')}{' '}
          </Text>
          <Text
            id="custom-domain-description"
            variant="description"
            className="notification-description"
          >
            {t(
              'İsteğe bağlı olarak kendi alan adınızı kullanabilirsiniz. DNS yayılımı tamamlanana kadar subdomaininiz kullanılabilir.',
            )}{' '}
          </Text>
          <div className="onboarding-domain-field">
            <Text as="label" htmlFor="custom-domain" variant="default">
              {t('Domain')}{' '}
            </Text>
            <Input
              id="custom-domain"
              value={domain}
              placeholder="isletmeniz.com"
              maxLength={253}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              disabled={busy || pending}
              onChange={(event) => {
                setDomain(event.target.value.toLowerCase());
                setSetup(undefined);
              }}
            />
          </div>
          {!configured && (
            <Text variant="description">
              {t(
                'Özel alan adı bağlantısı şu anda kullanılamıyor. Alt alan adınızla devam edebilirsiniz.',
              )}{' '}
            </Text>
          )}
          <Button
            variant="green"
            fullWidth
            disabled={!domain.trim() || !configured || pending}
            loading={busy}
            onClick={() => {
              const replacing = !onboarding && Boolean(initialDomain) && domain !== initialDomain;
              if (
                replacing &&
                !window.confirm(
                  t(
                    'Mevcut özel alan adı bağlantısı değişecek. Yeni DNS doğrulanana kadar QR alt alan adınızı kullanır. Devam edilsin mi?',
                  ),
                )
              )
                return;
              // Open during the click so Safari does not block the new tab
              // while the server checks DNS. Keep the current page loaded.
              const providerTab = window.open('about:blank', '_blank');
              if (providerTab) providerTab.opener = null;
              run(() => actions.prepareCustomDomain(domain, replacing), providerTab);
            }}
          >
            {t('Domaini bağla')}{' '}
          </Button>
          {setup && (
            <>
              <Text variant="description" aria-live="polite">
                {setup.active
                  ? t('Alan adı doğrulandı; SSL ve yayın bağlantısı hazır.')
                  : t('DNS doğrulaması bekleniyor.')}
              </Text>
              {setup.providerUrl && (
                <a href={setup.providerUrl} target="_blank" rel="noopener noreferrer">
                  {t('Cloudflare DNS ekranını yeni sekmede aç')}{' '}
                </a>
              )}
              <div className="onboarding-dns-table">
                <table>
                  <caption>
                    {setup.cloudflare
                      ? t(
                          'Cloudflare’de {0} alan adını seçip DNS > Records bölümünde bu kayıtları ekleyin. Proxyyi kapatın. Otomatik kayıt ekleme henüz etkin değil.',
                          { 0: setup.zone ?? setup.domain },
                        )
                      : t('DNS sağlayıcınızda bu kayıtları ekleyin.')}
                  </caption>
                  <thead>
                    <tr>
                      <th>{t('Tür')}</th>
                      <th>{t('Ad')}</th>
                      <th>{t('Değer')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {setup.records.map((record, index) => (
                      <tr key={index}>
                        <td>{record.type}</td>
                        <td>
                          <div className="onboarding-dns-copy-cell">
                            <span>{record.name}</span>
                            <Button
                              variant="light"
                              size="small"
                              aria-label={t('{0} kaydının adını kopyala', { 0: record.type })}
                              onClick={() => void copyDns(record.name, t('Ad'))}
                            >
                              {t('Kopyala')}{' '}
                            </Button>
                          </div>
                        </td>
                        <td>
                          <div className="onboarding-dns-copy-cell">
                            <span>{record.value}</span>
                            <Button
                              variant="light"
                              size="small"
                              aria-label={t('{0} kaydının değerini kopyala', { 0: record.type })}
                              onClick={() => void copyDns(record.value, t('Değer'))}
                            >
                              {t('Kopyala')}{' '}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <FormFeedback message={t(copyMessage)} />
              <Button
                variant="light"
                fullWidth
                loading={busy}
                onClick={() => run(actions.verifyCustomDomain)}
              >
                {t('Bağlantıyı kontrol et')}{' '}
              </Button>
            </>
          )}
          {error && <FormFeedback message={error} error />}
          <Button variant="light" fullWidth onClick={() => setDomainDialogOpen(false)}>
            {t('Kapat')}{' '}
          </Button>
        </section>
      </Dialog>
      <Button
        variant="blue"
        type="submit"
        form="onboarding-domain-form"
        fullWidth
        disabled={!valid || busy}
        loading={pending}
      >
        {onboarding ? t('Devam et') : t('Alt alan adını kaydet')}
      </Button>
    </div>
  );
}
