# Commercial catalog administration

Workspace ADR-0050 extends ADR-0043 with price/product copy and discount management.
Only configured monthly/annual products are admitted. The trusted AdminApi enforces
billing.read + billing.catalog.manage, live sessions, CSRF and audited write admission.
Dine authenticates body-bound management signatures; no public routes or arbitrary proxy.

Internal `/internal/admin/v1/dine/billing` endpoints:

- GET `/catalog/products`, `/discounts?page=1`, `/catalog/commands?page=1`.
- POST `/catalog/preview`: strict CatalogDraft (camelCase); product-update,
  discount-create, discount-update, discount-delete. Product identity/interval/benefits
  and merchant credentials cannot be changed. Product currency is preserved.
- POST `/catalog/commands`: commandId, action, token, reason; preview expires after 10 minutes.
- POST `/catalog/commands/{id}/reconcile`: reason; GET-only provider checks after two minutes.

400 invalid input, 401 missing/tampered signature, 404 foreign/missing target,
409 expired quote or pending catalog intent, 412 changed provider source, 503 unavailable.
An accepted command returns its durable state: completed, rejected, pending or unknown.
A duplicate matching command ID returns the stored result; mismatched actor/body conflicts.
Only one catalog command can be pending/unknown globally. Reservation commits before
external writes. Lost responses, 5xx or mismatched successful responses remain unknown;
definitive provider validation/auth rejection is recorded as rejected. Reconciliation
checks exact command metadata, product IDs and requested fields, without resending writes.
Creation lookup is bounded at ten 25-item pages; exhausted budget never clears uncertainty.
Each reconciliation appends an actor/reason audit record with checked status.

Run explicit `--migrate` with the owner credential for CommercialCatalogCommands.
No automatic startup migration. Runtime needs ordinary DML on CatalogCommands.
products:read/write and discounts:read/write are required on the existing Polar token.
No token is displayed or changed by this feature. No live financial mutation is used as a test.
Checkout explicitly enables discount code entry for created/reused hosted sessions.

Provider contracts: Polar 2026-10 products update and discounts create/update/list/delete.
The list API has no product filter: provider pages are fetched with sorting=-created_at,
then only exclusively Dine-scoped discounts are returned. Empty intermediate pages are possible.
Price replacement affects new sales; existing subscriptions keep their original prices.
Deleting/expiring a coupon does not promise removal of already attached subscription discounts.
