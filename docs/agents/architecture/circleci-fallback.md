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
  `setup`, `sync` (its `config` step) and `probe generated check` take the file with no new step. The CLI validates the
  block in `resolveConfig()` (`validateCircleci()`, a `ConfigError` naming the setting).
- **Cutover.** In `fallback` mode (the default) the one workflow has `when: << pipeline.parameters.holocron_cutover >>`
  and the parameter defaults to `false`, so a push runs nothing and costs nothing. A person runs a pipeline with the
  parameter `true`. `side-by-side` and `primary` do not gate. `holocron cutover circleci` (#3158, `commands/cutover-circleci/`, a new `cutover` verb recorded in
  `tech-cli-verb-commands`) does it: `runCutoverCircleci()` loads the plugin by name with `loader.loadNamedCapability("circleci",
{}, "ci")` (`ci` is a single capability and GitHub keeps it), reads `ci.circleci` (its absence is a failing row), takes
  `--branch` or the checked-out branch, and calls `startRun({ branch, parameters: { holocron_cutover: true } })`. `--dry-run`
  prints `describeStartRun()`, the method, address, headers (the `Circle-Token` value is never filled in) and body, and
  reads no token. A live call needs `--yes` or an answer to a question (a `NonInteractiveError` without a terminal).
  `--status` only reads `listRuns()`.
- **The `ci` capability and the CircleCI plugin** (#3158). `Ci` gained the optional `startRun`, `rerun`, `listJobs` and
  `describeStartRun` (`CiStartInput`, `CiStartedRun`, `CiRerunOptions`, `CiJob`, `CiRequestDescription`); the GitHub
  plugin implements none of them. `@theholocron/circleci-client` (`clients/circleci-client`, groups `me`, `pipelines`,
  `workflows`, the token in the `Circle-Token` header) and `@theholocron/holocron-plugin-circleci` (`CircleciCi`, a run
  is a workflow) are the two packages; `HOLOCRON_CIRCLECI_TOKEN` (`CIRCLECI_TOKEN`, keyring `circleci`) is declared
  optional for the `dev` layer. The project slug is `gh/<owner>/<repo>`, from `repo.name` and the org. CircleCI documents
  the pipeline endpoint as not supporting a GitHub App or GitLab project, and an API v2 endpoint for a job's step output
  is not documented, so `listJobs` is as far as logs go. Secrets to CircleCI contexts (#3160) add a `secrets` capability
  to the same plugin and client.
- **Reporting back.** With `report` (default on) the job runs its commands, keeps the exit code, posts a commit status
  whose context is the task's required check (so the ruleset's required context is met by name) and exits with the
  code. It needs `HOLOCRON_STATUS_TOKEN` in the CircleCI project's context. With `ci.aggregate: none` the ruleset matches the
  names itself. With `actions|sentinel`, `ci.circleci.aggregateStatuses: true` (#3159) makes the aggregate count a task's
  commit status as its check, and `ci.pin` must be off (a status cannot satisfy it; the config refuses both). Details:
  [the-ci-aggregate-check](the-ci-aggregate-check.md).
- **Limits.** It survives an Actions outage, not a git or API one (CircleCI reads the config and clones from GitHub). It
  does not release, and has nothing for Dependabot or CodeQL.
- **Not verified live** (no CircleCI account was used): that CircleCI accepts a pipeline whose only workflow is gated
  off, that `CIRCLE_PROJECT_USERNAME` and `CIRCLE_PROJECT_REPONAME` are the org and repo in a GitHub App project, that the
  `cimg/node:lts` image carries the Node version the repo needs, and that a commit status satisfies a ruleset's
  required check of the same name. `circleci config validate` was not available.
