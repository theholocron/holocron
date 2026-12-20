---
id: ADR-0033
title: "Betterleaks is the secret scanner"
status: accepted
date: 2026-12-15
owners: []
specs: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1582637128163135518
supersedes: [ADR-0030]
superseded-by: []
tags: [security, ci, secret-scanning]
---

# ADR-0033 — Betterleaks is the secret scanner

- Status: accepted
- Date: 2026-12-15 (decided under #1573; no spec holds it)
- Issue: #1573

## Context and Problem Statement

ADR-0030 kept gitleaks as the required secret scan and ran betterleaks beside it as an advisory job until its v2 was
stable. Betterleaks v2.0.2 is stable (#3307 pinned it), so the reason for the two scanners is gone. The advisory run of
the whole history reported seven findings, all false positives (a table placeholder, a fake PEM in a test, an old doc
example), so the config needed a narrow suppression for each before it could gate.

## Decision Drivers

- One scanner, one config, one required check.
- A scan that cannot run must fail the check, not pass it (#2452).
- A suppression is as narrow as the finding: one rule and one path.

## Considered Options

- **Keep gitleaks gating and betterleaks advising.**
- **Betterleaks gates, gitleaks stays as a second opinion.**
- **Betterleaks gates and gitleaks is removed.**

## Decision Outcome

Chosen option: **betterleaks gates and gitleaks is removed**.

- `scan:secrets / Run betterleaks` is the required check. The reusable (`ci/workflows/scan/secrets.yml`) installs one
  pinned release checked against a SHA-256 and runs `betterleaks git` over the whole history at `--confidence=medium`.
  Any non-zero exit fails the job (a leak and a broken scan are not told apart), and nothing in it has
  `continue-on-error`.
- `betterleaks.toml` replaces `.gitleaks.toml` and `.betterleaksignore`: a global `filter` on `finding["rule_id"]`,
  `finding["secret"]` and `attributes["path"]`.
- A local `holocron run scan:secrets` runs `betterleaks fs`, and passes with no binary on PATH, as the gitleaks one did;
  CI enforces it. The pre-commit hook pipes the staged patch into `betterleaks stdin --git-diff`.
- The required check is renamed from `scan:secrets / Run gitleaks`, so the repository ruleset has to be applied again.

### Positive Consequences

- One scanner and one config to keep.
- A broken install or scan fails the check.

### Negative Consequences

- Homebrew's core `betterleaks` formula is still v1, so a local install comes from the project's tap (`brew install --cask betterleaks/tap/betterleaks`), and a local scan can still differ from CI's.
- The history scan was not run against this config before it merged; the first CI run is the proof.

## Trade-offs of the Options

### Keep gitleaks gating

- Good, because it is stable.
- Bad, because two configs stay in step by hand for no further evidence.

### Betterleaks gates, gitleaks stays

- Good, because two opinions.
- Bad, because two scanners, two false-positive lists.

### Betterleaks gates, gitleaks removed

- Good, because of the above.
- Bad, because the ruleset has to change with the check name.
