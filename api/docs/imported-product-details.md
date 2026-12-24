# Imported product detail compatibility

The imported MMOS draft contains 120 nested products without a redundant
`category_id`. Category lists can render them, but the product editor loads the
category using that field, so it previously returned "record not found".

`MenuTree.Product` now derives the category ID from the product's actual enclosing
category in the already organization-scoped menu. The parent is authoritative even
when a redundant pointer is stale. Reads enrich only the in-memory response; no
bulk data migration or rewrite of publications, IDs, prices or options is required.
The same lookup supports subsequent edit/delete/duplicate operations.

`PostgresImportedProductTests` stores a draft with the missing field, reloads it
from PostgreSQL, resolves the product and category, confirms the read did not
rewrite storage, and edits the product with the correct category and stamp.
Foreign organization access remains rejected.
