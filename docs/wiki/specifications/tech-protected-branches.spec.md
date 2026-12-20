---
id: SPEC-0125
status: archived
issue: theholocron/holocron#2894
blocked-by: []
related:
  - theholocron/holocron#2674
  - theholocron/holocron#2636
discussion:
  url: https://discord.com/channels/1303969001822486568/1584345711196115078
---

# Protect more than the default branch

> Small design. The repository facts below were read from `main` on 2026-12-03.

## Problem

`holocron setup` writes one ruleset, `holocron-default-branch`, aimed at `~DEFAULT_BRANCH` (`buildRulesetPayload()` in `cli/cli/src/commands/setup/branch-protection.ts`). The default branch moved from `alpha` to `main`, so `alpha`, the prerelease branch that publishes to the `alpha` dist-tag, lost its protection. No config key names another branch, and the classic-protection fallback protects only `repo.defaultBranch`.

## Design

### Config

`repo.protectedBranches: string[]` in `.holocron/repo.ts` (`RepoConfig`), none by default. Checked when the config loads by `validateRepoProtectedBranches()`, a `ConfigError` naming `repo.protectedBranches[i]`:

- A list of non-empty strings, each once. Branch names are case-sensitive in git, so `Alpha` and `alpha` are two names.
- **No wildcards.** A pattern (`release/*`) would make a name unusable as part of a ruleset name, make "present and equal" ambiguous in `doctor repo` and protect branches nobody listed. Exact names only; a wildcard is a later change if a repo needs one.
- No `refs/heads/...` and no ruleset keyword (`~DEFAULT_BRANCH`, `~ALL`), no name git refuses, and not `repo.defaultBranch` (its own ruleset covers it; naming it would be two rulesets for one branch).

### Setup

With a `protection` preset, `setup` makes one extra ruleset per listed branch, `holocron-branch-<name>`:

- One definition of the rules. `buildRulesetPayload(requiredChecks, pins, branch?)` takes the branch and changes only the name and the target (`refs/heads/<name>`); the rules, required checks, pins and the admin bypass are the default branch's.
- `upsertProtectedBranches()` lists the rulesets once, creates or updates each by name, one step per branch; a failure on one leaves the others written.
- **Never deletes.** A branch taken off the list keeps its ruleset until someone removes it by hand, as `setup` does for Environments and labels.
- The classic-protection fallback (a plan without rulesets, a 403) protects `repo.defaultBranch` and each listed branch.
- `--dry-run` writes nothing and reports each step as a dry run.

### Doctor

`doctor repo` has a `repo-protected-branch-<name>` row per listed branch (with a preset), read-only: the ruleset exists, is active, applies to exactly `refs/heads/<name>`, holds the rules `setup` writes, the same required contexts as the default branch's row and the same pins. For the ref, `SourceRulesetDetail` gains an optional `includes` (the ruleset's `ref_name.include`), which the GitHub provider fills from `conditions`; a provider that does not report it is not compared on the ref. A plan without rulesets is a skip.

### This repository

`.holocron/repo.ts` lists `alpha`. Applying it is `holocron setup` run by the maintainer; this change applies nothing live.

## Not in scope

Wildcard patterns, per-branch rules or required checks, deleting rulesets for branches that left the list, and a ruleset for any provider but GitHub.

## Test plan

Unit tests for the validator (every refusal), the payload (default versus branch), `upsertProtectedBranches()` (dry run, create, update, 403, other error), the classic fallback, `run-setup` (two rulesets made), the `doctor repo` rows (missing, wrong ref, wrong rules, checks and pins, skip, fail), `toRulesetDetail()` and the self-adoption test.
