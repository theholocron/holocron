---
id: SPEC-0112
status: accepted
issue: theholocron/holocron#2659
blocked-by: []
related:
  - theholocron/holocron#2203
  - theholocron/holocron#2608
  - theholocron/holocron#2657
discussion:
  url: https://discord.com/channels/1303969001822486568/1576111230563786893
---

# A separate preview Sentinel instance

## Problem

Sentinel is the GitHub App that posts a pull request's checks, including `validate:config`, which validates a repository's
`holocron.config.ts` against the astromech registry bundled into the deployed Sentinel. This repository's default branch is
`alpha`, so its pull requests are judged by whatever Sentinel is running, and that is production:

- A registry change on `alpha` (a new task id) fails the config check on every pull request that lists it until Sentinel is
  redeployed, and a change in a package Sentinel bundles (`cli/cli`, `cli/astromech`, `cli/kyber`, `cli/datapad`) triggers no
  deploy at all.
- The only automatic deploy of `alpha` code is Sentinel's own `deploy` task (`apps/sentinel/holocron.config.ts`,
  `with: { on: "release", channel: "alpha" }`), which runs `pnpm run deploy`, and that script deploys with
  `--target production` to the project `sentinel`. So `alpha` code reaches the production servers on release. That is the
  thing to stop, not to extend.
- `--env preview` of `deploy <app>` and `sync <app>` (#2608) reads the `prod` vault layer (`parseAppEnv()`), so a preview
  deploy would carry production secrets.
- A deploy that starts while a release is publishing reads some `alpha` tags before the release and some after, and Vercel's
  install fails (#2657, fixed by #2658; it applies to this deploy too).

## Decided

Decided with the maintainer on 2026-11-27 and 2026-11-28.

- **Nothing is shared with production.** The preview instance has its own Vercel project (`sentinel-preview`), its own GitHub
  App (`sentinel-preview`) and its own secrets. Production keeps its project, App and deploy and is never given `alpha` code
  by automation.
- **A `preview` layer.** `ENVIRONMENT_LAYERS` (`local`, `dev`, `ci`, `prod`) gains `preview`, whose Environment is
  `<org/repo> - preview` (`layerEnvironment()`, the one place that name is built). There is **no fallback to `prod`** and no
  `inherit` list: a value the instance needs is in the `preview` Environment, or the deploy stops with a missing-secret
  failure before anything is sent. `local` over `dev` is a different thing (a developer's own machine) and is not copied.
  `parseAppEnv()` returns the `preview` layer for `--env preview`, so `sync sentinel --env preview` reads the preview
  Environment and the deploy filter (`repo.secrets.deploy`) has its own entry for `layer: "preview"`.
- **The name `preview` means this instance.** In prose it is "the preview instance". It is not the per-pull-request Vercel
  preview deployment that the `deploy-preview` and `check-preview` tasks make; those tasks are not changed here.
- **Routing is by the repository's default branch.** Both Apps are installed on every repository, and each instance serves
  the repositories whose default branch it names, `SENTINEL_DEFAULT_BRANCH` (`alpha` for the preview instance, `main` for
  production). A delivery about any other repository is answered `handled: false` and does nothing; an organization event
  (role sync) names no repository and is always served. A repository is judged by exactly one instance, a new `alpha` or
  `main` repository routes itself, and nothing is listed by name. This replaces an earlier decision to route by which App is
  installed where: production is installed on all repositories, GitHub cannot install an App on "all but one", and listing
  the others by hand means every new repository has to be added to the right App. Unset, an instance serves everything (the
  setting is what takes this repository, whose default branch is `alpha`, off production). Production must be given
  `SENTINEL_DEFAULT_BRANCH=main` and redeployed before the preview App is installed here, or both judge the repository.
  This is the epic's "reads the preview instance for pull requests to `alpha`".
- **Deploy on `workflow_run`.** A hand-maintained workflow (`deploy-sentinel-preview.yml`) runs after the `release` workflow
  finishes a push to `alpha` successfully, so the release has published every package before the deploy reads the tags
  (#2657 makes the lookup retry as well). It has its own concurrency group and runs `holocron deploy sentinel --env
preview` on every such release (built as a plain run, with no changed-paths filter: a deploy is cheap and idempotent). It
  is not a registry task, because Sentinel's config check reads the registry of the deployed Sentinel, so a new task id would
  fail `validate:config` until a deploy knew it.
- **Production deploys itself from `main`, and only from `main`.** Sentinel's release-time `deploy` task (`on: release`,
  `channel: alpha`) ran `pnpm run deploy`, which deploys with `--target production`: alpha code reached production on
  release. The task is removed. A second hand-maintained workflow (`deploy-sentinel-production.yml`) runs after the `release`
  workflow finishes a push to `main` and calls the same `deploy-sentinel` job the manual run uses, passing the release commit
  (`workflow_run` runs the default branch's copy of the file, so the commit to deploy is an input, not the checkout's default).
  The path trigger on a push to `main` that touches `apps/sentinel/**` (`ci.deploy-sentinel.yml`) is dropped: it deployed
  before the release had published the bundled packages. `workflow_dispatch` stays, as the way to re-run a deploy by hand.
  Both runs share the `sentinel-deploy` concurrency group, so two never overlap. Because `alpha` reaches `main` only when a
  stable release is cut, production runs stable code and the preview instance runs `alpha`. The `deployed/<package>` marker
  tags of `deploy on-release` are not written for it: a release the deploy missed is made up by dispatching it by hand.
- **A production deploy waits for an approval.** The one production deploy job (`ci/workflows/deploy-sentinel.yml`, run by
  hand and by the `main` workflow) declares a GitHub Environment, `sentinel-production`, with required reviewers, so the job
  stops at "waiting" until a reviewer approves it. A rejected or unanswered deploy fails the job and deploys nothing. The
  Vercel token the deploy uses is a secret of that Environment, so no other job can read it. **The Environment, its
  reviewers and its secret must exist before the first run:** GitHub makes a missing Environment on first use, with no
  reviewers, which would let the job through. The preview instance has no gate. The repository is public, so required
  reviewers are available. Not built: `setup` setting the reviewers (the `environments` capability may not carry them), so
  they are a human step.
- **The instance whose App holds this repository's installation runs the crons.** `/api/scheduled` dispatches a workflow
  (`sync-incidents` and the others, #2609) through "the App's installation on `SENTINEL_REPO`", so the App that is installed
  on this repository is the only one that can. An earlier version of this spec left the crons with production; that does not
  survive routing by installation, because taking the production App off this repository would make every cron answer "no
  installation" and the Checkly heartbeats would alert again. So the `crons` option of the `deployment` options names the
  instance that runs them (`"production"` by default; Sentinel sets `"preview"`): its payload keeps `crons` in `vercel.json`,
  the other's leaves them out so Vercel does not call an instance that cannot dispatch, and only that instance takes
  `CRON_SECRET` in its `repo.secrets.deploy` entry. Sentinel's production `deploy` script is now `holocron deploy sentinel
--env production`, which stages that payload without the crons. Order matters when moving the installation: give the
  preview Environment its `CRON_SECRET`, sync and deploy it first (both instances then dispatch for a while, which is safe:
  the workflows' `concurrency` groups keep two runs from overlapping), then move the installation, then redeploy production.
- **`setup` makes what an API allows.** The Vercel project, its domain and the DNS record come from `setup` and the plugins
  that already do this for production, beside the production project and idempotent. The App, its installation and its
  permissions are what no API completes: they are human steps, and `doctor github-app` skips the preview App's row until its
  Environment exists.

## The instance declaration

Today the project name is the app folder's name (`--project-id sentinel`) and the domain is the app's one `deployment.domain`.
An app that has a preview instance declares it beside the production one:

```ts
deployment: ["vercel", { domain: sentinelHost, instances: { preview: { project: "sentinel-preview", domain: `sentinel-preview.${domain}` } } }],
repo: { secrets: { deploy: [{ layer: "prod", ... }, { layer: "preview", ... }] } },
githubApps: [ /* production */, { name: "Sentinel - preview", manifest: "apps/sentinel/github-app.manifest.json", layer: "preview" } ],
```

`deploy <app> --env preview` and `sync <app> --env preview` then address that instance: the project and domain it names (a
project is made if `setup` has not), the `preview` layer's secrets and a deployment made as that project's production
target, because the project holds nothing else. An app with no `instances.preview` keeps today's meaning of `--env preview`
(a Vercel preview deployment of its one project) until it declares one. The exact keys are settled in the implementation
pull request; this section fixes what they must express.

The GitHub App shares Sentinel's manifest file, which holds only the permissions and events; its name and webhook URL
(`https://sentinel-preview.<domain>/api/webhook`) are flags of `holocron new github-app`, which writes its id, key and
webhook secret to the private import file for the `preview` Environment. A `githubApps` entry with `layer: "preview"` makes
`doctor github-app` compare it like the others, and its row is a skip, not a failure, until that Environment exists. `setup`
does not make the App (GitHub's manifest flow needs a click) and has no row for it; the doctor's skip is the reminder. Later
(#2679, `tech-new-instance-command`) `holocron new instance` makes the App as one step of the chain, and the instance's
declaration gained `generate`, `values` and `copy`, which say where each of its secrets comes from.

## Not decided, left for later

- Whether the per-pull-request `deploy-preview` task should deploy into the preview project too. It uses the production
  project's Vercel preview target today, which holds production's variables; moving it is a separate change.
- A second Discord bot or Checkly checks for the preview instance. Its Environment can hold copies of the same values, by
  hand; monitoring a second hostname is not part of this.
- Who the reviewers are beyond the maintainer. (Settled since: each Sentinel instance deploys with its own Vercel token,
  held in its own GitHub Environment, `sentinel-production` with the reviewer and `sentinel-preview` with none, and each
  token is scoped to its project in Vercel. The repository-level token stays for `release`, `deploy-preview`,
  `check-preview` and `sync-secrets`, which read it.)

## Verification

Unit tests over injected IO: `parseAppEnv()` returns the layer for each environment, `layerEnvironment()` names the
Environment, the deploy filter and the missing-secret failure run before anything is sent, `deploy`/`sync` pick the project
and domain of an instance, the payload of the instance that does not run the crons has none, and `probe generated check` is clean for the new
caller. `doctor secrets` shows the `preview` column. **Not verified, and the maintainer's to run:** the Vercel project and
domain creation, that a project's own production deployment serves the domain, the App's permissions and installation, that
`workflow_run` fires after the release workflow, and the move of this repository's installation to the preview App.

## Rollout, in small pull requests

1. This spec.
2. The `preview` layer: `ENVIRONMENT_LAYERS`, `parseAppEnv()`, `sync`, `doctor secrets` and the token tables (`tokens.mdx` per
   layer, `PluginToken.expect`), docs and tests.
3. `instances.preview` in the config schema; `deploy <app>` and `sync <app>` use it; the staged payload without `crons` for the instance that does not run them (the `crons` option).
4. `setup` makes the project and domain; the manifest and `githubApps` entry; `doctor github-app` reads it.
5. Two hand-maintained workflows on `workflow_run` of the release (preview from `alpha`, production from `main`); Sentinel's
   release-time `deploy` task removed; the push trigger dropped from production's caller; the `sentinel-production`
   Environment on the production deploy job.
6. Human steps, in order: the `sentinel-production` Environment with its reviewers and the Vercel token as its secret (before
   the first run of step 5), the `preview` Environment in 1Password, `new github-app` and its installation, `setup`, `sync
sentinel --env preview`, the first deploy, a pull request's checks read from the preview App, then moving this repository's
   installation from the production App to it. (As built, the last step is not a move: both Apps stay installed on every
   repository and each serves the repositories whose default branch it names, `SENTINEL_DEFAULT_BRANCH`, so the
   production App is never taken off this repository.)

## Outcome

Built and running (2026-11-29, epic #2203). The preview instance is the `sentinel-preview` project at its own domain with
its own GitHub App, `preview` secrets layer and deploy token. It deploys after every `alpha` release (`workflow_run`),
runs the scheduled workflows (the App that holds this repository's installation dispatches them), and judges the pull
requests of the repositories whose default branch is `alpha`. Production deploys behind the `sentinel-production`
approval, its payload has no crons, and it serves the `main` repositories. Seen live: a pull request to this repository
got all of its Sentinel checks from the preview App and none from production's; the preview deploy and the approved
production deploy both ran green; the scheduled workflow kept starting after production's crons were removed. Still the
maintainer's to see: production's checks on one of the `main` repositories.

Two decisions changed on the way, and the sections above say what was built: routing is by each repository's default
branch and not by which App is installed where (GitHub cannot install an App on all but one repository, #2683), and the
crons follow the App that holds the repository's installation (#2681). The three Apps were renamed to the names
`holocron new instance` derives from their `githubApps` entries (`theholocron-sentinel`, `-dev` and `-preview`), and
Sentinel recognizes both the old and the new logins (#2706).
