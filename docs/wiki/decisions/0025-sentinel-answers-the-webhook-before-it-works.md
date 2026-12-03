---
id: ADR-0025
title: "Sentinel answers the webhook before it works"
status: accepted
date: 2026-11-30
owners: []
specs:
  - docs/wiki/specifications/tech-sentinel-v1.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577145007813562438
supersedes: []
superseded-by: []
tags: [sentinel, webhooks, vercel]
---

# ADR-0025 — Sentinel answers the webhook before it works

- Status: accepted
- Date: 2026-11-30 (recorded; no spec or issue held this decision when it was made)

## Context and Problem Statement

GitHub waits about 10 seconds for a webhook delivery to answer. A pull request's work (checks, feed, board, labels,
aggregate) takes tens of seconds, so production deliveries timed out. A timed-out delivery shows as an error in GitHub and
can be redelivered, so the work was repeated, and the repeats multiplied the load.

## Decision Drivers

- Verify the signature and acknowledge within GitHub's limit.
- Keep the work, its logging and its error reporting.
- Stay on Vercel Functions (ADR-0011) with no new infrastructure.

## Considered Options

- **Do the work inline**, and raise the function's time limit.
- **Acknowledge, then work inside `waitUntil`** on the same function.
- **A queue and a second worker** that does the work.

## Decision Outcome

Chosen option: **acknowledge, then work inside `waitUntil`**, because it meets GitHub's limit with no new moving part.

`handleWebhookRequest(request, env, { waitUntil })` verifies the signature, reads the event and answers `202` at once;
`dispatch()` then runs inside `waitUntil` (`runDeferred()` logs, sends an error or a 5xx answer to the error tracker, and
then flushes the delivery's log line, logger and error sink). `apps/sentinel/api/webhook.mjs` reads Vercel's `waitUntil`
from the `Symbol.for("@vercel/request-context")` global (what `@vercel/functions` does, with no dependency added) and
`vercel.json` sets `maxDuration` 300. With no `waitUntil` (tests, `holocron dev serve`) the work is awaited and its status
is the response.

### Positive Consequences

- Deliveries stop timing out, so GitHub stops redelivering work that was running.
- No queue to run, pay for or monitor.

### Negative Consequences

- A run that errors is `202` in GitHub's deliveries. `doctor github-app`'s `deliveries` row and `redeliver webhooks` no longer see
  it; only the log lines and the error tracker do.
- The work now depends on the platform keeping the function alive after the response, bounded by `maxDuration`.
- Not verified on the live deployment: that the request-context global is present in the Node runtime, and that the plan
  allows `maxDuration` 300.

## Trade-offs of the Options

### Do the work inline

- Good, because the response carries the real status and failures are visible in GitHub.
- Bad, because GitHub's limit is fixed, so a longer function limit does not help.

### `waitUntil`

- Good, because it is the smallest change.
- Bad, because of the consequences above.

### Queue and a second worker

- Good, because the work is durable and retryable.
- Bad, because it adds infrastructure for one app run by one maintainer.
