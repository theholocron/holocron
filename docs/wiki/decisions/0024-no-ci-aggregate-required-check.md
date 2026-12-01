---
id: ADR-0024
title: "No `ci / Required checks` aggregate in this repo; each check is required on its own"
status: accepted
date: 2026-11-30
owners: []
specs:
  - .notes/process-sentinel-posts-ci.spec.md
  - docs/wiki/specifications/tech-checks-without-aggregate.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577145000968589432
supersedes: []
superseded-by: []
tags: [ci, sentinel, github-api, quota]
---

# ADR-0024 — No `ci / Required checks` aggregate in this repo; each check is required on its own

- Status: accepted
- Date: 2026-11-30 (recorded; the setting was made in #2636)
- Issue: #2636, #2426

## Context and Problem Statement

The ruleset required one stable check, `ci / Required checks`, that waited for every other check. First it was a polling
workflow (`ci.aggregate: "actions"`). Then Sentinel was built to post it (`"sentinel"`, #2426), in phases with a shadow
check, so the poller could go. The first shadow run on this repo spent the App installation's 5,000 GitHub calls in 28
minutes (1,496 `check_run.leaf` deliveries, 3,649 calls, 47% of them cold reads of the `.holocron/` tree on new serverless
instances), and Sentinel then posted no DCO, commits or config check on any pull request.

## Decision Drivers

- The aggregate costs GitHub quota in proportion to a burst of finished checks, which Sentinel cannot make free.
- A merge must still wait for every required check.
- A rename or a new workflow should not need a ruleset edit by hand.

## Considered Options

- **`actions`**: a polling job posts the aggregate.
- **`sentinel`**: Sentinel computes and posts it, with a quota reserve, caching and coalescing.
- **`none`**: no aggregate; the ruleset requires each check by its own name.

## Decision Outcome

Chosen option: **`none` for this repository**, because the cost was not met by the mitigations (a 1,500-call quota reserve,
a 30 minute check-list cache, per-commit coalescing, 20 second pull request caching), and per-check required contexts need
no extra posting.

`ci: { aggregate: "none" }` in `holocron.config.ts` generates neither `ci.ci.yml` nor the reusable. The required list is
written down in `repo.requiredChecks` (`.holocron/repo.ts`, 19 contexts) and `root-required-checks.test.ts` fails if it and
the tasks drift apart. The aggregate, `reconcile ci` and `doctor ci --shadow` stay in the code for a repo that wants one.

### Positive Consequences

- No aggregate poster, so no burst cost and no stuck `in_progress` check.
- The ruleset names each required check, so a failing one is visible directly.

### Negative Consequences

- A rename or a new required task now needs `repo.requiredChecks` updated, enforced by a test, not derived.
- Readers that looked for exactly `ci / Required checks` saw no verdict here: `close work --wait` waited out its
  timeout, the board never reached In Review by itself, and the `#prs` feed posted no CI message. #2748
  (`tech-checks-without-aggregate`) fixed that: one verdict, computed from the newest run of each required check, is read
  by `close work`, the board and Sentinel's feed when the repo has no aggregate (#2759, #2760, #2764, #2768, #2773,
  #2776). The aggregate is still read when a repo has one. Not verified live: a real pull request moving to In Review in
  this repo on its own.
- The Sentinel aggregate code stays and has to be kept working without being used here.

## Trade-offs of the Options

### `actions`

- Good, because it needs no Sentinel and was the first design.
- Bad, because it is a polling job on every pull request, and the check carries the cost of a long wait.

### `sentinel`

- Good, because it removes the poller and answers quickly.
- Bad, because it spent a third of the installation's quota in a burst. If a shadow burst still costs more than about
  3,000 calls an hour, the stated fallback is to drop the aggregate, which is this decision.

### `none`

- Good, because there is nothing to post and nothing to spend.
- Bad, because the readers keyed to the aggregate need a follow-up, and the list of required checks is maintained by hand.
