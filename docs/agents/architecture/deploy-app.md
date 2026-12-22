# Deploying apps from git source (`deploy-app`)

**Git-source deploys and the `deploy-app` / `deploy-main` tasks** (#3355; the repository that needed them is
rando-id/rando.id, three Next.js apps on Vercel that Vercel builds from git, not bare functions). Two halves.

**The CLI.** `holocron deploy <app>... --env production|preview --ref <sha|branch>`. `deploy` takes more than one app
(`deploy [branch] [more..]`; `deployApp()` in `commands/deploy/deploy-app.ts` looks every name up first, so a misspelt one
deploys nothing, then deploys the apps one after the other and does not stop at one that errors; exit 1 if any did not succeed). An
app's `deployment` entry may set the option `source` (`appSource()`, `commands/app-source/`; `"files"` is the default and
Sentinel's build, stage and file upload are untouched, `"git"` is the new one, a `ConfigError` for any other value).
`runAppDeploy()` reads it after the app's plan: `git` with no `--ref` fails, and `files` with a `--ref` fails (a ref cannot
change what a checkout builds), both before the config is loaded. For `git` it still checks the project serves the
configured `domain` and then calls `runAppDeployGit()` (`commands/app-deploy-git/`): no build, no stage, one `runDeploy()`
per target (the existing git-source path: `Deployment.triggerDeployment`, which sends a full 40-character SHA as
`gitSource.sha` as well as `ref`, waits for `ready`, prints the URL). The target is `production` where `appInstance()` says
the instance is a production target (always for `--env production`, and for `--env preview` only with a declared
`instances.preview` project) and none for a preview of the app's one project; `previewKey` is `HOLOCRON_PREVIEW_KEY`, which
the provider tags a preview with (ignored for a named target). A re-run deploys the same commit again (the provider makes a
new deployment each time; the capability cannot list by commit). Not verified against live Vercel: that a SHA ref deploys
the commit with a rando-shaped project, and that a `gitBranch` domain serves an API-triggered deployment.

**A preview domain per pull request** (#3352, spec `tech-pr-preview-domains`). The `deployment` option `previewDomain`
(`<branch-slug>-<app>.<zone>`; `previewDomainPattern()` checks it, the Vercel plugin when it loads and the CLI where it is
used; `branchSlug()` and `previewHostname()` keep a label within 63 characters and the host within 253, a long branch ending
in a short hash) is read as `Deployment.previewDomain`. `runAppDeployGit()` with `HOLOCRON_PREVIEW_BRANCH` set and a
preview target calls `ensurePreviewDomain()` before the deployment (`ensureCustomDomain(..., { gitBranch })`, then a DNS-only
`upsertRecord` through the `dns` provider; no provider is a message; a failure fails the run, the deployment is still made; a `dns` provider with no token, an `AuthError` matched by `missingTokenReason()`, is a `skip` that warns, names `HOLOCRON_CLOUDFLARE_TOKEN` and leaves the record alone, and fails nothing)
and labels the deployment with the branch. Teardown extends `cleanup-preview` rather than adding a path: for a closed pull
request, `removePreviewDomain()` (with `--app` and `HOLOCRON_PREVIEW_BRANCH`, which `deploy-preview.yml` passes in the
environment, never on the command line) detaches the host and deletes the one `CNAME` of that exact name, only for a host
that `matchesPreviewDomain()` accepts, is attached to the project and is assigned to that branch (`listBranchDomains`,
`removeCustomDomain`, both optional on `Deployment`). `doctor dns` has a `dns-preview-domains` information row listing
domains whose branch has no open pull request; it deletes nothing. With no `source` provider in the config (a repo whose root config names none), a source that cannot list pull requests, or no token for the read, it cannot tell a leftover from a live preview, so the row is a skip that lists the domains as "not checked", never as left behind, and never a failure; any other error from the read still fails. `deploy-preview.yml` gives the `Deploy preview` and cleanup steps `HOLOCRON_CLOUDFLARE_TOKEN` (the secret of that name, else `CLOUDFLARE_API_TOKEN`); scope it to DNS edit on the preview zone only, never the production zone, because the deploy step runs the pull request's build scripts (the exposure `VERCEL_TOKEN` already has). A cleanup with no token skips the teardown of the host and record the same way. Files-source apps are not covered. Not verified against live
Vercel or Cloudflare.

**A preview that calls the pull request's own API preview** (#3420). The web and admin previews of a repository with an API
app are built with the API's address baked in (`NEXT_PUBLIC_*`), which came from one Preview-scope value, so every pull
request called the preview of `main`. `runAppDeployGit()` with `previewApi` (`HOLOCRON_PREVIEW_API_ENV`, the variable, and
`HOLOCRON_PREVIEW_API_APP`, the API app, read in `deploy-app.ts`; the workflow's `api-url-env` and `api-app`) calls
`ensurePreviewApiEnv()` before the deployment: `Deployment.setBranchEnvVar(project, name, "https://" + previewHostname(
pattern, { branch, app }), branch)`, a Preview-scope variable with the Vercel `gitBranch` of the pull request (type
`encrypted`; `env.setBranch()` in `@theholocron/vercel-client` reads first, changes the branch's own variable or makes it,
and rereads on a `409`). It is made from the pattern and the branch alone, so nothing waits for the API preview, and a
web preview built first answers once the API is deployed. A pattern with no `<app>` is refused (the host would be the app's
own). With the app left out (the pull request lacks `api-label`) `removePreviewApiEnv()` removes the branch's value instead,
so removing the label takes effect on the next deploy, not on `unlabeled` (the thin callers do not listen for it), and
adding it deploys again because `deploy-preview.yml`'s `if` accepts a `labeled` event for `api-label`. `cleanup-preview
--api-env <name>` removes the branch's variable once the pull request is closed (also when no preview is left), and a
failure of either step fails the run, the deployment still being made. Only Preview with a `gitBranch` is written; production
and the unscoped Preview value are never touched. Not verified against live Vercel: that a deployment made through the API
from a commit SHA with `meta`/`gitBranch` set picks up a branch-scoped Preview variable of that branch, and that
`NEXT_PUBLIC_*` branch variables are baked in by that build.

**The workflow.** One reusable, `ci/workflows/deploy-app.yml`, two jobs. `plan` (no Environment, so no approval is asked
for) decides whether there is anything to deploy and which commit: with no `release-sha` it deploys `ref` (else the caller's
commit); with `release-sha` (the `head_sha` of a finished `release` run) it checks out `release-branch` (default `main`) in
full and walks `git rev-list --first-parent --reverse <release-sha>..HEAD`, taking the unbroken run of commits whose subject
starts `chore(release):` at the front and deploying the last. The reason: the `release` reusable posts nothing a caller
can read, and a release that released pushes its `chore(release)` commits right on top of the commit it ran on, so "the
commit after it is a release commit" is "this run released". No release commit (nothing to release, the branch moved on, the
commit is no longer on the branch) is `deploy=false` with a notice and the deploy job is skipped. Inputs are checked
(`apps` plain names separated by single spaces, `target` `production` or `preview`, `ref` a SHA or branch name) and reach the
shell only through `env`. The logic is tested by running the step's script in temporary git repositories
(`ci/src/deploy-app.test.ts`). `deploy` is the job in `environment: ${{ inputs.environment }}`: that Environment's required
reviewers approve it once for every app, and its secret (`HOLOCRON_VERCEL_TOKEN`, `VERCEL_TOKEN` as the fallback) is the
job's alone. One deploy at a time per Environment (`deploy-app-<environment>`, never cancelled), 45 minutes for the apps one
after the other, `pnpm exec holocron deploy $APPS --env "$TARGET" --ref "$REF"` (so the CLI must be a dependency of the
repository).

**The tasks.** Two registry entries (`scope: repo`, `local: null`, group Delivery), because a repository has one caller file
per task (`generateWorkflowFiles()` keys files by task id) and flat ids are `<verb>-<object>`:
`deploy-app` (production: `workflow_dispatch` with a required `ref`, and `workflow_run` of `release` on `main`, success
and push only, the same guard as `deploy-sentinel-production.yml`) and `deploy-main` (`push` to `main`, and by hand;
`environment: preview`, `target: preview`). Their templates are `cli/astromech/src/templates/workflows/deploy-app.yml` and
`deploy-main.yml`; `deploy-app` is a `workflow_run` caller, so `withCacheMode()` caps its cache. A consumer writes
`{ name: "deploy-app", with: { apps: "api web admin", environment: "production" } }` and
`{ name: "deploy-main", with: { apps: "api web admin" } }` in `tasks`. The consumer creates, by hand, the GitHub
Environments (`production` with the maintainer as required reviewer and the Vercel token as its secret; `preview` with no
reviewer and the `preview` layer's token), or declares them in `repo.environments` and runs its own `setup`. The workflow
`name:` of the release caller must be `release` (it is, for the generated caller), because the `workflow_run` trigger
names it.

**A migration before the deploy** (#3383). An app's `deployment` option `migrate` (`{ run, env }`, `appMigrate()` in
`commands/app-migrate/`, a `ConfigError` for any other shape) names the command a deploy runs first and the variable that
command reads its target from. `runAppDeploy()` parses it with `source`, and after the domain checks calls the
`migrate` seam of its input (`deployApp()` binds `runMigrate()` to the workspace root, the process environment and
`--no-migrate`): once per app, before the build and stage of a `files` app and before the first trigger of a `git` app, so a
failing migration deploys nothing. `runMigrate()` runs `run` through `sh -c` (`spawnMigrate()`) with the inherited
environment plus `env` set to the value; the value is the variable `env` names in the environment of the run, else
`HOLOCRON_MIGRATE_VALUE`, and with neither the command is not run (a migration with no named target could pick a wrong
one) and the report fails. The value is never part of the command text, never printed or logged, and the carrier
`HOLOCRON_MIGRATE_VALUE` is not passed on. `--dry-run` prints the command and runs nothing. In the workflow, the
reusable's `migrate-secret` input names an Environment secret (`secrets[inputs.migrate-secret]`) that the `deploy` job
exposes as `HOLOCRON_MIGRATE_VALUE`, so the production run waits for the same reviewer approval before any migration
runs; the secret is written to that Environment by `sync secrets` from the layer that holds the target branch's pooled
connection string. One command and one value per run: a run that deploys several targets with different databases is
split by `--env`. The command is the repository's own config and is as trusted as a workflow step. Not verified against a
live database or a live Environment.

**A ready deployment is not a live one** (#3388; found deploying rando-id/rando.id, where Clerk's "Clerk DNS check is
incomplete" held a production domain back while the run printed `ready`). `runAppDeployGit()` calls
`checkDeployedDomains()` (`commands/app-deploy-domains/`) after each deployment that came back `ok`. For the `production`
target with a `deployment` option `domain`, it asks `checkDomainAssigned()` (`commands/app-domain-assigned/`) which
deployment that domain serves, through the optional `Deployment.domainDeployment(hostname)` (the Vercel plugin reads
`GET /v4/aliases/<domain>` through `@theholocron/vercel-client`'s `aliases.get()`; a 404 means no alias, `null`). The
provider assigns a domain while it builds, so the read is repeated, 5 reads 4 seconds apart by default
(`DomainWaitOptions`; `RunAppDeployGitInput.domainWait` replaces the clock in tests). When the domain still serves another
deployment, the deployment is read once more for `DeploymentRecord.checks` (the deployment's `checks`, name and state;
`failed` is the one that holds a domain back) and `DeploymentRecord.inspectUrl` (the API's own `inspectorUrl`, which carries
the team's slug; left out when the API gives none, never built by guessing), and `heldDomainMessage()` makes the failure
that `runAppDeployGit()` adds to the target's failures (so the app's report is `fail` and the exit code 1): the domain, the
deployment id, what the domain serves instead, each failed check, the page link and the fix, which is to read the check on
the deployment page (the API gives its state, not its message). **It never promotes or assigns the domain**: a promote
forces past the deployment checks and hid a real fault here. `preview` never reads the production domain (a preview is
staged by design); a preview labelled with the branch of a `branchDomains` entry reads those domains and only warns. A
provider with no `domainDeployment` is a skipped, dimmed line, not a failure; an unreadable alias fails the app.

**The run's summary** (#3388). `deployApp()` keeps going after a failed app (every app gets its turn; the run exits 1).
With more than one app named it ends, in a `finally` so that an app the run never reached because an error ended it is
named, with `summarizeDeploy()` (`commands/deploy-summary/`): one line per app (`deployed`, `failed`, `not reached`, and
`would deploy` or `nothing to deploy` for a dry run or an app with no deployment) and, when some apps are `ok` and others
`failed` or not reached, one line that the environment is now on mixed releases with the apps on the new commit and those
that are not. A single app prints no summary.

**`--no-cache`** (#3388). `deploy.args.ts` declares `cache` (boolean, default `true`, not global, as `migrate` is), so
`--no-cache` is `cache: false` and `deployApp()` passes `noCache: true`. `runAppDeploy()` refuses it for a `files` app
before the config is loaded (a `files` app is built here, so no provider cache exists); `runAppDeployGit()` hands it to
`runDeploy()` and the capability's `triggerDeployment({ noCache })`. The Vercel plugin turns it into `noBuildCache: true`
for `deployments.trigger()`, which sends `build: { env: { VERCEL_FORCE_NO_BUILD_CACHE: "1" } }` in the create-deployment
body. Not verified against live Vercel: that `build.env` is read for a `gitSource` deployment, that the aliases endpoint
answers for a hostname on the project's team, and that `inspectorUrl` and `checks` are present on
`GET /v13/deployments/<id>` for such a deployment.
