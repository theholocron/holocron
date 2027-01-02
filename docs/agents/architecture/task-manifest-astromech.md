# Task manifest → @theholocron/astromech

**Task manifest → `@theholocron/astromech`** (ADR-0009, epic #581). One
`tasks` array in `holocron.config` drives every workflow surface:
`holocron run` / `holocron run ci`, each repo's `.github/workflows/*.yml`
thin callers (`astromech.thinCallers()`, consumed by `holocron sync` /
`holocron setup`), `package.json` scripts, the linter set, the
branch-protection required checks (the aggregate and `DCO` in a repo with `ci.aggregate: actions|sentinel`, each required check as its own entry with `ci.aggregate: none`, as in holocron; #1613, #2748), and the reusable `workflow_call`
implementations pushed to `theholocron/.github`
(`astromech.reusableTemplates()`, consumed by `holocron sync github`; their
source files are in `ci/`, the `@theholocron/ci` package).
The sources are grouped by suite: `ci/workflows/<suite>/<leaf>.yml`, or `ci/workflows/<id>.yml` for a leaf in no suite.
`idFromSource()` (path to task id: `test/unit.yml` is `test:unit`) and `workflowFile()` (id to the flat generated
file: `test-unit.yml`) are the only place that mapping lives, exported from `@theholocron/ci` and `@theholocron/astromech`
(spec `ci-flat-task-vocabulary`, #1619). The reusables a repo contains are written to `.github/workflows` under the flat
names. `theholocron/.github` holds no copy of them: `sync github` pushes only `tag.yml`, `sync-dispatch.yml` and the starters
(`reusableTemplates()`; the frozen-copy stamping, `frozenReusablePaths()` and `stampDeprecated()`, was removed in #3046). Every generated caller calls the flat names at `CI_HOME`,
`theholocron/holocron` at `ci-v1` (phase K, #1623); the holocron repo itself calls the reusables by path (`localize`), but its copies call every action by
`theholocron/holocron/ci/actions/<name>@ci-v1`, never by a `./ci/actions/` path: those files are also what other repos call, and a
`./` path resolves in the caller's checkout (#2901). So a change to an action takes effect after a `ci` release moves `ci-v1`, not on the
pull request that makes it. The Codecov test-results uploads (`report_type: test_results`, test analytics no required status reads) use `fail_ci_if_error: false`, so a Codecov outage there is logged and does not fail `test:unit`; the coverage uploads still fail the job.
The `templates` group (#2925, spec `tech-template-repos`) is the second tag-only group beside `ci`. `release.config.ts` keeps a `tagOnly` set and a `tagOnlyPaths` map from group to the paths whose commits count: `ci` takes the folder and the reusables generated from it, `templates` only `templates`. Both release from `main` with `bump-versions --group <g> --include-private` and `publish tag <g>`; both are `{ name, "run-build": false, "tag-only": true }` in the `release` task's `groups`, which is what puts them in `ci.release.yml`'s group list, the `exclude-groups` of the repo-wide release and the `ci.test-unit.yml` uploads. `"tag-only"` (#3048) moves a group out of the `release-groups` matrix into a separate `release-tag-only` job with its own plan output (`tag-only-groups`); that job runs after the repo-wide `release` and no job lists it in `needs`, because a failing tag-only group (the templates publish, a bad token) used to turn `release-groups` into `failure` and skip the CLI release (matrix legs cannot be told apart in `needs.<job>.result`, so a result condition could not ignore them). A group that publishes to npm still blocks the repo-wide release. Every group stays in the manual `group` choice and in `exclude-groups` (the package has no tests, so its upload finds no file and is skipped). The package is a workspace entry (`pnpm-workspace.yaml`) so `bump-versions` finds it; `codecov.yml` gets its flag and component from `holocron setup`. The template content is added by later pull requests; `holocron sync templates` publishes them from the release (#2934, see sync-templates).

A task's registry default `dependsOn` keeps a bare reference (`test:unit` waits on the package's own `build`) only when the manifest lists that task (#3026): turbo fails the run with `Could not find "<pkg>#build"` on a reference to a task with no entry, which a single-package repo made from a template, listing no `build`, hit. A `^task` reference is always kept.

Root `package.json` scripts and `turbo.json` come from one function, `scriptsFor()` (spec `ci-flat-task-vocabulary`,
#1616): in a pnpm workspace each script calls turbo directly (`"test": "turbo run test"`, because the `holocron` bin is
built from this repo and does not exist on a fresh clone), a repo-scoped leaf holds its tool's own command, a suite
(`test`, `lint`, `scan`) is a script-less aggregator task in `turbo.json`, and a repo-scoped suite leaf is a `//#<id>`
root task; a single package uses `holocron run <words> --`. **When the root is a workspace member too** (`pnpm-workspace.yaml` lists `.`, which `sync` adds when the root has a real script of a fanned-out task, #692; `RepoShape.rootMember`, #3075), turbo runs the root's own script of a package-scoped task, so `turbo run <id>` there would call itself: the root script is `holocron run <words> --` instead, and `runTask()` does not hand a task to turbo again when `TURBO_HASH` is in its environment (it is already inside a turbo task), so the package script or the registry's own runner (the linter group of `lint:code`, `vitest run --coverage` of `test:unit`) does the work. A repo gets this when it upgrades the CLI its scripts call. A package's leaf script holds the real tool command and never
calls turbo or `holocron run`, and no package has a script named like a suite or an npm lifecycle word.
`holocron sync` writes the scripts (`syncScripts` is on here) and `holocron probe generated check` fails on a root
script that differs and on a package script that breaks those rules. That includes a script named by a task id's hyphen spelling (`deploy-preview`, where the script spelling is
`deploy:preview`): `holocron run` looks the script up by the script spelling, so it would skip the task as "enforced in
CI" (#1929). Unit tests always run with coverage (the `test:unit`
command carries `--coverage`; there is no flag). Until a repo rewrites `tasks:` to flat ids, its turbo keys and package
scripts keep the old dotted names the entries are spelled with (`taskKey()`).
**Pull request types of a caller** (#3332, `with-pull-request-types/`). A thin caller runs on GitHub's default `pull_request` types (`opened`, `synchronize`, `reopened`); a draft is tested when it opens, so also running on `ready_for_review` repeats every row on a commit already tested. Only a task that depends on the draft state adds it: `test:visual` always (its reusable skips a draft), and `test:unit` only when its `with:` turns `run-user-flow` on (the Cypress leg records to Cypress Cloud only for a ready pull request); `runsWhenReady()` is the one decision and `generateThinCallerContent()` applies it. `validate:hold` keeps its own triggers. **Rows of `test:unit`:** GitHub lists every job of a reusable workflow, a skipped one included, and a job's `if:` cannot hide it, so the optional legs (`storybook`, `interaction-and-accessibility`, `user-flow`) and `relevance` stay as rows for a repo that uses none of them; each row already reads `test:unit / <job name>` because the caller's job is named `test:unit`, and a skipped leg counts as passing in `test:unit / Conclusion` (the required check, whose name and meaning do not change).

A thin caller's workflow `name:`, job `name:` and file are the task id (#1620): `test:unit` is `name: test:unit`, the job `test-unit` and, in holocron, the file `ci.test-unit.yml` (the `ci.` prefix keeps it from clashing with the reusable `test-unit.yml` beside it), so its check is `test:unit / Conclusion` and the `ci` aggregate waits for it by the prefix `test:unit /`. Only the run's title differs: every thin caller carries a `run-name:` (`withRunName()`, `workflowTitle()`, `generators/github-action-thin-callers/`) that titles a run `Deploy Sentinel (manual)`, `Check Tokens (scheduled)`, `Lint Code: <pull request title>`, or the title alone (a push run never carries the commit message: a squash message with its trailers would be the whole title), with a branch only for the events the caller has; the name, job names and checks are untouched, and runs made before the change keep their old titles. Every repo's callers are named so, and call the reusables at `ci-v1`: the legacy-name gate (`legacyGate()`, `legacyCaller()`, `LEGACY_CALLERS`) is gone with phase K (#1623), and so is `legacyWorkflowKey()`. Only the repo that serves the reusables writes the `ci` aggregate caller (`ci.ci.yml`), and only there does the ruleset require `ci / Required checks`; every other repo lists `DCO` and each required check one by one (`requiredChecksFor()`), because polling for every check costs GitHub quota (#2636).
The loop closes both ways: the reusable workflows (`typecheck`, `test-unit`, `lint-code`, …) run
their core step through the `holocron` composite action
(`holocron run <task> [job]`), so CI executes the same command a
contributor runs locally.
A `deploy` task with `with: { on: "release" }` in a workspace
package's `holocron.config` is a release-time deploy (#930): the shared
`release` workflow's separate `deploy` job runs `holocron
deploy-on-release` (`deployOnRelease()` in astromech) after the release job,
and it generates no workflow of its own. Each package diffs from the commit it
was last deployed at, recorded as a `deployed/<package>` tag (#2330), so a
deploy a release missed (Sentinel's wait for npm timing out) is made up by the
next release even when that one does not touch the app; a package with no tag
yet, or one that is not an ancestor of the release, falls back to the previous
release's range. Writing the tag is its own step: the deploy step
(`deploy on-release --record-file <f>`) writes no tag and lists the packages
whose deploy succeeded in `<f>`, and the next step (`deploy on-release --record
--record-file <f>`, `recordDeploys()` in astromech, `if: !cancelled()`) tags and
pushes them. Only that step gets `GITHUB_TOKEN` (`github.token`), in its own
environment, passed to `git push` as an `Authorization` header through
`GIT_CONFIG_*` (never argv, never `.git/config`, scrubbed from messages), so the
checkout keeps `persist-credentials: false` and the app's deploy script, which
holds `VERCEL_TOKEN`, never sees a write credential. A failed deploy is not
listed, so it writes no tag; a tag that cannot be pushed fails the record step,
naming the package; `--dry-run` writes nothing. The job's `contents: write` is
what lets that token push. The marker is a git tag, not read
from the provider: `DeploymentRecord` carries no commit, and Sentinel deploys by
file upload (`deployFunction`), so a provider cannot be asked what is live.
`holocron deploy --files` redeploys a deployment that ends `error` on its package install (`isInstallFailure()`: the provider's `errorMessage` names `npm`/`pnpm`/`yarn install`) up to three tries in all, after 60 s then 120 s (`DeployRetryOptions`, #2406: the registry can lag a version published seconds before the release's deploy), reporting each retry; when all fail it exits non-zero with the deployment URL, the install error and the manual `pnpm --filter @theholocron/sentinel run deploy`, so the red `Deploy` job says what to do. Any other failure is never retried.
The workflows read a few organization Actions variables (`vars.HOLOCRON_TURBO_TEAM`, `vars.HOLOCRON_CLOUDFLARE_ACCOUNT_ID`, …; each is read as `vars.HOLOCRON_X || vars.X` and mapped onto the bare name a tool such as turbo or wrangler reads, #1864). They
are declared under `repo.variables` and written by `holocron setup`, or, for this repo, filled from the `ci` layer's 1Password Environment by `holocron sync secrets --env ci` (`repo.variables.sync`), never set by hand. A
missing one fails quietly, so the templates warn and say where it is declared: the shared `setup` composite action
when `TURBO_TOKEN` (mapped from `secrets.HOLOCRON_TURBO_TOKEN || secrets.TURBO_TOKEN`, as `SENTRY_AUTH_TOKEN` is from `HOLOCRON_SENTRY_RELEASE_TOKEN`, #1711) is set without `TURBO_TEAM`, and `preview.yml` (deploy and cleanup) when a Pages project is
configured without `CLOUDFLARE_ACCOUNT_ID`. Account-specific values deliberately have no default in the templates.
**`validate:hold`** (#3120, opt-in) is the merge hold: a pull request that carries the `do not merge` label (`start work --do-not-merge`, #3117) fails the check `validate:hold / Check for a merge hold` while it is ready for review, so the merge button is blocked. No preset lists the task; a repo adds `"validate:hold"` to its `tasks` and `"validate:hold / Check for a merge hold"` to its required checks (in this repo: `holocron.config.ts`, `extraRequiredChecks` and `repo.requiredChecks` in `.holocron/repo.ts`; the ruleset takes it when `holocron setup` next applies it). **A task cannot be listed in a config in the pull request that adds it to the registry**: Sentinel's `validate:config` check for a pull request (`PR config: 1 unknown task(s)`) reads the deployed registry, which has the task only after astromech is released and Sentinel redeployed, so this repo opts in in a second pull request after that. The reusable (`ci/workflows/validate/hold.yml`, input `label`, default `do not merge`) reads the pull request's labels and draft state from the API at run time, not from the event payload, so a re-run after the label was removed sees the current state; a draft passes (it cannot be merged until it is ready, and the caller runs again on `ready_for_review`). The thin caller runs on `opened`, `reopened`, `synchronize`, `ready_for_review`, `converted_to_draft`, `labeled` and `unlabeled`, so removing the label turns the check green by itself, with no `paths:` filter (a skipped required check blocks the merge). **Nothing puts the label back**: the label is a person's decision, and someone with write access can remove it and merge; that is intended. The id is `validate:hold` and not `validate:merge-hold` because a suite leaf has no hyphen (`registry.test.ts`). The reusable's script is tested by running it against a fake `gh` (`validate-hold.test.ts`).

**`theholocron/.github` and `.github-private` are pure sync targets** —
their `.github/workflows/*`, `.github/actions/*` and `workflow-templates/*`
are generated from `cli/astromech/src/templates/` and pushed by
`holocron sync github`; edit the source here, never those repos directly.

## Turbo inputs are every file of the package

The `turbo.inputs` of `test:unit`, `typecheck`, `lint:code` and `build` in `registry/registry.ts` start with `$TURBO_DEFAULT$` (every git-tracked file of the package), not `src/**` and `test/**`. A Next app keeps code in `app/` and tests in `__tests__/`, so a narrow list left the task hash unchanged and CI replayed a cached result and an old coverage file for changed code. A cache that can replay a result for changed code is a bug, so the default favors correctness over hit rate: `test:unit` and `typecheck` negate only the package's `README.md` and `CHANGELOG.md`, and `build` negates nothing because a build can read content. The `$TURBO_ROOT$` tool configs and the `.env` files stay listed. A repo that wants a narrower key writes a package `turbo.json` that replaces `inputs`. Tests: `generators/turbo/turbo.test.ts`.

**Inline workflows** (`inline: true` on a task entry, #3368). GitHub passes a reusable workflow of another organization no secrets (`secrets: inherit` carries nothing, and the called job's `environment:` secrets arrive empty; measured on rando-id/rando.id with a diagnostic reusable). A task that sets `inline: true` gets the whole workflow in the repository instead of a thin caller: `thinCallers()` hands the caller it would have written to `inlineCaller()` (`generators/inline-caller/`, which finds the reusable the caller's `uses:` names in `WORKFLOWS`), and `inlineWorkflow()` (`generators/inline-workflow/`) merges the two as text, with no YAML library (astromech is bundled into Sentinel) and no pattern that backtracks over the whole text (CodeQL's `js/polynomial-redos`: lines and `indexOf`, and `usesRefs()` in `generators/uses-refs/` for the `uses:` values): the caller's name, `run-name`, triggers and top-level `permissions` and `concurrency` (the reusable's own win), then the reusable's jobs with each `inputs.<name>` replaced by the caller's `with:` value, else the input's default (a plain literal that is the whole expression is written as text, so `environment: ${{ inputs.environment }}` becomes `environment: production`), and the caller job's `if:` put on the jobs that wait for no other. A condition the caller's values make constant (`'' == ''`, `false == true`) is settled by `foldConstantConditions()` (`generators/fold-constant-conditions/`), because actionlint rejects a constant `if:`, `if: false` too: always true loses its `if:` line, never true removes the step or job (a job another job needs keeps `if: false`). It throws for a caller with more than one job, a `with:` key the reusable has no input for, and a reusable that calls another workflow or a local action. It is the same bytes from `sync`, `setup` and `probe generated check`. Not verified live: rando-id/rando.id's first `deploy-main` and `release` runs from the inlined files.

**A task entry's own `id`** (#3375). `id` on a task entry names its caller: `thinCallers()` keys the output `<id>.yml` instead of `<workflow key>.yml`, and `renameCaller()` (`generators/rename-caller/`, a line scan) renames the workflow and starts its concurrency group with the id, so two callers of one task never share a group (a queued run would cancel the other's). The job keeps the task's name, so the check context is unchanged. An id must be lowercase letters, digits and hyphens; two entries that write one file throw. `compose()` keys an entry by its id (`taskName()`), so entries of one task survive a merge, and `generateWorkflowFiles()` names the file, the notifications watch list and the `workflow.task` from the id. `inline: true` works on each. Made for rando-id/rando.id's per-app `deploy-preview` callers.

## Protected native TestFlight delivery (#3492)

This is an explicit, CI-only task; no preset includes it. Declare it in the root task manifest together with an Apple
app in the root apps list, with its real bundle ID, platform, internal TestFlight group and Developer Team ID:

```ts
{
  name: "deploy-testflight",
  inline: true,
  local: false,
  with: {
    app: "ios",
    ref: "beta/internal",
    environment: "internal-testflight",
    runner: "macos-26",
    "xcode-version": "26.2",
    "node-version": "22.22.0",
  },
}
```

Select versions supported by the application and the named runner. The generator needs exact versions and an explicit
macOS 15 or 26 runner label (including their Intel variants), not a floating label. It derives the app identity from
the root declaration; task inputs cannot override the bundle ID, platform, internal group or team. The task accepts
literal branch and app names, a lowercase environment name, and group names made of letters, digits, spaces, dots,
underscores and hyphens (no surrounding spaces). A separate task ID can name its file, but only one task may
deliver a given bundle ID. The workflow uses repository-wide concurrency by lowercased bundle ID, independent of the task ID, branch or Environment. Active runs are kept alive; a newer pending run can replace an older pending run. GitHub does not coordinate across repositories or direct CLI runs on other machines. Use one delivery repository and one publisher for each bundle; do not start a parallel manual delivery.

Before opting in, the repository owner must protect the exact branch, require review of changes that can reach it
(including dependencies, workflow configuration and application scripts), and create the GitHub Environment with
deployment branches restricted to that exact branch. Required reviewers may approve both credentialed jobs. Set the
three ASC team-key secrets in this Environment only:
HOLOCRON_APP_STORE_CONNECT_KEY_ID, HOLOCRON_APP_STORE_CONNECT_ISSUER_ID and
HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY. Keep these out of repository and organization secrets, logs, artifacts and
application files. The generator never creates the Environment or changes protection settings.

Run Holocron sync to generate the inline workflow and verify it with the generated-files probe. Commit the generated
file with the manifest. The task does not have a general-purpose starter or a required pull-request check. It runs
on the configured branch's pushes and accepts manual dispatch with no caller-controlled inputs. Ensure the generated
workflow exists on the default branch for manual dispatch. The first Linux job has no Apple credentials, allows only
those two event types and a protected branch, refuses forks, and verifies the event SHA is the current branch head.
Preflight and delivery checkout that immutable SHA and verify the head again. If a newer commit arrived while a run
was waiting, start a run for the current commit.

Both jobs use pinned action commits, exact Node and the repository's pinned pnpm packageManager, frozen lockfile
and locally installed Holocron packages. Dependency lifecycle scripts do not run. The checked-out application, pinned CLI, its dependencies and release scripts must be trusted. The token-bearing head checks use runner tool paths captured before checkout or dependency setup, and credentialed Bash steps use an empty startup file. Use a released CLI, Apple plugin and App Store Connect client that implement
the delivery contract; commit the corresponding lockfile. Dependency installation and configuration checks do not
receive the Apple secrets. Do not configure another ASC credential source (including a vault or bare environment variables) in the delivery context. Only the CLI reads the three protected Environment values and reports missing credentials. Keep any project generation tools pinned in the trusted checkout. The preflight only uses
the three secrets at its Apple access check; success permits the macOS job, which selects and verifies the exact
Xcode installation, then calls Holocron deploy for preview. The provider owns signing, archive validation, upload
and processing/group confirmation; the workflow does not implement another publisher.

No credentials, archives, packages or Xcode distribution logs are uploaded as workflow artifacts. A successful CI
status is not a guarantee of immediate availability on a particular device; verify the build in App Store Connect.
The owner must still confirm the application's export compliance and tester setup.
