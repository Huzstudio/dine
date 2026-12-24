# Dine memberships — Polar

Supabase remains the sole application backend. Billing uses `@polar-sh/sdk@1.0.2`
with the explicitly pinned `2026-10` API. All credentials and product IDs are server-only.

## Setup (before enabling production)

1. Complete the Polar organization identity/business/payout review in the dashboard.
2. Create separate **Dine Pro Monthly** and **Dine Pro Annual** recurring products:
   month/year, interval count 1, one active fixed price each, no trials. Set the
   intended currency and tax behavior. Sandbox and production have separate IDs.
3. Generate an organization access token with products read, checkouts read/write,
   subscriptions read/write and customer sessions write permissions.
4. Set `POLAR_ENVIRONMENT=sandbox`, `POLAR_ACCESS_TOKEN`,
   `POLAR_MONTHLY_PRODUCT_ID`, `POLAR_ANNUAL_PRODUCT_ID`, `POLAR_WEBHOOK_SECRET`,
   and the trusted application `NEXT_PUBLIC_SITE_URL`. Never use NEXT_PUBLIC for secrets.
5. Register `https://<application-host>/api/polar/webhook`, without redirects.
   Subscribe to all subscription events (created, updated, active, cycled, canceled,
   uncanceled, revoked, past_due, paused, resumed). The SDK verifies the raw body,
   timestamp and Standard Webhooks signature. Processing failures return 503 for retry.
6. Apply `20261019142900_polar_billing.sql` before accepting Polar webhooks. It
   preserves unrelated app metadata and rejects duplicate/stale snapshots atomically.
7. Test checkout, decline, duplicate clicks/tabs, webhook retry/order, renewal,
   annual scheduling, cancellation, account freeze and deletion in sandbox. Use
   a public HTTPS tunnel for local webhook testing.
8. Configure the production catalog/token/webhook separately. Set
   `POLAR_LIVE_CHECKOUT_ENABLED=true` only after acceptance and deploy.

## Runtime contract

Checkout requires the authenticated restaurant owner, the account-operation lease,
and an active account. A server-created session binds `external_customer_id` to
Supabase user ID. The persisted `checkout_transaction_id` column now contains the
Polar checkout UUID (kept to avoid a destructive rename). Open sessions are reused
across tabs; confirmed payments block a second checkout. Only a verified matching
successful checkout can establish a new subscription binding.

The return URL does not grant paid access. Subscription webhooks fetch canonical
Polar state; only active subscriptions with a finite period end grant Pro. Cancel
at period end retains access until that end; revoked/unpaid/past-due/trialing states
do not grant access. Partial/full refunds do not inherently cancel a subscription
in Polar: revoke separately if access must end.

**Annual upgrade behavior:** existing paid days are preserved. The annual product
is scheduled with `proration_behavior=next_period`; nothing is charged immediately.
The signed expiring confirmation binds user, subscription version, catalog amount,
currency and effective date. Taxes/discounts are determined on the renewal invoice.
Pending annual changes appear in membership settings. The old Paddle immediate
charge plus custom extra-year extension worker is retired.

Freeze/deletion stops all recognized subscriptions for the verified external
customer, including a subscription whose webhook has not yet arrived. An open or
confirmed checkout blocks account closure until it expires or completes, preventing
an active payment link from billing after account deletion.

## Legacy Paddle cutover

Paddle dependencies, browser initialization and webhook route are removed. Historic
migrations remain unchanged. Existing Paddle contracts/payment methods are **not**
automatically transferred or canceled by this code. Legacy `paddle_subscription_id`
and `txn_` references block new purchases/account deletion pending an explicit
migration, so old subscriptions cannot silently keep charging after account removal.
Inventory any real customers, cancel/migrate their contracts and obtain a new Polar
checkout where needed before cutover. Keep the old deployment/webhook available
until the migration is complete. Do not erase metadata to bypass these safeguards.

The SQL migration and external Polar configuration are prepared locally, not applied
by editing `.env.example`. Existing `.env.local` and production secrets are untouched.

Sources: https://polar.sh/docs/integrate/webhooks/delivery,
https://polar.sh/docs/api-reference/2026-10/subscriptions/update-subscription,
https://polar.sh/legal/checkout-buyer-terms.

## Local verification — 19 October 2026

- TypeScript, ESLint and production build pass.
- 37 billing unit tests pass, including raw-body HMAC validation, replay rejection,
  checkout ownership/reuse, annual consent/version checks and account closure.
- 11 isolated browser checks pass at 1440/768/390/320px; the real anonymous public
  routes also pass at 390px. These checks do not create accounts or take payments.
- The migration and `supabase/tests/polar_billing.sql` pass in an isolated PGlite
  PostgreSQL instance with a minimal Auth table. This does not validate the full
  deployed Supabase project; no remote migration or data write was performed.
- Full unit run: 244/249 pass. The five existing failures concern UI ownership and
  the `.auth-visual-logo .app-logo` compatibility rule. The style guard also reports
  pre-existing native-control ownership items. Guard policies were not relaxed.
- Full formatting check still reports five unrelated existing files. Modified
  billing/setup files are formatted.
- Real Polar sandbox/live API acceptance remains pending credentials and catalog
  setup. No commit, push, deployment or production payment was performed.

## In-app billing center

Payment history, invoices, saved-card summary and billing identity now live at
`/dine/dashboard/settings/billing`. Membership settings link here directly.
“Update card” now opens Polar's secure embedded payment-method form inside Dine,
using a newly minted, ownership-verified customer session. The iframe uses the
configured sandbox/production host, current locale and `set_default=true`.
Source-window/origin checks, processing-close lock, timeout and fresh-session
retry share the existing checkout adapter. Success refreshes the canonical
masked-card summary; no browser navigation or subscription mutation is needed.
Invoice generation and PDF downloads use customer-scoped API tokens
on the server, then stream the verified document from a local authenticated route.
No additional organization token scopes are needed beyond customer sessions write
and the existing subscription permissions. See [billing center](billing-center-design.md)
for ownership, responsive states and acceptance evidence.

## Embedded subscription checkout — 19 October 2026

Free accounts now open Polar's embedded checkout in Dine's native modal from
the existing membership card after accepting renewal terms. The server sets
`embed_origin` from the trusted `NEXT_PUBLIC_SITE_URL` for both newly created
and reused checkout sessions. Return URLs are refreshed when an open session
is reused; the selected monthly/annual product and ownership checks are retained.
The browser never collects raw card data. Closing the provider window restores
focus to the purchase button and permits reopening the same checkout. Successful
checkout events suppress the provider redirect and navigate to the local Dine
membership route; the verified webhook remains the authority for Pro access.
The iframe is removed when the component unmounts, and repeat clicks are locked.
The small adapter implements Polar's documented iframe/message protocol, checking
both source window and exact origin. It ignores redirect/session-token payloads.
`Dialog.appearance=embedded` owns the full-viewport frame; the billing feature
owns only the loading/error panel and iframe layout. Existing Dialog variants
retain their geometry. If framing is blocked or loading times out after 20
seconds, users can retry or close the modal instead of getting a stuck spinner.
Closing is locked while the provider reports payment processing.

Polar's current setup requires allowed embed hosts in Settings → Preferences →
Embedding. For local Dine use `localhost:3000`; add the exact production host
separately (without `https://`). `127.0.0.1` and alternate ports are different
hosts. The current restricted organization token cannot inspect those settings
(organizations read returned insufficient_scope); do not broaden token scopes
or disable embedding protections to work around a blank frame. Wallet methods
in embedded checkout require separate domain validation by Polar.

Starter supports embedded checkout without a paid monthly Polar plan. Current
Starter base pricing is 5% + US$0.50 per transaction; international-card and
payout fees are separate. Paid Polar plans are optional fee/support tiers.

The isolated browser suite verifies consent, missing catalog, provider errors,
period selection, iframe origin, close/reopen/focus, and local-only success at
1440/390/320px. Billing unit tests check trusted origins on creation/reuse as
well as the existing ownership/duplicate-payment safeguards.

Sources: https://polar.sh/docs/features/checkout/embed,
https://polar.sh/resources/pricing.

Acceptance: 47 billing unit tests, 10 checkout browser tests and 21 existing
billing/membership/shared-control browser tests pass; TypeScript, ESLint and
production build pass. The whole-project suite retains the same 5 pre-existing
UI guard failures and 5 unrelated formatting warnings. No guard exceptions or
computed baselines were changed for embedded checkout.

A synthetic, unpaid checkout was created only in Polar sandbox for real iframe
acceptance (no application account or subscription changed). Initially Polar
blocked framing with `frame-ancestors 'none'`. After the user configured allowed
hosts, the real sandbox form loaded successfully inside the local page. Monthly
and annual products displayed correctly; selecting Türkiye loaded the secure
Stripe card-number field. Screenshots were inspected at 1440/390/320px and the
parent page stayed on the application origin. No card details or payment were
submitted. Simulated success is not recorded as a real payment. Screenshots are
ignored under `.cache/billing/embedded-real-*.png`. No production payment,
deployment, commit or push was performed.
