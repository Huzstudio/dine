# Huzstudio Dine web

Read `docs/codex.md` before changes. This independent Next.js application preserves the legacy Dine UI while consuming the own .NET Dine API. Supabase and Vercel runtime integrations are prohibited. Identity and personal account operations belong to the separate auth/account apps. Preserve `components/ui`, tokens, CSS ownership and reviewed source visuals; read design system documentation before UI changes. Read installed Next.js guides before framework changes. Run relevant style, lint, typecheck, unit, format and build checks, commit only task changes and push the current branch. Never commit secrets, generated build output or unrelated changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
