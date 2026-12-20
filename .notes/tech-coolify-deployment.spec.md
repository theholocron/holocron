---
id: SPEC-0124
status: draft
issue: theholocron/holocron#3135
blocked-by: []
related:
  - theholocron/holocron#2608
  - theholocron/holocron#945
  - theholocron/holocron#2203
discussion:
  url: https://discord.com/channels/1303969001822486568/1580308105978445876
---

<!-- alex disable fire fires host-hostess execute-execution failed -->

# Coolify as a place to deploy to

## Question

Issue #3135 asks what it would take to use [Coolify](https://coolify.io) as a place to deploy to, and whether that is
worth it: as a replacement for, or an addition to, what we run today (Sentinel on Vercel, Comlink on Cloudflare, the
docs site, Council). This is a spike. It writes no code; it ends in a recommendation.

Sources were read on 2026-12-09 and are cited by URL. A statement marked **(inference)** is mine, not the source's.

## Short answer

**Defer. Do not build `holocron-plugin-coolify` now.** Coolify can do everything the `deployment` capability asks of it
(the API is wide enough), so a plugin is feasible and about two weeks of work. But nothing we run is a good reason to
move today:

- **No money is saved.** A server that can carry Sentinel costs about what Vercel Pro costs (section Cost), and the
  maintainer's time is the real price.
- **The one workload that fits (Sentinel) is also the one that must not go down.** A webhook that gates every pull request
  moves from a vendor's uptime to a single server we patch and watch.
- **The other apps have no case.** Comlink is cheaper and safer on Cloudflare, and hosting the alert relay on the box it
  would warn about is circular. Council is not a deployed service at all.

What is worth keeping from this spike is a **bounded, time-boxed experiment** (section First experiment) that answers
the one open question that matters (does a long-lived Sentinel on a small server behave better than a function, and what
does it cost in attention) without writing a plugin first. Revisit the decision if Vercel's terms, price or limits change
for us, or if the experiment shows a clear gain.

## What Coolify is

- An open-source (Apache-2.0), self-hostable deployment platform: applications, databases and compose services deployed
  to servers it reaches over SSH, with Traefik as the proxy and Let's Encrypt for TLS. Source:
  [GitHub repository](https://github.com/coollabsio/coolify), read 2026-12-09.
- **Two ways to run it.** Self-hosted is free with every feature ("Self-hosted: free", community support). Coolify Cloud
  is a hosted control plane: "$5 /month base price (connect 2 servers)", "$3/month per additional server", annual
  billing marked "-20%". Cloud does not host the apps: "You must bring your servers" from a provider such as Hetzner,
  DigitalOcean or AWS. Cloud's support is community plus limited email. Source: [pricing](https://coolify.io/pricing),
  read 2026-12-09. A team beyond the first "requires an additional subscription per team".
- **Requirements** for the control plane: 2 CPU cores, 2 GB RAM and 10 GB free disk; amd64 or arm64; a Linux
  distribution. It may share a server with the apps it deploys, with a warning to watch load. Source:
  [installation](https://coolify.io/docs/get-started/installation), read 2026-12-09.

### Project health (GitHub API, 2026-12-09)

| Signal                 | Value                                                                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Created, license       | 2021-01-25, Apache-2.0                                                                                                                                                                           |
| Stars, forks           | about 68,100 and 6,260                                                                                                                                                                           |
| Last push              | 2026-12-09 (the day I read it)                                                                                                                                                                   |
| Releases               | `v4.7.4` to `v4.7.10` between 2026-11-10 and 2026-11-28, and `v4.8.0-rc.1` on 2026-11-29: a patch release every few days                                                                         |
| Open issues, open PRs  | 58 and 18                                                                                                                                                                                        |
| Merged PRs, last 30 d  | 180                                                                                                                                                                                              |
| Contributors           | top contributor 14,218 of the 18,156 commits the top 100 made (about 78%); second 2,050; third 234                                                                                               |
| Security advisories    | 79 published in total, 70 in 2026, 45 of those rated high or critical                                                                                                                            |
| Recent advisory shapes | cross-tenant access, host compromise through Compose validation, SSRF, an authenticated RCE, and an unauthenticated deploy trigger through a webhook HMAC bypass with a null secret (2026-06-25) |

Reading: very active and widely used, but **one person writes most of it** (bus factor of about one, **inference**
from the commit share), and the advisory rate is high. Several advisories are multi-tenant issues that matter less to a
one-team install; the webhook, RCE and Compose ones matter to us. Funding: the repository carries no `FUNDING.yml`; the
paid Cloud plan is the visible revenue (**not verified** beyond that).

## What it runs for us, and what it lacks

| Workload                                  | Fit                  | Note                                                                                                                                                        |
| ----------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A long-running Node webhook receiver      | Good                 | A container with a health check, restart policy, rolling updates and drain (`rolling_update_drain_seconds`, `stop_grace_period` in the applications API).   |
| Static docs site                          | Possible             | A `static` build pack exists. We gain nothing over Cloudflare's CDN (**inference**).                                                                        |
| Previews per pull request                 | Yes, own model       | `/applications/{uuid}/previews` keyed by the pull request number; see the mapping below.                                                                    |
| Databases                                 | Yes                  | PostgreSQL, MySQL, MariaDB, MongoDB, Redis, KeyDB, Dragonfly, ClickHouse, with scheduled backups. We use none of them (storage is Neon, only where needed). |
| Scheduled jobs                            | Yes                  | `scheduled-tasks` on an application, instead of Vercel's `crons` in `vercel.json`.                                                                          |
| Edge execution, global points of presence | **No**               | One server in one region. A Worker or a function runs close to the sender; Coolify does not.                                                                |
| Spend cap, instant scale-out              | **No**               | A fixed server: the cost cannot surprise us, but a burst queues instead of scaling (Sentinel's spend cap requirement from #945 is met by construction).     |
| Operating the server itself               | **Not ours to skip** | Patching the OS, Docker and Coolify, backups of Coolify's own state, disk, monitoring. Cloud plan removes only the control plane's part of this.            |

## The API and how `deployment` maps onto it

Source: the generated OpenAPI file (`openapi.json`, `v4.x` branch of the repository, read 2026-12-09, 331 operations) and
the [authorization](https://coolify.io/docs/api-reference/authorization), [permissions](https://coolify.io/docs/api-reference/permissions)
and [overview](https://coolify.io/docs/api-reference/api/) pages. The branch may list endpoints newer than the release an
instance runs, so the plugin must read `GET /version` and the first experiment must check each call it relies on
(**not verified against a running instance**).

**Auth.** `Authorization: Bearer <id>|<secret>`. The base URL is `https://app.coolify.io/api/v1` on Cloud and
`https://<your-domain>/api/v1` self-hosted, where an administrator must first enable the API (and may set an IP
allowlist). A token belongs to the user and team that made it, has an expiry chosen at creation, and carries
permissions: `read`, `read:sensitive`, `write` (no delete), `delete`, `deploy` and `root`. It can be limited to selected
projects, environments or resources, and a limited token reaches only `/applications`, `/services`, `/databases`,
`/projects`, `/deploy`, `/deployments`, `/resources`, `/version` and `/vulnerabilities`. A token never exceeds its owner.
Scope is not a server boundary: a `write` token can deploy containers with host mounts or privileged access, so it can
reach any server that runs a resource in its scope.

| `Deployment` method (capability)            | Coolify call                                                                                                            | Gap                                                                                                                                                                               |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `listProjects()`                            | `GET /applications` (an application is what Vercel calls a project)                                                     | Coolify's own "project" is a folder of environments; the plugin treats the **application** as the unit.                                                                           |
| `ensureProject({ name, repo, ... })`        | `GET /applications`, then `POST /applications/dockerimage` (or `/public`, `/private-github-app`, `/private-deploy-key`) | Needs ids the capability does not carry: `project_uuid`, `server_uuid`, an environment, a destination. They become plugin options.                                                |
| `updateProjectSettings()`                   | `PATCH /applications/{uuid}`                                                                                            | The settings vocabulary (build command, root directory) differs; map the few fields we use.                                                                                       |
| `listEnvVars(projectId, target)`            | `GET /applications/{uuid}/envs`                                                                                         | `target` has two values in Coolify, not three: a variable is for production or, with `is_preview`, for previews. `development` has no meaning.                                    |
| `setEnvVar(projectId, target, name, value)` | `PATCH /applications/{uuid}/envs/bulk` (`key`, `value`, `is_preview`, `is_literal`, `is_shown_once`) or `POST .../envs` | Whether bulk `PATCH` creates a missing key is **not verified**; the plugin must list first, then create or update. Values are read back only with `read:sensitive`.               |
| `triggerDeployment({ branch, target })`     | `POST /deploy?uuid=...` (`force`, `pr`, `cancel_previous`)                                                              | A git-based application builds on the Coolify server; an image-based one deploys a tag. The capability's `branch` has no meaning for an image.                                    |
| `getDeployment(id)` / `latestDeployment()`  | `GET /deployments/{uuid}`, `GET /deployments/applications/{uuid}`                                                       | `status` is a free string (queued, in progress, finished, failed, cancelled were seen in docs examples, **inference**); map it to `DeploymentRecord.status` and test every value. |
| `deployFunction(projectId, files)`          | **None.** Coolify has no "upload these files and deploy" endpoint.                                                      | The biggest gap. Sentinel's `.vercel-deploy` staging does not carry over: the replacement is an image built in CI and deployed by tag (section Sentinel).                         |
| `listPreviewDeployments(projectId, branch)` | `GET /applications/{uuid}/previews`                                                                                     | Previews are keyed by pull request number; our `<repo>-pr-<n>` alias is parsed into it.                                                                                           |
| `deletePreviewDeployments(ids)`             | `DELETE /applications/{uuid}/previews/{pull_request_id}`                                                                | Needs the `delete` permission, which the deploy token should otherwise not hold. A preview is removed by number, not by deployment id: adapt the ids.                             |
| `ensureCustomDomain()` / `listDomains()`    | `PATCH /applications/{uuid}` (`domains`), `GET /applications/{uuid}`                                                    | There is no verification record to hand to `dns`; the record to create is an A record to the server (or a CNAME to a tunnel). `expectedDomainRecord()` returns it.                |
| Logs (`doctor`, none today)                 | `GET /applications/{uuid}/logs`, preview logs                                                                           | Needs `read:sensitive`. Not part of the capability today.                                                                                                                         |

Coolify also exposes an Axiom log drain per server (`PATCH /servers/{uuid}/log-drains`: `is_logdrain_axiom_enabled`,
`logdrain_axiom_dataset_name`, `logdrain_axiom_api_key`), a Cloudflare integration token that syncs zones, and a
Cloudflare Tunnel setting. We would not use the DNS integration: `setup` already owns DNS through the `dns` capability,
and two writers for one zone is the failure `doctor dns` exists to catch.

### Git integration

Four ways, per [the GitHub overview](https://coolify.io/docs/applications/ci-cd/github/overview) and the
[GitHub App guide](https://coolify.io/docs/applications/ci-cd/github/setup-app) (read 2026-12-09): public repository,
deploy key, **a GitHub App that Coolify creates** (Contents, Metadata and Email read, always; Pull requests read and
write for previews; Deployments read and write from v4.7.0; webhook events push and pull request, sent to
`/webhooks/source/github/events` with a secret), or GitHub Actions building an image first. A Coolify GitHub App would be a
**fourth App** next to Sentinel's production, preview and dev Apps, with its private key kept by Coolify, outside our
vault and outside `doctor github-app`. The image path needs no GitHub App at all, which is another reason to prefer it.

### Tokens: how a Coolify token fits `doctor tokens`

- A `PluginToken` entry (`HOLOCRON_COOLIFY_TOKEN`, bare `COOLIFY_TOKEN` as fallback, keyring service `coolify`) with an
  `EXPECTED` permission set, as the Vercel plugin does. The instance URL (`HOLOCRON_COOLIFY_URL`) is not a secret and goes
  through `resolveValue()`.
- Expected permissions for the deploy layer: `read`, `write`, `deploy`; **not** `delete`, `root`, `read:sensitive`; scoped
  to the Sentinel project. A probe proves it: `GET /projects` answers 200 (the docs name it as the test for a scoped
  token) and `GET /api/v1/team` answers 403.
- **No minting and no revoking.** I found no endpoint that creates or deletes an API token (the file lists
  `/security/integration-tokens`, but those are Cloudflare's, not ours). A maintainer makes the token in the dashboard,
  with an expiry, so `mintToken` and `revokeToken` are left out and the rotation row stays manual.
- **No lifetime read.** I found no `GET` that returns the token's own expiry, so `tokenLifetime()` has nothing to call and
  `doctor tokens` would report the rotation as skipped, not failing, as the Vercel plugin does when a token cannot read
  itself. A calendar entry replaces it (**gap**).
- Forbidden layers: the token reaches production configuration, so it belongs in the `ci` and `local` layers only and is
  declared `forbiddenLayers` for the rest (#2825).

## What a `holocron-plugin-coolify` would implement, and what else changes

Per package, assuming the image-based design below. Sizes are rough estimates (**inference** from the Vercel plugin's
381-line `deployment.ts` and the 600-line `vercel-client`), for one person who knows the repository.

| Package or area                                          | Change                                                                                                                                                                                                                                  | Size          |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `clients/coolify-client` (`@theholocron/coolify-client`) | New: `applications`, `envs`, `deploy`, `deployments`, `previews`, `projects`, `servers` (version, health) groups on `@theholocron/http-client`; types for the response shapes; tests with `stubFetch`.                                  | 1.5 to 2 days |
| `plugins/holocron-plugin-coolify`                        | New: `auth.ts`, `rest.ts`, `capabilities/deployment.ts` (the table above), connection and token probes, `tokens`, `index.ts`. No `deployFunction`, no `mintToken`.                                                                      | 3 days        |
| `cli/cli` capabilities                                   | Probably none. A `deployImage` method (deploy a tag) would be a new optional `Deployment` member if the maintainers want it typed; otherwise `triggerDeployment` carries the tag. A design call.                                        | 0.5 to 1 day  |
| `cli/cli` `deploy`, `sync secrets`, `resolveApp()`       | `deploy <app>` calls `runDeployFromFiles()` today; an image app needs a `runDeployImage()` path. `sync <app>` is unchanged: it calls `runSecretsSync()` with a `projectId` and `targets`, which map to an application and `is_preview`. | 2 days        |
| `apps/sentinel`                                          | A Node entry that serves `handleWebhookRequest` over `http`, a Dockerfile, a health route, graceful drain on `SIGTERM`; `vercel.json` crons become Coolify scheduled tasks or Actions schedules.                                        | 3 days        |
| `ci/workflows`, `.github/workflows`                      | `deploy-sentinel.yml` builds the image, pushes it to a registry, then calls `holocron deploy sentinel --env prod`; `deploy-preview.yml` opens or deletes a preview by pull request number.                                              | 2 days        |
| `docs`, `AGENTS.md`, `docs/agents/architecture`          | Plugin page, `tokens.mdx`, `environment-variables.mdx`, `capabilities.mdx`, an operating runbook, the spec's move to `docs/wiki/specifications/`.                                                                                       | 1 day         |
| `templates/`                                             | None to start. A `new repo` template that deploys to Coolify is a separate, later decision.                                                                                                                                             | 0             |

**Total: about 13 to 15 working days.** `holocron.config.ts` of the app gains `providers.deployment: ["coolify", {...}]`
with `url`, `serverUuid`, `projectUuid`, `environmentName`. The `deployment` capability is single, so an app picks Vercel
or Coolify, not both.

**What ships first** (each step is useful and can stop there):

1. `@theholocron/coolify-client` and a **read-only plugin**: connection probe, token probe and `doctor tokens` row,
   `listProjects`, `listEnvVars`, `latestDeployment`, `getDeployment`. No production risk; it proves the auth and scope model.
2. `setEnvVar`, `triggerDeployment` and `sync secrets` against a throwaway application.
3. Previews and cleanup.
4. Only then Sentinel's container and workflows, and only if the experiment below argues for it.

## Sentinel: replace, add, or leave

**Today.** A GitHub App webhook receiver on Vercel (`api/webhook.mjs`, `maxDuration` 300): it verifies the signature,
answers `202` at once and runs the work inside Vercel's `waitUntil` (`handleWebhookRequest(request, env, { waitUntil })`,
`runDeferred()`); production, preview and dev instances each serve repositories whose default branch they name
(`SENTINEL_DEFAULT_BRANCH`); a quota reserve (`QUOTA_RESERVE` 1,500) protects the checks that gate merges; five cron
paths call `api/scheduled.mjs`. The team is on Vercel Pro (settled in #2520).

**On Coolify, as a long-lived container, this changes:**

| Concern                         | Effect                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `waitUntil` and `maxDuration`   | Gone. The handler answers `202` and keeps running; no 300 second ceiling. Work in flight is lost when the process stops, so a deploy must drain (`stop_grace_period`) and a crash loses what was running (Vercel instances can also end mid-work, but rarely).                                                                                   |
| Cold reads                      | A real gain. The long Sentinel note in `AGENTS.md` records that 47% of the first shadow run's calls were cold reads of the `.holocron/` tree on new serverless instances. A process that stays up keeps those caches and the quota counters (`utils/github-quota/`) between deliveries.                                                          |
| Uptime and the 10 second window | **A loss.** GitHub waits about 10 seconds for the answer; while the box is down every delivery fails, and GitHub does not resend by itself (**inference** from GitHub's documentation; `redeliver webhooks` exists in the CLI but a person or a job must run it). Vercel has no single box to lose.                                              |
| Restart behaviour               | Docker's restart policy and Coolify's health check restart a crashed container in seconds. A host reboot, a full disk or a bad Coolify update is the new failure class.                                                                                                                                                                          |
| Preview instance model          | Unchanged in logic: `SENTINEL_DEFAULT_BRANCH` is an environment variable, so a second Coolify application (own GitHub App, own `preview` secrets) replaces `sentinel-preview`. The per-PR build previews map to Coolify previews.                                                                                                                |
| Secrets                         | `sync secrets` writes the same allow-listed keys to Coolify's environment variables (`repo.secrets.deploy` stays the fail-closed list). Values then sit in Coolify's database on our server instead of Vercel's (encrypted at rest with the instance key, **inference**; back up `/data/coolify/source/.env`, the doc's one backup instruction). |
| Logging                         | Unchanged: `@theholocron/observability` ships to Axiom from the process (dataset per service per environment, ADR-0019) and to Sentry. Coolify's own Axiom log drain is an optional second path.                                                                                                                                                 |
| Build and deploy                | `deployFunction` has no counterpart. Build an image in CI (`ci.release` already runs there), push to a registry, deploy by tag. Building on the Coolify server would take CPU from the linting Sentinel does in process.                                                                                                                         |
| Monitoring                      | Checkly checks (`.holocron/monitoring.ts`) keep working against the hostname. They become the **only** external proof the box is up, so they matter more.                                                                                                                                                                                        |

**Verdict: add, do not replace, and only as an experiment.** The sensible shape, if it ever happens, is to run **one**
instance (the dev or the preview one) on Coolify first, keep production on Vercel, and decide on measurements.

## Comlink: leave

Comlink is a stateless Cloudflare Worker: verify an HMAC, format an embed, post to Discord, answer within 8 seconds.
It has no state, no build step beyond one bundled file, and Cloudflare's price is $5 per month for the Paid plan or
nothing on the Free plan (100,000 requests per day, 10 ms of CPU per invocation) per
[Cloudflare's pricing page](https://developers.cloudflare.com/workers/platform/pricing/), read 2026-12-09. Its plan today
is **not recorded in the repository** (unknown; a relay of a few alerts a day sits inside Free).

A container would cost more, answer from one region instead of the edge, and, worse, **put the alert relay on the thing it
reports on**: if the Coolify server is down, Sentry, Cloudflare and Dependabot alerts that would say so go nowhere. Comlink
is the right shape for a Worker. No change.

## Council: no role

`apps/council` is a private Obsidian plugin for the ideas vault. It builds to `dist/main.js` and `manifest.json`, is
installed by hand (`holocron setup council --vault <folder>`) and, when you file an idea, runs `holocron sync ideas --yes`
on the desktop through the user's own shell. It is not a deployed service, has no URL and takes no webhook; `deploy
council` and `sync council` already answer "nothing to do". Coolify has no role. A hosted filing endpoint would let a
phone file ideas, but the vault is local (iCloud) and a server cannot reach it, so even that is not a use for hosting.

## Other things we deploy

- **The docs site** deploys with the `deployment` provider the docs preset names, Cloudflare, and `deploy-docs`. A CDN
  with free static hosting is the better fit; no change.
- **Templates and `new repo`.** A generated repository chooses its own deployment provider. A Coolify option is a possible
  later template variant, not a reason to build now.
- **`dagobah` and `holocron dev`.** Local development and the Cloudflare tunnel for a dev Sentinel are unaffected;
  Coolify offers nothing for them (**inference**).
- **Previews per pull request** for Sentinel (`sentinel-pr-preview`, `check-preview`) map to Coolify previews. For an
  image-based application a new preview needs a `docker_tag`, which the CI job already knows.

## Cost

Numbers are the published list prices read on 2026-12-09, excluding tax. **What we pay today is not in the repository**:
the team is on Vercel Pro (#2520), but the seat count, the usage over the included credit and the Cloudflare plan are
unknown, so the comparison uses the list price of one seat and says so.

| Option                                                                   | Monthly                                                                                                                                                                                | Source                                                                    |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Vercel Pro today                                                         | **$20 per developer seat** with a $20 included credit; usage past it is metered (Active CPU from $0.128 per hour); default spend budget $200, with an optional automatic pause at 100% | [vercel.com/pricing](https://vercel.com/pricing)                          |
| Cloudflare Workers (Comlink)                                             | $0 on Free, or $5 minimum on Paid                                                                                                                                                      | [Cloudflare](https://developers.cloudflare.com/workers/platform/pricing/) |
| Coolify self-hosted, software                                            | $0                                                                                                                                                                                     | [pricing](https://coolify.io/pricing)                                     |
| A server for it (Hetzner Cloud, 2 vCPU, 4 GB, 80 GB NVMe, 20 TB traffic) | **EUR 16.99** (Helsinki) to **EUR 19.99** (Nuremberg), billed monthly and capped per month; the 2 vCPU and 2 GB size is EUR 9.99 to 11.99                                              | [Hetzner](https://www.hetzner.com/cloud/regular-performance)              |
| Coolify Cloud control plane (optional)                                   | **$5** base for 2 servers, $3 each beyond; annual billing -20%                                                                                                                         | [pricing](https://coolify.io/pricing)                                     |
| Backups of Coolify's state and volumes                                   | a few euro for object storage or a snapshot, **estimate** (not a quoted price)                                                                                                         |                                                                           |

**Comparison, Sentinel only.** Today about $20 per seat plus usage over the credit. On Coolify: about EUR 17 to 20 for a
4 GB server (2 GB is the documented minimum for Coolify alone, and Sentinel lints in process, so 4 GB is the starting
point, **inference**), plus $0 or $5 for the control plane, plus a few euro of backup: **roughly $20 to $30**. That is the
same order of magnitude, and it only removes the Vercel line if **nothing else** keeps the Pro team (webhook relay for
Vercel events in Comlink, the preview project and the sentinel monitor all assume it). The Hobby plan, which hit its
limits in 2026-10 (#945: 75% of the 4 Active CPU hours), is no option for a team that already moved to Pro.

What the server price does buy is a **fixed bill**: no metered Active CPU, no deploy credits (the exhausted-credit pitfall
that ended the Netlify idea), no spend surprise. That was #945's requirement, and a flat server meets it more directly than
Vercel's pause does. It is a benefit, not a saving.

## Operating burden of self-hosting

Who runs it: the maintainer, alone (**inference**; there is no second operator in the repository). Per month, rough:

- **Updates.** Coolify releases a patch every few days and had 70 security advisories in 2026, 45 high or critical, including
  an unauthenticated deploy trigger and an authenticated RCE. Staying on the stable channel and applying releases
  within days is part of the job, and so is the host OS and Docker.
- **Backups.** The documentation names one thing to keep: `/data/coolify/source/.env` (with `APP_KEY`). A restore plan for
  the Coolify database, volumes and the proxy configuration is ours to write and to test.
- **Uptime.** One server, one region, no failover. Sentinel gates merges; a one-hour outage blocks every pull request's
  checks until the deliveries are replayed. Needs an external check (Checkly, already in use), an alert route that does not
  depend on the same box (Comlink on Cloudflare, which is why it must stay there), and a drill for `redeliver webhooks`.
- **Security.** The API is on the internet unless limited by an IP allowlist; the server holds production secrets and a
  token that can deploy privileged containers on it. Firewall, SSH keys, password logins turned off, a closed dashboard
  port behind a tunnel or allowlist.
- **Time.** My estimate is 2 to 4 hours a month in steady state and a bad day a few times a year (**inference**, not a
  measurement), on top of the 13 to 15 days to build it. The experiment below exists to replace this guess with a count.

Coolify Cloud removes the control plane's updates and backups, not the server's, and puts the control plane (which can
deploy to our server) in someone else's hands.

## Risks

1. **A single operator and a single server** carry a merge-gating service. Mitigation: keep production on Vercel until the
   experiment says otherwise.
2. **Security record.** A high advisory rate and a deploy-trigger bypass in the webhook path; the API and dashboard must not be
   open to the internet at large.
3. **Bus factor** of the project (about 78% of commits from one author among the top 100) and the history of fast, breaking
   `v4` changes (the nightly channel "can include breaking changes").
4. **API drift.** The reference is generated from the development branch; a plugin must read `GET /version` and fail
   closed on an unknown shape.
5. **Capability mismatch.** `deployFunction`, preview ids and the three-value `target` do not fit. A plugin that pretends
   they do hides the difference; it should omit `deployFunction` and document the rest.
6. **Token reach.** A `write` token can deploy privileged containers on the server. Scope to one project, no `delete`,
   `root` or `read:sensitive`, and keep it out of the layers that do not deploy.
7. **A fourth GitHub App** if the Git path is used; avoided by the image path.
8. **Effort that does not pay back**: about three weeks of work for no saving (cost section).

## Recommendation: defer

1. **Defer the plugin.** Record this spec and revisit on a trigger: Vercel raises the price or cuts a limit that hurts us,
   the Pro seat is no longer needed anyway, or the experiment below is a clear win.
2. **Drop Council and Comlink from the question** (no role; wrong shape).
3. **Run the experiment**, which costs a server and a few hours, not a plugin.
4. If it succeeds, build in the order of "What ships first", and write the operating runbook before production moves.

Not building it is a decision with a price: the "way out if a vendor changes its terms" that #3135 asks about is
already partly there, because Sentinel's handler is web-standard (`handleWebhookRequest`) and `holocron dev serve`
already runs it from a plain Node server. **A one-page exit plan** (the entry, a Dockerfile, a list of the secrets the
allow-list names) is a cheaper insurance than the plugin and can be part of the experiment.

## First experiment (time-boxed to two weeks, no plugin)

Goal: measure whether a long-lived Sentinel on a small server is better, and what it costs in attention.

1. A throwaway 4 GB Hetzner server, Coolify installed by hand, the API off, the dashboard behind an allowlist or a tunnel.
2. Sentinel's **dev instance** (its own GitHub App and `SENTINEL_` secrets) built as an image by hand and run as an
   image-based application behind a hostname on the org's zone; **production stays on Vercel**. No secrets in the spec or the
   shell history: they come from the `dev` vault layer.
3. Measure for two weeks: time to `202` (p50, p99) from the structured log; deliveries lost during a forced restart and a
   forced reboot and how long `redeliver webhooks` took to recover them; memory and CPU while a full pull request is checked;
   how many times a cold `.holocron/` read happened compared with the function; hours spent on updates and fixes.
4. Verify each API call in the mapping table against the running version, and record the status strings of
   `GET /deployments/{uuid}`.
5. **Decide** with these thresholds: `202` p99 under 1 second, nothing lost that `redeliver` could not recover, under
   3 hours a month of attention, and a visible drop in cold reads. If all hold, schedule part 1 of "What ships first".
   If not, close the question and keep the exit plan.

## Verified and not verified

Verified from sources, 2026-12-09: Coolify pricing page; the permission model; the endpoint list (the OpenAPI file); the
GitHub App permissions; the requirements page; the repository statistics and advisories (GitHub API); Vercel, Cloudflare
and Hetzner list prices; the repository's own Sentinel, Comlink, Council and `deployment` code and specs.

**Not verified:** any behaviour on a running Coolify instance (nothing was installed, by design); whether bulk `PATCH
.../envs/bulk` creates missing keys; the exact deployment status strings; that an API token cannot be minted, revoked or
asked for its expiry (I found no endpoint, I did not prove there is none); how Coolify stores environment values;
GitHub's behaviour on redelivery; the Cloud plan's FAQ terms (the page content for them was empty); the Hetzner price
including VAT and its CPX02 availability; **what we pay Vercel and Cloudflare today** (not in the repository).

## Open questions for the maintainer

1. What is the current Vercel invoice (seats and usage) and the Cloudflare plan? They decide whether the comparison has any
   saving to find.
2. Is "independence from Vercel" a goal in itself, or only a way out, which the exit plan already gives?
3. Should the `Deployment` capability grow a typed `deployImage` (a tag), or should image deploys ride on
   `triggerDeployment`?
4. Would you run a server (patching, backups, on call for it) for a service that gates merges, or only for the dev instance?
