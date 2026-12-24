# `@theholocron/astromech`

The Holocron task runner. One **task manifest** per repo, and every
derived surface comes from it: `holocron run` (local), `holocron run ci` (the
CI suite run locally), the generated GitHub Actions workflows, the
`package.json` scripts, and the branch-protection required-checks list.

> An astromech droid runs a starfighter's maintenance, diagnostics and
> system wiring while the pilot flies. This does that for a repo.

A plain library — **not** a capability plugin. `@theholocron/cli` depends
on it and instantiates it once.

## Installation

```sh
pnpm add @theholocron/astromech
```

## Usage

```ts
import { createAstromech } from "@theholocron/astromech";

const astromech = createAstromech({ cwd });

const report = astromech.run("test:unit", { passthrough: ["--watch"] });
// → { status: "ok" | "fail" | "skip" | "dry-run" | "unknown", command?, message? }
```

### `holocron run <task>` resolution

`holocron run test:unit` runs your unit tests, `holocron run test` the whole `test` suite — you don't tell it
turbo vs pnpm vs npm, or which runner. The words are joined with `:` and the longest match against the registry wins
(`test unit` is `test:unit`, `deploy preview` is `deploy-preview`); what is left is the `[job]` argument. A suite
(`test`, `lint`, `scan`) is declared by the `suite` field of its leaves in the registry and runs the leaves the repo's
`tasks:` lists, in registry order; `format` is its own verb (prettier only; writes, `--check` reads). The old dotted
names (`verification.unitTests`, …) are no longer accepted: an unknown name is an error that lists the task ids. A task resolves in this order:

```text
1. turbo.json defines the task            → turbo run <task>
2. package.json has a <task> script       → <detected pm> run <task>
   (a "holocron run …" thin caller is skipped — no recursion; so is the root script generated from the
   registry's own command, which step 3 runs itself)
3. the registry has a local runner        → <tool> <args>   (`test:unit` is `vitest run --coverage`)
3b. the task is a linterGroup             → each resolved linter, run natively
4. known task, nothing to run             → "no <task> task", exit 0  (exit 1 with --required)
5. unknown task                           → error, exit 1
```

## Intent → technology

Tasks are named by **intent**, not by tool — a repo declares
`test:unit`, not `vitest`. (The dotted names such as `verification.unitTests` were the old spelling and are no longer accepted.)
The table below is the full
registry (`TASKS` in `src/registry/registry.ts`): every task name astromech knows,
what it actually runs, and why. Tool names never appear in
`holocron.config.ts` — they're an implementation detail this table
documents, not a naming convention repos need to follow.

| Task                                 | Runs                                                                                                                                                             | Notes                                                                                                                |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `test:unit`                          | vitest                                                                                                                                                           | always runs with coverage: `vitest run --coverage`, there is no flag                                                 |
| `typecheck`                          | tsc                                                                                                                                                              | `tsc --noEmit`                                                                                                       |
| `test:perf`                          | Lighthouse CI                                                                                                                                                    | only runs with a `lighthouse.config.*` present                                                                       |
| `lint:code`                          | eslint, actionlint, git-merge-conflict-markers                                                                                                                   | a `linterGroup` — see below                                                                                          |
| `lint:editorconfig`, `lint:markdown` | editorconfig-checker, markdownlint-cli2                                                                                                                          | each is a `linterGroup` of one tool                                                                                  |
| `format`                             | prettier                                                                                                                                                         | writes by default, `--check` is read-only; no workflow of its own                                                    |
| `lint:data`                          | yamllint                                                                                                                                                         |                                                                                                                      |
| `lint:openapi`                       | Spectral                                                                                                                                                         | opt-in; runs its `with: { spec }`, skipped without one                                                               |
| `lint:unused`                        | knip                                                                                                                                                             |                                                                                                                      |
| `scan:secrets`                       | betterleaks                                                                                                                                                      |                                                                                                                      |
| `scan:code`                          | CodeQL                                                                                                                                                           | no local equivalent — CI only                                                                                        |
| `check-tokens`                       | `holocron doctor secrets --verify`                                                                                                                               | scheduled daily in CI; fails on a rejected token or one with 7 days or fewer left; never part of `run ci`            |
| `doctor-tokens`                      | `holocron doctor tokens`                                                                                                                                         | scheduled daily in CI; each layer's tokens against their declaration; unreadable layers skip; never part of `run ci` |
| `build`                              | tsdown / vite / rollup / tsc, detected from the repo's own config file, or `package.json`'s own `dependencies`/`devDependencies` if that config file isn't there |                                                                                                                      |
| `release`                            | semantic-release                                                                                                                                                 | no local equivalent — CI only; carries `preview` (npm dist-tags)                                                     |
| `deploy`                             | Cloudflare Pages / Vercel                                                                                                                                        | no local equivalent — CI only; carries `preview`                                                                     |
| `measure:bundle`                     | bundle-size upload to Codecov                                                                                                                                    | no local equivalent — CI only                                                                                        |
| `check-preview`                      | `holocron check monitor <url>` against the PR's own Vercel preview URL                                                                                           | no local equivalent — CI only; triggered by `deployment_status`, not `push`/`pull_request`                           |
| `check-notify`                       | _(none — manual workflow)_                                                                                                                                       | posts a labelled test message to every notification channel; fails per channel that does not work                    |
| `sync-repo`                          | `holocron sync`                                                                                                                                                  | keeps generated files current                                                                                        |
| `lint:commits`                       | commitlint                                                                                                                                                       | no local equivalent — enforced by the `commit-msg` hook locally, over the PR's commit range in CI                    |
| `validate:specs`                     | `holocron probe specs check`                                                                                                                                     | spec/ADR frontmatter — a leaf of the `validate` suite, not a linter                                                  |
| `validate:docs`                      | `holocron probe docs validate`                                                                                                                                   | docs presence (warns) and token docs (fails) — a leaf of the `validate` suite, not a linter                          |
| `validate:deps`                      | `holocron probe deps check`                                                                                                                                      | dependency catalogs — a leaf of the `validate` suite, not a linter                                                   |
| `validate:generated`                 | `holocron probe generated check`                                                                                                                                 | generated files match the config — a leaf of the `validate` suite, not a linter                                      |
| `measure:docs`                       | `holocron probe docs coverage`                                                                                                                                   | doc-comment coverage, uploaded to Codecov as the `documentation` flag; the Codecov status gates, not the job         |
| `remind-doctor`                      | _(none — posts through a webhook secret)_                                                                                                                        | a weekly #alerts line that reminds a maintainer to run `doctor notifications --post`                                 |
| `publish-wiki`                       | Fern                                                                                                                                                             | publishes `docs/wiki/*.md` — not a sync, a publish; carries `preview`                                                |
| `deploy-docs`                        | Astro build                                                                                                                                                      | the docs site itself; carries `preview` (defaults on)                                                                |
| `deploy-components`                  | Storybook build                                                                                                                                                  | a browsable component catalog — "Storybook" is the tool, not the intent; carries `preview` (defaults on)             |

**`preview` is a cross-cutting feature, not a namespace.** npm has staging
dist-tags, Cloudflare/Vercel do per-PR preview deploys, Fern previews
docs — none of these earn their own task or verb; it's one capability any
publish/deploy-shaped task can carry, toggled via that task's `with:`.

**`linterGroup` tasks** (`lint:code`) bundle more than one tool under a single
required check. Each tool is still gated by its own detection rule — e.g.
`eslint` runs when either a local `eslint.config.*` is present, or the
package has no local file but `@theholocron/eslint-config` resolves
(the same shared-config splice the `tool`/`detect` runner path uses) — the
`tool name → detection rule → local binary` mapping lives in one place,
`src/tasks/run/linters/linters.ts`. A repo's choice of which of these run is based on which
tasks it includes in `tasks: [...]`, same as any other task.

**No super-linter.** Each task above runs its own tool directly, through
the same `holocron` composite action that resolves it locally — CI runs
the identical command a developer runs, not a third-party action bundling
a tool version this org doesn't control.

## Config — `@theholocron/astromech/config`

The config surface lives in a zero-runtime-dep subpath so
`astromech.config.ts` and `@theholocron/cli` import it without pulling
the runner.

```ts
// astromech.config.ts
import { defineConfig } from "@theholocron/astromech/config";

export default defineConfig({
  tasks: [
    "typecheck",
    { name: "test:unit", required: true, with: { "run-coverage": true } },
    { name: "scan:code", ci: true, local: false }, // CI-only
  ],
});
```

`loadTasksConfig(cwd)` resolves the manifest: the `tasks` key of
`holocron.config.*` (a bare item array), then a dedicated
`astromech.config.*` merged on top (dedicated wins; arrays concatenate).
A caller that loads the two sources some other way (Sentinel reads them
through the GitHub API) layers them with datapad's `loadLayeredFromContent()`
and `coerceTasks` from this entry.

| `TaskEntry` field        | Effect                                                      |
| ------------------------ | ----------------------------------------------------------- |
| `ci` (default `true`)    | emit the CI workflow; include in `holocron run ci`          |
| `local` (default `true`) | write the `package.json` script; `holocron run` resolves it |
| `local: false`           | `holocron run <name>` → "CI-only task", exit 0              |
| `required`               | the task's check context is a required status check         |
| `with`                   | per-repo overrides on the reusable-workflow channel         |

Top-level keys: `syncScripts: false` disables the `package.json` script
writes entirely; `holocronScript` sets the command the synced `"holocron"`
script runs (default `"holocron"`) and the one the generated git hooks call.

### Generated surfaces

```ts
const astromech = createAstromech({ cwd, config, orgContext: { org, domain } });

astromech.thinCallers(); // Map<"<name>.yml", yaml>  — one per templated, ci-enabled task
astromech.packageScripts(); // single package: { holocron: "holocron", "test:unit": "holocron run test unit --", … }; workspace: { "test:unit": "turbo run test:unit", … }
astromech.requiredChecks(true); // ["ci / Required checks", DCO_CHECK]  — branch-protection contexts (false: DCO_CHECK, then the per-task contexts, then extras); DCO_CHECK is Sentinel's `validate:dco / Run Developer Certificate of Origin`
astromech.aggregateCaller(); // the thin caller of the `ci` aggregate check, or null when nothing is required
astromech.ci({ scope: "required" }); // CiReport — run the gating checks locally, in CI order
```

`ci()` runs every `required: true` task (else every `ci: true` task) through
the same resolution as `run()`, in `CI_ORDER`, and returns `{ status, jobs }`.
A `required` task whose local runner can't run is a failure — **except** a
task that's genuinely CI-only (`local: null`, or a `linterGroup` whose every
member lacks a local binary entirely, like `lint:commits`),
which is reported skipped even when required. `holocron run ci` sets the
process exit code from `status`.

`thinCallers()` returns the raw `.github/workflows/*.yml` content (no
generated-by header — the caller prefixes its own). `deploy` /
`deploy-docs` / `deploy-components` with `preview:` produce the
combined push-to-Pages / PR-to-preview workflow —
`deploy-docs`/`deploy-components` default `preview` on, since
neither has a plain-production-only fallback template.
`packageScripts()` emits the `holocron` entry (`holocronScript ?? "holocron"`)
plus the scripts `scriptsFor(config, registry, { monorepo })` computes; it skips
`local: false` entries and tasks with no local runner at all, and returns
`{}` when `syncScripts: false` or there is no config. The same function backs `sync`, which merges the result with
`mergeScripts()`, and `probe generated check`, which fails on a root script that differs and on a script that breaks the
rules of `checkPackageScripts()`.

#### Scripts and `turbo.json`

`scriptsFor()` is the one rule for what a root script calls (spec `ci-flat-task-vocabulary`):

| Repo                                           | Package-scoped leaf (`build`, `test:unit`) | Repo-scoped leaf (`lint:markdown`, `format`)  | Suite (`test`, `lint`)    |
| ---------------------------------------------- | ------------------------------------------ | --------------------------------------------- | ------------------------- |
| a pnpm workspace with a generated `turbo.json` | `turbo run <key>`                          | the tool's own command (`prettier --write .`) | `turbo run <suite>`       |
| a single package                               | `holocron run <words> --`                  | `holocron run <words> --`                     | `holocron run <suite> --` |

A leaf with no local command (`scan:code`, `lint:commits`, `release`, a holocron subcommand) has no script in a
workspace. `holocron` may not be built on a fresh clone while turbo is an ordinary devDependency, which is why a
workspace calls turbo directly. In a workspace `turboConfig()` also writes each suite as a task with no script that
`dependsOn` its leaves, and a `//#<id>` root task (`cache: false`, since it reads every package's files) for each
repo-scoped leaf that belongs to a suite, which is how a suite reaches the root tool. A package's own leaf script holds the
real tool command and never calls turbo or `holocron run`, and no package carries a script named like a suite.

The key a package-scoped leaf has in `turbo.json`, and so the name of its script in every package, **follows how the
manifest spells the task**: `{ name: "test:unit" }` gives `test:unit`, `{ name: "test:unit" }` keeps
`test:unit`. A repo's packages hold scripts in the vocabulary its `tasks:` list speaks, so rewriting the list
to flat ids is what moves its keys, and the package scripts with them (`taskKey()`).

### CircleCI config

`circleciConfig(config, { pnpmVersion? })` returns `{ config, continuation? }`, the text of `.circleci/config.yml` and,
in `side-by-side` mode, of `.circleci/continue.yml`, for a manifest with `ci.circleci` set, and `undefined` without it
(spec `tech-circleci-ci-provider`, SPEC-0122). `circleciTasks(config)` picks the tasks: the merge-gating ones
(`CI_ORDER`) with `ci` not `false`, a built-in runner or linter group (a `local: null` task would pass doing nothing),
and a check context in `WORKFLOW_CHECK_CONTEXTS`; one Sentinel posts is left out unless `ci.circleci.tasks` names it, and
`format` joins the `lint:code` job. Each job runs `holocron run <task>` and, with `report`, posts the task's context as a
commit status. `fallback` mode gates the workflow on `holocron_cutover`. In `side-by-side` mode `config` is a setup
configuration (`circleciSetup()`) that continues with `continuation`: one workflow for each of not running, backup
(`backupTasks`, when `BACKUP_VARIABLE`, `HOLOCRON_CIRCLECI_BACKUP`, is `on`; no status) and primary (a cutover). Pure and
deterministic, so `holocron probe generated check` can compare it.

### Required checks

`requiredChecks(aggregate)` is the branch-protection required-status-check list. With the `ci` aggregate (the repo
contains it, see below) it is `["ci / Required checks", DCO_CHECK]`. Without it, it is `DCO_CHECK`, then every `{ required: true }` task's check
context, ordered by `CI_ORDER`, then `config.extraRequiredChecks` (codecov gates, …), de-duplicated. Most tasks are
single always-run jobs now, so their context
names that job directly (`"typecheck / Run tsc --noEmit"`) — the `… /
Conclusion` fan-in job inside a workflow is only used where a task genuinely has
several conditionally-run jobs feeding one check
(`test:unit`). A task Sentinel runs (`sentinel: true`) is required under the name Sentinel posts where that differs
from the Actions job (`SENTINEL_CHECK_CONTEXTS`: `lint:editorconfig` is `lint:editorconfig / Run editorconfig`, not
`… / Run editorconfig-checker`), because a required check that never posts blocks the merge for good. `holocron setup`
applies the list for `protection: "strict"` repos. Policy-free — manifest only.

A task entry with `inline: true` (#3368) gets the reusable's whole workflow written into the repository instead of a thin
caller: for a repository outside the `theholocron` organization, where GitHub passes a reusable workflow no secrets. The
jobs keep Holocron's composite actions, take the task's `with:` values in place of `inputs.<name>`, and run with the
repository's own secrets and Environments. It is generated like a thin caller and checked by `probe generated check`
(`inlineWorkflow()`, `inlineCaller()`).

A task entry may carry its own `id` (#3375): the caller is `<id>.yml`, named `<id>`, with a concurrency group that
starts with it (`renameCaller()`), so one task can have several callers, each with its own `with:`. Two entries that
write one file are an error.

### The `ci` aggregate

`aggregateChecks(config, statusContexts?)` derives what the reusable `ci.yml` (in `ci/workflows/`) waits on, from the same list: the
`expected` ids are the part before `/` of each required task's context and of each `extraRequiredChecks` entry that
is not a coverage status (the hand-written `Generated files / Check` becomes `Generated files`), and `statuses` are
the coverage entries. Astromech imports no provider, so a `coverage` provider's contexts (`{ name, required }[]`, from the CLI) come in as the optional `statusContexts` argument (of `aggregateChecks()`, `requiredChecks()`, `taskCheckContexts()`, and `createAstromech({ statusContexts })`): a context is a status when the provider names it, and the provider's required ones are added after `extraRequiredChecks`. Without it, a context starting with `codecov/` is a status and nothing is added, which is what runs with no provider loaded do. `aggregateCaller()` renders the `pull_request` caller, whose job `ci` calls the reusable's `Required checks` job.
`holocron sync` writes it only in the repo that contains the reusables. The ids are today's check names; the later
rename changes them here and costs no ruleset edit.

`evaluateAggregate({ expected, statuses, checkRuns, commitStatuses, now, startedAt, timeoutMs, incomplete? })` is the verdict itself
as a pure function (SPEC-0099, phase 1): the newest run of each check name counts (#2171), an expected id needs a run named
`<id> / ...`, a status context is a check run named like it else a commit status, and `success`, `skipped` and `neutral`
pass. It returns `{ conclusion: "pending" | "success" | "failure", rows, summary, annotations }`. `pending` lasts until
`startedAt + timeoutMs`; at the deadline running and missing rows become failures. It has no clock, network or GitHub types
and fails closed: an empty `expected`, an `incomplete` read (a truncated list, a failed request) or a clock that cannot be read
never gives `success`. Nothing calls it yet: the reusable `ci.yml` still polls with a jq program, and
`evaluate-aggregate.conformance.test.ts` runs that exact program and the function over the same fixtures and fails if their
verdicts differ (it needs `jq`; CI has it, and without `jq` or `CI` it skips). One deliberate difference: the jq passes an empty
`expected` list, the function does not.

With `taskStatuses: true` (a CircleCI cutover, `ci.circleci.aggregateStatuses`, #3159; `aggregateChecks()` returns the flag
only for a config that sets it, and `aggregateCaller()` then passes `task-statuses: true` to the reusable) an expected id
is also satisfied by the newest commit status of each context that starts with `<id> /`. The id stays one row: any
pending or failing run or status holds it back, and a status replaces a run that never finished (running or cancelled).
The summary says a cutover is counted. `postAggregate()` and `requiredChecksVerdict()` take the same flag. Off, nothing
changes. `docs/agents/architecture/the-ci-aggregate-check.md` has the rules.

`requiredChecksVerdict({ expected, statuses, checkRuns, commitStatuses, incomplete?, taskStatuses? })` is the verdict for a repo with no
aggregate (`ci: { aggregate: "none" }`; SPEC-0118, #2754, step 1): the same question, "are the required checks green?",
answered from the newest run of each required check, as `{ state: "success" | "failure" | "pending" | "none", failing }`
(the shape of the CLI's `PullRequestChecks`; each `failing` entry is `{ name, url?, required }`). It is pure and runs
`evaluateAggregate()` and `newestCheckRuns()` with no deadline, so matching is theirs, and `evaluateAggregate()` itself is
unchanged. When a required check is not yet green and not failed, the verdict also has `pending`, the ids of those checks in the order of `expected` then `statuses` (a cancelled newest run counts; absent when there are none or the state is `none`). Nothing calls it yet; `close work`, the board and Sentinel will, so the rule lives in one place. The rules:

- Only the newest run of each name counts; `skipped` and `neutral` pass.
- `success` only when every required check is satisfied; one that has not posted is `pending`.
- `failure` as soon as a required check's newest run failed (`failure`, `timed_out`, `startup_failure`, `action_required`,
  `stale`), because waiting cannot turn it green.
- A re-run still going over an earlier failure is `pending`; so is a `cancelled` newest run (`evaluateAggregate()` counts
  that as a failure).
- An empty `expected` list or an `incomplete` read is `none`, never `success`.
- Only required checks decide: a failing optional check is listed in `failing` with `required: false` and never changes `state`.

### `codecov.yml`

Astromech no longer writes `codecov.yml`: the `coverage` provider does, through its optional `Coverage.configFiles()`
(`@theholocron/holocron-plugin-codecov`), and astromech imports no plugin. What stayed here is what other code reads from
the workspace: `readWorkspacePackages()` (every package the `pnpm-workspace.yaml` declares, sorted by location, each with
its `slug`, `dir` or `path`), `packageLocation()` (where one lives), `codecovFlagNames()` (one flag per package, none for
`docs`), `codecovUploads()` (the `uploads` input of the unit-test workflow) and `DOCUMENTATION_FLAG`. The CLI turns them
into the provider's input; `holocron setup` writes the result and `holocron probe generated check` compares it.

## Release-time deploys — `deployOnRelease`

Deploys the workspace packages whose manifest declares it (holocron#930):

```ts
// packages/<app>/holocron.config.ts
tasks: [{ name: "deploy", with: { on: "release", channel: "alpha" } }];
```

`holocron deploy on-release --channel=<alpha|main> --from=<previous release commit> --to=<release commit>`
(or `deployOnRelease()` from `@theholocron/astromech`) deploys each such package
when the release is on its `channel` (default `main`, the stable release;
set `alpha` for prereleases) and changes the package or one of its `workspace:*` dependencies
(`with.paths` overrides that), once npm serves the release's new dependency
versions, by running `pnpm --filter <package> deploy`. A package
that doesn't apply to the release is skipped; a deploy that fails exits
non-zero. The shared `release` workflow runs it as a separate `deploy`
job after the release job (opt in with `deploy-on-release: true`), so a deploy
is its own re-runnable check. A `deploy` task with `on: "release"`
generates no workflow.

Each package is compared from the commit it was last deployed at, not only from
`from`: a successful deploy is recorded as a `deployed/<package>` tag
(`@theholocron/sentinel` is `deployed/theholocron-sentinel`) at the release
commit, so a release whose deploy job failed is made up by the next release, even
one that touches nothing in the app. A package with no tag yet (or one whose tag
is not an ancestor of `to`) falls back to `from`, and its skip line says
`No deploy is recorded for it yet.`

`deployOnRelease()` itself writes no tag: with `recordFile` it lists the packages
that deployed, and `recordDeploys({ cwd, file, token, print })` (a later step,
the only one given a write token) tags and pushes them, handing the token to
`git push` through `GIT_CONFIG_*` so it is never in argv or `.git/config`. A tag
that cannot be pushed fails that step, naming the package. A dry run writes
nothing.

## Development

| Script               | Description                                 |
| -------------------- | ------------------------------------------- |
| `pnpm run build`     | Bundle with tsdown                          |
| `pnpm run test:unit` | Run the vitest suite (always with coverage) |
| `pnpm run typecheck` | `tsc --noEmit`                              |
| `pnpm run lint:code` | ESLint                                      |

## Releases

Automated via semantic-release. See [CHANGELOG.md](../../CHANGELOG.md).

## Documentation

<https://docs.theholocron.dev/holocron/>

## Lint — `@theholocron/astromech/lint`

The lint tools' own data and checks, in a subpath so the runner and the
config surface don't pull `@commitlint/*` in:

- `lintCommitMsgFile(file, cwd)` / `lintCommitMessage(message, config)` —
  what `holocron run lint commit-msg <file>` (the `commit-msg` hook) runs.
- `ALEX_CONFIG`, `ALEX_IGNORE_PATTERNS`, `PRETTIER_IGNORE_PATTERNS`,
  `EDITORCONFIG_CHECKER_EXCLUDE` and `isEditorConfigExcluded(path)` — read
  from the same templates `holocron setup` writes, so Sentinel's central
  checks skip exactly what each repo's own CI skips.
- `fetchSpecToFile(url)` — fetches a live OpenAPI spec into a temporary
  `openapi.json` and returns `{ path, cleanup }`, so Spectral (which reads a
  file, not a URL) can lint a deployed API: `spectral lint <path>`, then
  `cleanup()` (it never throws). It refuses a redirect (`redirect: "error"`),
  a response whose Content-Type is not JSON, and a body that does not parse,
  and it writes the re-serialised parsed object, not the raw text. It sends
  Vercel's `x-vercel-protection-bypass` header when
  `VERCEL_AUTOMATION_BYPASS_SECRET` is set, which a protected preview
  deployment needs. CodeQL flags any network-to-file flow, so the write lives
  alone in `src/lint/fetch-spec-to-file/fetch-spec-to-file.ts`, which
  `.github/codeql/codeql-config.yml` ignores; a consuming repo that scans
  its own code needs the same entry only if it copies the helper, not if it
  imports it.

The root entry also exports the config-file generators `holocron setup`
writes (`createEditorconfig`, `createPrePush`, …) and
`createHeader`.

## Repo validation — `@theholocron/astromech/repo-validation`

The rules of the `validate:specs` and `validate:docs` checks, once, as pure functions over plain data (changed files, commit
subjects, the PR description, a manifest) that return findings. They do no git, no filesystem and no network, so the two
interfaces that run them only supply the data: the CLI (`holocron probe docs presence` and `holocron probe specs check`, the two leaves of
the `validate` suite) from git and the filesystem, and [Sentinel](https://docs.theholocron.dev/holocron/sentinel/) from the
webhook and the GitHub API (#929).

- Docs presence: `isFeat(subjects)`, `packageOf(file, readPackage)`, `pageNames(dir)`, `hasDocsSignal(dir, changedFiles, addedCommentLines)`,
  `isAddedDocComment(line)`, `parseSkipDocs(text)` (the `[skip docs] <reason>` marker) and
  `evaluateDocsPresence({ packages, changedFiles, addedCommentLines, skip })`, which sorts a feature's packages into
  those to warn about and those a marker excused.
- ADRs and specs: `checkSpecs(files)` takes `{ path, text }` pairs and returns `{ fileCount, findings }`, skipping a path that
  is neither an ADR nor a spec; underneath it are `classifySpecPath(path)`, `parseFrontmatter(text)`,
  `validateAdr(path, text)`, `validateSpec(path, text)` and `isValidIsoDate(value)`, and the folders and status sets
  (`ADR_DIR`, `SPEC_DIRS`, `ADR_STATUSES`, `SPEC_STATUSES`). A `SpecFinding` is an `error` (fails the check) or a
  `warning` (never does), with the file, the field's line and the rule.

## Upgrade — `@theholocron/astromech/upgrade`

The repo-agnostic machinery behind `holocron upgrade`, in a subpath so the CLI and any other tool can use it.

- `runUpgradeNode({ to, from?, cwd?, dryRun?, extra?, logger? })` walks the repo and rewrites every Node.js major pin:
  `engines.node`, an exact `@types/node`, `.nvmrc`, `.node-version`, workflow `node-version:`, Dockerfile
  `FROM node:` and `.tool-versions`. `from` is read from `.nvmrc` or `engines.node` when omitted. It never throws:
  a failure is `{ status: "fail", message }`. Underneath are `patchPackageJson`, `patchYaml`, `patchPinFile`,
  `patchDockerfile`, `patchToolVersions` and `detectNodeMajor`.
- `fetchLatestFromNpm(pkg)` resolves a package's `latest` dist-tag from the npm registry, or `null` on any failure.

What counts as a Holocron pin (`@theholocron/*`) and the `holocron.config.ts` migration stay in `@theholocron/cli`.
