import { NavigationFixture } from './navigation-fixture';
import { isPublicSitePath } from '../../lib/site/routes';
import { CustomerI18nFixture } from './customer-i18n-fixture';
import { MobileFixture } from './mobile-fixture';
import { InteractionFixture } from './interaction-fixture';
import { BillingCenterFixture } from './billing-center-fixture';
import { CheckoutFixture } from './checkout-fixture';
import { TranslationsFixture } from './translations-fixture';
import { AssetsFixture } from './assets-fixture';
import { MembershipFixture } from './membership-fixture';
import { ToastProvider } from '../../components/ui/toast-provider';
import { SearchFixture } from './search-fixture';
import { ButtonFixture } from './button-fixture';
import { ToastFixture } from './toast-fixture';
import { LocaleProvider } from '../../components/i18n/provider';
import { SiteHeader } from '../../components/site/site-shell';
import { SiteAccountMenu } from '../../components/site/site-account-menu';
import { SiteFixture } from './site-fixture';
import { QrFixture } from './qr-fixture';
import { CatalogFixture } from './catalog-fixture';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Button } from '../../components/ui/button';
import { Select } from '../../components/ui/select';
import { Badge } from '../../components/ui/badge';
import { Checkbox } from '../../components/ui/checkbox';
import { NotificationDialog } from '../../components/ui/notification-dialog';
import { Toast } from '../../components/ui/toast';
import { Card } from '../../components/ui/panel';
function Fixture() {
  const [open, setOpen] = useState(false),
    [value, setValue] = useState(''),
    [toast, setToast] = useState(true);
  return (
    <main data-testid="fixture">
      <h1>Design System contract fixture</h1>
      <p>Isolated controls; no account, network or data mutations.</p>
      <div className="fixture-grid">
        <section>
          <h2>Text controls</h2>
          <label htmlFor="plain">Normal</label>
          <Input
            id="plain"
            data-check="input"
            name="plain"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <output aria-label="Typed value">{value}</output>
          <Input
            aria-label="Search"
            data-check="search"
            icon="add"
            controlSize="large"
            placeholder="Search"
          />
          <Input aria-label="Floating" data-check="floating" floatingLabel="Floating" />
          <Input aria-label="Error" data-check="error" status="success" aria-invalid="true" />
          <Input aria-label="Disabled" data-check="disabled" status="error" disabled />
          <div className="public-experience">
            <Input
              aria-label="Customer light"
              data-check="customer-light"
              surface="customer"
              controlSize="large"
            />
          </div>
          <div
            data-ui-surface="dark"
            className="fixture-dark public-experience public-experience--dark"
          >
            <Input
              aria-label="Customer dark"
              data-check="customer-dark"
              surface="customer"
              controlSize="large"
              icon="add"
            />
          </div>
          <div className="fixture-composite">
            <Input
              aria-label="Domain"
              appearance="embedded"
              data-check="embedded"
              endAdornment={<span>.example</span>}
            />
          </div>
          <Textarea
            aria-label="Bounded description"
            data-check="textarea"
            heightMode="bounded"
            defaultValue="Existing bounded 128–240px contract"
          />
        </section>
        <section>
          <h2>Actions and choices</h2>
          <Button data-check="button">Primary</Button>
          <Button variant="light" data-check="button-light">
            Light
          </Button>
          <Button loading data-check="button-loading">
            Loading
          </Button>
          <Button disabled data-check="button-disabled">
            Disabled
          </Button>
          <Select
            aria-label="Fixture select"
            data-check="select"
            options={[
              { value: 'a', label: 'Almond' },
              { value: 'b', label: 'Blocked', disabled: true },
              { value: 'c', label: 'Chestnut' },
            ]}
          />
          <Select
            aria-label="Compact select"
            controlSize="compact"
            data-check="select-compact"
            disabled
            options={[]}
          />
          <Checkbox aria-label="Checkbox" data-check="checkbox" />
          <Badge variant="green" data-check="badge">
            Published
          </Badge>
          <Card data-check="card">Independent panel content</Card>
          <Button onClick={() => setOpen(true)}>Open notification</Button>
          <NotificationDialog
            open={open}
            onOpenChange={setOpen}
            title="Contract notification"
            description="Existing 460 / 48 / 10 contract"
          />
          {toast && (
            <Toast title="Fixture status" variant="error" onDismiss={() => setToast(false)} />
          )}
        </section>
      </div>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(
  <LocaleProvider
    locale={
      /site=|interactions=flags|interactions=headers|interactions=lists|toast=|account=|live-search=|membership=|translations=|checkout=|billing=/.test(
        location.search,
      ) || isPublicSitePath(location.pathname)
        ? 'tr'
        : 'en'
    }
  >
    <ToastProvider>
      {location.search.includes('navigation=') ? (
        <NavigationFixture />
      ) : location.search.includes('mobile=') ? (
        <MobileFixture />
      ) : location.search.includes('interactions=') ? (
        <InteractionFixture />
      ) : location.search.includes('billing=') ? (
        <BillingCenterFixture />
      ) : location.search.includes('checkout=') ? (
        <CheckoutFixture />
      ) : location.search.includes('translations=') ? (
        <TranslationsFixture />
      ) : location.search.includes('assets=') ? (
        <AssetsFixture />
      ) : location.search.includes('membership=') ? (
        <MembershipFixture />
      ) : location.search.includes('live-search=') ? (
        <SearchFixture />
      ) : location.search.includes('customer-i18n=') ? (
        <CustomerI18nFixture />
      ) : location.search.includes('buttons=') ? (
        <ButtonFixture />
      ) : location.search.includes('toast=') ? (
        <ToastFixture />
      ) : location.search.includes('account=') ? (
        <LocaleProvider locale="tr">
          <SiteHeader signedIn accountContent={<SiteAccountMenu />} />
        </LocaleProvider>
      ) : location.search.includes('site=') ||
        /^\/dine\/(features|how-it-works|pricing|templates|contact|help|about|security|privacy|terms|refund|cookies|accessibility)$/.test(
          location.pathname,
        ) ? (
        <SiteFixture />
      ) : location.search.includes('qr=') ||
        location.pathname.startsWith('/dine/dashboard/apps/qr/edit/') ? (
        <QrFixture />
      ) : location.search.includes('catalog=') ? (
        <CatalogFixture />
      ) : (
        <Fixture />
      )}
    </ToastProvider>
  </LocaleProvider>,
);
