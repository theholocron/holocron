---
id: SPEC-0129
status: proposed
issue: theholocron/holocron#3207
blocked-by: []
related:
  - theholocron/holocron#3206
discussion:
  url: https://discord.com/channels/1303969001822486568/1581859322097311896
---

# What the free tiers give us, and what to do before they run out

A spike (#3207). For each service we lean on: what we use, how near the limit we are, what is hard to recreate, and a
recommendation. Written 2026-12-13.

**How sure each number is.** The counts of our own use (stories, checks, runs) come from this repository and GitHub and
are measured. The plan limits come from web searches of vendor pages and third-party summaries; they were not read
from each vendor's live pricing page, and where sources disagreed that is said. Our usage inside a vendor's own
dashboard (Checkly, Chromatic, Cypress Cloud, Sentry, PostHog) was not readable from here, so those rows say
"estimate". Check a limit on the vendor's page before acting on it.

## Summary

| Service       | Use here                                                          | Limit (free)                                                            | Where we stand                                                  | Recommendation                             |
| ------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------ |
| Chromatic     | 5 projects, 155 stories, on every UI pull request and push        | 5,000 snapshots a month, testing pauses at it                           | Likely over within days (see below)                             | **Trim now**                               |
| Cypress Cloud | 9 tests in 5 spec files, recorded on every UI run                 | 500 test results a month                                                | Likely over within days                                         | **Trim**, apply for the open-source plan   |
| Checkly       | 5 checks, 6 heartbeats, 1 dashboard, 1 status page                | Hobby: about 10,000 API check runs, 10 uptime monitors (sources differ) | Probably over if the checks run every 5 to 10 minutes           | **Trim**, set frequencies                  |
| Axiom         | 3 datasets (`holocron`, `-sentinel`, `-comlink`)                  | Personal: 500 GB a month, 30 days, 3 datasets, 3 monitors               | Volume is far under; the dataset count is at the limit (3 of 3) | **Keep**, check the plan                   |
| CircleCI      | Fallback only; `side-by-side` decides and runs nothing by default | 30,000 credits a month (400,000 for public open source)                 | Near zero while it stays off                                    | **Keep**                                   |
| Codecov       | Every package's coverage                                          | Free for public repositories                                            | Not limited                                                     | **Keep**                                   |
| Sentry        | Sentinel and Comlink errors                                       | Developer: 5,000 errors a month (third-party figure)                    | Not measured                                                    | **Keep**, watch an error storm             |
| PostHog       | Opt-in CLI telemetry                                              | 1,000,000 events a month                                                | Not measured; opt-in only                                       | **Keep**                                   |
| Doppler       | A plugin exists; no config in this repository names it            | Not looked up                                                           | Not used here                                                   | **Ask**: is it used in another repository? |
| Vercel        | See #3206                                                         | Pro plan                                                                | Under its own issue                                             | **Pay or trim per #3206**                  |

## Chromatic

**Use.** `test:visual` builds one Chromatic project per component package (`bootstrap`, `display`, `forms`,
`interaction`, `page`; `.holocron/tests.ts`). The five project tokens were added on 2026-12-12. There are 155 story
exports across the five packages (61, 33, 22, 28 and 11).

**Measured.** From 2026-12-12 to 2026-12-13 the workflow ran 73 times (57 pull request, 16 push to `main`). In 35 of
them the Chromatic step ran, five projects each: **175 builds in two days**.

**Limit.** 5,000 snapshots a month on the free plan, one browser, no overage; review and testing pause at the limit.

**Estimate.** The workflow passes no `onlyChanged` (TurboSnap), so a build snapshots every story: about 155 snapshots a
run, 35 runs, about 5,400 snapshots, an upper bound because Chromatic may skip a story it has seen before. Even at a
third of that the allowance lasts about a week of normal pull request traffic. The actual figure is on Chromatic's usage
page, which is the first thing to read.

**Hard to recreate.** The hosted review of visual changes, the baseline per branch and the browser rendering. A
self-built version (Playwright screenshots, stored baselines, a review step) is real upkeep.

**What we can cut.**

1. Turn on TurboSnap (`onlyChanged: true`; the checkout already uses `fetch-depth: 0`), so a pull request snapshots only
   the stories a change reaches.
2. Run on `main` only to keep baselines, and on a pull request only when it is ready for review or carries a label (the
   `deploy-preview` label already does this for previews).
3. Skip Dependabot and draft pull requests.
4. Merge the five projects' builds when only one package changed (the relevance job reads the diff already).

**Recommendation: trim now**, in this order 1, 3, 2. Paying is $179 a month for 35,000 snapshots (sources differ; not
worth it for a library with no consumers yet).

## Cypress Cloud

**Use.** 9 tests in 5 spec files (`components/cypress.config.ts`), recorded with `HOLOCRON_CYPRESS_RECORD_KEY` on every
UI run.

**Limit.** 500 test results a month, 30 days of data. Past it recording keeps working, new results are hidden and
parallelization is switched off; the run does not fail.

**Estimate.** 9 tests a run times about 35 UI runs in two days is about 315 results: the month's allowance in under four
days.

**Hard to recreate.** The dashboard, flake analysis and parallel load balancing. The Cypress runner itself is free and
unaffected.

**Options.** (a) Apply for Cypress's plan for public open-source projects (reported at 100,000 results a month and 5
users; confirm the terms). (b) Stop recording by leaving the record key unset: the job already runs unrecorded without it
and nothing else depends on the dashboard.

**Recommendation: trim.** Apply for (a); until it is granted, unset the key.

## Checkly

**Use.** Five checks: Docs, two for Sentinel (a GET expecting 405 with a body assertion, an unsigned POST expecting 401)
and two for Comlink (the same pair); all from `us-east-1`. Six heartbeats (`check-tokens`, `doctor-tokens`,
`sync-specs`, `sync-incidents`, `sync-prs`, `reconcile-projects`), one dashboard and one public status page on
`status.<domain>`. None of the checks sets a frequency, so Checkly's default applies.

**Limit.** Sources agree on Hobby at about 10,000 API check runs and 1,000 browser runs a month and 10 uptime monitors;
they disagree on locations (4 or 6) and retention, and none stated the heartbeat or status page allowance. The repo
records that the free plan already refuses a private dashboard, a status page domain (402) and automated incidents
(403) (`.holocron/monitoring.ts`), so the dashboard is public and the status page has no domain of its own.

**Estimate.** Five API checks every 5 minutes is 43,200 runs a month (4 times the allowance); every 10 minutes is
21,600 (twice); every 15 minutes is 14,400. Whether Checkly counts them as API checks or uptime monitors, and whether
they already run, is on its usage page.

**Hard to recreate.** Checks from several regions, the hosted status page, the incident automation, and a check that
runs from outside our own infrastructure and CI. The heartbeat is what notices a scheduled GitHub Actions workflow that
stopped, so rebuilding it on Actions would watch Actions with Actions.

**What we can cut.** Set `frequency` per check. The signature checks need not be fast (hourly); the two uptime checks
could run every 10 to 15 minutes, with one region. The Docs check can be hourly.

**Recommendation: trim.** Set explicit frequencies (the two uptime checks every 15 minutes and the others hourly: about 7,900 runs a month for the five, #3283), keep
the heartbeats and the status page, and read the plan's usage page for the real counts before spending anything.

## Axiom

**Use.** `holocron-sentinel` (structured webhook logs), `holocron` and `holocron-comlink`. Used by the cron move work
(#3206) to read dispatches.

**Limit.** The Personal plan is listed at 500 GB loaded a month, 30 days of retention, 25 GB stored, **3 datasets**,
1 user and 3 monitors ([Axiom's limits page](https://axiom.co/docs/reference/limits)). Volume is nowhere near it for
webhook logs. (An earlier version of this spec said 2 datasets, from search summaries that were out of date.)

**Open question.** The organization has exactly three datasets, so on Personal it is at the limit: a fourth, for example
one per Sentinel instance, could not be made without dropping one or paying. `holocron-comlink` is empty and holds one of
the three slots (ADR 0019 reserves it). Which plan the organization is on only the dashboard shows (Settings > Usage).

**Recommendation: keep.** Watch the dataset and monitor counts, not the volume.

## CircleCI

`ci.circleci` is in `side-by-side` mode: one small job decides, and the real jobs run only after
`holocron update ci --backup on` or a cutover. The `large` resource class costs credits per minute, so a full backup
run of three tasks is the thing to measure before turning it on. The Free plan has 30,000 credits a month and 400,000 for
public open source on Linux. **Keep.**

## Codecov, Sentry, PostHog

- **Codecov**: free for public repositories (unlimited uploads); the 250-upload limit applies to private ones, so check it only if a private repository
  uploads coverage. **Keep.**
- **Sentry**: Developer plan, 5,000 errors a month per third-party summaries, one user. An error loop in Sentinel is the
  way to hit it, so keep the sample rate low. **Keep.**
- **PostHog**: 1,000,000 events a month, 5,000 recordings; only opt-in CLI telemetry sends events. **Keep.**

## Doppler

No `holocron.config.ts` or `.holocron/` file here names it (the vault is 1Password). The plugin and client exist. If
another repository uses it, its limits belong in that repository's version of this table. **Ask the maintainer.**

## Follow-up issues

1. #3281 Chromatic: TurboSnap, skip drafts and Dependabot, build on ready.
2. #3282 Cypress: unset the record key, apply for the open-source plan.
3. #3283 Checkly: set `frequency` on every check and keep one region.
4. #3284 Axiom: confirm the plan against 3 datasets.
5. A repeat of this table once the first week of numbers from the vendors' usage pages is in.
