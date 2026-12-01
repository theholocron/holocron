---
id: ADR-0029
title: "A variable Holocron owns is `HOLOCRON_<NAME>`, with the bare name as a fallback"
status: accepted
date: 2026-11-30
owners: []
specs: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1577145056182276259
supersedes: []
superseded-by: []
tags: [environment-variables, configuration]
---

# ADR-0029 — A variable Holocron owns is `HOLOCRON_<NAME>`, with the bare name as a fallback

- Status: accepted
- Date: 2026-11-30 (recorded; decided under #1864, #1672; no spec holds it)
- Issue: #1864

## Context and Problem Statement

Holocron reads many environment variables, and bare names such as `AXIOM_DATASET`, `CLOUDFLARE_ACCOUNT_ID` or `TURBO_TEAM`
collide with what other tools on the same machine or runner read. Two apps (Sentinel, Comlink) also read their own
variables from the same 1Password Environment, so it was not clear which app owned a name or which copy was the source of
truth, and a synced Actions secret of the same name could drift from the source.

## Decision Drivers

- A name should say who owns it and avoid collisions.
- Existing setups that set the bare name must keep working.
- A name a third party reads itself (`GITHUB_TOKEN`, `CI`, `NO_UPDATE_NOTIFIER`) must not be renamed.
- One owner per variable, so a copy is never mistaken for the source.

## Considered Options

- **Leave names as they are.**
- **Prefix only**, with no fallback to the bare name.
- **Prefix with the bare name as a fallback.**

## Decision Outcome

Chosen option: **`HOLOCRON_<NAME>` first, the bare `<NAME>` as a fallback**, because it removes collisions for new setups
without breaking old ones.

- `PREFIX` and `holocronEnv(source?)` (`@theholocron/env-utils/lookup`) are the one definition and the one lookup. A plugin
  reads other variables through `createEnvLookup` / `firstEnv`, never `process.env`, and the entry of `env-utils` is not
  imported because it loads a `.env` as a side effect.
- Sentinel's own bindings use `SENTINEL_<NAME>` first, then the bare name; Comlink's use `COMLINK_<NAME>`. A prefix names the
  app whose own Environment holds the variable's source of truth, not its only reader. An app never gets a copy of a CLI
  credential under the CLI's name.
- A name specific to the organization that several things read (`HOLOCRON_DISCORD_BOT_TOKEN`, `HOLOCRON_USER_SYNC_TOKEN`,
  `HOLOCRON_AXIOM_ORG`, `HOLOCRON_ENVIRONMENT`) stays `HOLOCRON_<NAME>` and shared on purpose.
- `cli/cli/src/env-prefix-guard` fails the CLI's tests when source reads a bare name that is not in its allow-list and not
  read through the prefix helper, and when a name that must keep a fallback is read only as `HOLOCRON_<NAME>`.
- The list of every variable is `docs/src/content/docs/environment-variables.mdx`.

### Positive Consequences

- No collisions with other tools; ownership is readable from the name.
- A guard test, not review, keeps new reads in line.

### Negative Consequences

- Two spellings are valid at once, so a value can be set under one and read under the other; the fallback order is the rule.
- A synced Actions secret or variable of the same name stays as it was until `holocron sync secrets` runs for the
  Environment that feeds it, sometimes with a second entry to change.
- The allow-list of bare names (and `RELEASE_GROUP`, deferred until the template repos move) is a list to maintain.

## Trade-offs of the Options

### Leave names alone

- Good, because nothing changes.
- Bad, because collisions and unclear ownership stay.

### Prefix only

- Good, because there is one spelling.
- Bad, because every existing setup breaks at once.

### Prefix with a fallback

- Good, because it migrates without a flag day.
- Bad, because of the two spellings.
