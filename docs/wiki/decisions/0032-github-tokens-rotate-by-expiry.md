---
id: ADR-0032
title: "GitHub tokens rotate by their 366-day expiry"
status: accepted
date: 2026-12-01
owners: []
specs:
  - .notes/tech-token-rotation.spec.md
discussion:
  url:
supersedes: []
superseded-by: []
tags: [tokens, rotation, github]
---

# ADR-0032 — GitHub tokens rotate by their 366-day expiry

- Status: accepted
- Date: 2026-12-01
- Issue: #2814

## Context and Problem Statement

The default rotation policy is `DEFAULT_TOKEN_ROTATION`: 90 days at most, warned 14 days ahead (#2157). Its age rule
(`maxAgeDays`) needs the token's creation date, and only some providers expose one. GitHub does not: the plugin reads a
fine-grained token's **expiry** (from `verifyToken`) and never when it was made. The maintainer makes every GitHub token
with GitHub's longest life, 366 days. So the 90-day rule never applied to a GitHub token, although the docs and an earlier
answer read as if it did.

## Decision Drivers

- Say what is enforced, not what is wished.
- Ten GitHub tokens (and a Service Account) rotated four times a year is a lot of manual work, and `holocron` cannot mint a
  GitHub token.
- A narrow token is the defence (one repository, only the permissions it needs, none of the broad ones in the agent layer),
  more than its age.

## Considered Options

- **Rotate GitHub tokens by their expiry**, made with the 366-day maximum.
- **Make them with a 90-day expiry**, so the existing expiry check enforces the default.
- **Track the creation date ourselves** and enforce the 90-day age.

## Decision Outcome

Chosen option: **rotate by expiry, 366 days**. A GitHub token is due when it nears the date it was made to expire. Two
things read that date: `holocron doctor secrets --verify` fails a token with 7 days or fewer left (the `check-tokens`
task runs it daily in CI), and `holocron provider github whoami` prints the days left and flags fewer than 14.
`holocron doctor tokens` runs the permission probe for a GitHub token and does not read its expiry, so it gives no
warning for one. The 90-day age rule stays the default for providers that expose a creation date (Cloudflare
and others) and for the agent's Service Account token file, whose age `doctor agent` reads from the file's modified time
(a proxy).

### Positive Consequences

- The docs match what runs; the check that exists, the expiry, is the one that protects.
- Rotation is yearly, a workload one maintainer can keep.

### Negative Consequences

- A leaked GitHub token stays valid for up to a year unless it is revoked by hand, longer than the 90-day default.
- The warning comes 7 days ahead, from the daily CI run, not the 14 days the other providers get. Passing the expiry
  through the GitHub probe to `tokenRotationRows()` would give `doctor tokens` the 14 day warning; it is not built.
- Nothing flags a GitHub token made with a shorter or longer life than intended: the expiry check passes whatever date was
  chosen, as long as more than 7 days remain.

## Trade-offs of the Options

### Rotate by expiry

- Good, because it needs no code and no new check.
- Bad, because of the exposure window above.

### A 90-day expiry

- Good, because the existing check enforces it and the exposure is shorter.
- Bad, because every token is recreated by hand four times a year.

### Track the creation date

- Good, because it enforces the age rule.
- Bad, because it adds state to keep in step with each token, for a rule the vendor's own expiry already covers.
