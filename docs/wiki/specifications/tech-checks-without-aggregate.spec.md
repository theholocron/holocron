---
id: SPEC-0118
status: accepted
issue: theholocron/holocron#2748
blocked-by: []
related:
  - theholocron/holocron#2636
  - theholocron/holocron#2426
  - theholocron/holocron#2388
  - theholocron/holocron#2429
discussion:
  url: https://discord.com/channels/1303969001822486568/1577103470023020635
---

# Reading "the checks are green" without the aggregate

## Problem

`ci: { aggregate: "none" }` (#2636, `holocron.config.ts`) removes the `ci / Required checks` check: the ruleset requires each check on its own, and nothing posts that name. Several readers still look for exactly that check run, so in this repo they never see a verdict:

- `holocron close work --wait` polls `none` until `--timeout` (30 minutes by default) and then reports "not posted yet", so it never marks a pull request ready.
- The board never moves a pull request to In Review by itself, because the rule needs a green aggregate and `none` leaves the status alone.
- The #prs forum gets no CI message, because that message is posted when the aggregate finishes.
- The agent rules (`.holocron/org.md`, step 3 of "Keeping the project board true"; `CLAUDE.md`) still say to wait for the aggregate.

None of this stops the program. Each reader treats "no such run" as "not posted yet" or as nothing to do, which is right while an aggregate is on its way and wrong when the repo has declared there will never be one. This spec lists the readers, says what each does today, and offers ways to let "green" mean something in a repo with no aggregate. The reader code is read-only evidence here; nothing was run against a live service.

## How the aggregate is declared and read

- `ci.aggregate` is `"actions"` (default: the `ci.ci.yml` caller and the polling reusable `ci/workflows/ci.yml`), `"sentinel"` (Sentinel posts the check for a commit whose head config says so) or `"none"` (`CiAggregatePoster`, `cli/astromech/src/config/schema/schema.type.ts`). `aggregatePoster(config)` (`cli/astromech/src/generators/aggregate-poster/aggregate-poster.ts`) reads it.
- `requiredChecks(config, aggregate)` (`cli/astromech/src/generators/required-checks/required-checks.ts`) returns `[ci / Required checks, DCO check]` with the aggregate, and without it `[DCO check, ...taskCheckContexts(config, statusContexts)]`: one context per `required: true` task (`WORKFLOW_CHECK_CONTEXTS`), then `extraRequiredChecks`, then the coverage provider's required statuses. This is the list the ruleset gets in a `none` repo (`holocron setup`, `doctor repo`).
- `aggregateChecks(config)` returns `{ expected, statuses }` from the same manifest: `expected` are task ids (the aggregate waits for a check run named `<id> / ...`), `statuses` are contexts a coverage provider posts. Sentinel calls it through `readAggregateChecks()` on the config at the pull request's **base** ref (`validateConfig()`, cached 30 minutes), so a pull request cannot shrink its own gate; `readAggregatePoster()` reads `ci.aggregate` at the **head** ref.
- `evaluateAggregate()` and `postAggregate()` (`cli/astromech/src/aggregate/`) are the one pure computation of "every expected id and status is satisfied", over the newest run of each name (`newestCheckRuns()`), failing closed. Passing conclusions are `success`, `skipped` and `neutral`. A name that never posted is `missing`, which is `pending` until the deadline.

What each consumer can learn about "which checks must be green":

| Consumer                        | Source of the list                                                                                                                                      | Notes                                                                                                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CLI (`close work`, `reconcile`) | The checkout's config: `aggregateChecks()` / `requiredChecks()`; or the live ruleset through `Source` (`doctor repo` reads `detail.requiredChecks`)     | The checkout's config is the working branch, not the base; the live ruleset is the real gate but is read by a provider call the capability does not expose to `close work` today (unverified for other call sites) |
| A plugin (GitHub)               | Only what it is passed. `Source.getPullRequestChecks(number, repo?)` takes no list of required checks, and the plugin has no config                     | The list would have to be an argument or an option the loader hands in, like `docsCoverage`                                                                                                                        |
| Sentinel                        | The repo's config at a ref over the API (`validateConfig()`, `aggregateChecks()`); the ruleset only if the App may read it (unverified: App permission) | No checkout. Already does this for the aggregate poster, at the base ref                                                                                                                                           |

## The readers

"Today" is what the reader does with `ci.aggregate: "none"`. "Bug?" says whether that is a defect or intended.

| Reader                                                                                                                                                                                                                                                                                 | What it does                                                                                                                                                                                                                                                                   | Today with `none`                                                                                                                                                                                                                                                | Bug?                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `readPullRequestChecks()` and `aggregateState()` (`plugins/holocron-plugin-github/src/capabilities/pull-request-checks.ts`, `AGGREGATE_CHECK`)                                                                                                                                         | The state is the newest run named `ci / Required checks` (`none`, `pending`, `success`, `failure`). `failing` lists every failed check on the commit, not only the aggregate                                                                                                   | `state` is `none` forever; `failing` still works, so a red check is named while the state stays `none`                                                                                                                                                           | Bug for `none` repos: the name is hard-coded and `failing` is already provider-neutral of it             |
| `waitForChecks()` and `runCloseWork()` (`cli/cli/src/commands/close-work/`)                                                                                                                                                                                                            | Polls `getPullRequestChecks`; `success` and `failure` stop, `pending` and `none` are waited on until `--timeout`. Rows are titled `ci / Required checks`                                                                                                                       | With `--wait`: 30 minutes, then "not posted yet", pull request not marked ready. Without `--wait`: one read, same message. A failing check stops the wait early only when the state is `failure`, which cannot happen, so a red check also waits out the timeout | Bug: the wait cannot end for a `none` repo, and a red check is not noticed early                         |
| `BoardItem.pullRequests[].checks` (`plugins/holocron-plugin-github/src/capabilities/project-pull-requests.ts`, GraphQL `checkRuns(filterBy: { checkName: "ci / Required checks" })`)                                                                                                   | Reads the aggregate's newest run on each closing pull request's last commit; `aggregateChecks(runs)` maps it                                                                                                                                                                   | `checks` is `none`                                                                                                                                                                                                                                               | Bug for `none` repos (same hard-coded name; a second copy of `AGGREGATE_CHECK`)                          |
| `planPullRequestStatus()` (`cli/cli/src/commands/project/plan-pull-request-status/`), applied by `reconcile project` and the hourly `reconcile-projects`                                                                                                                               | Open pull request moves the item to `active`; a `success` moves it to `review`; in `review`, a `failure` moves it back; `pending` and `none` leave it                                                                                                                          | No item reaches In Review; Active still works                                                                                                                                                                                                                    | Intended for the rule (pure, takes a verdict), a bug only through its input                              |
| Sentinel board status (`apps/sentinel/src/actions/board-status/run-board-status/run-board-status.ts`, `to-board-status-trigger`)                                                                                                                                                       | On `pull_request` and on `check_run` completed it runs `planReconcile()` then `planPullRequestStatus()` for the issues the pull request closes. A check run other than `SENTINEL_PR_FEED_CHECK_NAME` is dropped before anything is loaded; a non-verdict conclusion is skipped | The `check_run` trigger never fires for a repo with no aggregate (every check run is dropped), so only the `pull_request` events run, and those rely on `pullRequests[].checks`, so `none`                                                                       | Bug: the trigger itself is keyed to the name                                                             |
| Sentinel #prs feed (`apps/sentinel/src/actions/pr-feed/`: `read-pull-request-state`, `sync-pull-request`, `render-ci-message`, `run-pr-feed`; `SENTINEL_PR_FEED_CHECK_NAME`)                                                                                                           | The post's CI state is the aggregate's newest run; a CI message is appended when the aggregate completes (`-# ci:` marker). `check_run` deliveries for other names are dropped                                                                                                 | `ci` is "none posted" in every summary and no CI message is ever posted                                                                                                                                                                                          | Bug for `none` repos                                                                                     |
| Sentinel webhook parser (`apps/sentinel/src/utils/webhook/webhook.ts`, `SENTINEL_PR_FEED_CHECK_NAME` in `utils/constants/constants.ts`)                                                                                                                                                | A completed check run named `ci / Required checks` becomes `check_run.completed` (feed and board); any other completed check run is `check_run.leaf`, read only by the `ci` aggregate action                                                                                   | Every real check is a `leaf`; the `completed` event never occurs                                                                                                                                                                                                 | Intended while the name is the contract; this is where a generalisation has to land                      |
| Sentinel `ci` aggregate (`apps/sentinel/src/actions/ci-aggregate/`, `readAggregatePoster()`, `readAggregateChecks()`, `runCiAggregate()`)                                                                                                                                              | Computes and posts the aggregate (real name where the head says `sentinel`, else the shadow `ci / Required checks (sentinel)`), only when `SENTINEL_CI_AGGREGATE` is `shadow` or `on`                                                                                          | With `none`, `aggregatePoster()` is `none`, so `poster === "sentinel"` is false and, if the mode is `on`, the **shadow** name is posted. Whether this repo's Sentinel runs in `shadow` or `on` is unverified                                                     | Probably intended (the shadow is not read by anyone), but it posts a check nobody requires: needs a look |
| `reconcile ci` (`cli/cli/src/commands/reconcile-ci/`) and `doctor ci` (`doctor-ci/aggregate-row.ts`, `shadow-row.ts`)                                                                                                                                                                  | `reconcile ci` posts the aggregate only where `ci.aggregate` is `sentinel`; `doctor ci` expects no caller for `none`                                                                                                                                                           | `reconcile ci` says there is nothing to post (`run-reconcile-ci.ts`); `doctor ci` passes with "each check is required on its own"                                                                                                                                | Intended, already aware of `none`                                                                        |
| `setup` and `doctor repo` (`run-setup.ts`, `doctor-repo/repo-checks.ts`)                                                                                                                                                                                                               | Ruleset contexts from `requiredChecks()`; `doctor repo` compares them with the live ruleset                                                                                                                                                                                    | Per-check contexts, no aggregate                                                                                                                                                                                                                                 | Intended, already aware of `none`                                                                        |
| Docs and agent rules: `.holocron/org.md` step 3, `CLAUDE.md` / `AGENTS.md` (the `close work`, `Projects`, `ci` aggregate and layout entries), `docs/src/content/docs/commands/close-work.mdx`, `reconcile-project.mdx`, `sentinel.mdx`, `cli/cli/README.md`, `apps/sentinel/README.md` | Say "wait for the aggregate", "In Review from a green `ci / Required checks`", "the one required check"                                                                                                                                                                        | Wrong for a `none` repo (this one)                                                                                                                                                                                                                               | Docs bug; to be fixed with the code, whichever option is chosen                                          |

`git grep "Required checks"` also matches generators, the reusable `ci/workflows/ci.yml` and `reconcile-ci.yml`, their tests and the ADRs; those write or check the aggregate itself and are not readers of its verdict, so they stay as they are.

## Goals

- `close work --wait` ends in a repo with no aggregate: green marks the pull request ready, red stops the wait, and a check that never posts is reported by name.
- The board reaches In Review by itself in a `none` repo, and the #prs feed gets a CI message there.
- A repo that keeps the aggregate (`actions` or `sentinel`) behaves exactly as today: same state, same rows, same events, same API calls.
- One computation of "green", not a third copy of the rules in each reader.
- The list of checks comes from the same source the ruleset uses (`requiredChecks()` / `aggregateChecks()`), so a rename or a new required check needs no second edit.

## Non-goals

- Restoring the aggregate in this repo (#2636 removed it for GitHub quota reasons); that is Option D below, not the aim.
- Changing the ruleset, the required list or the poster setting.
- A merge button: `close work` never merges.
- Any change to how a repo with an aggregate computes it.

## Options

### Option A: compute "green" from the newest run of each required check when `ci.aggregate` is `none`

When the repo's poster is `none`, every reader replaces "the aggregate's newest run" with "the newest run of each required check on the head commit", using the existing pure `evaluateAggregate()` over `{ expected, statuses }` from `aggregateChecks(config)`. The state is `success` when every expected id and status is satisfied, `failure` as soon as one is not (the failing checks are already listed), `pending` while one is running or has not posted, and `none` when nothing is required.

- Readers that read through the `Source` capability (`close work`, `reconcile project`) get the required list as an input: the CLI reads its config and passes `expected` and `statuses` to `getPullRequestChecks(number, repo?, required?)` (an optional argument, so the aggregate path is unchanged) and to `Projects.items` or a second read (`BoardItem.pullRequests[].checks`).
- Sentinel reads the same list through `readAggregateChecks()` at the base ref (already cached) and evaluates the commit in `runBoardStatus()` and `runPrFeed()`. Its webhook parser needs a second trigger: for a repo whose head config says `none`, a completed `check_run` of a required check is the verdict trigger, after the check is known to be required.

Trade-offs:

- Reuses the pure rules; no new vocabulary in the config; `none` stays a pure switch.
- A verdict is now computed in several places at read time. Each completed check run may cause one evaluation, so Sentinel reads (the quota concern of #2426) come back: the same cost that led to `none` could return through the board and feed paths. The cost is bounded if the evaluation runs only after the last required check completes, which needs the whole commit's runs (one `listCheckRunsForRef` call, plus statuses for the coverage contexts).
- `check_run` deliveries for a required check are many per push; Sentinel would drop the ones that are not the last, which it cannot know without a read (unverified: how many reads a push costs).

### Option B: a provider-neutral "required checks verdict" on `Source`

Add an optional `Source.getRequiredChecksVerdict({ number, repo?, required: { expected, statuses } })` returning the same `PullRequestChecks` shape (`state`, `sha`, `failing`), implemented once in the GitHub plugin over `listCheckRunsForRef` and commit statuses with `evaluateAggregate()`'s rules (the plugin cannot import astromech today; the function would move to `@theholocron/cli` or be passed in). `getPullRequestChecks` stays for the aggregate; a thin selector in the CLI picks one by `aggregatePoster()`.

Trade-offs:

- Cleanest boundary for a second provider (GitLab statuses, for example): the capability states what it needs and gives a verdict.
- Two methods that answer the same question, and the board's GraphQL path (`project-pull-requests.ts`) needs its own variant, since it reads a closing pull request's last commit in one query, not a ref's runs. Probably the larger change in code and tests.
- Does not by itself help Sentinel, which uses `@theholocron/github-client` directly and not the `Source` capability for these reads. It would still need the Option A evaluation or a shared function.

### Option C: leave the aggregate readers alone and give `none` repos a different path

Make `close work` and the board explicitly aggregate-only: with `none`, `close work` skips the wait and says so ("no aggregate in this repo; `gh pr checks` or the ruleset decides"), marks nothing ready by itself, and the board's In Review is left to a person or a separate rule (for example "review requested" instead of "checks green").

Trade-offs:

- Smallest change; no new evaluation, no quota risk.
- The agent contract (step 3 of "Keeping the project board true") would carry a repo-dependent branch, and the whole point of `close work --wait` (an agent marks the pull request ready without polling GitHub by hand) is lost in this repo, the one the rules were written for.
- In Review would mean something different here than elsewhere (not "CI is green"), which erodes the board's meaning.

### Option D: restore an aggregate

Set `ci.aggregate` back to `actions` or `sentinel`. Everything works with no code change.

Trade-offs:

- No code, but it reverses #2636, which was made because the aggregate used too much GitHub quota in a burst (`CLAUDE.md`, "Sentinel keeps a quota reserve"; the exact numbers are in that entry and are not re-verified here). It is only an option if that cost can be met another way. Not viable now.

## Recommendation

Option A, built as a single shared function and a small input, with Option B's shape kept open as a later cleanup:

1. One pure function, in astromech next to `evaluateAggregate()`, that returns a `PullRequestChecks`-shaped verdict (`state`, `failing`) from the newest runs and statuses of a commit and the `{ expected, statuses }` list. It is the only place the rule lives.
2. The CLI passes the list down: `getPullRequestChecks()` gains an optional `required` argument; when the repo's poster is `none` the GitHub plugin evaluates the commit's runs against it, otherwise it reads the aggregate exactly as today.
3. Sentinel treats a `none` repo's required checks as the verdict, after reading the list at the base ref, and evaluates only when the completed check is one of the required ones and (in the board) only for pull requests that close an issue. The aggregate-name triggers stay as they are for repos that have one.
4. `close work` rows and docs name "required checks" for a `none` repo and `ci / Required checks` otherwise.

Why A over B first: the evaluation rules already exist and are tested, Sentinel cannot use `Source`, and a verdict for a list of names is the one thing every reader needs. Why not C: it gives up the agent flow that motivated the board rules. Decided: see Decisions 1 and 2.

## Effect on Sentinel

- Sentinel reads the repo's config through the API (`validateConfig()` at a ref) and has no checkout. The list of required checks comes from `aggregateChecks(config)` at the pull request's **base** ref (already how the aggregate action reads `expected`), so a pull request cannot shrink its own gate. The poster (`none` or not) is read at the head ref, as `readAggregatePoster()` does; a head with no usable config counts as `actions`, which would make Sentinel wait for a name that never posts, so for these readers an unusable head config must fall back to "do nothing", not to a verdict (Decision 4).
- New work per delivery in a `none` repo: the base-ref config read (cached), plus one list of the commit's check runs and, if coverage statuses are required, its statuses. This must stay below the quota reserve rules (`QUOTA_RESERVE`, `dispatch()` already stops the board, feed and aggregate below it). Cost under a real burst is **not verified**.
- The shadow `ci / Required checks (sentinel)` is not read by anyone. It is not posted for a `none` repo (Decision 5).
- Sentinel's required-check list must match the ruleset. It does, as long as `requiredChecks()` and `aggregateChecks()` stay derived from the same manifest; `doctor repo` already compares the live ruleset with `requiredChecks()`.

## Effect on a repo that keeps the aggregate

None. `aggregatePoster()` is `actions` or `sentinel`, so every reader takes the path it takes today: the same check name, the same GraphQL, the same `check_run` triggers, the same rows and the same API call count. Each change adds a branch that is taken only for `none`, and each PR's tests must include the unchanged-aggregate case as a regression test (the existing tests of `pull-request-checks`, `project-pull-requests`, `to-board-status-trigger`, `run-pr-feed` and `wait-for-checks` pass without edits).

## Failure modes

- **A required check that never posts for a path-filtered change.** A thin caller with `paths:` posts nothing when no path matches, so `expected` names a check that does not exist for that commit. The aggregate's answer today is `missing`, then a failure at its deadline (30 minutes). Without an aggregate, a ruleset that requires that context blocks the merge too ("Expected, waiting for status"), so the repo has the same property; a reader must not report green over it. Recommendation: `missing` is `pending`, and `close work --wait` fails at its timeout naming the check, as the aggregate does. Whether a path-filtered task should be dropped from the required list is the ruleset's question and out of scope (Decision 3). Not verified: how many required tasks in this repo have path filters.
- **A check that is re-run.** The newest run of each name counts (latest `started_at`, then id), as in `newestCheckRuns()` and `readPullRequestChecks()`. A first run that did not pass and a re-run that is still going is `pending`, not `failure`; a re-run that went green is `success`.
- **A cancelled run.** `cancelled` is `pending` in the plugin (a superseded run), and a `failure` in `evaluateAggregate()` unless it is not the newest. Option A reads a cancelled newest run as `pending` and tests it (Decision 6).
- **Skipped and neutral checks.** `skipped` and `neutral` pass in `evaluateAggregate()`. A required check that is skipped on purpose therefore counts as green, as it does for the aggregate (GitHub treating a skipped required check as passing is its documented behaviour but is not verified here). `readPullRequestChecks()` today maps a `skipped` aggregate to `none`; for individual checks the passing set is the aggregate's.
- **A name that matches by prefix.** `expected` ids match a run named `<id> / ...`, so a sibling check with the same prefix is read as part of that task, as the aggregate already does.
- **Checks posted by an app other than Actions** (Sentinel's own: `lint:commits`, `validate:specs`, `validate:dco`). They carry the same names and are matched the same way, so they count. If Sentinel is down they are `missing`, the same as for the ruleset.
- **A config that cannot be read.** The list is empty or unknown: the verdict must be `none` (unknown), never `success`; `evaluateAggregate()` already fails closed on an empty `expected`.
- **Quota.** See "Effect on Sentinel". A low quota must skip the evaluation, not report a verdict; the hourly `reconcile-projects` repairs the status.

## Rollout

Small PRs, each with its own tests and docs, in order; each is safe to stop after.

1. **The shared verdict function** in astromech: `PullRequestChecks`-shaped result from runs, statuses and `{ expected, statuses }`, over `evaluateAggregate()` and `newestCheckRuns()`. Unit tests for every failure mode above (re-run, cancelled, skipped, never posted, empty list). Docs: `cli/astromech/README.md`.
2. **`close work` and the GitHub plugin**: `getPullRequestChecks()` takes an optional list; `close work` reads `aggregatePoster()` and passes the live ruleset's required contexts for `none`, or the config's list when that read fails (Decision 2); rows and the failing line say "required checks". Tests for `none` and the unchanged aggregate path; docs `close-work.mdx`, `cli/cli/README.md`, `.holocron/org.md` step 3, `CLAUDE.md` and `AGENTS.md`.
3. **The board in the CLI**: `project-pull-requests.ts` reads a pull request's last-commit check runs and the same function decides `BoardPullRequestChecks` for `none`; `reconcile project` passes the list. Tests; docs `reconcile-project.mdx`.
4. **Sentinel's board and feed**: the base-ref list, a trigger for a required check's completion in a `none` repo, evaluation and the CI message. Tests for the trigger, quota and the unchanged aggregate path; docs `apps/sentinel/README.md`, `sentinel.mdx`.
5. **Clean-up**: stop posting the shadow check for `none` repos (Decision 5), move the duplicated `AGGREGATE_CHECK` constants to one, and fix the leftover docs. The acceptance check for the issue: in this repo `close work --wait` marks a pull request ready and the board reaches In Review by itself (a live check by the maintainer; not verified here).

## Decisions

The maintainer answered the questions one at a time. Each answer is recorded here with what it changes.

1. **Option A.** When `ci.aggregate` is `none`, "green" is computed from the newest run of each required check. A later move to Option B is not decided and not planned.
2. **The required list is the live ruleset's required contexts, read through the provider; when that read fails or the provider cannot give it, the config's list (`aggregateChecks()`) is used.** For Sentinel the same order applies: the ruleset when its App may read it (unverified), otherwise the config at the base ref. The doctor's ruleset comparison already reads the live contexts, which is where the provider read starts.
3. **A required check that never posts stays `pending`**, and `close work --wait` fails at its timeout naming the check, as the aggregate does. The verdict never reports green over a missing required check.
4. **When Sentinel cannot read the head config it does nothing and logs it.** It does not assume `actions`.
5. **Sentinel does not post the shadow `ci / Required checks (sentinel)` for a `none` repo.**
6. **A cancelled newest run is `pending`.** The verdict function treats it so and has a test for it.
7. **Only required checks decide.** `close work` marks the pull request ready when every required check is green, whatever the optional checks are doing; their failures are still listed in the output.
8. **The generated agent block and the docs say "the required checks are green" for every repo.** They do not name the aggregate and do not branch on the setting.

## Open questions

None.
