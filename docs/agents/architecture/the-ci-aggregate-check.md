# The ci aggregate check

**The `ci` aggregate check** (#1613, spec `ci-flat-task-vocabulary`, epic #1612). One stable required check: the
reusable `ci/workflows/ci.yml` has one job, `Required checks` (called from the caller job `ci`, so the context is `ci / Required checks`), that polls the Checks API for the PR's head commit until every
`expected` id has a check run named `<id> / ...` and has completed, and every `statuses` entry (the coverage provider's statuses, `Coverage.statusContexts()`: `codecov/` by default when none is loaded) reached `success`, or 30 minutes pass; an id that never posted fails. Only the newest run of each check name counts (latest `started_at`, then `id`), so a cancelled first batch or a job that failed and was re-run to green does not hold the aggregate red (#2171). `aggregateChecks()` derives both
inputs from the same list the ruleset used to take (`required: true` tasks, then `extraRequiredChecks`, using
the names the checks post) and `aggregateCaller()` renders the thin caller, written as `ci.ci.yml` only in the repo that contains
the reusables. The summary lists every expected check with a link, failures first, plus `::error` annotations.
`requiredChecks(config, aggregate)` is `ci / Required checks` and `DCO` where the repo has the aggregate (`ci.aggregate: actions|sentinel`) and the per-task list elsewhere (holocron itself sets `ci.aggregate: none`, #2748), so a repo with no
`ci` caller is never told to require it. A rename or a new workflow no longer touches a ruleset.

## Counting a task's commit status in a CircleCI cutover (#3159)

The CircleCI fallback (`circleci-fallback.md`, SPEC-0122) posts each task's required context as a commit status, not a
check run, so an aggregate that reads check runs would never pass. A repo opts in with
`ci.circleci.aggregateStatuses: true` (validated in `resolveConfig()`: a boolean, never with `ci.pin`, which a status
cannot satisfy, and never with `ci.circleci.report: false`, because then nothing posts a status). Nothing infers a
cutover from data; a repo that leaves it out is unchanged byte for byte (generated files, verdicts, API calls).

- **One rule, one place.** `evaluateAggregate()` takes `taskStatuses` and, for each expected id, also reads the commit
  statuses whose context starts with `<id> /`. `aggregateChecks()` returns `taskStatuses: true` (the key is absent
  otherwise), and every reader passes it on: Sentinel (`readAggregateChecks()` at the pull request's **base**, so a pull
  request cannot switch it on for itself; `runCiAggregate()`; `postAggregate()`), `reconcile ci`, and
  `requiredChecksVerdict()`. The Actions poller is the jq program in `ci/workflows/ci.yml`, a copy kept equal by
  `evaluate-aggregate.conformance.test.ts`; the generated caller passes `task-statuses: true` only for an opted-in repo.
- **Matching.** A status counts for task `<id>` when its `context` starts with `<id> /`, the same match as a check run.
  Per context the newest status wins (the API lists newest first; the poller's combined status call already keeps one
  per context). `success` passes, `pending` is not done, `failure` and `error` fail.
- **One row per task.** A check run and a status for the same task never count twice or both as required: the id is one
  row, any pending or failing run or status holds it back, and a status replaces a run that never finished (still going
  or cancelled), which is what an Actions outage leaves behind. A completed run that did not pass still counts against the task.
- **API cost.** None added. `postAggregate()` already reads the commit statuses on every read (pages of 100, up to 10), and
  the poller already reads the status API. Sentinel's quota reserve is unchanged. A `status` delivery for a context that
  starts with `<id> /` is now one the aggregate waits for (only for an opted-in base), so it is computed instead of
  dropped after the cached config read.
- **Saying so.** The aggregate's summary starts with "Cutover: a commit status named `<id> / ...` counts as that task's
  check", and a row that a status decided says `(commit status)` in its result.
- **Not done.** `close work` and the board's checks read the ruleset's required names, not the config, so they do not
  pass `taskStatuses` yet; a CircleCI `ci` provider and the cutover command are #3158.

## Leaving the DCO check out (`ci.dco`, #3315)

Sentinel alone posts `validate:dco`, and `requiredChecks()` lists it with or without the aggregate. A repo in an organization with no Sentinel App sets `ci: { dco: false }`: `requiredChecks()` then omits it, so `setup` writes the ruleset without it and `doctor repo` (through `requiredChecksFor()`) does not expect it. Unset or `true` is the old list, byte for byte.
