# syntax=docker/dockerfile:1
#
# Sentinel as a container (holocron#3172). Nothing in this repository builds or deploys it: it is here so that leaving
# Vercel is a build and some configuration, not a rewrite. See "Running it in a container" in the Sentinel docs
# (docs/src/content/docs/sentinel.mdx) for the environment, the crons and what a container does not give.
#
# Build from the repository root, because the build needs the whole workspace:
#
#   docker build -f apps/sentinel/container/Dockerfile -t sentinel .
#   docker run --rm -p 3000:3000 --env-file sentinel.env sentinel
#
# The two versions below follow `.node-version` and the root `packageManager`; a unit test
# (src/container-server/container-files.test.ts) fails when they drift.
ARG NODE_VERSION=26
ARG PNPM_VERSION=10.34.4

# ---- build: install the workspace, build Sentinel, stage the trimmed payload ----------------------------------------
FROM node:${NODE_VERSION}-slim AS build
ARG PNPM_VERSION
ENV CI=true HUSKY=0
# Node 25 and later no longer bundle corepack, so pnpm is installed at the version the repository pins.
RUN npm install --global pnpm@${PNPM_VERSION}
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter "@theholocron/sentinel..."
RUN pnpm --filter "@theholocron/sentinel..." run build
# `deploy stage` writes what the Vercel deploy uploads: the bundle, a package.json holding only the external
# dependencies at the versions installed here (which the bundle's own check proves it imports), and an .npmrc with
# legacy-peer-deps. It asks npm about prerelease pins, so the build needs network access.
RUN node cli/cli/dist/cli.mjs deploy stage --cwd apps/sentinel --out /stage \
 && cp -R apps/sentinel/container /stage/container

# ---- runtime: the staged payload and its dependencies, nothing else ------------------------------------------------
FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build /stage/ ./
RUN npm install --omit=dev --no-audit --no-fund
USER node
EXPOSE 3000
# A platform's health check; the entry answers GET /healthz without reading anything.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# `SIGTERM` makes the entry stop listening and wait for work in flight (SENTINEL_DRAIN_SECONDS, 280 by default); the
# platform's stop timeout has to be at least that long.
STOPSIGNAL SIGTERM
CMD ["node", "container/serve.mjs"]
