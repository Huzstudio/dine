import { publicAddressPolicy, platformMenuUrl } from '@/lib/domains/address-policy';
// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import Link from '@/components/navigation/link';
import { businessInformationSchema } from '@/lib/auth/business-information';
import { customDomainAccess, membership } from '@/lib/billing/plans';
import { getTranslations } from '@/lib/i18n/server';
import { Badge, Icon, Text } from '@/components/ui';
import { requireRestaurant } from '@/lib/restaurants/context';
import { registration, ensureSubdomain } from '@/lib/domains/registry';
import { domainProviderConfigured } from '@/lib/domains/provider';
import {
  DomainDialogProvider,
  DomainDialogTrigger,
} from '@/components/onboarding/domain-dialog-state';
import { DomainForm } from '@/components/onboarding/domain-form';
import { DisconnectDomain } from '@/components/settings/disconnect-domain';
export const dynamic = 'force-dynamic';
export default async function DomainPage() {
  const t = await getTranslations();
  const { user } = await requireRestaurant();
  const business = businessInformationSchema.safeParse(user.app_metadata.business_information);
  const current =
    (await registration(user.id)) ??
    (await ensureSubdomain(user.id, business.success ? business.data.company_name : 'Restoran'));
  const domainAllowed =
    current.custom_domain_allowed ??
    customDomainAccess(user.app_metadata, current.custom_domain ?? undefined);
  const paid = membership(user.app_metadata).paid;
  const addresses = publicAddressPolicy(process.env);
  const publicUrl = platformMenuUrl(current.subdomain, addresses.origin, addresses.overrides);
  const hostname = new URL(publicUrl).host;
  return (
    <DomainDialogProvider>
      <main className="menu-page dashboard-domain-page" data-paid={paid}>
        <header className="domain-page-heading">
          <Text as="h1" variant="heading">
            {t('Alan adı yönetimi')}
          </Text>
          <p>{t('Menünüzün adresi. Her zaman size ait, her zaman güncel.')}</p>
        </header>
        <section className="domain-addresses" aria-label={t('Menü adresleriniz')}>
          <article className="domain-address-row">
            <div className="domain-address-label">
              <Icon name="Interface_essential_World_Outlined" size={22} />
              <span>{t('Dine alt alan adı')}</span>
            </div>
            <a
              className="domain-hostname"
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {hostname}
              <span aria-hidden="true">↗</span>
            </a>
            <Badge variant={current.subdomain_active ? 'green' : 'default'}>
              {t(current.subdomain_active ? 'Etkin' : 'Bağlantı bekliyor')}
            </Badge>
          </article>
          <article className="domain-address-row domain-address-row--custom">
            <div className="domain-address-label">
              {paid && <Badge variant="blue">PRO</Badge>}
              <span>{t('Özel alan adı')}</span>
            </div>
            <div className="domain-custom-details">
              <strong>{current.custom_domain ?? t('Kendi alan adınızı kullanın')}</strong>
              <p>
                {t(
                  current.custom_domain
                    ? !domainAllowed
                      ? 'Özel alan adı için Pro üyelik gereklidir.'
                      : current.domain_status === 'active'
                        ? 'Doğrulandı'
                        : 'DNS doğrulaması bekliyor'
                    : 'Markanızın adresiyle, doğrudan menünüze.',
                )}
              </p>
            </div>
            {current.custom_domain ? (
              <DisconnectDomain domain={current.custom_domain} />
            ) : domainAllowed ? (
              <DomainDialogTrigger />
            ) : (
              <Link className="domain-upgrade-link" href="/dine/dashboard/membership">
                {t('Pro’yu incele')} <span aria-hidden="true">↗</span>
              </Link>
            )}
          </article>
        </section>
        <div className="domain-qr-note">
          <Icon name="Layout_grid-4_Outlined" size={20} />
          <p>
            {t(
              'Alan adınız değişse de basılı QR kodunuz aynı kalır. Yeni adresinize otomatik yönlenir.',
            )}
          </p>
        </div>
        <section className="domain-editor" id="domain-settings">
          <div className="domain-editor-intro">
            <span>01 / {t('ADRES AYARLARI')}</span>
            <h2>{t('Restoranınıza ait bir adres.')}</h2>
            <p>
              {t(
                'Kolay hatırlanan bir alt alan adı seçin. Bu adres menünüze ulaşmanın en kısa yolu.',
              )}
            </p>
          </div>
          <DomainForm
            platformDomain={addresses.domain}
            platformDomainOverrides={addresses.overrides}
            paid={domainAllowed}
            onboarding={false}
            showDomainTrigger={Boolean(current.custom_domain)}
            initialSubdomain={current.subdomain}
            initialDomain={current.custom_domain ?? ''}
            configured={await domainProviderConfigured()}
          />
        </section>
      </main>
    </DomainDialogProvider>
  );
}
