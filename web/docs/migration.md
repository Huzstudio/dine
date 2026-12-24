# Legacy source review and migration boundary

Source HEAD: `241618e1236d1de22c5eca69b770f1a962170222`, 24 October2026 working tree.
Workspace ADR-0031 authorizes a fresh system with .NET/PostgreSQL/EF Core and central
identity/account/platform ownership. No accounts, menus, objects, provider customers,
credentials, environment files or Git history were copied.

The source working changes to `components/public-menu/bahce-template.tsx` and the new
`lib/menu/category-addons.ts`/test were included deliberately. The source checkout was not
modified. `public/` and `app/fonts/` were copied byte-for-byte. All active Dine CSS and
component appearance remain sourced from the legacy implementation.

The only removed CSS selector is `.auth-visual-logo .app-logo` (38px width/height) in
`styles/compat/global-before-text.css`. Dine auth pages now redirect to the centralized
auth app, so that surface is no longer rendered. This exact selector was already absent
from the legacy reviewed compat inventory; no guard policy was broadened or regenerated.

Four committed runtime orange token values differ from the older source SVG palette:
`--color-orange-light #fd590e`, `--color-orange-dark #ff743d`,
`--color-orange-contrast-light #c73c00`, `--color-orange-contrast-dark #ff9566`.
The user requested the actual legacy appearance, so runtime token bytes are preserved.
The narrow palette test exception records these four source values; the historical SVG
source file is retained untouched. The existing accessible sidebar rail disclosure button
is also retained and added to the stale raw-button test inventory after direct source review.
No customer/design-system color has been changed to satisfy a test.

Frontend business adapters now call explicit resource endpoints on the own .NET API. The
server SDK translates camelCase wire fields to the legacy component DTO spelling. It has
no `.from` query builder, arbitrary RPC endpoint, database model or Supabase facade.
Identity, payment provider, private storage and DNS mutation implementations were removed
from this frontend. Their former source mock tests belong to those new backend owners;
new boundary tests verify actual frontend responsibilities and failure propagation.

Exact visual/source preservation does not by itself prove end-to-end parity. Real backend
browser checks, provider smoke tests and the full source route matrix remain release gates.
The `docs/` source design documents describe legacy history where explicitly stated; this
README and workspace ADR-0031 define the new runtime ownership.

## Verified preservation and local checks

Against the reviewed workspace source inventory,523 public assets and25 font/license files
are byte-identical. The only omitted public entry is macOS `.DS_Store`. Of77 CSS files,
76 are byte-identical; the single difference is the retired auth selector documented above.
Of141 component TSX files,134 are byte-identical. The remaining changes are server adapters,
private media key spelling, removal of Vercel telemetry, and whitespace-only sidebar formatting;
component control appearance was not redesigned. Cookie/security/provider copy and the domain-ready label now describe the actual centralized identity and .NET deployment instead of obsolete Supabase/Vercel mechanics.

Local verification includes the style ownership guard and11 CSS checks, ESLint with zero
warnings, TypeScript, formatting, production compilation and248 unit tests. Isolated component
and QR browser contracts were run; fixture URLs were adapted to the dedicated application
mount and one stale English-only QR selector was made language independent. No visual
baseline was regenerated. The full authenticated multi-application browser acceptance matrix,
real provider smoke checks and production deployment remain unverified. These are not implied
by the successful build or isolated fixture checks.

Third-party font license files retain their original bytes, including upstream trailing
spaces. Four exact license paths are marked `-whitespace` in `.gitattributes`; application
code and styles retain normal whitespace checks. No license or font content was rewritten.
