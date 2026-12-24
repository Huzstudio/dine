# Dine product billing

The .NET product backend owns billing. The web application forwards authenticated requests;
Polar organization credentials and webhook secrets never enter browser configuration. Billing
belongs to a platform **organization**, so Polar `external_customer_id` is that organization UUID.
No legacy customer/subscription/account rows are imported. Identity/account lifecycle remains central.

## Configuration

Set private server-only environment values (never commit real values):

- `Polar__Environment=sandbox` or `production`, with matching `Polar__AccessToken`.
- `Polar__MonthlyProductId` and `Polar__AnnualProductId`: different Polar product UUIDs.
  Both must be active recurring fixed-price products, one month/year respectively, count1,
  with exactly one active fixed price and no catalog trial.
- `Polar__WebhookSecret`: secret for the public `/dine/v1/billing/webhook` destination.
- `Polar__ProtectionKeyDirectory`: private absolute Unix directory (0700), writable only by
  the service. It persists Data Protection keys for ten-minute annual-upgrade confirmation tokens.
- In production, `Polar__ProtectionCertificatePath` (absolute private0600 PFX) and
  `Polar__ProtectionCertificatePassword` protect the keyring at rest. All instances share the
  same authorized keyring/certificate; no Identity private signing/encryption key is shared.
- Production checkout and annual upgrades require `Polar__LiveCheckoutEnabled=true` explicitly.
  Read, cancellation and webhook reconciliation do not enable live sales.
- `Polar__InvoiceAllowedHosts__0`, etc.: exact HTTPS hostnames returned by your Polar invoice
  configuration. No wildcard is used. Invoice URLs remain server-side; the browser gets the
  authenticated Dine download route. The separate download client never forwards a merchant or
  customer token, follows no redirects, pins the checked public DNS address, rejects private and
  reserved network addresses, and verifies the bounded10MiB PDF magic bytes.
- `Dine__PublicOrigin` supplies trusted checkout/card return URLs. A request Host/returnUrl is
  never used to construct an external billing redirect.

No configuration is copied from legacy `.env` files. With no Polar configuration, free workspaces
still return an empty billing overview. Paid operations/catalog prices return503 explicitly.
Partial environment/token configuration fails startup. A configured merchant token requires its
private key directory; missing directories/certificates are not silently replaced by ephemeral
production keys. This work does not create a Polar account, products, live webhook or real charge.

The provider origin is fixed by environment (`api.polar.sh` / `sandbox-api.polar.sh`) and the HTTP
contract uses `Polar-Version: 2026-10`, matching the legacy pinned SDK. Requests have bounded bodies,
8-second total/1-second connect budgets, no automatic retries, no cookies and no redirect following.
Provider diagnostics/body/credential values are not exposed through product errors or HTTP logs.

## API and authorization

All organization billing routes are under
`/dine/v1/organizations/{organizationId}/billing`, require a valid Dine audience/scope bearer,
and recheck current platform **Owner/Administrator** rights even for invoice/history GET requests.
Read-only product membership does not expose billing addresses, payment metadata or invoices.

| Method/path suffix | Behavior |
| --- | --- |
| GET `?page=1` or `/history?page=1` | Ten orders/page, customer billing details, default card summary and subscription state |
| POST `/checkout` `{period}` | Monthly/annual checkout or safe reuse of the existing open checkout |
| POST `/cancel-renewal` | End-of-period cancellation; paid access remains until expiry |
| POST `/renew` | Reenable renewal for an eligible subscription; respects the live-sales gate |
| POST `/annual-upgrade/preview` | Fresh catalog price, next renewal date and protected10-minute quote |
| POST `/annual-upgrade` `{token}` | Revalidate subscription/price/date and schedule annual plan with `next_period`; no paid days removed |
| POST `/payment-method` `{locale?}` | Verified customer's short-lived Polar card-edit embed URL |
| POST `/portal` | Verified customer's hosted portal URL |
| POST `/orders/{id}/invoice` `{generateIfMissing?}` | Generation/readiness, missing details or own Dine download URL |
| PUT `/orders/{id}/details` | Name/address details while retaining provider-owned tax country/state |
| GET `/orders/{id}/invoice` | Authenticated PDF download after repeated order/customer/product ownership checks |

`GET /dine/v1/public/billing/prices` projects catalog amounts/currencies without account data.
`POST /dine/v1/billing/webhook` authenticates the exact raw body with Polar's Standard Webhooks v1
HMAC signature, five-minute past/future tolerance and bounded single-value headers/body. It accepts
both raw and `whsec_`/base64 secret representations as supported by the legacy SDK. Unknown
non-subscription events receive202; subscription events refetch canonical provider state. A valid
signature alone never grants a requested plan or organization.

## Consistency and failure behavior

Checkout validates both catalog products and existing subscription ownership. Open sessions may be
updated/reused only for the same organization; confirmed payments wait for reconciliation. Before
creating a non-idempotent provider checkout, the workspace stores and commits a unique attempt.
Concurrent or lost-response retries cannot create another checkout. Provider metadata binds that
attempt and organization; a later canonical successful-subscription webhook can recover the
checkout ID and synchronize the plan. An unresolved unknown outcome returns `dine.checkout_pending`;
operators must reconcile the provider-side attempt before allowing a new creation. Do not clear an
unknown intent based only on a browser timeout or retry blindly. No payment is marked successful
because the browser returned from checkout.

Annual quotes are Data Protection purpose-bound to the organization and expire after ten minutes.
Confirmation compares current subscription ID, provider modification time, next billing date,
amount and currency. It commits a consumed quote hash/reservation **before** the provider PATCH.
The same token cannot send a second request, even if a provider replica still returns old state or
an earlier PATCH response was lost. Newer canonical state resolves an unknown attempt while
retaining the consumed quote hash. Pending attempts also block conflicting cancellation/upgrade.
Reloading the row in the final transaction preserves concurrent restaurant/business edits.

Webhook sync accepts a new subscription only when its canonical checkout matches the stored
checkout or reserved attempt metadata, organization, customer and successful checkout state.
Existing subscriptions must keep the same verified organization/customer. Older canonical
subscription events cannot replace newer state; duplicate canonical state does not repeat audit
writes. Active/canceled-at-period-end and inactive/revoked states remain distinct. Price values are
integer minor units; invoice total already includes tax, and refund display includes refunded tax.

Signed upgrade tokens are not account credentials. Customer-portal credentials stay server-only
except the deliberately returned verified short-lived payment-method iframe URL. The new product
has no legacy Paddle identifiers or account deletion/credential logic.

## Verification evidence

See [independent billing review](billing-review.md). Tests use real disposable PostgreSQL for
transactions/ownership and synthetic HTTP provider responses for external boundaries. They do
not claim a real Polar sandbox payment, live financial transaction, configured invoice host,
customer card interaction or production webhook delivery.

Provider references: [checkout sessions](https://polar.sh/docs/api-reference/checkouts/create-session),
[subscription updates](https://polar.sh/docs/api-reference/subscriptions/update),
[webhook delivery](https://polar.sh/docs/integrate/webhooks/delivery),
[customer portal](https://polar.sh/docs/documentation/features/customer-portal).
