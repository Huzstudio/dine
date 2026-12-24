# Domain reservation and real ingress verification

## Exact operator-managed platform overrides

`DomainIngress__PlatformDomainOverrides__mmos-dine=huzstudio.com` moves only
that reserved label out of the default preview namespace. Other labels retain
`DomainIngress__PlatformDomain`. The new exact host still requires real Manual
DNS/TLS/application verification; the old verified URL does not activate it.
The old preview hostname is redirected by ingress after a successful move.

An explicit host-only operator process can bind the reserved address:

```sh
dotnet Huzstudio.Dine.Api.dll --activate-platform-host ORGANIZATION_UUID mmos-dine
```

It uses the API's own runtime configuration, requires the expected existing label
and published business, verifies the configured host through the real ingress
adapter and updates only platform activation, verified URL and concurrency version.
It never republishes draft business data or replaces the custom domain or QR ID.
Repeated successful activation is idempotent; failed proof does not change the row.

The service does not depend on Vercel. Reservations belong to Dine and always start pending.
GET/render never creates a reservation. PUT accepts a normalized mandatory `-dine` subdomain,
optional customDomain, captured expectedSubdomain/expectedDomain and explicit change confirmation.
Changing an existing live subdomain must verify the replacement before replacing the old live host.
Custom domain replacement/disconnect uses confirmation and current state checks; the stable QR ID
is independent of the hostname.

## Local development publication

Set `DomainIngress__Mode=Local` and `DomainIngress__LocalPublicOrigin=http://localhost:3003`.
This mode is accepted only in Development/Testing; selecting it in Production stops startup.
Only normalized single-label `<restaurant>-dine.localhost` hosts can activate. The API sends a
read-only HTTP HEAD to the fixed loopback IPv4 address and configured frontend port, with the
requested local Host header. The real frontend must answer 200/404 with its public-site marker.
Redirects, unavailable frontend or missing marker cannot activate a domain. There is no external
DNS lookup, TLS assertion or real-domain activation in Local mode. Custom domains remain unsupported.

Registration responses add `platformHostname` and `publicUrl` (null before activation). Public
hostname lookup, publication and stable QR destinations all use the same configured address policy.
The activation stores its exact verified platform URL (scheme, hostname and port). Every public read,
QR destination, onboarding completion and publication requires that binding to match the current
address policy. Changing Local to Manual, changing the platform namespace or changing the local port
therefore requires verification again. Pre-existing unbound activations also require verification.
Local URLs use HTTP and the explicit port. Local mode does not make `.huzstudio.com` addresses live.
The local database and runtime state must remain separate from production.

## Isolated production namespace

Set `DomainIngress__PlatformDomain=preview-dine.huzstudio.com` for the independent replacement.
Restaurant URLs are `https://<restaurant>-dine.preview-dine.huzstudio.com`. This setting changes
address construction and exact public hostname lookup; it does not create DNS, ingress or a certificate.
Manual verification recognizes platform ownership only in this configured namespace. The legacy
`<restaurant>-dine.huzstudio.com` addresses do not resolve to new Dine business data through this policy.
Configure frontend host validation consistently. Existing active legacy DNS records and wildcard
routing are outside this deployment's change scope.

## Built-in operator-managed mode

Set `DomainIngress__Mode=Manual`. Configure either actual ingress IP addresses as
`DomainIngress__PublicAddresses__0` (and further array entries), or the operator-controlled
`DomainIngress__TargetCname`. `TargetIPv4` is also accepted as a single-address alias.
No broker API or provider integration code is needed for this mode.

The operator sets up wildcard platform DNS, customer A/AAAA or CNAME routing, the actual reverse
proxy virtual host and its valid TLS certificate. The API returns the necessary routing records
and the per-reservation `_huzstudio-verification.<custom-host>` TXT value to the existing DNS UI.
Use A/AAAA addresses for apex DNS providers that do not support CNAME flattening. Nameserver/OAuth
Domain Connect provisioning is not falsely claimed by this manual mode.

POST `.../domains/verify` checks the custom hostname; POST `.../domains/activate` checks the platform
subdomain. The built-in verifier performs uncached DNS TXT/A/AAAA lookups using pinned DnsClient.NET:

- Custom hosts must have the exact reserved ownership TXT value. Platform subdomains are already
  controlled by the configured platform operator and still require routing/TLS/application proof.
- Every resolved route must be a configured trusted ingress address (or a current address of the
  configured ingress CNAME target). Mixed/untrusted answers cannot pass.
- Production refuses loopback, private, link-local, metadata, carrier NAT, multicast and special
  address ranges. The separate `AllowLocalProbes` option is honored only in Development/Testing.
- A real HTTPS HEAD request goes to the hostname on port 443, with the TCP socket pinned to the
  already checked addresses. Normal certificate/hostname validation remains enabled. Redirects,
  cookies and environment proxies are disabled; no second DNS resolution can rebind the connection.
- Only 200/404 responses bearing the existing exact `X-Huzstudio-Public-Site: 1` app marker pass.
  A valid TLS certificate alone or a DNS success alone is insufficient. 404 is expected before the
  first menu publication, while the actual Dine frontend proxy still supplies its marker.

Only after all checks succeed are status and published business committed. Missing configuration,
unready DNS, an unavailable ingress or failed TLS never produces an active domain. The deployment
must actually publish the independent Dine frontend for these hostnames; this repository cannot
install DNS records or certificates without operator infrastructure access.

## Optional HTTP broker mode

An installation that already operates an ingress broker may instead configure DomainIngress:Origin
and a separate 32+ character ServiceKey. That external optional adapter uses fixed
`POST /v1/domains/reservations` and `/v1/domains/status`, X-Ingress-Service-Key, and exact hostname
responses containing ownershipVerified, routingReady, tlsReady and DNS records. It must implement
real ownership/routing/TLS checks. This repository does not pretend that a broker exists or deploy
one. The built-in Manual mode is the supported path that requires no broker implementation.

Tests use network fixtures for ownership/routing/TLS decisions. No customer's DNS, certificate,
Vercel project or production host is changed during checks. Physical deployed DNS/TLS verification
remains an operator acceptance test.
