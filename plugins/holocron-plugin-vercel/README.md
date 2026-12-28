<!-- alex disable host-hostess -->

<!-- editorconfig-checker-disable-file -->

# `@theholocron/holocron-plugin-vercel`

Vercel plugin for [Holocron](../cli). Implements the `deployment` and
`flags` capabilities against the [Vercel REST API](https://vercel.com/docs/rest-api).

## Install

<!-- prettier-ignore -->
```bash
pnpm add -D @theholocron/holocron-plugin-vercel@alpha

```

## Auth

Token resolution order:

1. `--token <PAT>` flag on the holocron invocation
2. `HOLOCRON_VERCEL_TOKEN` env var
3. `VERCEL_TOKEN` env var (the default the Vercel CLI also reads)
4. Keyring `vercel.<org>` — tried first when an org is active via `--org`, `HOLOCRON_ORG`, or `org` in `holocron.config.ts`
5. Keyring `vercel` — unnamespaced fallback; set via `holocron new token vercel <token>`

If none are set, the plugin throws a clear error. No `vercel auth`
fallback — Vercel's CLI auth is per-account and the scopes don't
always cover what holocron needs at the API level. Explicit token only.

## Config

<!-- prettier-ignore -->
```jsonc
// holocron.config.json
{
  "providers": {
    "deployment": ["vercel", { "teamId": "team_xxx" }],
  },
}

```

- `teamId` (optional) — Vercel team id. When set, all requests are
  scoped to that team. Leave unset for personal-account projects.

## Usage

`holocron probe usage --vercel [--since <date|Nd>] [--json]` prints what the team is billed, by service and by day
(`GET /v1/billing/charges`, with the token and `teamId` above). The plugin offers it as `usage` next to its probes; the
token needs billing access. Nothing is changed and the token is never printed.

## Status

**`v2.0.0-alpha.0`** — published on npm under the `alpha` dist-tag.
[Release notes](https://github.com/theholocron/holocron/releases/tag/v2.0.0-alpha.0).
APIs may still shift before stable v2.0.0.

Capability covers:

- `listProjects()` / `ensureProject()` — idempotent project create
- `updateProjectSettings()` — toggle preview deploys, git-creates-deploys
- `setEnvVar()` / `listEnvVars()` — per-target env vars. A value for `production` or `preview` is written as
  `sensitive` (write-only, so Vercel does not flag it as a readable secret); `development` values and public names
  (`NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`) stay `encrypted`
- `triggerDeployment()` — branch deploys with optional named target
  (requires a project already linked to a Git repo). A full 40-character
  commit SHA as the ref is also sent as `gitSource.sha`. A preview given a
  `previewKey` (`HOLOCRON_PREVIEW_KEY`, `<repo>-pr-<number>`) is tagged
  `meta.holocronPreview`, as a file deploy is, so `cleanup-preview` finds it.
  With `noCache` (`holocron deploy --no-cache`) it sends the build variable
  `VERCEL_FORCE_NO_BUILD_CACHE=1` (`build.env`), so Vercel builds without its
  restored build cache (#3388).
- `deployFunction()` — deploy directly from source files, bypassing Git
  entirely: `POST /v13/deployments` with an inline `files` array, no
  linked repo required. For a consumer with no repo to deploy from — a
  webhook receiver shipped as an npm package, for instance. Always
  deploys with `projectSettings.framework: null` (a bare function, not
  an app) — `defaultFramework` only applies to `ensureProject()`'s
  Git-linked path. If the files include a `vercel.json` with an
  `installCommand`, it is sent as `projectSettings.installCommand` too,
  because a deployment made from uploaded files takes that setting from
  the project, not from the uploaded file.
- `getDeployment()` — fetch a deployment by id, with its deployment `checks`
  (name and state) and `inspectorUrl` (the deployment's page, with the team's
  slug in it) when Vercel reports them
- `domainDeployment(hostname)` — the id of the deployment a hostname serves
  (`GET /v4/aliases/{hostname}`), or `null` for a hostname with no alias.
  `holocron deploy <app> --env production` reads it after a deployment is
  ready: a failed deployment check leaves the deployment `STAGED` and the domain
  on the previous build, and the deploy fails instead of reading as a success
  (#3388).
- `ensureCustomDomain(projectId, hostname, { gitBranch? })` — with a
  `gitBranch` the domain serves that branch's preview (a domain added
  without one serves production); an attached domain on another branch is
  moved with `PATCH /v9/projects/{id}/domains/{domain}`. Without a
  `gitBranch` an existing domain is left as it is.
- `ensureCustomDomain()` — idempotent add (list → add-if-missing →
  check DNS routing). Ownership (`verified`) and DNS routing are
  separate: once a team already owns a domain's apex, every new
  subdomain auto-verifies immediately with no fresh challenge, so
  attachment alone can't tell you whether traffic is actually routed
  to Vercel yet. `domains.config()` answers that regardless of
  ownership state, returning a per-project CNAME target — never a
  fixed well-known host — only when DNS isn't already configured. The
  returned DNS record is handed to the configured `dns` provider by
  `holocron setup`.

`expectedDomainRecord(projectId, hostname)` is the read-only twin that
`holocron doctor dns` uses. Vercel ranks several recommended CNAMEs and each
routes the domain, so it returns the first as the record and the others as
`alsoAccepted`: a zone holding any of them passes.

Declare the production domain in the Vercel provider options. On `holocron setup`,
the domain is attached to the project and any Vercel verification CNAME is
upserted through the configured DNS provider:

```ts
providers: {
	deployment: ["vercel", { teamId: "team_…", domain: "sentinel.example.com" }],
	dns: "cloudflare",
}
```

`branchDomains` lists domains that serve one git branch's latest preview, such as a stable address for the preview of
`main`. `holocron setup` attaches each to the project with its `gitBranch` (an attached domain on another branch is moved) and
upserts the record Vercel recommends, and `holocron doctor dns` expects that record. A host assigned to a branch is served by a preview deployment of that branch: the branch must exist in the repository, and it cannot be the project's Production Branch (Vercel answers 400 for either). `holocron deploy <app> --env preview --ref <sha>` of an app whose `source` is `git` labels the deployment with the first branch domain's `gitBranch`, so a stable host can serve the latest commit of `main` by way of a `preview` branch kept level with it (#3378).

```ts
deployment: [
	"vercel",
	{
		domain: "sentinel.example.com",
		branchDomains: [{ domain: "sentinel.preview.example.dev", gitBranch: "preview" }],
	},
],
```

`previewDomain` gives every pull request its own address, such as `<branch-slug>-<app>.preview.example.dev` (#3352,
spec `tech-pr-preview-domains`). The first label holds `<branch-slug>` once and may hold `<app>`; the rest is a literal
zone of at least two labels, the only zone the feature writes in. It is checked when the plugin loads (a `ConfigError`
naming the option). A label is cut to 63 characters (a long branch ends in `-` and a short hash), the host to 253. For an
app whose `source` is `git`, `holocron deploy <app> --env preview --ref <sha>` with `HOLOCRON_PREVIEW_BRANCH` set (the
`deploy-preview` workflow sets it) attaches the host assigned to the branch, makes the DNS-only record through the `dns`
provider (probe-then-act) and labels the deployment with the branch. `holocron deploy cleanup-preview <pr> --closed
--yes --app <app>` removes the host and the one `CNAME` of that exact name, and only when the host matches the pattern and
is assigned to that branch. The `dns` provider needs its token for the record (`HOLOCRON_CLOUDFLARE_TOKEN` for Cloudflare; the reusable `deploy-preview.yml` passes it from the secret of that name, else `CLOUDFLARE_API_TOKEN`). Scope it to DNS edit on the preview zone only, never the production zone: the deploy step runs the pull request's build scripts. Without a token the record is skipped with a warning and the deploy or cleanup still passes. `holocron doctor dns` lists, as an information row, domains whose branch has no open pull request.

```ts
deployment: ["vercel", { previewDomain: "<branch-slug>-<app>.preview.example.dev" }],
```

A pull request's web or admin preview can call that pull request's own API preview (#3420). The same pattern, with the
API app's name in `<app>`, gives the API's host, so `Deployment.setBranchEnvVar(project, name, value, gitBranch)` sets
`name` to `https://<that host>` in the project's **Preview** scope for that branch only (a Vercel `gitBranch` on the
variable, type `encrypted`, since a `NEXT_PUBLIC_` value is baked into the build) before the deployment is triggered.
It reads first and changes the branch's own variable, so a second push changes nothing, and a `409` from a racing run is
read again and changed. `removeBranchEnvVar(project, name, gitBranch)` removes only the variable scoped to that exact
branch, and `deploy cleanup-preview --api-env <name>` does it when the pull request closes. Production and the project's
own Preview values are never touched. The Vercel token needs the permission to edit the project's environment variables.

Out of scope for alpha.0 (file a follow-up if needed):

- Deletion (`deleteProject`)
- Marketplace integrations (e.g. `vercel install neon` for vault-managed databases)
