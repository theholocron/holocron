---
id: SPEC-0122
status: draft
issue: theholocron/holocron#3133
blocked-by: []
related:
  - theholocron/holocron#2426
  - theholocron/holocron#2950
discussion:
  url: https://discord.com/channels/1303969001822486568/1580310743373586645
---

# CircleCI as a CI provider: fallback, side by side, replacement

Spike for #3133. Read 2026-12-09. Every number has its source in "Sources"; a statement marked **(inferred)** is
reasoning from those sources, and one marked **(unverified)** needs a live test that this spike was not allowed to run
(no CircleCI account, no GitHub setting changed).

## Answer in one page

- **Fallback: build it, small.** One generator turns the `tasks` manifest into `.circleci/config.yml`; every job runs
  `holocron run <task>`, the command the repo already runs locally. It is off unless a repo opts in with
  `ci.circleci`, and a repo that does not opt in generates no new file. It survives a **GitHub Actions** outage (and a
  webhook outage if the pipeline is started through CircleCI's API). It does **not** survive a git or API outage:
  CircleCI reads the config file and clones the code from GitHub **(inferred)**. A release cannot run in a real GitHub
  outage, because it pushes tags and a changelog commit to GitHub.
- **Side by side: as a backup, behind a switch** (#3176, #3193, the maintainer's decision, replacing this spike's "defer"). A
  chosen subset runs beside Actions to see how CircleCI performs. It never gates: it posts no required context, and it
  does nothing until a person turns it on. See "Backup runs".
- **Full replacement: do not build now.** Dependabot, CodeQL, Sentinel's webhook-driven checks, the `ci` aggregate poller
  and the release job (tag, GitHub Release, OIDC) are GitHub features. Replacing Actions means keeping GitHub
  anyway. The generator makes a replacement possible for the tasks that are `holocron run` commands, which is the
  honest ceiling.

## What we have today

- The `ci` capability (`Ci` in `cli/cli/src/plugin/capabilities/capabilities.type.ts`) has `listRuns` and `getRun`
  only. The GitHub plugin implements it.
- `@theholocron/astromech` turns `tasks` into GitHub files: `generators/github-action-thin-callers` (the callers),
  `generators/github-action-reusable-workflows`, `generators/task-check-contexts` and `generators/required-checks` (the
  context names), `generators/aggregate-*` (the `ci` aggregate), and `generators/turbo`, `scripts` and `codecov`
  (not GitHub-specific). The names `WORKFLOW_CHECK_CONTEXTS` and `SENTINEL_CHECK_CONTEXTS` live in the thin-caller
  folder but are only a table of strings.
- Task-neutral already: `registry/` (`TASKS`, `CI_ORDER`), `vocabulary/`, `tasks/run` (`holocron run <task>`),
  `tasks/ci` (`holocron run ci`), the manifest schema (`config/schema`). A task is a command; GitHub appears only in
  the generators and in the context names. This split is the basis for the fallback.
- This repo's ruleset requires each check on its own (`ci.aggregate: none`), so the required contexts are the strings
  in `WORKFLOW_CHECK_CONTEXTS` plus `validate:dco / Run Developer Certificate of Origin`.

## Which GitHub outages CircleCI survives

CircleCI is a GitHub integration here (GitHub App or OAuth project). The chain for a pull request is: GitHub
webhook, CircleCI creates a pipeline, CircleCI reads the config file from the repo, CircleCI clones the repo, jobs run,
CircleCI reports status back through GitHub's API.

| GitHub layer down                                                                          | Pipeline starts?                                                                                                              | Can clone? | Can report back? | Verdict                                                             |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------- | ------------------------------------------------------------------- |
| Actions only (GitHub-provided runners, queue, workflow start; the most common 2026 events) | Yes                                                                                                                           | Yes        | Yes              | Works. This is the case to build for.                               |
| Webhooks and events only                                                                   | Not on push or PR. Yes through the CircleCI API (`pipeline/run`), which is supported for GitHub OAuth and GitHub App projects | Yes        | Yes              | Works if a person or script starts the pipeline.                    |
| Git operations (clone, fetch)                                                              | Started yes, then the checkout step breaks                                                                                    | No         | Maybe            | Does not work.                                                      |
| REST and GraphQL API                                                                       | CircleCI cannot read config or post status **(inferred)**                                                                     | Maybe      | No               | Does not work.                                                      |
| Checks and Statuses API only                                                               | Yes                                                                                                                           | Yes        | No               | Jobs run, but nothing can gate a merge: GitHub would not show them. |
| GitHub.com fully down                                                                      | No                                                                                                                            | No         | No               | Does not work.                                                      |

Other paths, all **(inferred)** from the docs, none tested:

- Custom webhook triggers and scheduled pipelines need no GitHub webhook, but both still point at a repo for the
  config and checkout, so both need GitHub's git and API.
- A GitLab or Forgejo mirror would avoid GitHub for clone and config, but CircleCI's API trigger and schedule are not
  supported for GitLab projects, and a mirror is a separate project to run. Out of scope; listed as the only way to
  survive a git outage.
- What GitHub's 2026 availability reports show (Actions-specific events: 2 February GitHub-provided runners unavailable, 5 March
  95% of runs delayed about 30 minutes, 6 May about 17% of standard-runner jobs, 9 July delayed and dropped job
  starts; incident counts per month between 2 and 9 across all of GitHub) are mostly Actions events, so the fallback
  covers the common case, not the rare total outage.

What a cutover can and cannot do in a real outage: it can run the same checks on a pull request and report them
under the required names while Actions is down but the API is up. It cannot run during a git or API outage, cannot
merge anything (merging is GitHub), and **cannot release**: a release creates tags, a GitHub Release and pushes a
changelog commit, all GitHub operations. npm trusted publishing does accept CircleCI cloud (not GitHub-only), without
provenance, but each package would need a second trusted-publisher registration **(unverified whether npm allows more
than one per package)**. A release is therefore out of the fallback; the runbook is: wait, or publish by hand.

## Reporting back and the required contexts

CircleCI reports in two ways:

- Commit statuses, one per job, named `ci/circleci: <job>` (an approval or no-op job adds the workflow name). On by
  default.
- GitHub Checks (the separate "CircleCI Checks" GitHub App): one check per workflow, named after the workflow (an
  OAuth project) or the workflow plus the first eight characters of the pipeline definition id (a GitHub App project).

Neither produces `lint:code / Run eslint, actionlint and prettier`. The ruleset needs those exact names, so the choices
are:

1. **The job posts the required context itself (chosen).** A last step of each generated job, run whether the task
   passed or not, posts a commit status whose `context` is the task's context from `WORKFLOW_CHECK_CONTEXTS`
   (`SENTINEL_CHECK_CONTEXTS` for a Sentinel task). GitHub's required status checks accept a commit status as well as a
   check run under the same name, as GitHub documents **(not tested live here)**. It needs one secret, a token with
   the Statuses write permission, in a CircleCI context, and is only possible while the REST API works (the same
   condition as every other fallback).
2. Sentinel posts the checks from CircleCI's webhook. Sentinel is itself a GitHub App driven by GitHub webhooks, so
   it shares the dependency and needs a new inbound route. A later option, not needed for a first slice.
3. Change the ruleset to require `ci/circleci: ...`. Rejected: it breaks the Actions default, and the ruleset is
   changed by `setup`, not by a cutover.

Consequences:

- `ci.aggregate: none` (this repo) works: required contexts are matched by name, whichever system posts them.
- `ci.aggregate: actions|sentinel` reads **check runs** for `<id> / ...` and **statuses** only for names listed in
  `statuses` (Codecov's today). With `ci.circleci.aggregateStatuses: true` (#3159, built) the aggregate also counts a
  commit status named `<id> / ...` as task `<id>`'s check: the rule is `evaluateAggregate()`'s `taskStatuses`, the newest
  status per context wins, a status replaces a run that never finished, and the id stays one row, so a run and a
  status never count twice. Off by default, so no other repo changes.
- `ci.pin` (the opt-in pin of `ci / Required checks` to one GitHub App) does not accept a status: a repo using it must
  unpin to cut over. The pin is off by default.
- Side by side with the same name from two systems: GitHub shows both a check run and a status under one context and
  a red result in either could block or confuse the merge box **(unverified)**. Rule: a task runs in one system per
  commit, never both.

## How a cutover is decided and triggered

Decision: by a person, from the runbook, when GitHub's status page shows Actions degraded. A status-check driven
switch is rejected for now: the signal (status page, API) is itself part of the outage, and a flapping switch doubles
the contexts. Mechanism, so the fallback costs nothing while idle:

- The generated config declares a pipeline parameter `holocron_cutover` (boolean, default `false`). In `fallback`
  mode every workflow is gated on it, so ordinary pushes create a pipeline that runs no job.
  **(unverified:** whether CircleCI accepts a pipeline with no runnable workflow without marking it as an error, and the
  credits an empty pipeline costs, expected none.)
- Cutover is one API call, `POST /api/v2/project/gh/<org>/<repo>/pipeline` with
  `{"branch": "<branch>", "parameters": {"holocron_cutover": true}}`, from a person's shell, a script or a scheduled job
  somewhere that is not Actions. A command that does it (with `--dry-run`) is follow-up work; the generated config also
  works from the CircleCI web app's "Trigger pipeline" button, which lets the parameter be set by hand.
- `side-by-side` mode keeps the cutover and adds the backup run (see "Backup runs"). `primary` mode (full replacement)
  gates nothing: every runnable task runs on every push.
- Sentinel and the ruleset keep gating. Sentinel posts its own checks from webhooks and is unaffected by an Actions
  outage; its checks (`validate:dco` and the others it runs) are not duplicated by the fallback.

## What has no CircleCI equivalent

| Piece                                                                                                | In the fallback                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependabot (version and security updates)                                                            | GitHub-only. Nothing replaces it; it resumes when GitHub does.                                                                                                                                                                                                                                           |
| CodeQL (`scan:code`)                                                                                 | GitHub-only, no `holocron run` command (`local: null`). Not generated.                                                                                                                                                                                                                                   |
| Sentinel's checks (`lint:commits`, `validate:dco`, and others)                                       | Run by Sentinel from webhooks, independent of Actions. In an Actions outage they keep posting. The generator leaves a `sentinel: true` task out by default, so no context is posted twice, and runs it as a `holocron run <task>` job when `ci.circleci.tasks` names it, which covers a Sentinel outage. |
| `ci` aggregate poller (`ci.yml`)                                                                     | Not generated. Needs the follow-up above.                                                                                                                                                                                                                                                                |
| Release (`release.yml`: OIDC trusted publishing, tags, GitHub Release, changelog commit)             | Not generated. Needs GitHub.                                                                                                                                                                                                                                                                             |
| Deploys, previews, `deploy-*`, `sync-*`, `publish-wiki`, `check-notify` and other platform workflows | Not generated: no `holocron run` runner, or they act on GitHub.                                                                                                                                                                                                                                          |
| Required `local: null` tasks (`scan:code`, `validate:hold`, `measure:bundle`, `test:visual`)         | Not generated: a job that does nothing would report a false pass. `validate:hold` reads GitHub labels.                                                                                                                                                                                                   |

## Cost

### Real Actions usage (read 2026-12-09)

`gh api orgs/theholocron/settings/billing/usage` returned the org's Actions usage. This repo is public, so every month
has a full amount and an equal discount: net $0. Billing rows carry one repository per month in this report, so
only the monthly totals are used here, not a per-repo split.

| Month (2026)           | Linux minutes | Gross at $0.006/min |
| ---------------------- | ------------: | ------------------: |
| January to June (each) |  428 to 1,478 |      $2.57 to $8.87 |
| July                   |        20,520 |             $123.12 |
| August                 |        45,224 |             $271.34 |
| September              |        47,263 |             $283.58 |
| October                |        48,607 |             $291.64 |
| November               |       132,243 |             $793.46 |
| December (to the 9th)  |        39,516 |             $237.10 |

The jump from July follows the move to a monorepo with per-package jobs. The rate is the 2-core Linux price on
GitHub's runner price list. Run counts: `gh run list` was limited to the newest 500 runs, which cover only three
hours of 9 December, so wall time per run was not used for sizing; the billing report is the sizing basis.

### CircleCI price

- Credit price: Performance plan starts at $15 per month and includes 30,000 credits; extra credits are $15 per 25,000
  ($0.0006 each). Free plan: 30,000 credits per month. Prepaid: 1,000,000 credits for $600 (also $0.0006); the page
  says discounts start at 5,000,000 credits for $3,000 and does not state a rate.
- Credits per minute (Docker, x86): small 5, medium 10, large 20, xlarge 40, 2xlarge 80. Linux VM: medium 10, large
  20, xlarge 100, 2xlarge 200.
- One medium minute (2 vCPU) is 10 credits, $0.006: the same as GitHub's 2-core Linux minute. At equal runtime and
  size, the list price is a tie.
- Concurrency on the pricing page: 30 Docker jobs on Free, 80 on Performance; 5 and 20 tasks on runners you run yourself.
  Free credits expire monthly; paid ones roll over.

| Use                                                                                  | Minutes per month | Credits (medium, 10 per min) | CircleCI cost                                                                                         | Compare to Actions                          |
| ------------------------------------------------------------------------------------ | ----------------: | ---------------------------: | ----------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Idle fallback (gated, no job runs)                                                   |                 0 |                            0 | $0 (Free plan)                                                                                        | $0                                          |
| One day of cutover, at December's rate (39,516 min over 9 days, about 4,400 per day) |       about 4,400 |                       44,000 | Free covers 30,000 credits a month, so a day or two; Performance adds $15 plus one 25,000 block ($15) | not applicable, Actions is down             |
| Side by side, the heaviest quarter of the work (a quarter of November's 132,243)     |      about 33,000 |                      330,000 | Performance: $15 + 12 blocks of 25,000 = $195                                                         | $0 net today (public repo), $198 gross list |
| Full replacement at November's volume                                                |           132,243 |                    1,322,430 | Performance: $15 + 52 blocks = $795                                                                   | $0 net today, $793 gross list               |

Reading: CircleCI never costs less than Actions for this org, because public-repo Actions are already free. The
fallback is the only use whose cost is close to zero, and only on the Free plan. If the repo goes private, the
comparison is a tie at list price. Minutes on CircleCI will differ from GitHub's (cache, a cold `pnpm install` per
job, startup); not measured **(unverified)**. A resource class matters: the generator defaults to medium.

## Packages and what changes

| Package                                        | Change                                                                                                                                                                                         | Size          |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `@theholocron/astromech`                       | New `generators/circleci-config` (`circleciConfig()`, pure: manifest in, YAML out), exported. `CiConfig` gains `circleci`. Uses `TASKS`, `WORKFLOW_CHECK_CONTEXTS`, `SENTINEL_CHECK_CONTEXTS`. | small         |
| `@theholocron/cli`                             | `generateConfigFiles()` adds `.circleci/config.yml` when `ci.circleci` is set, so `setup`, `sync` and `probe generated check` take it with no new step. `CiConfig` is re-used from astromech.  | small         |
| `ci` capability                                | Stays read-only for now. A CircleCI provider with `startRun` (the cutover call), a rerun and a log read is a later, separate decision.                                                         | later, medium |
| plugin `@theholocron/holocron-plugin-circleci` | Follow-up: `ci` (start, list, get), `secrets` (project variables, contexts).                                                                                                                   | later, medium |
| `apps/sentinel`                                | None for the first slice. A webhook route for CircleCI is the option 2 above.                                                                                                                  | later, medium |
| docs                                           | `cli/cli/README.md` (config), `docs/agents/architecture/` page, this spec.                                                                                                                     | small         |

Overall: the fallback is **small** (two packages, one generator, no live service); a complete CircleCI provider
(plugin, `ci` start and rerun, secrets to contexts, cutover command, aggregate on statuses) is **medium to large**.

Secrets: the `secrets` capability writes GitHub Actions secrets and variables today. CircleCI needs its own context
(`HOLOCRON_STATUS_TOKEN`, and the task secrets). The first slice has the human create the context once (the
runbook); a `secrets` provider for CircleCI (project variables or contexts through its API) is a follow-up.

Built in #3160: **project environment variables**, not contexts, because the generated config attaches no context. A
`repo.secrets.sync` entry with `scope: "circleci"` and a required `keys` list, written by `holocron sync secrets` (or
only these with `--to circleci`) through the plugin's `secrets` capability, loaded by name. Nothing is deleted. Every job
of the project reads them, backup jobs of a branch included, so `HOLOCRON_STATUS_TOKEN` is a fine-grained token with
"Commit statuses: read and write" on this repository only. `doctor secrets` checks that the names exist.

## Who would use it

This org first (it is the repo that has had Actions outages). A repo made from a template gets it by adding
`ci: { circleci: {} }` to its config; an outside user of the CLI gets the same. It is opt-in everywhere.

## Provider or second generator

A second generator in astromech, switched on by `ci.circleci`, next to the Actions one: both read the same manifest and
the same context table. A `ci` provider entry (the capability) is the later plugin and is about talking to CircleCI's
API, not about generating files, so the two are separate concerns. This keeps `generated check` offline: no
provider, no token.

## Side by side

- Which tasks could move without changing required checks: any task with a `holocron run` runner and a context in
  `WORKFLOW_CHECK_CONTEXTS`, as long as it posts the same context and Actions stops posting it. In practice
  `test:unit`, `build` and `typecheck`, the long ones. Moving a task is not done and not planned.
- Trouble to expect when a task moves: duplicate contexts, a rerun that exists in one system only, and the aggregate not
  reading statuses. The backup run avoids all three by posting nothing.

## Backup runs (#3176, #3193)

`mode: "side-by-side"` uses CircleCI dynamic configuration (<https://circleci.com/docs/guides/orchestrate/dynamic-config/>).
`.circleci/config.yml` is a setup configuration with one small job, `decide`, which continues the pipeline with
`.circleci/continue.yml`. That has one workflow per state, each with a job named for the state:

| Job                              | When                                              | Tasks                                 | Statuses |
| -------------------------------- | ------------------------------------------------- | ------------------------------------- | -------- |
| `CircleCI is not running`        | the switch is off (the default)                   | none                                  | none     |
| `CircleCI is running as backup`  | the switch is on                                  | `backupTasks`, by default all `tasks` | none     |
| `CircleCI is running as primary` | `holocron_cutover` is `true`, whatever the switch | `tasks`                               | always   |

The maintainer accepted the second entry (`decide`) on a pull request. It replaces the first form of #3176, where every
job started and then stopped itself, so a switched-off repo still showed each job.

**Parameters.** A trigger's parameters reach the continued configuration too, so it declares `holocron_cutover` and does
not read it; passing it again in the continuation call fails with "Conflicting pipeline parameters", so `decide` passes
only `holocron_state` (<https://circleci.com/docs/guides/orchestrate/dynamic-config/>, "Config continuation
constraints"; <https://circleci.com/docs/guides/orchestrate/pipeline-variables/>). CircleCI's pipeline-variables page
words the conflict more widely (declared in both and triggered through the API); the first cutover shows which is right.

**The project setting** "Enable dynamic config using setup workflows" must be on (default for a project made after
2023-12-01). A setup workflow cannot be rerun.

**The switch** is the CircleCI project environment variable `HOLOCRON_CIRCLECI_BACKUP`. Off is the default.
`holocron update ci --backup on` sets it, `--backup off` deletes it (so presence is the state: CircleCI shows a value
only masked) and `--status` reads it. A manually run workflow, `switch-circleci`, calls the same command behind the
`ci-circleci` Environment's reviewer.

Endpoints, from the API v2 reference (<https://circleci.com/docs/api/v2/index.html>), which documents the slug
`circleci/<org-id>/<project-id>` for a GitHub App project on each:
`GET /project/{slug}/envvar` (`listEnvVars`), `POST /project/{slug}/envvar` (`createEnvVar`) and
`DELETE /project/{slug}/envvar/{name}` (`deleteEnvVar`).

**GitHub App projects.** This repo's CircleCI project is one (a `circleci/...` slug). `POST /project/{slug}/pipeline`,
which the cutover used until now, is documented as not supporting it, so for a `circleci/` slug `startRun` now uses
`POST /project/circleci/{org}/{project}/pipeline/run` (`triggerPipelineRun`) with a pipeline definition, read from
`GET /project/{slug}` and `GET /projects/{id}/pipeline-definitions` unless `HOLOCRON_CIRCLECI_PIPELINE_DEFINITION` names
it. The slug is `project.slug` in `.circleci/info.yml`, else `HOLOCRON_CIRCLECI_PROJECT`; with neither it is `gh/<org>/<repo>`.

**This repo.** `.holocron/circleci.ts`: backup `typecheck`, `build`, `test:unit`; cutover those plus `lint:code`
(with `format`), `validate:deps`, `validate:generated` and `lint:unused`. `lint:data` and `scan:secrets` are left out:
`cimg/node` has no yamllint or gitleaks, and `holocron run` passes when a linter is missing, so the job would post a
green check having checked nothing. `actionlint` is missing for the same reason, so a cutover's `lint:code` checks
eslint and prettier only.

**What a cutover does not post here**, of the required checks in `.holocron/repo.ts`: `lint:data`, `scan:secrets`,
`measure:bundle`, `validate:hold` and the three `codecov/*` statuses. Sentinel keeps posting `validate:dco`,
`lint:commits`, `lint:editorconfig`, `lint:markdown`, `validate:specs` and `validate:docs`. So a merge during an
Actions outage still needs the ruleset bypass for the seven that nothing posts.

**Seen on the first live run** (PR #3196): dynamic configuration is on for this project, the deciding job has the
continuation key and reads the project variables, the `cimg/base` curl has no `--fail-with-body`, and
`CIRCLE_PROJECT_USERNAME` is the CircleCI organization's name (`The Holocron`), not the GitHub owner, so a job reads the
repository from the checkout's remote. The status step of the first form would have posted nothing in a cutover.

**Unverified** (no live run of these): the backup and primary states, that a `pipeline/run` start with
`holocron_cutover` continues without a parameter error, what CircleCI posts for a continued workflow, and that the
`cimg/base` image's `jq` and `curl` are enough (the not-running state shows this one).

## Done when (from #3133)

1. Per-package changes: the table above.
2. Size: small for the fallback; first to ship is the generator with the cutover parameter and the status step.
3. Cost: the tables above.
4. Per use: fallback, build; side by side, defer; replacement, no.
5. Recommendation: build the fallback (this spec's first slice), defer the rest, drop a full replacement.

## First slice built

Issue: #3157 (generator and wiring). Follow-ups: #3158 (cutover command and `ci` provider), #3159 (aggregate on
statuses), #3160 (secrets to CircleCI). `ci.circleci` is `{ mode?: "fallback" | "side-by-side" |
"primary"; tasks?: string[]; image?: string; resourceClass?: string; report?: boolean; aggregateStatuses?: boolean }`.
Default mode is `fallback`; `aggregateStatuses` was added by #3159.

## Second slice built (#3158)

`holocron cutover ci --to circleci [--from github] [--branch] [--status] [--dry-run] [--yes]` starts a pipeline with
`holocron_cutover: true` through the `ci` capability of the new `@theholocron/holocron-plugin-circleci`, over
`@theholocron/circleci-client`. The command names the capability and takes the provider as a flag, as `migrate` and
`sync issues` do: the plugin is loaded by the `--to` name, `--from` is only checked (GitHub Actions is not turned off),
and cutting back is not implemented. The capability gained the optional `startRun`, `rerun`, `listJobs` and `describeStartRun`; the GitHub plugin is unchanged.
The plugin is loaded by name, because `ci` takes one provider and GitHub keeps it. The token is
`HOLOCRON_CIRCLECI_TOKEN`, optional for the `dev` layer. Endpoints used, from the API v2 reference
(<https://circleci.com/docs/api/v2/index.html>): `POST /project/{slug}/pipeline`, `GET /project/{slug}/pipeline`,
`GET /project/{slug}/pipeline/{number}`, `GET /pipeline/{id}/workflow`, `GET /workflow/{id}`, `GET /workflow/{id}/job`,
`POST /workflow/{id}/rerun` and `GET /me`, with the `Circle-Token` header. Two limits found while reading it: the
pipeline endpoint is documented as not supporting a GitHub App or GitLab project (which need the newer trigger API), and
no endpoint for a job's step output is documented, so there is no log reader.

## Not done, on purpose

- The secrets provider (#3160) and a Sentinel route (not filed: option 2, only if wanted).
- Nothing was created in CircleCI, no ruleset or secret changed.

## Sources

All read on 2026-12-09.

- CircleCI pricing: <https://circleci.com/pricing/> (plans, credits, concurrency, $15 per 25,000 credits, 6,000 minutes
  on small Docker).
- Credit pricing and resource classes: <https://circleci.com/product/features/resource-classes/> (credits per minute).
- Resource class sizes: <https://circleci.com/docs/reference/configuration-reference/>.
- Trigger options: <https://circleci.com/docs/guides/orchestrate/triggers-overview/> (API supported for GitHub; custom
  webhook for GitHub App; not for GitLab).
- Status updates and Checks: <https://circleci.com/docs/guides/integration/status-updates/> and
  <https://circleci.com/docs/guides/integration/enable-checks/> (naming).
- npm trusted publishing: <https://docs.npmjs.com/trusted-publishers> (GitHub Actions, GitLab CI/CD, CircleCI cloud; no
  provenance on CircleCI).
- GitHub runner prices: <https://docs.github.com/en/billing/reference/actions-minute-multipliers> ($0.006 per 2-core
  Linux minute).
- GitHub availability reports 2026: <https://github.blog/news-insights/company-news/> (monthly reports).
- This org's usage: `gh api orgs/theholocron/settings/billing/usage`, 2026-12-09.

## Fourth slice built (#3176)

`ci.circleci.backupTasks` (then `shadowTasks`), the two workflows and the switch step in the generator; `holocron update ci`; the optional
`getVariable`, `setVariable`, `deleteVariable` and `describeVariableChange` of the `ci` capability; the `projects` group
of the client and `pipelines.run`; the `switch-circleci` task. The token is now declared for the `dev` and `ci` layers.
#3193 replaced the switch step with dynamic configuration and renamed "shadow" to "backup".
