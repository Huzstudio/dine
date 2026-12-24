# Development contract
Dine owns restaurant/onboarding/menu/publication/media/domain/QR/product-subscription/backup data.
It uses its own .NET 10 API and PostgreSQL/EF Core database. There is no Supabase runtime or identity data migration.
Protected endpoints require a Dine-audience bearer token validated by the identity service and current platform organization/product access.
No passwords or central profile mutations belong here. New HTTP contracts follow the workspace API contract.
Migration is explicit --migrate; startup never silently migrates or seeds a customer account.
Use published Huzstudio NuGet packages; vendor binaries are the bounded bootstrap feed from workspace ADR-0011.
Checks: locked restore/audit, Release build, dotnet format, domain/HTTP tests and scripts/verify-postgres.py for disposable PostgreSQL integration.
Do not treat configured source files or mocked tests as production deployment or visual parity evidence.
After task changes commit and push current remote branch; never include unrelated work or force-push.
