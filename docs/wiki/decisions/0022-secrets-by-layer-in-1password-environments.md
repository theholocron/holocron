---
id: ADR-0022
title: "Secrets by layer in 1Password Environments, with an agent layer that is never synced"
status: accepted
date: 2026-11-30
owners: []
specs:
  - docs/wiki/specifications/tech-environment-layers.spec.md
  - docs/wiki/specifications/tech-agent-secrets.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577144983364964483
supersedes: []
superseded-by: []
tags: [secrets, 1password, environments, agents]
---

# ADR-0022 — Secrets by layer in 1Password Environments, with an agent layer that is never synced

- Status: accepted
- Date: 2026-11-30 (recorded; layers #2069, agent layer #2711)
- Issue: #2069, #2711

## Context and Problem Statement

A leak from CI must not expose what a laptop holds, and an unattended agent must not hold what a person holds. The same
token had been kept in several places, the config named 1Password Environments by hand, and the macOS Keychain held
tokens that an unattended machine could not unlock (its prompt cannot be answered). #2059 found 13 tokens with one value
in both `dev` and `ci`.

## Decision Drivers

- Least privilege: each layer holds credentials made for it, so revoking one touches nothing else.
- The config should say which layer an entry belongs to; one function should derive the Environment's name.
- An agent that runs with nobody at the keyboard needs credentials that are narrow by construction.
- No secret store that needs a person to approve a prompt on an unattended machine.

## Considered Options

- **Keep tokens in the Keychain and the keyring** and add a mode switch for agents.
- **Name each Environment in the config**, as before.
- **Layers** (`local`, `dev`, `ci`, `prod`, `preview`, `agent`) as the config's vocabulary, with one derived Environment
  name, `<org/repo> - <layer>`.
- **A Service Account and an `Agent Secrets` vault with the token in the Keychain** (the first version of #2711).
- **A read-only Service Account scoped to one `agent` Environment, its token in an owner-only file** read only by a launcher.

## Decision Outcome

Chosen option: **layers with one derived name, and an `agent` layer read through a read-only Service Account whose token
sits in an owner-only file**, because it gives each layer its own credentials and gives an agent credentials that are
narrow before it starts.

- An entry names a `layer` instead of an `environment`; `layerEnvironment()` is the one place the name is built, and
  `loadConfig()` resolves every `layer` before a command reads it.
- `local`, `dev` and `agent` are never synced (`assertSyncableLayer()`): nothing in them reaches GitHub or a deployment.
- A process started with `HOLOCRON_ENVIRONMENT=agent` reads `- agent` alone, with no fallback to `local` or `dev`.
- The Service Account's token lives in `~/.config/holocron/agent.token` (mode 0600, directory 0700) and is read by
  `holocron start agent -- <command>`, which gives the child only the Environment's variables, never the token.
  `holocron doctor agent` proves the boundary, including that the token cannot read any other layer.
- `holocron doctor secrets --shared --strict` compares every layer's concealed values by a per-run salted hash and prints
  names only. The allow list (`doctor.sharedVariables`) never excuses a pair that includes the `agent` layer.

### Positive Consequences

- One derivation for Environment names; a rename is a change in one function.
- An agent never sees a person's value, and its credentials are separately revocable.
- The sharing check is a standing doctor row, so the leak found in #2059 cannot return unseen.

### Negative Consequences

- The token file is readable by any process that runs as the same macOS user, a shell command an agent runs included. The
  deny rule in `.claude/settings.json` is a second layer, not a boundary. A real boundary needs a different macOS user or
  a container.
- A Service Account's access is fixed at creation, so rotating means making a new one. The file holds no date, so the
  doctor cannot read the token's age.
- 1Password Environments cannot be created by the CLI, so each layer's Environment is a manual step.
- An agent cannot open a pull request through `holocron` yet: that resolves the GitHub admin token.
- Not verified live: that a Service Account scoped to one Environment is refused on the others, and that `op` reads it with
  no desktop app running.

## Trade-offs of the Options

### Keychain and keyring, with a mode switch

- Good, because nothing new to build.
- Bad, because the prompt cannot be answered unattended, and loosening its access leaves it no stricter than a file.

### Environment named in the config

- Good, because it is explicit.
- Bad, because every rename breaks `secrets sync`, `holocron dev`, `doctor github-app` and the sync workflow.

### Layers and an owner-only token file

- Good, because the boundary is in the credentials, not in a check the agent could skip.
- Bad, because of the limits above.

### Service Account with the Keychain

- Good, because the OS stores the token.
- Bad, because of the prompt, and because this repo no longer keeps credentials in the Keychain.
