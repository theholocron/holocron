---
id: ADR-0027
title: "Secret destinations fail closed: allow-lists for deployments and selected organization secrets"
status: accepted
date: 2026-11-30
owners: []
specs:
  - docs/wiki/specifications/tech-deployment-key-allowlist.spec.md
  - docs/wiki/specifications/tech-org-secret-visibility.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577145035751690355
supersedes: []
superseded-by: []
tags: [secrets, sync, deployments, security]
---

# ADR-0027 — Secret destinations fail closed: allow-lists for deployments and selected organization secrets

- Status: accepted
- Date: 2026-11-30 (recorded; decided under #2061 and #2062)
- Issue: #2061, #2062

## Context and Problem Statement

`holocron sync secrets` sent every key of a vault Environment to a deployment (Vercel) or a Worker, and an organization
secret could be visible to every repository. The GitHub destination already had an allow-list. The deployment path was safe
only because the `Sentinel` and `Comlink` Environments held nothing but their own keys; once production values sit beside
other tokens (#2058), an unfiltered sync would push an admin or release token to a deployed app. A workflow comment already
recorded one incident of an over-broad sync.

## Decision Drivers

- A secret goes only where it is needed.
- A flag a caller forgets must not fail open.
- Overwriting a working secret with a blank placeholder is a failure to avoid.

## Considered Options

- **A flag** (`--only`) on the sync command.
- **Config allow-lists**, with a sync that sends nothing when none is declared.
- **Separate Environments per destination**, trusting that each holds only what it should.

## Decision Outcome

Chosen option: **config allow-lists that fail closed**, because a list in config is read by every run and a missing one
stops the run before anything is read.

- A deployment (`--project-id`) or Worker (`--worker`) receives only the keys `repo.secrets.deploy` names for the
  Environment (`keys` and/or `prefix`, `deployFilter()`). An entry with neither is a `ConfigError` at load, and a sync with
  no entry stops with one before the vault is read. A filtered name is a skipped row by name only; a value that is blank in
  the vault is skipped in every destination.
- An organization secret (`org=` entry) names its readers: `repos` with visibility `selected`, never `all` or `private`, a
  `ConfigError` at load without them. The Discord layout's secrets follow the same rule through `readers`.
- `doctor secrets` has rows for what would go out (`deploy-<environment>`) and for who can read an organization secret
  (`org-secret-access`, `org-secret-shadowed`).

### Positive Consequences

- A new key in an Environment reaches nothing until a person lists it.
- The doctor shows the same list the sync uses, so the two cannot disagree.

### Negative Consequences

- A new key needs a config edit before it is deployed, and forgetting it surfaces as a missing variable in the app.
- `setup notifications`'s `HOLOCRON_NOTIFY_*` organization secrets still got visibility `all` at the time of the first
  decision; the layout `readers` rule (#2131) was added after.

## Trade-offs of the Options

### A flag

- Good, because it is quick to add.
- Bad, because it fails open when forgotten, and CI invocations drift from local ones.

### Config allow-lists

- Good, because they fail closed and are checked by the doctor.
- Bad, because every new key is a two-step change.

### Separate Environments

- Good, because it needs no new config.
- Bad, because it depends on nobody ever adding a key to the wrong place, which is the failure being prevented.
