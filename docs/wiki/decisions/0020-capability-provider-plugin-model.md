---
id: ADR-0020
title: "Capability and provider plugin model"
status: accepted
date: 2026-11-30
owners: []
specs:
  - docs/wiki/specifications/tech-architecture.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577144959759556759
supersedes: []
superseded-by: []
tags: [architecture, plugins, capabilities]
---

# ADR-0020 — Capability and provider plugin model

- Status: accepted
- Date: 2026-11-30 (recorded; the decision dates from the v2 architecture, #74)
- Issue: #74

## Context and Problem Statement

Every project picks hosting, a database, auth, secrets, CI and an issue tracker, then wires the credentials and the
workflows by hand. The v1 CLI was a single package that knew a few vendors. One vendor often provides several things
(GitHub alone is source control, CI, issues, environments, secrets and a package registry), and some things are
legitimately provided by several vendors at once (alerts to Slack and Discord, analytics to two services).

## Decision Drivers

- A vendor swap should be a config entry and a plugin, not a change to a command.
- One vendor must be able to implement many capabilities without duplicating code.
- Some capabilities take one provider, others take several.
- The config, not the code, says what a project is: no hardcoded vendor lists or paths.

## Considered Options

- **Single-package CLI that knows each vendor** (the v1 shape).
- **One package per vendor** (`@theholocron/cli-github`), with each command calling the vendor directly.
- **One package per capability**, with built-in vendor implementations.
- **A slim core with every vendor external from day one.**
- **A capability/provider split**: the core defines capability interfaces; plugin packages declare which they implement;
  `holocron.config.{json,js,ts}` wires a capability to a provider.

## Decision Outcome

Chosen option: **the capability/provider split**, because it is the only one where a plugin implements N capabilities and
the config maps capability to provider, so neither vendors nor commands have to change when the other does.

Plugins are packages named `@theholocron/holocron-plugin-<provider>` (third parties may use any scope if the name starts
with `holocron-plugin-`). The core defines the capabilities (24 today, in `capabilities.type.ts`) with a cardinality
(`single` or `many`) each. A capability's methods are optional where a vendor may not have them, so a command checks for
the method and a provider without it is a skipped step, not a failure.

### Positive Consequences

- A swap is a provider entry and a plugin. Commands, templates and config keep their shape.
- `single` and `many` are first-class, so two notification providers or two analytics sinks need no extra code.
- Optional methods let a capability grow (`ensureRelaySource`, `checkEmoji`) without breaking existing plugins.

### Negative Consequences

- A new capability has to be allowed in the organization's `holocron_capabilities` property before any repo may declare it
  (`holocron apply properties`), and needs a `DEEP_CHECKS` entry or a stated reason it has none.
- A repo that spreads a preset needs the plugin package to resolve; a plugin that does not resolve is a load failure that
  names the package.
- The interfaces are wide. Optional methods mean a capability's real contract is partly in the plugins.

## Trade-offs of the Options

### Single-package CLI

- Good, because there is one thing to ship.
- Bad, because it does not scale past a few providers, and every vendor lands in the core.

### One package per vendor

- Good, because installing one vendor means installing one package.
- Bad, because a vendor with several capabilities is either duplicated per capability or loses the capability model.

### One package per capability

- Good, because a capability has one home.
- Bad, because switching vendor means installing a different package, and unrelated vendors are bundled together.

### Slim core, everything external from day one

- Good, because the boundary is clean.
- Bad, because the plugin API would have been designed before any real plugin existed. The built-in set was shipped first
  and the contract formalized from what it needed.
