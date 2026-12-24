# Dine operator support (ADR-0044)

The explicit /internal/admin/v1/dine/support/{organizationId} surface reuses
the customer domain services without impersonating customer identities.
The signed AdminApi request is the authorization boundary. Browser/public Dine
tokens never authorize the internal routes. Internal paths stay off the gateway.

DineSupportSecurity binds method, exact path/query, actor UUID, timestamp,
command UUID, base64 UTF-8 reason and SHA256(body) to purpose dine-support.v1.
The independent management key and 30-second past/5-second future window apply.
AdminApi grants, CSRF, command intent audit and route allowlist are mandatory.

DineSupportCommand reserves a unique command before any write. Replays with
the same actor/org/body/reason return a completed receipt, not a second write.
Different context or pending/unknown outcomes return 409. Intent and sanitized
outcome survive client cancellation; raw payloads/media are not persisted.
Exceptions after a remote effect can remain unknown and are not auto-retried.
The bounded operator history includes actor, operation, reason, time and status.

Shared services retain concurrency stamps, plan limits and media/domain
ownership checks. Support product changes do not auto-publish; public customer
endpoint behavior retains its previous default. Publish/unpublish uses current
source fingerprint and revision. Version/backup restore creates a new draft
and requires a later explicit publication. Publication snapshots are converted
to an ordered archive before import. Existing restaurant/workspace and
organization scopes are applied to every entity read/mutation.

Support-only endpoints add full draft editor data (including hidden records and
their stamps), latest 50 version metadata, latest 100 command/note entries,
paged owned media, and 30-day aggregate analytics. Daily grouping uses an indexed
restaurant/time range and Europe/Istanbul dates in parameterized PostgreSQL.
Detailed IP/visitor records remain in the separate menu visit API permission.

Support notes are bounded at 2000 characters with optimistic version checks
for resolve/reopen. Reason is 5–500 characters; no credentials belong in either.
Command/note tables do not cascade on customer workspace deletion: an explicit
retention policy must precede their purge.

## Deployment

Run the new AdminDineSupport migration explicitly with the owner connection
using --migrate. Runtime roles need standard DML grants on the two new tables.
Startup never migrates automatically. Existing management origin/key config
is reused. The web PublicOrigin supplies the stable /dine/q/{qrId} URL.
No provider credentials or raw customer settings are sent to the frontend.

DineSupportTests use real disposable PostgreSQL and signed HTTP for scope,
stale revisions, hidden draft records, no implicit publication, replay/tamper,
operator note status, history and aggregate reads.
Workspace scripts/verify-dine-admin.py --support tests the full real browser
journey under this repo's scripts/verify-postgres.py --post-check.
R2/provider DNS changes and real billing effects are excluded from those tests.
