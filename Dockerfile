FROM node:24.20.0-bookworm-slim AS web-build
WORKDIR /source
COPY web/package.json web/package-lock.json ./
COPY web/vendor/npm ./vendor/npm
RUN npm ci --ignore-scripts
COPY web/ ./
ARG NEXT_PUBLIC_SITE_URL=https://dine.huzstudio.com
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0.405@sha256:20ea3ff66cb468380b277c332b64cf816a385e44179a11f43fbd9385de4b0f60 AS api-build
ARG TARGETARCH
WORKDIR /source
COPY api/ ./
RUN dotnet restore src/Huzstudio.Dine.Api/Huzstudio.Dine.Api.csproj --locked-mode
RUN dotnet publish src/Huzstudio.Dine.Api/Huzstudio.Dine.Api.csproj -c Release --no-restore -o /published --no-self-contained \
    && find /published -type f -name '*.pdb' -delete \
    && if [ -d /published/runtimes ]; then \
        case "$TARGETARCH" in amd64) runtime_id=linux-x64 ;; arm64) runtime_id=linux-arm64 ;; *) exit 1 ;; esac; \
        find /published/runtimes -mindepth 1 -maxdepth 1 ! -name "$runtime_id" -exec rm -rf {} +; \
    fi

FROM mcr.microsoft.com/dotnet/aspnet:10.0.16@sha256:482bca7e7729e4a3231f67968b91a9ae167943e8d9f1c9b3e8f4ec0216c3afeb
RUN apt-get update && apt-get install -y --no-install-recommends tini util-linux \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 dine-web \
    && useradd --uid 10001 --gid 10001 --no-create-home --shell /usr/sbin/nologin dine-web \
    && mkdir -p /app/web/.next/cache \
    && chown 10001:10001 /app/web/.next/cache
COPY --from=web-build /usr/local/bin/node /usr/local/bin/node
COPY --from=web-build /source/.next/standalone/ /app/web/
COPY --from=web-build /source/.next/static/ /app/web/.next/static/
COPY --from=web-build /source/public/ /app/web/public/
COPY --from=api-build /published/ /app/api/
COPY --chmod=0755 deploy/start-dine /usr/local/bin/start-dine
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 3003 8443 8080
ENTRYPOINT ["/usr/bin/tini", "-g", "--", "/usr/local/bin/start-dine"]
