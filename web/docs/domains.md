# Dine addresses and publication

This application uses the independent .NET Dine API. It does not provision or change Vercel,
Cloudflare DNS, certificates, or the active legacy application's domains.

## Local development

Run the frontend on `127.0.0.1:3003` and configure server-only settings:

```dotenv
DINE_LOCAL_DEVELOPMENT=true
DINE_PUBLIC_MENU_ORIGIN=http://localhost:3003
```

The separate backend must explicitly use `DomainIngress__Mode=Local` in Development/Testing and
`DomainIngress__LocalPublicOrigin=http://localhost:3003`. A reserved `cafe-dine` address then opens
at `http://cafe-dine.localhost:3003/`. No production DNS record or TLS certificate is required for
that local address. The backend checks the local frontend's public-site response before publication.
A local success does not certify production ownership, DNS, or HTTPS. Custom customer domains
continue to require real production verification; Local mode does not pretend to provision them.

Use the application host (`127.0.0.1:3003`) for signing in and management. Restaurant public hosts
serve only the published menu and its authorized media, with no account pages or shared cookies.
The stable `/q/<id>` address uses `QR_PUBLIC_ORIGIN`; configure that independently to the panel's
local origin. Domain changes do not change printed QR identity.

## Primary panel domain (ADR-0039)

The owner authorized the primary panel cutover on 25 October 2026. The previous
restriction on the exact `dine.huzstudio.com` record is superseded only for this
panel. Customer domains and the zone wildcard remain outside this cutover.

## Production namespace

Keep the running legacy wildcard and customer records unchanged. The authorized namespace
is panel `dine.huzstudio.com` and restaurants `<label>.preview-dine.huzstudio.com`:

```dotenv
DINE_LOCAL_DEVELOPMENT=false
DINE_APP_ORIGIN=https://dine.huzstudio.com
DINE_PUBLIC_PLATFORM_DOMAIN=preview-dine.huzstudio.com
QR_PUBLIC_ORIGIN=https://dine.huzstudio.com
NEXT_PUBLIC_SITE_URL=https://dine.huzstudio.com
```

The backend must use the same `DomainIngress__PlatformDomain=preview-dine.huzstudio.com`, real Manual
ingress addresses/CNAME, and HTTPS checks. These values are configuration examples, not a deployed
server or proof that DNS/certificates exist. Follow the workspace deployment runbook to prepare a
new server, exact DNS records, certificate coverage, reverse proxy, and central auth registration.
Do not repoint `*.huzstudio.com`, `huzstudio.com`, or any active customer hostname to this frontend.

The operator's ingress must preserve the original Host header. The frontend maps a restaurant host
to the API's published restaurant and returns `X-Huzstudio-Public-Site: 1` for public menu routes,
including the expected 404 before first publication. Direct `/sites/...` access is blocked; the
internal rewrite proof is not an authorization bypass. Private routes never appear on public hosts.
All public requests and printed QR redirects check the current backend publication and access state.

For customer-owned domains the backend returns ownership TXT and A/AAAA/CNAME instructions.
Actual DNS ownership, configured ingress routing, a valid HTTPS certificate and the app marker must
all pass before activation. Cloudflare proxying must be accounted for by the ingress verification
configuration; a generic Cloudflare address is not proof of this application's origin. Never disable
certificate validation or return a fake active status to hide a missing infrastructure setup.

## Failures

Onboarding distinguishes an unconfigured publishing service, DNS/HTTPS readiness, an unavailable
verification service, and other failures. Waiting or refreshing cannot fix missing configuration.
Already active addresses are not deliberately disabled by a failed verification of a replacement.

Marketing canonical metadata, sitemap and robots URLs are prerendered. Build the container with
`--build-arg NEXT_PUBLIC_SITE_URL=https://dine.huzstudio.com` (the Dockerfile default) and keep
that public value consistent at runtime. Changing only a runtime environment variable cannot
rewrite already generated canonical metadata. This public build argument never contains secrets.
