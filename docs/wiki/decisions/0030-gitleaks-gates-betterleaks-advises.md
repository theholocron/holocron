---
id: ADR-0030
title: "Gitleaks gates secret scanning; betterleaks only advises"
status: superseded
date: 2026-11-30
owners: []
specs: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1577145065359286315
supersedes: []
superseded-by: [ADR-0033]
tags: [security, ci, secret-scanning]
---

# ADR-0030 — Gitleaks gates secret scanning; betterleaks only advises

- Status: superseded by [ADR-0033](0033-betterleaks-is-the-secret-scanner.md)
- Date: 2026-11-30 (recorded; decided under #1573 and #2452; no spec holds it)
- Issue: #1573, #2452

## Context and Problem Statement

`scan:secrets` is the required secret-scanning check and used gitleaks. Betterleaks, a successor with a different rule
engine, was worth trying, but its v2 is a release candidate (`2.0.0-rc.17`) with no stable release and no GitHub Action.
Separately, the gitleaks install step downloaded from `install.sh`, which started returning 404 while the step still
passed, so CI ran no scan at all until #2452 found it.

## Decision Drivers

- The required check must be stable and must fail loudly when it cannot scan.
- Betterleaks should be trialled without being able to block a merge.
- Binary downloads must be pinned and verified, since the scan guards the repo's secrets.

## Considered Options

- **Gitleaks only.**
- **Replace gitleaks with betterleaks now.**
- **Gitleaks gates and betterleaks runs beside it as an advisory job.**

## Decision Outcome

Chosen option: **gitleaks gates, betterleaks advises**, because it keeps a stable gate and gathers evidence on the
successor at no risk to merges.

- Gitleaks is installed from one pinned release checked against a SHA-256 in the workflow, and a `gitleaks version` step
  fails the job when the binary is missing (`holocron run scan:secrets` passes with no gitleaks on PATH, so it cannot be
  the proof).
- The reusable (`ci/workflows/scan/secrets.yml`) has a second job, `Run betterleaks (advisory)`: a pinned,
  SHA-256-checked `2.0.0-rc.17` release run with `betterleaks.toml` (the v2 form of the gitleaks allow-lists, a `filter` and a
  `prefilter`, because v2 refuses `allowlists`) and `.betterleaksignore` at `--confidence=medium`, only in a repo that has a
  `betterleaks.toml`. Every step has `continue-on-error`, so a finding is a warning.
- The two configs are kept in step by hand.

When v2 was stable: bump the pin, drop `continue-on-error`, and retire gitleaks. That happened in ADR-0033, which supersedes this one.

### Positive Consequences

- The required check is not at the mercy of a release candidate.
- A broken download fails the job instead of passing it.

### Negative Consequences

- Two configs to keep aligned, and a second scan's run time.
- An advisory finding can be ignored, so it is only as useful as someone reading the warnings.

## Trade-offs of the Options

### Gitleaks only

- Good, because it is plain and stable.
- Bad, because there is no evidence about the successor before gitleaks ages out.

### Replace now

- Good, because one scanner.
- Bad, because a release candidate would be the gate.

### Gate and advise

- Good, because of the above.
- Bad, because of the two configs.
