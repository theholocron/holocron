---
id: ADR-0028
title: "A `.holocron/` directory of area files for the big declarations"
status: accepted
date: 2026-11-30
owners: []
specs:
  - docs/wiki/specifications/tech-holocron-directory.spec.md
  - docs/wiki/specifications/tech-holocron-private-directory.spec.md
discussion:
  url: https://discord.com/channels/1303969001822486568/1577145045222555741
supersedes: []
superseded-by: []
tags: [config, holocron-directory]
---

# ADR-0028 — A `.holocron/` directory of area files for the big declarations

- Status: accepted
- Date: 2026-11-30 (recorded; decided under epic #1747)
- Issue: #1747

## Context and Problem Statement

`holocron.config.ts` had reached 426 lines, and most of them were two declarations, not choices: the Discord server layout
(about 227 lines) and the `repo` block (about 70). A reader who wanted to know which provider does what had to scroll past
a Discord server. About a sixth of the layout was comments explaining why a choice was made, so any move had to keep comments.

## Decision Drivers

- Keep `holocron.config.ts` readable, and a move should be a move, not a rewrite.
- Keep comments, so the format must be code (`.ts`) where the repo has a `package.json`.
- The same config must be read by the CLI and by Sentinel, which evaluates a remote repo with no checkout.
- No secret may land in the directory.

## Considered Options

- **Keep everything inline** and split by convention.
- **Several config files**, one per concern, each discovered by the loader.
- **A `.holocron/` directory** with one file per area from a closed list, merged before validation.

## Decision Outcome

Chosen option: **a `.holocron/` directory with one file per area**, read by name from a closed list
(`HOLOCRON_AREAS`: `notifications`, `repo`, `org`). Three layers keep it generic: datapad reads the directory
(`loadConfigDir()`, `readConfigDirSource()`, `writeConfigDir()`), kyber's `createConfigSystem` calls `place(areas, raw)`
after `loadConfigFile` and before `derive`, and the CLI owns the area names and where each lands (`placeAreas()`).

- An area has one file (`.ts` wins over `.json`); `.json` is for a repo with no `package.json`. A key set both inline and in
  the file is a `ConfigError` naming both, with no inline-wins merge.
- Only `org` is shared with subdirectories (`SHARED_AREAS`): a package's config reads the repository root's
  `.holocron/org.*`, and its own file overrides option by option.
- Sentinel's `validateConfig()` fetches the whole tree within caps (50 files, 100 KB each, 512 KB in all, pictures left
  out), writes it with `writeConfigDir()` and evaluates the config, so role sync, property sync and the pull request config
  check see the same config as the CLI.
- `.holocron/.private/` holds files that carry secrets; `.gitignore` keeps all but `.gitkeep` out.
- `holocron-config-size.test.ts` fails if `holocron.config.ts` passes 200 lines.

### Positive Consequences

- `holocron.config.ts` went from 426 to about 154 lines; the layout keeps its comments.
- A new area needs no Sentinel change.

### Negative Consequences

- A reader has more than one place to look, and root files `.holocron/*.ts` are covered by knip but not yet by
  `lint:code` or `typecheck`, which run per package.
- Evaluating a remote repo's `.ts` area files in Sentinel is a trust decision: only what the config or an area file imports
  is evaluated, and only from the repo's default branch.
- The deploy gate was a human step: the first move had to wait for the new Sentinel to be running on the dev instance.

## Trade-offs of the Options

### Keep inline

- Good, because there is one file.
- Bad, because the file stays unreadable.

### Several discovered files

- Good, because each concern is separate.
- Bad, because discovery rules multiply, and Sentinel would have to learn each.

### `.holocron/` areas

- Good, because the list is closed, validation is unchanged and the move is mechanical.
- Bad, because of the consequences above.
