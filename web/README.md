# Huzstudio Dine Web

Independent Next.js Dine frontend using the Huzstudio .NET Dine API. The legacy
UI, customer menu templates, local fonts, artwork and component styles are preserved.
Supabase, Vercel, direct database, R2 credential and payment-provider SDK access are absent.

Identity belongs to `huzstudio-auth`; personal account management belongs to
`huzstudio-account`. Dine has its own OIDC code + S256 PKCE client, encrypted host-only
HttpOnly session and backend audience. Tokens never enter browser JavaScript.

## Development

Use Node.js 24 and `npm ci`. Create a private `.env.local` from the placeholder example,
generate an independent 32+ character `DINE_SESSION_PASSWORD`, and configure the origins.
Never copy the legacy environment or production data. Default development frontend:3003,
auth:3000, identity issuer:5301, Dine API:5305, account:3002.

Start the public identity API and `huzstudio-auth` frontend separately before testing sign-in.
Set `AUTH_DINE_ORIGIN=http://127.0.0.1:3003` in Auth and register the exact Dine callback in the
identity API. The login and signup routes normalize `localhost` to the configured Dine origin
before creating their host-only PKCE cookie, so the callback returns to the same browser origin.

```sh
npm ci
npm run dev
```

Public marketing works without a signed-in session. Authenticated routes need the running
Dine API and its central identity/platform integrations. Register the exact Dine callback
`http://127.0.0.1:3003/auth/callback` in the identity host and set `AUTH_DINE_ORIGIN` in the
separate auth frontend. Scope is exactly `openid huzstudio.dine`. Signup starts the same
PKCE flow with the fixed registration screen hint; arbitrary return URLs are not accepted.

The first explicit onboarding save creates an organization through the trusted Dine API,
then initializes its Dine workspace. The organization request UUID is kept in the encrypted
session across retries. Every protected backend request independently verifies current
identity, membership, product access and resource ownership. Workspace saves carry revisions;
menu/category/product mutations preserve source concurrency timestamps.

Logout revokes the current central identity session through the Public Identity API with the
Dine-scoped access token, then clears the Dine cookie. Auth and Account reject tokens from that
session on their next server-side validation; separate sessions are unaffected.

## Production/self hosting

```sh
npm run build
npm run start
```

Run behind your HTTPS reverse proxy. Set explicit HTTPS application, auth, account, issuer
and Dine API origins, `DINE_LOCAL_DEVELOPMENT=false`, and a private independent cookie secret.
No Vercel project or deployment variables are required. DNS/TLS/ingress, payment and image
storage are configured in the owning backend, not this app. Unconfigured providers fail visibly.

Dine is mounted at the root of its dedicated host. Source `/dine/*` paths remain compatible
aliases; generated navigation uses clean paths. Custom hosts are restricted to the customer
page/media surface. Rewritten internal render requests use short-lived purpose-bound sealed
markers; direct `/sites/*` browser requests return404. Public APIs still enforce the current
published snapshot and hostname independently of frontend routing.

## Checks

```sh
npm run style:check
npm run lint
npm run typecheck
npm test
npm run format:check
npm run build
npm run test:design-system
```

The retained tests cover pure menu, currency, CSV/XLSX, snapshot, schedule, QR/PDF and design
contracts. Supabase/legacy identity, private provider and live database tests are replaced by
tests in their new .NET/auth/account owners; they are not claimed as frontend coverage.
New frontend tests cover Dine session separation, origin rejection, stream bounds, central
redirect/registration intent and backend failure propagation. Real authenticated browser
acceptance needs the disposable backend stack; a build or isolated component test does not
prove full integration. See [migration source review](docs/migration.md).

## Public menu domains and container packaging

See [domain operation](docs/domains.md) for local restaurant addresses and the isolated new
production namespace. Align frontend address settings with the backend; existing legacy DNS stays
unchanged. `Dockerfile` builds the Next standalone server and runs it as the unprivileged `node` user
on port 3003. Supply private environment settings at runtime, never as build arguments or copied
`.env` files. The Dockerfile is deployment preparation; a built file alone is not a running or
verified production installation.

Before release, provide the explicit HTTPS Auth, Account, issuer and Dine API origins, the approved
`dine.huzstudio.com` / `preview-dine.huzstudio.com` addresses, a private 32+ character
`DINE_SESSION_PASSWORD`, and `DINE_LOCAL_DEVELOPMENT=false`; then run
`npm run verify:deployment`. The preflight also checks QR and build-time canonical origins. It does
not claim DNS, certificates, provider credentials or server readiness.

## Complete browser sign-out

Logout revokes an available product token (204 or already-invalid 401), clears
the Dine cookie and creates a single-use, sixty-second encrypted logout flow.
`/auth/logout` consumes that flow and submits a native top-level POST to the
configured Auth `/signout`, allowing Auth to revoke and clear its own host-only
cookie even after Dine's five-minute session expires. Account clears its
already-invalid cookie before returning to Dine. A bare GET cannot initiate
this logout flow; it requires the origin-protected user server action.

The logout form CSP permits only the Auth, Account and Dine origins, including
the complete POST redirect chain (required by Safari). `DINE_ACCOUNT_ORIGIN`
optionally overrides the standard account origin; use the same exact origin
as Auth's `AUTH_ACCOUNT_ORIGIN` when running non-default local ports.

## Sign-in and page reloads

Authorization entry URLs never clear the existing Dine session. Only verified
callbacks replace it, and explicit logout clears it. Shared navigation disables
prefetch for login/signup entries. The entry handler rejects framework/browser
prefetch and HEAD requests with no-store 204 before discovery or cookie access,
so background link loading cannot sign a user out or overwrite an active PKCE
flow. The five-minute access-token lifetime remains unchanged.

[Menü ziyaret toplama](docs/menu-visits.md): anonim tarayıcı, IP'siz imzalı olay gönderimi.
