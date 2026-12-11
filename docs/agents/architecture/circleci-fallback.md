# The CircleCI fallback (`ci.circleci`)

Spec `tech-circleci-ci-provider` (SPEC-0122), issue #3157, spike #3133. An opt-in that writes `.circleci/config.yml` from
the `tasks` manifest, so a repo can run its checks on CircleCI while GitHub Actions is down, next to Actions, or in its
place. Nothing is written, and no existing repo's generated files change, unless the config sets `ci.circleci`.

- **Generator.** `circleciConfig()` (`cli/astromech/src/generators/circleci-config/`) is pure: the manifest in, the YAML
  out, no provider and no token. `circleciTasks()` (`generators/circleci-tasks/`) picks the tasks: merge-gating
  (`CI_ORDER`), `ci` not `false`, a built-in runner or linter group (a `local: null` task such as `scan:code` or
  `validate:hold` has none, and a job that ran nothing would pass), and a context in `WORKFLOW_CHECK_CONTEXTS`. A task
  Sentinel posts is left to Sentinel unless `ci.circleci.tasks` names it (its context is then
  `SENTINEL_CHECK_CONTEXTS`). `format` has no workflow of its own and runs as `format --check` in the `lint:code` job.
- **One definition of a task.** Every job runs `<holocron script> run <task>` after `checkout`, a global install of pnpm
  at the version of `packageManager` and `pnpm install --frozen-lockfile` (`prepare` adds commands for a repo whose
  `holocron` script needs a build). The same command runs locally and in `holocron run ci`.
- **Wiring.** `generateCircleciFiles()` (`cli/cli/src/commands/repo-files/`) is called by `generateConfigFiles()`, so
  `setup`, `sync` (its `config` step) and `probe generated check` take the files with no new step. The CLI validates the
  block in `resolveConfig()` (`validateCircleci()`, a `ConfigError` naming the setting).
- **Cutover.** In `fallback` mode (the default) the one workflow has `when: << pipeline.parameters.holocron_cutover >>`
  and the parameter defaults to `false`, so a push runs nothing and costs nothing. A person runs a pipeline with the
  parameter `true`. `primary` does not gate. `holocron cutover ci --to circleci` (#3158,
  `commands/cutover-ci/`, a new `cutover` verb recorded in `tech-cli-verb-commands`) does it. The command names the
  capability, not a vendor: `runCutoverCi()` loads the `--to` plugin by name with `loader.loadNamedCapability(to, {},
"ci")` (`ci` is a single capability and GitHub keeps it), and a provider with no `startRun` is an error naming it.
  `--from` (default: the configured `ci` provider) is only checked and turns nothing off; `--from` equal to `--to`, a
  `--from` that is not configured, and `--to` the configured provider (cutting back, not implemented) are errors. What a
  provider needs is one table, `cutoverTarget()` (`commands/cutover-ci/cutover-targets/`): `circleci` requires
  `ci.circleci` and sets `holocron_cutover: true`; a second provider is a line there, not a change to the command. It
  takes `--branch` or the checked-out branch and calls `startRun()`. `--dry-run` prints `describeStartRun()`, the method,
  address, headers (the `Circle-Token` value is never filled in) and body, and reads no token. A live call needs `--yes`
  or an answer to a question (a `NonInteractiveError` without a terminal). `--status` only reads the `--to` provider's
  `listRuns()`. The handler returns at once when `process.exitCode` is already set: `cli.ts`'s `.fail()` reports a
  rejected command line and yargs still runs the handler.
- **Side by side** (#3176, #3193). `side-by-side` is CircleCI dynamic configuration, two files. `.circleci/config.yml`
  (`circleciSetup()`, `generators/circleci-setup/`) has `setup: true` and one `small` `cimg/base` job, `decide`, with no
  orb and no install: `holocron_cutover` first (so a cutover never depends on the switch), else the project variable
  `HOLOCRON_CIRCLECI_BACKUP` (`BACKUP_VARIABLE`) is `on`, else not running. It continues the pipeline with
  `.circleci/continue.yml` (`POST /api/v2/pipeline/continue`, `CIRCLE_CONTINUATION_KEY`), passing `holocron_state`.
  Each state has its own workflow and a job named for it: `CircleCI is not running`, `CircleCI is running as backup`
  (`backupTasks`, no status) and `CircleCI is running as primary` (`tasks`, statuses posted whatever `report` says).
  The continuation declares `holocron_cutover` without reading it, because CircleCI hands the trigger's parameters to
  the continued config and refuses an undeclared one, and the setup job never passes it, because passing a parameter the
  trigger set is "Conflicting pipeline parameters"
  (<https://circleci.com/docs/guides/orchestrate/dynamic-config/>). The project needs "Enable dynamic config using setup
  workflows"; a setup workflow cannot be rerun. `holocron update ci` (`commands/update-ci/`) turns the switch on (set),
  off (delete) or reads it through the optional `getVariable`, `setVariable`, `deleteVariable` and
  `describeVariableChange`; the `switch-circleci` workflow calls it behind the `ci-circleci` Environment. A `circleci/`
  slug (GitHub App project, `HOLOCRON_CIRCLECI_PROJECT`) starts through `pipeline/run`. This repo's settings are in
  `.holocron/circleci.ts`; `lint:data` and `scan:secrets` are left out because a missing linter passes. Changing a repo
  from `side-by-side` to another mode leaves `.circleci/continue.yml` behind, unread; delete it. Spec, "Backup runs".
- **The dynamic-configuration setting** (#3198). A setup configuration runs nothing with the project's
  `advanced.setup_workflows` off. `readDynamicConfig()` (`commands/read-dynamic-config/`) answers `undefined`, loading
  and calling nothing, unless `ci.circleci.mode` is `side-by-side`; else it loads the CircleCI plugin by name and reads
  the setting through the optional `Ci.getDynamicConfig`. `setup` (`setup/dynamic-config-step/`) turns it on with
  `enableDynamicConfig` only when it is off (`--dry-run` reads and does not write), and `doctor ci`
  (`doctor-ci/dynamic-config-row.ts`) fails when it is off. No plugin, token or project, or a failed read, is a skip
  with the reason. Only that one field is written (`PATCH /project/{slug}/settings`, body
  `{"advanced":{"setup_workflows":true}}`, <https://circleci.com/api/v2/openapi.json>, `patchProjectSettings`). The
  plugin gets only a `--token circleci=...`, never a bare `--token`, which `setup` is run with for GitHub. The `GET`
  was read on this project; the `PATCH` has not been sent to CircleCI.
- **The `ci` capability and the CircleCI plugin** (#3158). `Ci` gained the optional `startRun`, `rerun`, `listJobs` and
  `describeStartRun` (`CiStartInput`, `CiStartedRun`, `CiRerunOptions`, `CiJob`, `CiRequestDescription`); the GitHub
  plugin implements none of them. `@theholocron/circleci-client` (`clients/circleci-client`, groups `me`, `pipelines`,
  `workflows`, the token in the `Circle-Token` header) and `@theholocron/holocron-plugin-circleci` (`CircleciCi`, a run
  is a workflow) are the two packages; `HOLOCRON_CIRCLECI_TOKEN` (`CIRCLECI_TOKEN`, keyring `circleci`) is declared
  optional for the `dev` layer. The project slug is `project.slug` in `.circleci/info.yml` (committed, #3183), else `HOLOCRON_CIRCLECI_PROJECT`, else `gh/<owner>/<repo>` from `repo.name` and the org. An API v2 endpoint for a job's step output
  is not documented, so `listJobs` is as far as logs go.
- **Secrets (#3160).** A `repo.secrets.sync` entry with `scope: "circleci"` (`keys` required, a `ConfigError` without) is
  written by `sync secrets` as **project environment variables**, never contexts, through the plugin's `secrets`
  capability loaded by name (`CircleciSecrets`; `--to circleci` writes only these). `secretRoutes()`, `syncedSecrets()`
  and `matrixPlaces()` leave the scope out of GitHub's side, because `parseScope` does not take it. `doctor secrets`
  looks only for the names the vault holds a value for (`circleciRows()`), so a token nobody has made is a skip. Every
  job of the project reads a project variable, backup jobs included.
- **Reporting back.** With `report` (default on; `side-by-side` ignores it: a backup run never posts, a cutover always does) the job runs its commands, keeps the exit code, posts a commit status
  whose context is the task's required check (so the ruleset's required context is met by name) and exits with the
  code. The repository comes from the checkout's `origin` remote: in a GitHub App project `CIRCLE_PROJECT_USERNAME` is
  CircleCI's organization name. It needs `HOLOCRON_STATUS_TOKEN` among the CircleCI project's variables. With `ci.aggregate: none` the ruleset matches the
  names itself. With `actions|sentinel`, `ci.circleci.aggregateStatuses: true` (#3159) makes the aggregate count a task's
  commit status as its check, and `ci.pin` must be off (a status cannot satisfy it; the config refuses both). Details:
  [the-ci-aggregate-check](the-ci-aggregate-check.md).
- **Limits.** It survives an Actions outage, not a git or API one (CircleCI reads the config and clones from GitHub). It
  does not release, and has nothing for Dependabot or CodeQL.
- **Not verified live** (no CircleCI account was used): that CircleCI accepts a pipeline whose only workflow is gated
  off, that the
  `cimg/node:lts` image carries the Node version the repo needs, and that a commit status satisfies a ruleset's
  required check of the same name. `circleci config validate` was not available.
