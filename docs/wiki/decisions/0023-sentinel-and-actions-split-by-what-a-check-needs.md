---
id: ADR-0023
title: "Sentinel and GitHub Actions split by what a check needs"
status: accepted
date: 2026-11-30
owners: []
specs:
  - docs/wiki/specifications/process-sentinel-and-actions-roles.spec.md
  - docs/wiki/specifications/ci-sentinel-check-names.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577144987773308988
supersedes: []
superseded-by: []
tags: [sentinel, ci, github-actions]
---

# ADR-0023 — Sentinel and GitHub Actions split by what a check needs

- Status: accepted
- Date: 2026-11-30 (recorded; decided under #2263)
- Issue: #2263

## Context and Problem Statement

Sentinel (the GitHub App) and the Actions workflows posted checks for the same tasks. `ci-sentinel-check-names` called
Sentinel "the whole CI experience" and planned to remove the Actions twins after a month, once Vercel's cost was known.
The cost turned out acceptable, but the monorepo import brought back per-package tool configs (`tsdown.config.ts`,
`vitest.config.ts`), because packages call their tools directly. The work is no longer to move everything to Sentinel but
to say which side owns which check.

## Decision Drivers

- Sentinel is a serverless function billed on CPU time and deploys, with no cache; installs, type checks, tests and builds
  there are the expensive part.
- A release has to be a workflow: npm Trusted Publishing is registered against the calling workflow's file name.
- Every other repo gets CI from thin callers, and Sentinel covers only the repos it is installed on.
- Two answers to one question under one task id is worse than either answer.

## Considered Options

- **Everything on Sentinel**, the earlier plan.
- **Everything on Actions.**
- **Split by what a check needs.**

## Decision Outcome

Chosen option: **split by what a check needs**. Sentinel runs what needs only a pull request's diff and the GitHub API,
answers in seconds and can fix by pushing a commit, reading the organization's canonical config and never the repo's own
files. Actions runs what needs a checkout, a toolchain, secrets, or more than about a minute.

- Sentinel owns config compatibility, DCO, commitlint, specs, docs, prettier, editorconfig, markdownlint and alex, and what
  is not a check: property sync, role sync, the `#prs` feed, the board and the auto-fix loop.
- Actions owns `typecheck`, `build`, `test:*`, `lint:code`, `lint:data`, `lint:unused`, `scan:*`, `validate:deps`,
  `validate:generated`, `measure:*`, `release`, `deploy*` and the scheduled tasks.
- Sentinel stops posting `lint:code / Run eslint`, `lint:code / Run actionlint` and `typecheck`: its eslint cannot know a
  repo's own config, and the typecheck is already a workflow.
- A task marked `sentinel: true` generates no thin caller but keeps its place in `holocron run ci` and in the required list.

### Positive Consequences

- The twins can be removed without removing a check only Actions can run.
- Sentinel stays cheap and fast; Actions keeps caches and toolchains.

### Negative Consequences

- A Sentinel deploy changes what posts, and a required check waits for a name nothing posts until it is deployed.
- Sentinel's checks only exist on repos it is installed on.
- Sentinel's eslint is not used, even though it is a real in-memory pass, until it is shown to agree with the repo's own.

## Trade-offs of the Options

### Everything on Sentinel

- Good, because one place posts every check.
- Bad, because builds and tests in a function are costly and uncached, and releases cannot be a workflow.

### Everything on Actions

- Good, because it is one familiar model.
- Bad, because quick, diff-only checks and auto-fix commits would pay a workflow's startup cost, and Sentinel's other
  roles would need a second home.

### Split by need

- Good, because each side does what it is good at.
- Bad, because the line has to be kept, and a deploy order matters.
