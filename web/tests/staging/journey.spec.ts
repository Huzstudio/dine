import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// Explicit isolated fixtures only. Never fall back to a developer or production origin.
const manifestPath = process.env.STAGING_MANIFEST;
if (!manifestPath) throw new Error('STAGING_MANIFEST must name an owned isolated staging manifest');
const fixture = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const origins = fixture.origins as Record<string, string>;
const auth = origins.auth;
const accountOrigin = origins.account;
const dine = origins.dine;
const publicApi = origins.public_api;
const mailbox = fixture.mailbox as string;
for (const origin of [auth, accountOrigin, dine, publicApi]) {
  const value = new URL(origin);
  if (value.protocol !== 'http:' || value.hostname !== '127.0.0.1')
    throw new Error('Staging journeys require explicit isolated loopback origins');
}
if (!path.isAbsolute(mailbox) || !fs.statSync(mailbox).isDirectory())
  throw new Error('Staging requires its own private Local mailbox');

async function syntheticAccount(request: APIRequestContext) {
  const identity = crypto.randomBytes(10).toString('hex');
  const email = `staging-dine-${identity}@example.invalid`;
  const password = `Synthetic-Staging9!${crypto.randomBytes(20).toString('hex')}`;
  const created = await request.post(publicApi + '/auth/v1/registrations', {
    data: { email, password, firstName: 'Staging', lastName: 'Dine' },
  });
  expect(created.status()).toBe(202);
  let confirmation: { UserId: string; Token: string } | undefined;
  await expect
    .poll(() => {
      for (const name of fs.readdirSync(mailbox).filter((entry) => entry.endsWith('.json'))) {
        const candidate = JSON.parse(fs.readFileSync(path.join(mailbox, name), 'utf8'));
        if (candidate.Email === email && candidate.Purpose === 'confirmation') {
          confirmation = candidate;
          return true;
        }
      }
      return false;
    })
    .toBe(true);
  const confirmed = await request.post(publicApi + '/auth/v1/email-confirmations', {
    data: { userId: confirmation!.UserId, token: confirmation!.Token, password },
  });
  expect(confirmed.status()).toBe(204);
  return { email, password, identity };
}

async function signIn(page: Page, account: Awaited<ReturnType<typeof syntheticAccount>>) {
  await page.goto(dine + '/auth/login');
  await expect
    .poll(() => new URL(page.url()).origin + new URL(page.url()).pathname)
    .toBe(auth + '/signin');
  await page.getByLabel('E-posta', { exact: true }).fill(account.email);
  await page.getByLabel('Şifre', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Giriş yap', exact: true }).click();
  await expect
    .poll(() => new URL(page.url()).origin + new URL(page.url()).pathname)
    .toBe(dine + '/');
  await page.goto(dine + '/dashboard');
  await expect.poll(() => new URL(page.url()).pathname).toBe('/onboarding/1');
  await expect(page.locator('input[name="company_name"]')).toBeVisible();
}

async function onboard(page: Page, identity: string) {
  await page.locator('input[name="company_name"]').fill(`Staging restaurant ${identity}`);
  await page.getByRole('button', { name: 'Devam et', exact: true }).click();
  await expect(page).toHaveURL(/\/onboarding\/2$/);
  await page.getByRole('button', { name: 'Devam et', exact: true }).click();
  await expect(page).toHaveURL(/\/onboarding\/3$/);
  // Images are optional; no storage adapter or provider success is fabricated.
  await page.getByRole('button', { name: 'Devam et', exact: true }).click();
  await expect(page).toHaveURL(/\/onboarding\/4$/);
  await page.locator('input[name="subdomain_base"]').fill('staging-' + identity);
  await page.getByRole('button', { name: 'Devam et', exact: true }).click();
  await expect(page).toHaveURL(/\/onboarding\/5$/);
  await page.getByRole('button', { name: 'Kurulumu bitir', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test('real Dine journey: central login, onboarding, draft CRUD, publication, QR, isolation and revocation', async ({
  browser,
  request,
}) => {
  const account = await syntheticAccount(request);
  const context = await browser.newContext({ locale: 'tr-TR' });
  const page = await context.newPage();
  await signIn(page, account);
  await onboard(page, account.identity);

  // Account obtains its own host-only session through the independent OIDC client.
  await page.goto(accountOrigin + '/auth/login');
  await expect
    .poll(() => new URL(page.url()).origin + new URL(page.url()).pathname)
    .toBe(accountOrigin + '/');
  await expect(page.getByRole('heading', { name: 'Hesap ayarları', exact: true })).toBeVisible();
  await page.goto(accountOrigin + '/profile');
  await expect(
    page.getByRole('heading', { name: 'Hesap ve profil ayarları', exact: true }),
  ).toBeVisible();

  await page.goto(dine + '/dashboard/menu?create=1');
  await page.getByLabel('Menü adı *', { exact: true }).fill('Staging menu');
  await page.getByRole('button', { name: 'Menü oluştur', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\/menu\/[a-f0-9-]{36}$/);
  const menuUrl = page.url();
  await page.getByRole('button', { name: 'Kategori ekle', exact: true }).click();
  await page.getByLabel('Kategori adı *', { exact: true }).fill('Staging category');
  await page.getByRole('button', { name: 'Kategoriyi kaydet', exact: true }).click();
  await expect(page).toHaveURL(/\/categories\/[a-f0-9-]{36}$/);
  await page.getByRole('link', { name: 'Ürün ekle', exact: true }).click();
  await page.getByLabel('Ürün adı *', { exact: true }).fill('Staging lentil soup');
  await page.locator('#product-price').fill('125,50');
  await page.getByRole('button', { name: 'Ürünü kaydet', exact: true }).click();
  await expect(page).toHaveURL(/\/categories\/[a-f0-9-]{36}$/);
  await expect(page.getByText('Staging lentil soup', { exact: true })).toBeVisible();
  await page.goto(dine + '/dashboard/menu');
  await page.getByRole('button', { name: /Yayına Geç|Yayını Yönet/ }).click();
  const publicationDialog = page.getByRole('dialog', { name: 'Menünü yayınla' });
  await expect(publicationDialog.getByRole('combobox', { name: 'Yayınlanacak menü' })).toBeEnabled({
    timeout: 30_000,
  });
  const publishButton = publicationDialog.getByRole('button', { name: 'Yayınla', exact: true });
  await expect(publishButton).toBeEnabled({ timeout: 30_000 });
  await publishButton.click();
  await expect(publicationDialog.getByText('Yayında', { exact: true })).toBeVisible({
    timeout: 30_000,
  });

  const publicHost = `staging-${account.identity}-dine.localhost`;
  const publicUrl = `http://${publicHost}:${new URL(dine).port}`;
  const customer = await browser.newContext({ locale: 'tr-TR' });
  const customerPage = await customer.newPage();
  await customerPage.goto(publicUrl);
  await expect(customerPage.getByText('Staging lentil soup', { exact: true })).toBeVisible();
  await expect(customerPage.getByText('125,50', { exact: false })).toBeVisible();
  await page.goto(dine + '/dashboard/apps/qr/edit/default');
  const stable = await page
    .locator('input[readonly]')
    .evaluateAll((inputs) =>
      inputs.map((input) => (input as HTMLInputElement).value).find((value) => /\/q\//.test(value)),
    );
  expect(stable).toBeTruthy();
  await customerPage.goto(stable!);
  await expect.poll(() => new URL(customerPage.url()).hostname).toBe(publicHost);
  await expect(customerPage.getByText('Staging lentil soup', { exact: true })).toBeVisible();

  const second = await syntheticAccount(request);
  const other = await browser.newContext({ locale: 'tr-TR' });
  const otherPage = await other.newPage();
  await signIn(otherPage, second);
  await onboard(otherPage, second.identity);
  await otherPage.goto(menuUrl);
  await expect(otherPage.getByRole('heading', { name: 'Staging menu', exact: true })).toHaveCount(
    0,
  );
  await expect(otherPage.getByText('Staging category', { exact: true })).toHaveCount(0);
  await expect(otherPage.getByText('Staging lentil soup', { exact: true })).toHaveCount(0);

  const csrf = await context.request.get(auth + '/api/auth/v1/csrf');
  const proof = await csrf.json();
  const logout = await context.request.delete(auth + '/api/auth/v1/sessions/current', {
    headers: { Origin: auth, 'X-CSRF-Token': proof.token },
    data: {},
  });
  expect(logout.status()).toBe(204);
  await page.goto(menuUrl);
  await expect.poll(() => new URL(page.url()).origin).toBe(auth);
  await expect(page.getByRole('button', { name: 'Giriş yap', exact: true })).toBeVisible();
  await other.close();
  await customer.close();
  await context.close();
});

test('shared application language moves to Account and overrides IP selection across all three apps', async ({
  browser,
  request,
}) => {
  const identity = await syntheticAccount(request);
  const context = await browser.newContext({ locale: 'tr-TR' });
  const page = await context.newPage();
  await signIn(page, identity);
  await onboard(page, identity.identity);
  await page.goto(accountOrigin + '/auth/login');
  await expect(page).toHaveURL(accountOrigin + '/');
  await page.goto(dine + '/dashboard/settings');
  await expect(
    page.getByRole('heading', { name: 'Hesap ve işletme ayarları', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /Uygulama dili/ })).toHaveCount(0);
  await page.goto(dine + '/dashboard/settings/language');
  await expect(page).toHaveURL(accountOrigin + '/language');
  await page.getByLabel('English', { exact: true }).check();
  await page.getByRole('button', { name: 'Dili kaydet', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Application language', exact: true }),
  ).toBeVisible();
  await page.goto(dine + '/dashboard/settings');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(
    page.getByRole('heading', { name: 'Account and business settings', exact: true }),
  ).toBeVisible();
  await page.goto(auth + '/forgot-password');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto(accountOrigin + '/language');
  await page.getByLabel('Türkçe', { exact: true }).check();
  await page.getByRole('button', { name: 'Save language', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');

  await context.setExtraHTTPHeaders({ 'CF-IPCountry': 'US' });
  await page.goto(accountOrigin + '/language');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await page.getByLabel('Otomatik (IP ülkesi, ardından tarayıcı dili)', { exact: true }).check();
  await page.getByRole('button', { name: 'Dili kaydet', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goto(dine + '/dashboard/settings');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await context.setExtraHTTPHeaders({ 'CF-IPCountry': 'XX' });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await context.close();
});
