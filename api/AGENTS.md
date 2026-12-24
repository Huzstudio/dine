# Dine backend instructions
Read docs/codex.md before changes. Follow workspace ADR-0031 and API/engineering contracts.
Each C# named type belongs in its matching file, under each project's src/ source root.
Keep identity, credentials, organizations/memberships and product access in the platform; never query their databases.
Run relevant checks, commit only task changes, and push current branch. Preserve unrelated work; never force-push.
