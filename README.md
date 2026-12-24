# Dine

Dine manages restaurants, menus, publishing, and product subscriptions. The Next.js web application lives in `web/` and the .NET Dine API in `api/`.

| Directory | Source |
| --- | --- |
| Web | [Dine Web at 7c68c84](https://github.com/berkayhuz/huzstudio-dine-web/commit/7c68c84157e0f0897b01a584e1b40a51583fc3c5) |
| API | [Dine API at 64ab7b3](https://github.com/berkayhuz/huzstudio-dine-backend/commit/64ab7b33cbe5aebd27d92f1ecd8148ac7e4ac580) |

Dine uses its existing OpenID Connect client with [Huz Studio Auth](https://auth.huzstudio.com) and sends personal account management to [Huz Studio Account](https://account.huzstudio.com). Dine retains its own database, database roles, API audience, and product permissions.

Use Node.js 24 for the [web checks](web/README.md) and the [pinned .NET SDK](api/global.json) for the [API checks](api/README.md). The shared services are in [Huzstudio/huzstudio-platform](https://github.com/Huzstudio/huzstudio-platform).

Build with the deployment's public Turnstile site key supplied as `NEXT_PUBLIC_TURNSTILE_SITE_KEY`:

```sh
docker build --platform linux/amd64 --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY -t dine:local .
```

The image runs both application processes under separate Unix users. If either exits, the supervisor stops the other. PostgreSQL stays external. See the [cutover runbook](docs/cutover.md) before routing customer traffic to the new image.

The API uses pinned NuGet packages built from the [Platform Building Blocks source](https://github.com/Huzstudio/huzstudio-platform/tree/main/building-blocks). The local feed and its manifest are under `api/vendor/`.
