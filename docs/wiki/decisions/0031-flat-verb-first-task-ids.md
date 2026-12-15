---
id: ADR-0031
title: "Flat, verb-first task ids"
status: accepted
date: 2026-11-30
owners: []
specs:
  - docs/wiki/specifications/ci-flat-task-vocabulary.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577145079427244103
supersedes: []
superseded-by: []
tags: [ci, tasks, naming, astromech]
---

# ADR-0031 — Flat, verb-first task ids

- Status: accepted
- Date: 2026-11-30 (recorded; decided under epic #1612, #1262)
- Issue: #1612, #1262

## Context and Problem Statement

Three tiers of names described one command, each spelled its own way: the intent group (`Verification`, the workflow name),
the task (`verification.unitTests`, the key in `TASKS`, `turbo.json`, `package.json` and `tasks:`) and the job (`Test / Run
unit tests and collect coverage`, the check). A contributor could not tell which tier a command wanted. The dotted names also
made a package's `scripts` unreadable, and they are not what anyone types: people reach for `build`, `lint`, `test` and
`typecheck`.

## Decision Drivers

- One spelling that is the CLI task, the npm script, the `turbo.json` key, the workflow name and the check.
- Names people already type.
- GitHub cannot hide a turned-off job from a pull request's checks, only a workflow that is not generated.
- A fresh clone has no `holocron` bin until the CLI is built, but does have turbo.

## Considered Options

- **Keep the dotted, intent-grouped names.**
- **Flat, verb-first ids** with a colon for a member of a suite, and the old names kept as deprecated aliases.
- **Combined workflow files per suite** with matrix jobs.

## Decision Outcome

Chosen option: **flat, verb-first ids** (`test`, `test:unit`, `lint`, `lint:code`, `deploy-preview`, `release`). The main
rules:

- A suite (`test`, `lint`, `scan`, `validate`, `measure`) is declared by its leaves' `suite` field and is never an id.
  `holocron run test` runs the leaves the repo lists, `holocron run test unit` and `test:unit` run one.
- One workflow file per leaf. Combined files stay rejected: GitHub evaluates a job's `if:` before expanding a matrix, so a
  turned-off job cannot disappear from a pull request's checks.
- Sources in `ci/` are grouped by suite and generated flat into `.github/workflows`; `idFromSource()` and `workflowFile()`
  are the only place the file mapping lives (`:` becomes `-`).
- Scripts delegate in one direction: in a pnpm workspace the root scripts call turbo directly, a package's leaf scripts hold
  the real tool command, and no package script is named like a suite or an npm lifecycle word.
- `format` is a standalone verb (prettier only; `--check` is the read-only form), `publish` is renamed `release`, and unit
  tests always run with coverage.
- `LEGACY_NAMES` maps every old dotted name to its successors, so both spellings work and the runner prints a deprecation
  notice. The aggregate check's design (ADR-0024) and the workflow and check names follow the task id.

### Positive Consequences

- One string everywhere; `holocron probe generated check` proves the generated files agree.
- `tasks names` finds the hand-written places that still use an old name.

### Negative Consequences

- A large rename touched every surface (generators, workflows, scripts, docs, check contexts) and needed a transition with
  aliases and a legacy gate for repos on the frozen reusables.
- `:` cannot be in a file name, so a second mapping exists for files.
- A hyphen compound keeps a hyphen everywhere except as an npm script (`deploy-preview` and `deploy:preview`), which is a
  rule to remember.

## Trade-offs of the Options

### Keep dotted names

- Good, because nothing changes.
- Bad, because the confusion and the unreadable scripts stay.

### Flat verb-first ids

- Good, because of the above.
- Bad, because of the rename's size.

### Combined files per suite

- Good, because fewer files.
- Bad, because a turned-off job still shows in the checks.
