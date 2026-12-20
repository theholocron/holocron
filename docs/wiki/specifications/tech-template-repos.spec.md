---
id: SPEC-0126
status: proposed
issue: theholocron/holocron#2906
blocked-by: []
related:
  - theholocron/holocron#1229
  - theholocron/holocron#1217
  - theholocron/holocron#1216
  - theholocron/holocron#2904
  - theholocron/holocron#1624
discussion:
  url: https://discord.com/channels/1303969001822486568/1578281213766930573
---

# What a template repo is

> Epic: #2906. Findings gathered 2026-12-04 from fresh shallow clones of the eight template repos and `theholocron.github.io`, and from `cli/cli/src/commands/new/new.ts`.

## Problem

`holocron new repo <type> <name>` copies `theholocron/<type>-template` and renames its slug. Nothing keeps a template current, and it is the first thing a new repo inherits.

- **Frozen on v4.** The templates last changed between 2026-10-30 and 2026-11-14 and pin `@theholocron/cli` `^4.16` to `^4.17` and `@theholocron/holocron-config` `^8.2.0`. This repo is on 5.0.0-alpha. A new repo starts a major version behind and on a package that is being removed (#1229).
- **Generated files are committed.** Each template holds 14 workflows (6 in `base-template`) headed `AUTO-GENERATED ... Tool: holocron setup`, about 15 `theholocron/.github/...@main` references each, 112 in all. Those are the files `holocron sync` writes, copied once and left to age. They call the frozen copies in `theholocron/.github`, which #1216 trims.
- **`AGENTS.md` imports a path that exists only on one machine** (`@../github-private/AGENTS.md`). Every other repo gets the org rules as a generated block written by `holocron sync`.
- **No secret scan.** The templates call `security.yml`, which is CodeQL only. A new repo starts without gitleaks (#2906).
- **Eight templates, six types.** `new repo` lists `base`, `cli`, `monorepo`, `nextjs`, `node` and `react`. `monorepo-react-template` and `monorepo-nextjs-template` exist but no command reaches them.
- **Copies of shared config.** Each carries `.editorconfig`, `.alexrc.json`, `.yamllint.yml`, `devmoji.config.cjs`, `commitlint.config.ts`, `.husky/`, `codecov.yml` and more, most of them byte-identical across templates and with `holocron`.
- **Two release tools.** `base-template` uses release-please; the others use semantic-release.

## Goal

A template holds only what a person writes. Everything the tooling can generate is generated into the new repo by the current CLI, so a template cannot go stale in those files and repointing it is never a task.

## Design

### A template is source plus a config

A template keeps:

- `package.json`, `pnpm-workspace.yaml`, `tsconfig.json` and the source tree (`src/`, `app/`, `packages/`, `docs/`);
- `holocron.config.ts` (or `.json` for `base`), which declares the `tasks`, `providers` and `repo` settings;
- `README.md`, `LICENSE`, the `AGENTS.md` text above the generated block.

A template does not keep any file that `holocron setup` or `holocron sync` writes: the thin-caller workflows, `turbo.json`, `codecov.yml`, the dependabot file, `CODEOWNERS`, the org block of `AGENTS.md`, the `.github/` community files, the `.gitattributes`, `.editorconfig` and linter configs that `generateRepoFiles()` owns.

### `new repo` finishes the job

After it renames the slug and installs, `new repo` runs the CLI of the version it was started with: `holocron sync` (workflows and scripts, then the files above), so the new repo gets the callers at `holocron@ci-v1`, the org `AGENTS.md` block and the secret scan from the task list. A template's `holocron.config.ts` lists `scan:secrets` in `tasks`, so the scan is no per-template decision.

This also makes `holocron probe generated check` the test of a template: generate from the template's config and expect a clean tree after one `sync`.

### One list of types

`new repo` reads its types from one place. The eight repos are `base`, `node`, `cli`, `react`, `nextjs`, `monorepo`, `monorepo-react`, `monorepo-nextjs`; all eight are kept and listed (decision 2 was revised on 2026-12-05: the maintainer keeps all eight, because other repositories and services use them).

### The templates are one release group

`templates/` is a tag-only release group, the same kind as `ci` (`release.config.ts`, `tagOnly`): a private package, a release that tags `templates-v1.4.0` and moves the major tag `templates-v1`, from `main` only, so an alpha never changes what `new repo` copies. Only a change under `templates/` counts. On each release the sync publishes `templates/<type>/` to `theholocron/<type>-template` and tags that repo with the same version, so a template repo always matches a tag, and `new repo` can take `--ref templates-v1.3.0` for a scaffold that can be made again. All templates share one version line, as `clients` and `configs` do; a change to one bumps all of them.

### Versions come from the catalog

A template pins no `@theholocron/*` version of its own. It takes the CLI and plugins from the `catalogs.holocron` block the org doc already names, and the template's own dependabot entry (generated) keeps them moving. `@theholocron/holocron-config` is removed from every template, replaced by `@theholocron/cli/presets`.

## Decisions

Decided 2026-12-04; each recommendation below was accepted. The template repos stay (`gh repo create --template` needs them) as sync targets; deleting them and copying from `templates/` directly is a third option for decision 1, not recommended because `new repo` would need its own copy-and-push.

1. **Where the templates live.** The groups `configs`, `clients`, `utils` and `observability` moved into this repo as folders. Options:
   - **A (recommended): a `templates/` folder in this repo**, one folder per type, published to the template repos by a sync (like `holocron sync github` does for `.github`). The template and the CLI that generates its files change in one pull request, and `probe generated check` can run against every template in CI.
   - **B: keep eight repos as the source** and add a scheduled check that opens a sync pull request in each. Less to move, but the drift problem stays and needs a watcher.
2. **How many templates.** `monorepo-react` and `monorepo-nextjs` are a monorepo plus a framework. Options: keep both and list them in `new repo`; fold them into `monorepo` with a `--with react|nextjs` choice; or archive them. **Revised 2026-12-05: keep both and list them in `new repo`**; the maintainer wants all eight templates, since other repositories and services use them (#2963, #2964). Under the layered-templates spec (#2946) they become layers over `monorepo`.
3. **Which CLI line a new repo starts on.** The v5 alpha, or the last stable. (Recommended: whatever `main` publishes as `latest` at the time, so a template never asks a person for an alpha.)
4. **`base-template`'s release tool.** release-please there, semantic-release everywhere else. Recommended: semantic-release, so one convention.
5. **One version line or one per template.** Recommended: one (`templates-v*`), like the other groups. Eight lines would let `node` stay still while `react` moves, at the cost of eight tag families and eight release configs.
6. **`theholocron.github.io` and `components`.** They are repos, not templates. `theholocron.github.io` has 9 `.github@main` references and 7 of `holocron-config`; it is repointed with `holocron sync` like any repo, outside this spec.

## Rollout

Nothing outside this repository changes until step 3.

1. This spec, `proposed`, in `docs/wiki/specifications/`; `accepted` when step 3 shows the shape works.
2. Teach `new repo` to run `sync` after the rename (this repo only; test with the stubbed runner; `new-repo.mdx` documents it).
3. Make one template conform (`node-template`, the smallest with source), in one pull request, and check that a repo made from it passes its required checks with no hand edits.
4. Repeat for the other types, one pull request each, the CLI and plugin pins coming from the catalog.
5. Close #1229 when no template references `theholocron/.github` or `github-private`, and `holocron probe ci refs` reports zero outside `.github`.

### Live proof (#2935)

Step 3 above (and the sync of step 2) was built and tested with fakes. An agent cannot run the live steps; the maintainer runs them from [the runbook](../../agents/architecture/templates-live-proof.md), which gives each command, the expected output, the tokens by name, what to check in GitHub and how to roll back. The runbook also lists ten gaps found by reading the code that can make a live step fail (the token chain of `sync templates`, the symlink and file mode a template cannot carry, the config `new repo` writes, the branch rules of a template repo).

| Step                                                          | Writes to GitHub | Status                                                                                 |
| ------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------- |
| `sync templates --dry-run` against the templates              | no               | run 2026-12-05: plans only content differences, no mode or symlink differences         |
| `sync templates` for real: commits, tag `templates-v1.3.2`    | yes              | done in all eight template repos, each through a merged pull request (#3028)           |
| rerun writes nothing and the tag is left alone                | no               | done: the second dry run plans nothing in all eight repos                              |
| `new repo node <throwaway> --dry-run`                         | no               | run                                                                                    |
| `new repo node <throwaway>`: rename, install, `sync`, `setup` | yes              | done by hand in part: #3030, #3033 and a source-run loader error broke steps           |
| the new repo passes its required checks with no hand edits    | yes              | **fails**: 8 required checks failed (#3026), `sync wiki` needs `fern/docs.yml` (#3024) |
| `holocron probe generated check` is clean in the new repo     | no               | **fails** on the `test:coverage` script the node template ships (#3032)                |
| rollback: throwaway repo deleted, template repo restored      | yes              | not done: the token lacks `delete_repo`                                                |

Proved: `sync templates` against the real template repos, its idempotence and the pull request route. Not proved: that a repo made from `templates/node` passes its required checks with no hand edits. The breaks found, each its own issue: #3024, #3026, #3030, #3032, #3033. A pull request the sync merges carries no `Signed-off-by`; the template repos accepted it, a repo that enforces DCO would not.

## Risks

- A repo made while step 2 is half done gets callers from one CLI version and files from another. Mitigation: `new repo` runs the sync with the CLI it was started from, and step 3 proves it before the rest.
- `sync` needs tokens a new contributor may not hold. Mitigation: `new repo` prints the one command to run if the sync is skipped and does not fail the creation.

## Not in scope

- The `holocron-config` removal in `apps/sentinel` (#1229 checklist). It waits until no repo imports the package, which this spec brings about but does not do.
- Trimming the frozen copies in `theholocron/.github` (#1216).
- Repointing the eight repos of #2904.
