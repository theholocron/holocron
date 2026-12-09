---
id: SPEC-0115
status: accepted
issue: theholocron/holocron#2711
blocked-by: []
related:
  - theholocron/holocron#2059
  - theholocron/holocron#2682
  - theholocron/holocron#2147
discussion:
  url: https://discord.com/channels/1303969001822486568/1576781498093150308
---

# Secrets for agents on this machine

## Problem

An agent (Claude Code or another) that runs on the Mac mini while nobody is at the keyboard needs some credentials. Today
it either has none, or it runs where the maintainer's own 1Password session is unlocked, which hands it everything the
maintainer can read (`local`, `dev` and more) and needs a biometric approval whenever the session locks. The unlock cannot
be made longer or turned off without giving up the boundary: a longer timeout is not least privilege.

The first version of the idea (#2711) was a Service Account, an `Agent Secrets` vault, the macOS Keychain and a wrapper
that passes the account's token to `op`. The shape of this repository has moved since: secrets live in 1Password
Environments named by a layer (`tech-environment-layers`), the CLI reads them in memory, the Keychain is no longer where
tokens are kept, and CI already reads one Environment through a read-only Service Account (`check-tokens`,
`doctor-tokens`). This spec is that idea over what exists.

## Decision

### An `agent` layer

`agent` joins `ENVIRONMENT_LAYERS` beside `preview` (`credentials-environments/layer-environment/`): the Environment is
`<org>/holocron - agent`, made by hand (`op` cannot create one).

**Amended (holocron#3163): one Environment, the CLI's own, for every repository.** This spec first named it
`<org/repo> - agent`, one per repository. The maintainer's intent is that an agent is a program that runs the CLI, so the
Environment belongs to the CLI (`theholocron/holocron - agent`) and `holocron start agent -- <program>` reads it from any
repository of the organization, with no flag and no Environment to make per repository. `layerEnvironment()` is the one
place that decides it: the `agent` layer takes the organization from the repository's slug and the CLI's repository name,
and every other layer is still `<org/repo> - <layer>`. The cost is that the agent's tokens are no longer narrowed by
repository: a fine-grained GitHub token in it must reach every repository an agent works in, which is a choice made when the
token is created, not a rule of the CLI. The Service Account's access is still one Environment.

Like `local` and `dev` it is **never synced**
(`assertSyncableLayer()`): no `repo.secrets.sync` or `deploy` entry may name it, so nothing in it reaches GitHub or a
deployment. It holds only what an agent may use, and each value is a credential of its own, made for agents, with the
fewest permissions (`github-agent-local-dev`, not a personal token). Revoking one must not touch any other work.

### An agent reads that layer and no other

A process started with `HOLOCRON_ENVIRONMENT=agent` (the variable `detectEnvironment()` already reads) reads only
`- agent`: not `- local`, not `- dev`. A person's machine still reads `local` then `dev`. So an agent never sees a value
that belongs to someone else's layer, which is the boundary, and no mode switch or "am I at home" check exists.

### One read-only Service Account, for one Environment

A Service Account with read access to the `agent` Environment and nothing else, set at creation on 1Password.com (a
Service Account's access is fixed then, so a change is a new account and the old one revoked). The plan supports it: CI
does the same for `ci`.

### The token lives in an owner-only file, and the agent never holds it

The Service Account's token is the one secret that cannot be in 1Password. It is kept in
`~/.config/holocron/agent.token` (override: `HOLOCRON_AGENT_TOKEN_FILE`), mode 0600, in a directory of mode 0700, outside
every repository, and is read only by a launcher:

```text
holocron start agent -- claude
```

`start agent` (`commands/start-agent/`, a `workspace` command, verb first like `start work`; the first draft called it `agent run`, a noun before its verb) refuses a token file that is missing, not owned by the user or
readable by anyone else; reads the `agent` Environment in memory with the token, **gives the child only the Environment's
variables** (and `HOLOCRON_ENVIRONMENT=agent`), and never gives it the Service Account's token. The token is passed to the
reading step through its own process environment for that one call (`OP_SERVICE_ACCOUNT_TOKEN`, never argv), and the child
is started after it has finished. An agent therefore holds credentials that are already narrow and cannot ask 1Password
for anything else, even though it runs as the same macOS user. The `holocron` CLI inside the agent finds its tokens in the
process environment first (the credential chain), so no plugin changes.

The read goes through the config's `vault` provider and, when the config declares none, through 1Password (the
`1password` plugin, holocron#3152): this is a 1Password Service Account flow, so a repo is not asked to repeat that in
`providers`, and a repo made from a template, which lists the plugin and declares only `credentials`, works as it is. A
plugin that is not installed is named in the error.

This is the same exception `open requests` already has (a concealed value read for a process the person starts on their
own machine, named entries only, never into a plugin, log or row), widened to a whole Environment because an agent needs
all of it.

### The doctor proves the boundary

`holocron doctor agent` (a `DEEP_CHECKS` entry, `workspace`): the token file exists, is mode 0600 in a 0700 directory and
is owned by the user; `op` is installed; the token reads the `agent` Environment; and **it cannot read `local`, `dev`,
`ci` or `prod`**, which is the check that the account is as narrow as it is meant to be (a read that succeeds is a
failing row naming the Environment). It prints names and counts, never a value, and a token the machine does not have is
a `todo`, not a failure, so the doctor can run on a machine that has no agents.

`doctor tokens` and the token probes already check what each layer's token may do from `PluginToken.expect`; a
`permissions.agent` entry per plugin token declares what an agent's token must and must not carry, and `tokens.mdx` gets
the matching column (`docs tokens` keeps the two in step). `tech-token-minting` (#2682) can later make those tokens through
the vendors' APIs.

### Setup is automated

`.humans/setup.sh` gets an "Agent access" step (macOS, only when `op` is installed), in the `dcg` step's style: `doctor`
mode only reports. Otherwise it makes `~/.config/holocron` (0700); when the token file is missing and there is a terminal,
says where the Service Account is made (1Password.com, Developer, Service Accounts, read access to the `agent`
Environment only) and reads the token with a hidden prompt straight into the file (mode 0600, created under a restrictive
umask, never echoed, never in argv or history); then runs `holocron doctor agent` and shows its rows. Without a terminal
it is a `todo` naming the command. A token that is already there is left alone.

`holocron sync claude` (the `agent: ["claude", { dcg: true }]` opt-in) writes a deny rule for the token file's path into
`.claude/settings.json`, so an agent that asks to read it is refused before the file is opened. A second layer: the file is
not in the child's environment either.

## Not in scope

Creating the Service Account or the `agent` Environment (1Password.com and the app only). Minting the agents' own tokens
(`tech-token-minting`). A different secret store for the token file (the Keychain is not used). Agents on other machines:
the file's path is per machine, and so is the account if the maintainer wants one.

## Rollout

Each part is its own pull request with its tests and docs.

1. This spec.
2. The `agent` layer: `ENVIRONMENT_LAYERS`, `layerEnvironment()`, the unsynced-layer refusal, the `detectEnvironment()` and
   credentials-chain read of `- agent` alone, the token tables and the docs.
3. `start agent`: the token-file checks, the in-memory read, the child's environment.
4. `doctor agent` with the narrowness check.
5. `setup.sh`'s step, the `sync claude` deny rule, and the docs page.

## Not verified

Against the real services: that a Service Account scoped to one Environment is refused on the others the way the doctor
expects, that `op` reads an Environment with the token in its process environment and no desktop app running, and that the
file survives a restart with its mode. The Keychain question of #2711 does not arise.
