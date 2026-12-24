# Huzstudio Dine backend

Independent .NET 10 backend for the Dine replacement authorized by workspace ADR-0031.
It starts with empty data and does not modify, migrate, or deploy the active legacy application.
The production `berkayhuz/huzstudio-dine` repository is outside this repository's write scope.

The API owns restaurant/onboarding data, menu/category/product/options drafts, experience and
translations, atomic publication snapshots, QR identity, domains, product media, archives/backups
and Dine billing. Public identity and personal account operations remain in the separate auth/account
applications. Organizations, memberships and product entitlement remain in PlatformApi.

## Requirements and checks

.NET SDK 10.0.402 and Python 3.11+. The isolated PostgreSQL checks also require Docker.
The repository restores independently; no sibling ProjectReference or source checkout is required.
The bounded binary bootstrap feed is documented in `vendor/README.md`.

```sh
python3 scripts/verify-feed.py
dotnet tool restore
dotnet restore Huzstudio.Dine.sln --locked-mode
dotnet build Huzstudio.Dine.sln -c Release --no-restore
dotnet format Huzstudio.Dine.sln --verify-no-changes --no-restore
dotnet test Huzstudio.Dine.sln -c Release --no-build --no-restore --filter 'TestCategory!=PostgreSQL'
python3 scripts/verify-postgres.py
```

The PostgreSQL runner creates its own loopback PostgreSQL 18 container, separate owner/runtime
credentials, migrations and synthetic data; it removes only its own resources. It never uses a live
Supabase, Polar, R2 or customer database. Provider tests use bounded HTTP fixtures. Hosted CI,
production capacity and the complete frontend/browser matrix are separate acceptance evidence.

## Local runtime

Supply settings through the environment or an operator-owned secret store. `.env.example` is a
reference, not an automatically loaded file. Never copy legacy environment files into this service.

1. Create a separate Dine PostgreSQL database and non-owner runtime role. Provide
   `Dine__MigrationConnectionString` only to the explicit migration command:

   ```sh
   DOTNET_ENVIRONMENT=Development dotnet run --project src/Huzstudio.Dine.Api -c Release --no-build --no-restore -- --migrate
   ```

2. Provision the separate Dine code/PKCE client and introspection resource in PublicApi using the
   documented `--register-dine-client` and `--register-dine-resource` commands from the Platform
   repository. Use scope `openid huzstudio.dine`, audience/resource `huzstudio.dine.api`, and the
   exact Dine frontend callback. This does not grant access to an existing organization.
3. Supply `Dine__RuntimeConnectionString`, `Dine__Issuer`, `Dine__IntrospectionSecret`,
   `Dine__PlatformOrigin`, the independent `ProductAccess__DineServiceKey`, and `Dine__PublicOrigin`.
   Configure exact `ApiProtection__AllowedHosts` for the actual ingress. Production requires HTTPS
   service origins, database VerifyFull TLS and Turnstile configuration.
4. Start the API with a loopback development listen address:

   ```sh
   DOTNET_ENVIRONMENT=Development ASPNETCORE_URLS=http://127.0.0.1:5305 dotnet run --project src/Huzstudio.Dine.Api -c Release --no-build --no-restore --no-launch-profile
   ```

GET `/health/live` proves the process responds; `/health/ready` checks this service's database.
It does not attest to every external provider. Development OpenAPI is `/openapi/v1.json`.
The normal runtime does not automatically apply migrations, seed a customer or create credentials.

See [HTTP contracts](docs/api.md), [domain setup](docs/domains.md), [media](docs/media.md) and
[Polar billing](docs/billing.md). A Dockerfile provides a non-root image, but a file alone is not
container/deployment verification or a production reverse proxy/TLS setup.

## Acceptance status

The implementation has local domain, HTTP and real PostgreSQL coverage. The final source/UI
comparison, complete auth-to-Dine browser journeys, real private R2/Polar sandbox checks,
physical DNS/TLS setup, production container run, large menu/asset load tests and restore/rollback
drills remain separate work. No live deployment or equality claim is made from a successful build.

[Dine merkezi yönetimi](docs/dine-management.md): işletme listesi, detay, sorunlar ve ayrı okuma izni.

[Menü ziyaretleri](docs/menu-visits.md): 30 günlük anonim ziyaret ayrıntıları ve kalıcı menü görüntülenme toplamları.

[Merkezi abonelik ve ödeme yönetimi](docs/admin-billing.md): ayrıntılı Free/Pro listesi, ödemeler, altyapı ve kontrollü komutlar.
