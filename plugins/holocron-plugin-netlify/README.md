<!-- editorconfig-checker-disable-file -->

# `@theholocron/holocron-plugin-netlify`

Netlify plugin for [Holocron](../cli). Implements the
`deployment` capability against [`@theholocron/netlify-client`](https://github.com/theholocron/holocron/tree/alpha/clients/netlify-client),
plus exports `verifyToken` + `AUTH_HINT` for use by `holocron check token`.

## Install

```bash
pnpm add -D @theholocron/holocron-plugin-netlify@alpha
```

## Auth

Token resolution order (matches the standard 4-step precedence set by
`docs/wiki/specifications/tech-auth-bootstrap.spec.md`):

1. `--token <TOKEN>` flag on the holocron invocation
2. `HOLOCRON_NETLIFY_TOKEN` env var (preferred — explicit intent)
3. `NETLIFY_AUTH_TOKEN` env var (Netlify-native)
4. **Keyring** — `com.theholocron.cli` service, account `netlify`
5. `AuthError` naming all four options + the bootstrap hint

## Setup

```bash
# Generate a Netlify API token (see vendor docs), then:
holocron new token netlify <TOKEN>
holocron check token netlify    # verify
holocron provider netlify whoami  # who the token is, what it may do
```

## Config

```jsonc
{
  "providers": {
    "deployment": "netlify",
  },
}
```

Plugin options, via the tuple form:

```jsonc
{
  "providers": {
    "deployment": [
      "netlify",
      {
        // Required for ensureProject/listProjects — Netlify's
        // create-site endpoint is scoped to /{account_slug}/sites.
        "accountSlug": "iamnewton",
        // Required for listEnvVars/setEnvVar — Netlify's env var API
        // is scoped to /accounts/{account_id}/env, by id not slug.
        // Non-secret identifier, safe to commit (same status as
        // Vercel's teamId / Cloudflare's accountId elsewhere in this org).
        "accountId": "6ac41cd9a87355ef3d13d261",
        // Custom domain `holocron setup` attaches to the site.
        "domain": "sentinel.theholocron.dev",
      },
    ],
  },
}
```

## What's implemented

Thin wrapper over `@theholocron/netlify-client`'s `sites` / `deploys` /
`env` / `user` resources — see that package for the actual REST calls.
Verified against Netlify's real API, not only mocks: a live smoke test
(create a site, deploy real content via the client's in-memory zip
builder, poll to `ready`, fetch the live URL) using this plugin's own
built `createPlugin()` output.

- `listProjects` / `ensureProject` → `sites.list` / `sites.create`
- `getDeployment` → `deploys.get`
- `listEnvVars` / `setEnvVar` → `env.list` / `env.set`
- `ensureCustomDomain` → `sites.update({ custom_domain })`; returns a
  CNAME record unconditionally (Netlify has no DNS-misconfiguration
  check to consult the way Vercel does, so idempotency relies on
  `Dns.upsertRecord()` being a safe no-op on an already-correct record)

Required by the `Deployment` interface but **not exercised by any
current consumer** (best-effort, see inline comments in
`src/capabilities/deployment.ts`):

- `updateProjectSettings` — Netlify has no direct equivalent of Vercel's
  git-linked-project settings; no-ops to `sites.get`.
- `triggerDeployment` → `sites.triggerBuild`, untested against a real
  git-linked Netlify site.

Not implemented: `deployFunction` — the capability interface's
`DeployFunctionConfig.files` is `Record<string, string>` (text only,
matching Vercel's model: upload source, let the platform's own build
step install dependencies server-side). Netlify's real function-deploy
API runs no install step at all for a raw upload — a function needs
its real `node_modules` (binary native addons, wasm) zipped in
alongside it, which a text-only files map structurally cannot carry.
Sentinel's own stage-deploy script calls
`@theholocron/netlify-client`'s `deploys.create()` directly instead of
going through `holocron deploy` / this capability for that reason.
Same precedent as Cloudflare Pages omitting this method. Also not
implemented: `listPreviewDeployments` / `deletePreviewDeployments`
(both optional on the interface) — no current consumer needs
branch-preview listing/cleanup.

## Status

Implemented for Sentinel's migration off Vercel
(`docs/wiki/specifications/tech-sentinel-deploy-target-netlify.spec.md`, holocron#940).
