# Private product media

Configure the operator-owned R2 Endpoint, AccessKeyId, SecretAccessKey and Bucket. The endpoint must
be the exact HTTPS Cloudflare account S3 endpoint. The bucket remains private; this code does not
open public access, CORS or DNS. Missing provider configuration returns a real 503.

POST organization `/assets` accepts `{kind,base64,contentType}` with logo/cover/product kinds.
Raster PNG/JPEG/WebP is decoded, bounded by input byte/pixel limits, orientation-corrected, resized
and encoded as WebP. Logo SVG is parsed with DTD/entity resolution disabled, sanitized with the
legacy element/attribute allowlist, stripped of external resources and unsafe CSS, cycle/depth
checked, then rasterized with Svg.Skia before WebP storage. Active SVG is never served. Decoding
uses one concurrent lease per process; excess work receives 429.

Keys are immutable server-generated `dine/<organizationId>/<logo|cover>/<uuid>.webp` or
`dine/<restaurantId>/product/<uuid>.webp`. A durable unavailable upload intent is stored before the R2 write; only a completed
write makes the owned object metadata usable. No photo bytes are stored in PostgreSQL. The browser gets same-origin frontend preview routes, not a backend bearer
or a public bucket credential. `/assets/info` and `/assets/content` independently verify ownership.
Workspace/product writes reject foreign or claimed object keys. Public media rechecks the current
published/scheduled snapshot and platform product entitlement on every request.

Unused candidates consider workspace business, draft trees, immutable publication history,
backups and published business references. The original seven-day orphan grace period is preserved. SQL selection returns at most 50 candidates without
an artificial 1000-object ceiling. Cleanup rechecks references under the workspace lock and commits
durable claims before removing R2 bytes, so SQL failure after a remote delete cannot make an object
reusable. Provider failure leaves a claimed candidate eligible for a later explicit retry; any new
reference to claimed media is rejected. No background cleanup touches unconfirmed candidates.

The explicit `dotnet Huzstudio.Dine.Api.dll --verify-media` command uploads, reads, and deletes one
random object under `verification/`; it uses R2's required-only checksum policy and unsigned,
non-chunked request payloads for Cloudflare S3 compatibility. Run it only with the intended private bucket credentials.
It does not write restaurant data and never uses the legacy bucket. It is not part of CI.
Real R2 smoke, failover/large payload tests and deployed customer-media visual comparisons are
separate acceptance work. The automated suite uses synthetic images and HTTP/provider fixtures.
