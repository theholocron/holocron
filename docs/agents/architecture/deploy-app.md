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
domains whose branch has no open pull request; it deletes nothing. `deploy-preview.yml` gives the `Deploy preview` and cleanup steps `HOLOCRON_CLOUDFLARE_TOKEN` (the secret of that name, else `CLOUDFLARE_API_TOKEN`); scope it to DNS edit on the preview zone only, never the production zone, because the deploy step runs the pull request's build scripts (the exposure `VERCEL_TOKEN` already has). A cleanup with no token skips the teardown of the host and record the same way. Files-source apps are not covered. Not verified against live
Vercel or Cloudflare.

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
