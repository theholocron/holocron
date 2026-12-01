---
id: ADR-0026
title: "Sentinel starts scheduled workflows"
status: accepted
date: 2026-11-30
owners: []
specs:
  - docs/wiki/specifications/tech-sentinel-scheduled-dispatch.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577145021164167340
supersedes: []
superseded-by: []
tags: [sentinel, scheduling, github-actions, vercel]
---

# ADR-0026 — Sentinel starts scheduled workflows

- Status: accepted
- Date: 2026-11-30 (recorded; decided under #2609)
- Issue: #2609

## Context and Problem Statement

GitHub starts a `schedule` workflow late or not at all when it is busy. On 2026-11-24 the ten minute `sync-incidents` cron
started 2 times of 144, the hourly `sync-specs` and `reconcile-projects` 3 times of 24, and `check-tokens` started 11 hours
late. The runs that did start were green, and the Checkly heartbeats for them flapped every 6 to 9 hours. Nothing about the
workflows or the cron expressions was wrong: the trigger is unreliable.

## Decision Drivers

- Scheduled tasks (incident sync, spec sync, board reconcile, token checks) must start on time.
- The heartbeat should still prove the work ran, not only that something asked.
- A public URL must never be able to start a workflow.

## Considered Options

- **Keep GitHub's `schedule`** and loosen the heartbeats' grace.
- **An external scheduler** (a third service) that calls `workflow_dispatch`.
- **Sentinel starts the workflow**: a Vercel cron entry calls a function that dispatches the workflow.
- **Move the work into Sentinel** and drop the workflows.

## Decision Outcome

Chosen option: **Sentinel starts the workflow**, because Sentinel already holds the GitHub App's id and key, mints
installation tokens and writes to GitHub, and the work and its heartbeat stay where they are.

A cron entry in `apps/sentinel/vercel.json` calls `/api/scheduled?task=<id>`, and `handleScheduledRequest()` asks GitHub to
run the task's workflow with `workflow_dispatch` on the default branch of `SENTINEL_REPO`. It fails closed: no `CRON_SECRET`
is `503`, a wrong one `401` (compared in constant time), no repository `404`, an App not installed or a refused dispatch
`502`. The table of tasks holds names only (`SCHEDULED_TASKS`). The workflow's own `schedule` stays as a fallback, and its
`concurrency` group (`cancel-in-progress: false`) keeps two starts from running at once; a task added later must be as
idempotent, or must not be dispatched on a period shorter than its run.

### Positive Consequences

- Scheduled tasks start on time, and the heartbeat still proves the work ran.
- Sentinel holds no Checkly or Discord token; the workflows keep their own.

### Negative Consequences

- The App needs Actions read and write, set by hand on each existing App.
- GitHub keeps one pending run per concurrency group, so several dispatches during a running sync collapse into one.
- Not verified live: that Vercel runs the cron every ten minutes on this plan, and that the installation token can dispatch.

## Trade-offs of the Options

### Keep `schedule`

- Good, because nothing changes.
- Bad, because the trigger is the unreliable part.

### External scheduler

- Good, because it is independent of both GitHub and Vercel.
- Bad, because it is a new service with its own credential to dispatch workflows.

### Sentinel dispatches

- Good, because it reuses the App's identity and keeps the work and heartbeat in place.
- Bad, because it adds one more thing that Sentinel must keep deployed.

### Move the work into Sentinel

- Good, because there is no dispatch hop.
- Bad, because Sentinel would hold the Checkly and Discord tokens, and the work would no longer be a workflow.
