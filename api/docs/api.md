# Dine HTTP contract

Wire JSON uses camelCase. The independent frontend SDK maps the original snake_case view model
and schema-1 customer snapshots at its server boundary; no Supabase/PostgREST/RPC compatibility
server or arbitrary query endpoint exists. All routes are explicit product operations.

Protected routes require a Public Identity token with `huzstudio.dine` scope and the
`huzstudio.dine.api` audience, validated through the standard introspection protocol on every
request. No positive token cache is added. Each organization route also asks PlatformApi for
current membership/product access using an independent server-only service key. Members may read;
Owner/Administrator may write. Billing information additionally requires management access even
on reads. Browser cookies, admin tokens and account-scoped tokens are not Dine authority.

| Base/path | Operations |
| --- | --- |
| `/dine/v1/session`, `/organizations` | Verified product session projection; organization list and explicit idempotent creation with `name`, `requestId` |
| `/dine/v1/organizations/{organizationId}/workspace` | GET; explicit POST initialization; PUT with captured `expectedRevision` and allowed business/onboarding/QR/locale fields |
| `.../summary`, `.../usage` | Current counts, readiness and scoped plan usage |
| `.../menus` | GET page/filter; POST new menu |
| `.../menus/{menuId}` | GET, PUT with `expectedUpdatedAt`, DELETE with captured stamp |
| `.../menus/{menuId}/categories[/{categoryId}]` | List/create/read/update/delete; category updates preserve existing product tree/order |
| `.../menus/{menuId}/products[/{productId}]` | List/create/read/update/delete; product write includes categoryId and optionGroups |
| `.../products/{productId}/options` | Scoped options read |
| `.../menus/{menuId}/draft` | `isActive`, full-tree `sourceToken`, schema-1 snapshot, current publication metadata |
| `.../menus/{menuId}/publication` | POST publish/unpublish/default/activate, `expectedSourceToken`, `expectedRevision` |
| `.../menus/{menuId}/experience` | GET, PUT validated experience and captured menu stamp |
| `.../menus/{menuId}/duplicate`, `.../products/{productId}/duplicate` | Explicit copy with new IDs; source copy suffix and inactive-menu behavior preserved |
| `.../menus/{menuId}/reorder`, `/shift`, `/bulk-products` | Partial-page order slots, up/down/first/last movement, bounded bulk price/visibility writes |
| `.../publications?menuIds=...` | Bounded publication metadata projection |
| `.../menus/{menuId}/archive`, `.../archives/import` | Format-1 export/import with new identity mapping and image ownership validation |
| `.../backups[/{backupId}]`, `.../backups/{backupId}/restore` | List/create/read, restore as separate draft; delete captures whole menu before change |
| `.../archives/preview`, `.../archives/validate-images` | Bounded per-organization preview reservation and owned image validation |
| `.../operation-events` | Current bounded operation metadata; no request bodies, credentials or arbitrary user text |
| `.../domains/*`, `.../assets/*` | See domain/media contracts |
| `.../billing/*` | See billing contract |
| `/dine/v1/public/sites/{hostname}` | Published business/site context only |
| `/dine/v1/public/restaurants/{restaurantId}/menus` | Only currently published, scheduled, entitled snapshots |
| `/dine/v1/public/qr/{identity}` | Current public destination for a stable restaurant QR identity |
| `/dine/v1/public/media` | Only media actually referenced by a current public snapshot/business |
| `/dine/v1/public/contact` | Validated idempotent contact receipt, shared Turnstile `contact` action proof in `X-Turnstile-Token` |

Menu/category/product creation returns 201 with a relative external resource Location. Existing
resource writes return their projection or 204 for bodyless commands. Common and product errors
use safe Problem Details, actual HTTP status and X-Trace-Id. Stale captured resource/source stamps
are 409; identity failures 401; hidden/unavailable organization resources 404. Input errors never
reflect submitted values, SQL, provider messages or credentials. API errors never redirect to HTML.

Dine's existing page links use `page`, `pageSize`, `query`, `status`. The narrow ADR-0031 source
compatibility exception preserves `{items,count,page,pageSize}` for menu/category/product and
backup collections. Page is 1..100000, pageSize is 1..100, default 20; ordering includes unique ID
tie breakers. There is no false nextCursor on these offset lists. Platform organization lists retain
the separate opaque cursor contract. No cursor cryptography is improvised by this product.

## Transaction and concurrency rules

All writes to a restaurant serialize on that organization's workspace row before changing a menu.
Menu/category/product stamps and full-tree source tokens detect stale edits. Publication writes
immutable history plus a current pointer atomically, with database uniqueness for one visible menu.
Product save on an already published menu republishes the entire saved draft in the same transaction;
publication failure rolls the product save back. Menu/category/experience draft edits remain private.
Unpublish preserves history, and activate restores the existing saved publication without consuming
new draft changes. Copying a menu preserves source behavior of a fresh inactive Classic experience.

Free/paid limits are server enforced. Downgrade preserves stored data while public views use Free
fallbacks; clients cannot write subscription/identity fields through workspace updates. Backups,
imports, restore and cleanup have a 10-per-minute per-organization operation cap, in addition to host
limits. Public responses recheck current platform organization/product entitlement; revocation stops
subsequent public reads without sharing Platform/Identity databases.

Only bounded static route templates and operation names enter telemetry. Request bodies, query
strings, email, hostname payloads, credentials and raw provider errors are not logged by this API.
