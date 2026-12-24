# Development contract

The accepted workspace ADR-0031 defines this independent Dine frontend. Exact legacy appearance and Dine workflows are the target. New business requests go through a narrowly mapped server-side HTTP client to the .NET Dine API, never Supabase or arbitrary upstream paths. Auth uses its own OIDC code + S256 PKCE client and host-only encrypted HttpOnly cookie. Personal identity and account mutations redirect to auth/account.

Design System owns tokens; components own appearance; pages own layout. Preserve the source design-system.md, css-architecture.md and guardrails. Do not regenerate guard policies or appearance baselines to silence tests.

Before Next.js changes read the installed node_modules/next/dist/docs guide. Required checks: npm run style:check, npm run lint, npm run typecheck, npm test, npm run format:check and npm run build. Run isolated and real-route browser checks for affected flows when a disposable backend is available; report limitations honestly. Commit task changes and push the current branch. Never copy source environment files, production data or provider credentials.
