# Billing contract and security review

24 October 2026. This review covers the new Dine .NET billing module, with isolated
synthetic data. It does not modify the legacy production application, call Polar,
send email or write R2 objects. No production credential is used by these tests.

## Verified behavior

The independent billing tests under `tests/Huzstudio.Dine.Tests/src/Billing/` passed:
**43 pure test cases and 9 real PostgreSQL service tests, with zero skipped tests**.
Release compilation completed without warnings; the new test files were formatted.

```sh
dotnet test tests/Huzstudio.Dine.Tests -c Release --no-build --no-restore --filter 'FullyQualifiedName~PolarWebhookTests|FullyQualifiedName~PolarClientTests|FullyQualifiedName~BillingProjectionTests|FullyQualifiedName~PolarInvoiceTransportTests'
python3 scripts/verify-postgres.py --filter FullyQualifiedName~BillingServicePostgresTests
```

- Known fixed HMAC vectors cover raw and `whsec_` decoded secrets, signed body and event
  identity, signature versions and the bounded past/future replay window.
- Provider requests use fixed sandbox/production origins and the explicit `2026-10`
  version. Customer portal calls replace the merchant bearer with the scoped customer
  session credential. Malformed, oversized, redirected and non-JSON responses fail closed.
- Recurring prices bind interval, fixed amount and currency. Canonical canceled state
  removes paid access even if the period end is still in the future. Refund totals
  include refunded tax. Nullable provider modification/billing fields use safe fallbacks
  without relaxing the strict writable menu/form JSON helpers.
- Subscription/customer external identity, customer ID and invoice resource ID are
  independently checked. Foreign subscription/customer/order responses cannot create an
  invoice. Invoice downloads require an explicit allowed host; credentials are not
  forwarded to that host and returned content is checked for PDF bytes.
- Invoice transport tests cover private, metadata, loopback, multicast, documentation,
  carrier and IPv4-mapped private addresses, public address cases and redirect/cookie
  prohibition. The production connection callback validates resolved addresses and
  connects directly to a checked address without a second DNS resolution.
- Annual confirmations bind organization, expiry, current amount/currency, subscription
  source stamp and next billing date. A committed quote receipt prevents a second PATCH
  even when the provider response remains stale or the first response is lost.
  Concurrent business edits survive the separate provider operation.
- Unknown annual outcomes block replay and conflicting cancellation until newer canonical
  subscription state resolves the reservation. Consumed quote hashes remain consumed.
- Subscription synchronization requires the known checkout or matching reservation metadata,
  rejects stale canonical downgrades, is idempotent for unchanged state and preserves the
  recovered checkout identity. A canceled canonical subscription returns to free limits.
- A checkout reservation commits before its non-idempotent provider POST. An unknown outcome
  cannot create a second checkout on a retried request.

The review found nullable-provider JSON handling, annual quote replay, cached workspace
reloading and unknown-checkout recovery issues during development; the production module
was corrected by its owner and these regressions now have passing tests.

## Evidence boundary

The PostgreSQL tests use the actual EF database and transactions but a queued fake HTTP
provider that rejects every unexpected network request. They prove local ownership,
state, concurrency and transport contracts; they are not a real Polar sandbox payment,
production deployment, tax/invoice-provider certification or frontend visual acceptance.
The actual merchant environment, products, secrets, allowed invoice hosts and private
confirmation key directory remain explicit operator configuration.
