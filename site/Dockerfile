# Production image for the docs site: builds the library, prerenders the site to
# static files and serves them with static-web-server (no Node at runtime).
# The build context is the repo root, because the site installs the library from
# `..` exactly as a consumer would. From site/:
#
#   docker compose up -d --build
FROM node:24-slim AS library

WORKDIR /app

# No lockfile is committed. Scripts are skipped: the build runs below.
COPY package.json ./
RUN --mount=type=cache,id=npm,target=/root/.npm \
    npm install --ignore-scripts --no-audit --no-fund

COPY tsconfig.json tsdown.config.ts README.md ./
COPY src ./src
COPY mcp ./mcp
RUN npm run build

FROM library AS site

WORKDIR /app/site

# .npmrc sets install-links, so the built library is packed in, not symlinked.
# `nuxt prepare` (postinstall) needs the sources; `nuxt generate` prepares anyway.
COPY site/package.json site/.npmrc ./
RUN --mount=type=cache,id=npm,target=/root/.npm \
    npm install --ignore-scripts --no-audit --no-fund

COPY site ./
RUN npm run generate

FROM joseluisq/static-web-server:2 AS runtime

ENV SERVER_CONFIG_FILE=/sws.toml

COPY site/sws.toml /sws.toml
COPY --from=site /app/site/.output/public /public

EXPOSE 3000
