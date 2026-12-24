# Isolated legacy replacement acceptance

25 October 2026. No new legacy import or customer mutation was performed.

`PostgresLegacyTenantTests` exercises a synthetic imported Free workspace through the
real EF/PostgreSQL services. Its menu has 13 categories and 12 products in one category,
above the ordinary Free limits. It verifies publication, product price editing and
automatic republication, rejection of further additions beyond the imported baseline,
backup creation, deletion and restore with regenerated identifiers, preserved contents,
explicit reactivation and republication, continued Free status and foreign-organization
rejection. A restored menu is intentionally inactive until explicitly activated.

```sh
python3 scripts/verify-postgres.py
dotnet test Huzstudio.Dine.sln -c Release --no-build --no-restore --filter 'TestCategory!=PostgreSQL'
dotnet format Huzstudio.Dine.sln --verify-no-changes --no-restore
```

Result: 25 PostgreSQL integration tests and 74 non-PostgreSQL tests passed, zero skipped;
locked restore, Release compilation and format verification passed. The database harness
runs migrations twice using a separate owner and runs tests with the runtime role.

These tests do not prove the imported customer's browser login, visual parity, live
custom domain routing, Polar payment delivery or full system disaster recovery.
The workspace `docs/architecture/dine/cutover-acceptance-20261025.md` records the separate
live deployment and database restore evidence and remaining release gates.
