<!-- editorconfig-checker-disable-file -->

# apps — agent operating contract

`CLAUDE.md` is a symlink to this file. These rules apply to the deployable applications in this folder (`sentinel`,
`comlink` and `council`). Repo-wide rules are in the root `AGENTS.md`.

- **Private, version `0.0.0`, not published.** An app is deployed, not versioned: the deploy-on-release job deploys the
  commit and its changes land in the root changelog. There is no `apps-v*` tag.
- **One owner per variable.** `SENTINEL_<NAME>` and `COMLINK_<NAME>` name the app whose own Environment holds the
  variable's source of truth; an app never gets a copy of a CLI credential under the CLI's name (the root `AGENTS.md`
  has the full rule). Read settings through `createEnvLookup()` from `@theholocron/env-utils/lookup`, not `process.env`.
- **Sentinel** answers a webhook before it works (`202`, then the work in `waitUntil`) and serves only the repositories
  whose default branch it names (`SENTINEL_DEFAULT_BRANCH`). Both rules, and the quota reserve, are in the root
  `AGENTS.md`; read them before changing `apps/sentinel/src`.
- **Comlink** is one Cloudflare Worker with one route per source; a source verifies the request before it trusts the
  body. Its two secret bindings per source are never echoed.
- **Council** is an Obsidian plugin: it builds to `dist/main.js` and `manifest.json` and is installed by hand.
- Each app has its own `holocron.config.ts`; `holocron deploy <app> --env <environment>` deploys one by name.
