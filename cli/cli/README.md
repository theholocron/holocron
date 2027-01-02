<!-- editorconfig-checker-disable-file -->

# `@theholocron/cli`

The Holocron CLI — a pluggable, capability-based orchestrator for
spinning up and operating software projects.

## Install

<!-- prettier-ignore -->
```bash
pnpm add -g @theholocron/cli@alpha
holocron --help

```

## Interactive mode

Run `holocron` with no command, a parent command with no subcommand
(`holocron check`, `holocron repo`, `holocron upgrade`, …), or a leaf command
missing a required positional (`holocron deploy`, `holocron new secret`), and
you get a prompt instead of a `--help` dead end.

The menu mirrors the command tree: each level shows only the next word, and a
group (marked `›`) opens its own submenu, as deep as the commands nest. Nothing
is shown as a `<command> <subcommand>` path — `show config` is `show ›` then
`config`. Every submenu has a `← back` item, and a command that is also a group
(`sync`, `deploy`) has a `(run it)` item at the top of its submenu. Typing
searches the whole tree, with
name matches ranked above description matches.

A command's own options are offered too: a required one is always asked, and the
rest sit behind one "set any options?" checklist, so only the ones you pick are
prompted. A secret option (`--otp`) is typed masked and handed to the command
through its environment, never its argument list. Options the menu does not offer
(flags meant for CI, ones a command asks for itself) are listed as skipped in the
command's entry, and a test fails when a command has an option that is neither.

```console
$ holocron
? What would you like to do? › repo
❯ repo ›
? repo — choose a subcommand: › upgrade
? upgrade — choose a subcommand: › node
? Target Node.js major version: › 24
```

For a command that declares options (so far: `publish package` — more are
rolled out one command group at a time), it also offers those: any required
option is prompted like a positional, and everything else goes through one
"Set any options?" checkbox, prompting only what you picked:

```console
? Set any options? (space to select, enter to skip) › ◉ npm dist-tag ◯ One-time password (2FA)
? npm dist-tag (blank = latest): › beta
```

`publish package` specifically has three workflows that don't mix — a
steady-state publish, a one-shot `--initial` bootstrap, and a `--sync-trust`
maintenance run — so it asks which one first, then only offers that
workflow's own options; nothing from a different workflow is ever shown:

```console
? What would you like to do? › Initial publish (--initial)
? Set any options? (space to select, enter to skip) › ◉ One-time password (2FA)
...dry-run output...
? Dry run complete — proceed with the real run? › yes
? One-time password (2FA), if npm requires it for this publish: › ***
```

**`--initial` with a stage-only token.** With `HOLOCRON_NPM_TOKEN` (or bare `NPM_TOKEN`) set, `publish package --initial`
runs no `npm login` and publishes nothing: it stages each new package with `npm stage publish` (npm 11.15 or later; an
older npm stops the command with the version it needs) and prints one `npm stage approve <id>` line per package. You
approve each, which asks for 2FA (`--otp <code>` can give the code), or use the package's Staged Packages tab on
npmjs.com. The token is a stage-only granular token made on npmjs.com (`@theholocron` scope, 2FA bypass off, a short
expiry); it is read through `resolveValue()` (so a 1Password Environment can hold it), handed to `npm` in the child's
environment for that run only, never written to an `.npmrc` and never printed. `npm whoami` runs first, so an expired
token is reported as such (E401). With no token the command behaves as before (web login, direct publish).

**`publish approve`** approves what `--initial` staged: `holocron publish approve [--otp <code>] [--yes] [--dry-run]`
runs `npm stage list`, keeps the pending stages (any status but approved, rejected, published, cancelled or expired) of
this repository's packages (`--group`, `--exclude-group` and `--package` narrow them as for `publish package`), prints
one row each, asks once (`--yes` skips it; without a terminal it is required), then runs `npm stage approve <id>` for
each, with `--otp` when given and otherwise letting npm ask. It uses your own npm login, never `HOLOCRON_NPM_TOKEN`; a
failed approval is a row and the next still runs, with a non-zero exit. It never stages, publishes or logs in, and
`--dry-run` approves nothing.

Each workflow's label ends with its real flag in parentheses when it has
one, and a longer caveat ("use only for a package's very first publish")
shows as helper text under the highlighted choice rather than bloating the
label itself.

A secret option (`--otp`) is masked as you type and delivered to the spawned
command through its environment, never its argv — `ps` and shell history
both expose a child's argv, never its env. A time-sensitive one like `--otp`
is checked off early but not actually typed until right before the real run
— after the dry-run preview and the "proceed?" question, never before —
since a dry run never checks it anyway and a code typed any earlier risks
going stale while something else is still being answered.

Whether an option is _checkbox-optional vs. always included_ and _collected
upfront vs. collected last_ are independent choices. `publish package`'s
`--otp` is always collected last, but whether it's checkbox-optional depends
on `HOLOCRON_NPM_ENFORCE_2FA`: unset (the default), it's opt-in like any other
checkbox pick; set in your own shell profile (never checked into the repo),
it's always included — for an operator whose own npm account enforces 2FA
on every publish, so the box doesn't need re-checking every single run.
Setting it has no effect on anyone else publishing from the same repo.

The picked command spawns as a normal `holocron <command> …` invocation —
`--token`, `--org`, `--cwd`, and `--dry-run` on the original invocation carry
through. A non-interactive shell (CI, a script, a pipe) gets the old
hard-failure message instead of hanging on a prompt.

For a command whose handler honours `--dry-run` (most of them — everything
except the token commands and `show config`), the menu always previews it first — a
dry run doesn't mutate anything, so there's nothing to ask permission for —
then asks the one real decision:

```console
...dry-run output...
? Dry run complete — proceed with the real run? › yes
```

A preview that reports nothing would actually change (e.g. `clone` finding
every repo already cloned) skips that question too — there'd be nothing for
the real run to do either. `--skip-dry-run` opts out of the preview
entirely, straight to the real run, for when you already know what you want.

## Shell completion

`holocron completion [--shell bash|zsh]` prints a script that makes the shell complete `holocron`'s commands and options
(it asks the binary through yargs' `--get-yargs-completions`). With no `--shell` it reads `$SHELL`; it is a `global`
command and writes nothing. `source <(holocron completion)` in `~/.bashrc` or `~/.zshrc` turns it on. See
`docs/src/content/docs/commands/completion.mdx`; for Figxit, see `.humans/README.md`.

## Execution contexts

Every command is tagged with how much of a repo it needs:

| Context      | Needs                                                    | Examples                                                                                                                                                                                                                               |
| ------------ | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `global`     | the CLI binary alone                                     | `version`, `clone`, `new repo` / `plugin` / `token` / `github-app`, `upgrade …`, `check token` / `resolved`, `remove token` / `skill`, `list tokens` / `skills`, `publish …`, `install skills`, `update skills`, `run lint commit-msg` |
| `repo-aware` | `./holocron.config`, walking up from cwd, no plugins     | `run`, `run ci`, `show config`, `sync readme`, `deploy on-release`                                                                                                                                                                     |
| `workspace`  | the `@theholocron/holocron-plugin-*` packages resolvable | `doctor`, `setup`, `sync`, `cleanup branches`, `cleanup embeds`, `sync secrets`, `deploy`, `sync github`, `sync issues`, `sync ideas`, `sync tooling`, `export requests`, `open requests`, `upload coverage`                           |

A `workspace` command run from a bare global install (no plugins next to the
CLI) fails with one actionable line — install the plugins as devDependencies or
use `pnpm exec holocron <cmd>`. `check token` degrades to "token present,
verification skipped" instead. `holocron --help` prints the grouping; see
[Execution Contexts](https://docs.theholocron.dev/holocron/execution-contexts).

### Viewing the resolved config

`holocron show config` prints the resolved config. On a TTY it opens a foldable
tree by default; piped or redirected, it always emits plain, valid JSON
(`holocron show config | jq`).

```console
holocron show config                  # TTY: foldable tree (↑↓ move, →/⏎ expand, ← collapse, E/C all, q quit)
holocron show config --depth 2        # static coloured tree, anything nested deeper than 2 levels collapsed
holocron show config --no-interactive # static coloured tree, fully expanded
```

Passing `--interactive` explicitly needs a TTY on stdin and stdout and fails
with a one-line message otherwise; the default falls back to static output. It has no extra dependencies — nothing to install.

## Config file

Holocron reads `holocron.config.{json,js,ts}` from the project root
(priority: json → js → ts).

**JSON** (simplest):

<!-- prettier-ignore -->
```jsonc
// holocron.config.json
{
  "name": "my-app",
  "providers": {
    "vault": ["1password", { "vault": "my-app" }],
    "source": "github",
  },
}

```

**JS/TS** — use `defineConfig` for autocomplete and type-checking:

<!-- prettier-ignore -->
```ts
// holocron.config.ts
import { defineConfig } from "@theholocron/cli";

export default defineConfig({
  name: "my-app",
  providers: {
    vault: ["1password", { vault: "my-app" }],
    source: "github",
  },
});

```

### Auto-derived fields

`name` and `repo.name` are optional. When absent, Holocron fills them
in at load time:

| Field       | Derived from                                         | Fallback           |
| ----------- | ---------------------------------------------------- | ------------------ |
| `name`      | `package.json` → `name` field (scope stripped)       | directory basename |
| `repo.name` | `git remote get-url origin` (parsed to `owner/repo`) | not set            |

A minimal config — for repos with a `package.json` and a GitHub remote
— only needs `providers`:

### The `.holocron/` directory

A big declaration can live in a file next to the config instead of inline, so `holocron.config.ts` stays a short index
of choices. `.holocron/<area>.{ts,js,mjs,cjs,json}` is read by name, and the areas are a closed list (a file not on
the list is never read):

| File                        | Where it lands                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `.holocron/notifications.*` | the `layout` option of the `providers.notifications` entry (which keeps `guildId`) |
| `.holocron/repo.*`          | keys of `repo` (`defaultBranch` stays inline: Sentinel needs it first)             |
| `.holocron/org.*`           | provider options the config leaves out (`teamId`, `accountId`), see below          |

The file's default export is the value (`.ts` keeps its comments; `.json` needs no `import`, for repos with no
`package.json`). If both exist for one area, `.ts` wins over `.json`. A missing directory changes nothing. Setting the
same thing inline and in a file is an error that names both (`the notifications layout is set in providers.notifications
and in .holocron/notifications.ts`, `repo.topics is set in the config and in .holocron/repo.json`): there is no merge and
no precedence. An area file may `import` a sibling in `.holocron/`. Never put a secret in the directory: it is public in
a public repo.

To type the layout, import the type and use `satisfies` (there is no `defineLayout()` helper; the type-only import keeps
runtime code out of a file Sentinel evaluates from the default branch):

```ts
import type { NotificationsLayout } from "@theholocron/cli";

export default {
  // comments stay
  testChannel: "holonet",
} satisfies NotificationsLayout;
```

This repo's own Discord layout lives in `.holocron/notifications.ts`; `holocron.config.ts` keeps only `guildId`.

`RULES.md` and the webhook avatar live in `.holocron/` too (`.holocron/pinned/rules.md`, `.holocron/media/webhook-avatar.png`),
but they are not areas: the layout names them with an explicit repo-relative path (`pinned: [{ channel, file }]`,
`webhookAvatar`). `.holocron/projects/<name>.json` is the project-board template folder (SPEC-0020), read by its own
default and not placed into the config.

**Sentinel** reads the directory too, so its PR config check, property sync and role sync see the same merged config as
the CLI. It lists `.holocron/` at the config's ref and fetches the whole tree (any depth, so an area may import a
sibling), within caps: 50 files, 100 KB per file, 512 KB in all. Past a cap, or on an area file that does not load,
the check reports a load error. Only what the config or an area file imports is evaluated. The design and the decisions
are in `docs/wiki/specifications/tech-holocron-directory.spec.md` (SPEC-0069).

**Keys that never move out of `holocron.config.ts`.** `repo.defaultBranch`, because the config is the one file read
before the directory, and the default branch is what says which branch holds `.holocron/` and the config. Every other
top-level key (`name`, `org`, `domain`, `providers`, `tasks`) also stays, but only because the closed list of areas has
no entry for it: Sentinel's `validateConfig()` reads none of them before it fetches `.holocron/` (it needs the config
file's path and the `ref`, nothing from inside it). Keys that a preset spreads into `repo` (`protection`, `properties`,
which `syncPropertiesFromConfig()` reads) stay inline too, since a key set both inline and in the file is an error. There
is no per-key precedence: the loader does not let an inline key win, it refuses the duplicate and names both places. This
repo's `.holocron/repo.ts` holds `teams`, `topics`, `variables` and `secrets`, names and identifiers only, typed with
`satisfies RepoConfig` (a type-only import).

**The `org` area** (#1820). The organization's constants that are provider options and that CI does not need:
`.holocron/org.ts` is `{ domain, cloudflare: { accountId }, vercel: { teamId }, checkly: { accountId }, sentry: { org } }` (typed with
`satisfies OrgConfig`). `domain` is the org's DNS zone: the loader sets `domain` on a config that leaves it out (set in
both is an error), and a file that builds a hostname while it is evaluated imports it (`import org from "./org.js"`). The loader fills each of these into every provider entry of that name that leaves the option
out, so the config can say `deployment: ["vercel", { domain }]`, `monitoring: "checkly"` and `errors: "sentry"`. The same option set inline
and in the file is an error that names both (`vercel.teamId is set in providers.deployment and in
.holocron/org.ts`), with no merge and no precedence. A provider key or an option the area does not know is an error; a
provider the config does not use is ignored. The org area is shared: a config in a subdirectory (`apps/sentinel`)
also reads the repository root's `.holocron/org.ts` (the nearest ancestor with a `.git`), and its own
`.holocron/org.ts` wins for a key set in both, option by option; that is not an error, so an identifier written in the
root file needs no copy in the app. `issueTypes` (#2512) is a top-level list in the same file, `[{ name, description?, color?, enabled?, label?, commit? }]`: the organization's issue Types, which `--type` on `new issue`, `update issue`, `new work`, `update work` and `start work` accepts as lower-case kinds beside `bug`, `feature` and `task` (`commit` is the commit type `start work` uses, `label` the Linear label); it is validated when the config loads and a subdirectory's own list replaces the root's. The other areas (`repo`, `notifications`) describe the repository and are not
shared. Anything CI needs (`HOLOCRON_CLOUDFLARE_ACCOUNT_ID`,
`HOLOCRON_TURBO_TEAM`, `HOLOCRON_AXIOM_DATASET`) stays out: it lives in 1Password and syncs to a GitHub variable (`repo.variables.sync`),
and nothing else carries a copy. `.holocron/org.md` (the agent contract the CLI embeds) is not an area: only
`.ts`, `.js`, `.mjs`, `.cjs` and `.json` are read.

### repo options

Additional `repo` fields recognised by `holocron setup`:

| Field             | Type                                                                         | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `repo.teams`      | `Array<string \| { slug, permission }>`                                      | GitHub teams granted repo access. String shorthand defaults to `push` (Write). `holocron setup` also writes `.github/CODEOWNERS` for teams with `push`/`maintain`/`admin`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `repo.topics`     | `string[]`                                                                   | GitHub topics set on the repository.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `repo.protection` | `"balanced" \| "strict" \| "none"`                                           | Branch-protection preset applied by `holocron setup`. For `"strict"`, the required status checks are derived from the task manifest — see below.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `repo.properties` | `RepoProperties`                                                             | Org-level custom property values synced to the GitHub dashboard.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `repo.variables`  | `{ repo?, org?, sync?, prune? }`                                             | GitHub Actions variables created and updated by `holocron setup`. Undeclared ones are left alone unless `prune` is on. `sync: [{ environment, keys, scope?, visibility? }]` names the vault environment `holocron sync secrets` fills Actions variables from (a separate environment from the secrets one; names only, a blank value is skipped, `doctor secrets` expects the names). A name given as a literal and in `sync`, or `prune` with `sync`, is a config error.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `repo.secrets`    | `{ repo?, org?, environments?, sync? }`                                      | Names of the secrets that must exist, checked (never written) by `holocron doctor secrets`. Names only. The notification layout's secrets and a Chromatic project token are expected without being listed. `sync: [{ environment, keys?, scope?, repos? }]` declares the vault environments `sync secrets` fills from (it follows these entries, one step per scope, unless `--github-secret` is given; the `local` and `dev` layers are never synced (a `ConfigError`, and an entry naming them does not load); an environment with no entry and no `--github-secret` is a `ConfigError` before the vault is read, #2104; a blank value is skipped); the doctor expects their keys (every key the `vault` provider lists when `keys` is omitted, names only) at the `scope` (`repo`, `env=<name>`, `org=<name>`). An `org=` scope requires `repos`, the repositories that can read the secrets (visibility `selected`, never `all`); without it the config does not load. `doctor secrets` flags a secret readable by more repositories than its entry lists, and a name held at both repository and organization level. |
| `repo.dependabot` | `{ ignore?: { name, versions? }[] }`                                         | Packages Dependabot must not raise version updates for (#3373), written into `.github/dependabot.yml` next to the name-only entries for the workspace's own catalog packages. With `versions` (`"4.0.3"`, `">=4"`) the entry writes a `versions:` list and skips only those; without, it ignores the package by name. A name-only entry wins over a versioned one for the same package; output is sorted with no repeats. Checked at load (a `ConfigError` names the path).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `repo.prettier`   | `{ reason?: string }`                                                        | Why this repo's Prettier config differs from `@theholocron/prettier-config` (#3335). Holocron's config decides: `holocron setup` and `holocron sync` add `"prettier": "@theholocron/prettier-config"` and the devDependency to a root `package.json` with no Prettier config at all, and never replace an existing one. `holocron doctor repo` has a `repo-prettier-config` row: a config that names the package (the string key, an `.prettierrc` that references it, a module that imports it) passes; any other gets a `warning:` detail (the row stays `ok`, so it is a default the maintainer may harden), unless `reason` is set, which the row then shows. Checked at load.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `repo.views`      | `Record<string, { name, filter, description?, icon?, color?, visibility? }>` | Saved views of the Issues page. GitHub has no API for them: `setup` and `doctor repo` print the settings, a link that opens each search and its match count. See the docs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

### Custom properties synced to GitHub

`holocron setup` and `holocron sync` both call `syncProperties()` with two
kinds of fields — always one-way (`holocron.config.ts` → resolved →
properties; properties are never a second editable source of truth):

**Manual** — `repo.properties` states these explicitly:

| Property                 | Value                                          |
| ------------------------ | ---------------------------------------------- |
| `lifecycle`              | `"active" \| "experimental" \| "deprecated"`   |
| `open_source`            | `boolean`                                      |
| `runtime_environment`    | `"node" \| "browser" \| "universal" \| "none"` |
| `uses_external_packages` | `boolean`                                      |
| `sync`                   | `boolean` (default `true`)                     |

`repo.properties.sync: false` turns the whole step off: `setup` and `sync` skip it with that reason and the property
rows of `doctor repo` are skipped, never failed. Use it where the organization defines no custom properties (a repository
cannot set a value the organization has not defined). With the key unset, an organization whose definitions are readable
and empty is skipped the same way, naming that cause; a definition that exists but refuses a value still fails.

**Derived** — computed from resolved config + `package.json`, not a config field:

| Property                           | Value                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `monorepo`                         | `boolean` — whether `pnpm-workspace.yaml` exists                                         |
| `holocron_branch_protection_level` | the active `repo.protection` preset                                                      |
| `holocron_profile`                 | repo archetype: `library` / `cli` / `plugin` / `template` / `app` / `docs` / `platform`  |
| `holocron_capabilities`            | provider capability keys actually wired in `providers: {}` (`multi_select`)              |
| `holocron_stack`                   | detected build/framework tooling — `next`, `vite`, `astro`, `tsdown`, … (`multi_select`) |
| `holocron_compliance`              | `"compliant" \| "non-compliant"` against a minimal `source` + `ci` baseline              |

Field definitions and derivation heuristics:
`docs/wiki/specifications/tech-holocron-platform.spec.md` → "Custom-properties sync — field
definitions (#677)".

The four derived fields' pure computation —
`deriveProfile()`/`deriveStack()`/`deriveCapabilities()`/`deriveCompliance()`
(plus their `HolocronProfile`/`DeriveProfileInput`/`PackageJsonLike` types)
— is exported from this package's public entry point, separate from the
local-filesystem reads (`readWorkspacePackageJsons()`) that gather their
inputs here. `@theholocron/sentinel`'s `syncPropertiesFromConfig()` reuses
these functions unchanged, gathering the same inputs over the GitHub API
instead (D8 — one derivation, two input sources, not two
implementations).

A provider's `Errors.describe()` returns `envKeys` (always pushed to repo secrets by `holocron setup`) and an optional
`frameworkEnvKeys` (`{ next: ["NEXT_PUBLIC_SENTRY_DSN"] }`), keyed by a `StackName` from `deriveStack()` and pushed only when
the root or a workspace package depends on that framework.

`missingCapabilities(capabilities)` is `deriveCompliance()`'s sibling —
same `REQUIRED_BASELINE` table, but returns _which_ required capabilities
are absent rather than whether any are. `@theholocron/sentinel`'s
`postCheckRun()` uses it to name what's missing on the check run it
posts, instead of reporting pass/fail.

### Required status checks (`protection: "strict"`)

`holocron setup` builds the branch-protection required-check list from the
manifest, not a hand-maintained array:

In the repo that holds the reusable workflows the list is `ci / Required checks` and `DCO` (holocron itself sets `ci.aggregate: none` and writes its list down, below). That is the aggregate
check (`ci/workflows/ci.yml`, written by `setup` / `sync` as `.github/workflows/ci.ci.yml`): it waits on
every `{ required: true }` task, the hand-written checks in `extraRequiredChecks` and the coverage statuses (the `coverage` provider's required ones, `Coverage.statusContexts()`; `codecov/*` by default when none is loaded), and its
job summary lists each of them with a link, failing ones first. The DCO check (`validate:dco / Run Developer Certificate of Origin`, Sentinel's) stays its own required context. In any other
repo, which has no `ci` caller yet, the list is:

- the DCO check (`validate:dco / Run Developer Certificate of Origin`), then
- every `{ required: true }` task's workflow check context (`Lint / Conclusion`,
  `Test / Conclusion`, `Typecheck / Conclusion` while the repo is on the frozen reusables; `test:unit / Conclusion`,
  `typecheck / Run tsc --noEmit`, … once it moves to the flat ones), walked
  in CI order, then
- the top-level `extraRequiredChecks` (codecov gates, a bundle-build check, …).

`ci: { dco: false }` leaves the DCO check out of the list, with or without the aggregate (#3315): only Sentinel posts
`validate:dco`, so a repo with no Sentinel App (an organization other than `theholocron`) would otherwise wait on a check
nothing posts and every pull request would stay blocked. A repo with the App leaves the key out (the default is on), and a
repo with no App should set `dco: false` or install the App. `setup` writes the ruleset without the check and `doctor repo`
does not expect it; the key is a boolean or the config does not load.

Two settings change that. `ci: { aggregate: "none" }` drops the aggregate even in the repo that holds the reusables: no
`ci.ci.yml`, no `ci.yml` reusable, and the list above is the one that applies there. And `repo.requiredChecks`
(usually in `.holocron/repo.ts`) writes the list down: when it is set it is the whole list, `setup` writes exactly those
contexts and `doctor repo` compares the ruleset with them, so the DCO check and each task's context are entries like any
other. It must be a non-empty list of distinct, non-blank contexts, or the config does not load.

```ts
export default defineConfig({
  tasks: [
    { name: "lint:code", required: true },
    { name: "test:unit", required: true },
    { name: "typecheck", required: true },
  ],
  extraRequiredChecks: ["codecov/patch", "codecov/project"],
  repo: { name: "acme/app", protection: "strict" },
  providers: { source: "github" },
});
```

The generated ruleset also sets `require_extra_approval_for_unattributed_changes:
false` — with `required_approving_review_count: 0` and a single maintainer, the
GitHub default (`true`) is an unsatisfiable block on any PR with an
unverified/unattributed commit. Repository-admin bypass still covers the real
risk. And the `codecov.yml` `holocron setup` writes (made by the `coverage` provider, not by the CLI) carries `if_not_found:
success` on every status default, so an infra-only PR (dep bump, config,
lockfile — no coverable change) passes instead of hanging on a `codecov/*`
required check that never posts. It also ignores `**/*.mdx`, so a docs-only PR that
adds pages is not judged to change testable files and left with an empty upload.
A re-run of `holocron setup` backfills all of these into an existing repo.

#### CircleCI fallback (`ci.circleci`)

`ci: { circleci: {} }` opts in to `.circleci/config.yml`, written by `holocron setup` and `holocron sync` and checked by
`holocron probe generated check`: one job per runnable task of the manifest, each running `holocron run <task>` and
posting the task's required check as a commit status. The default `fallback` mode runs nothing until a pipeline is
started with the parameter `holocron_cutover` set to `true`; `side-by-side` and `primary` run on every push. A repo
that leaves it out gets no file. With `ci.aggregate: actions|sentinel`, `aggregateStatuses: true` makes the `ci`
aggregate count a task's commit status (`<id> / ...`) as that task's check; it refuses `ci.pin` and `report: false`. It survives a GitHub Actions outage but not a git or API one, and does not release.
`holocron cutover ci --to circleci` starts that pipeline (see its row below). With `mode: "side-by-side"` the config is a CircleCI setup configuration: a small job continues the pipeline with `.circleci/continue.yml`, as `CircleCI is not running` (the default), `CircleCI is running as backup` (`holocron update ci --backup on`: `backupTasks` beside Actions, posting nothing) or `CircleCI is running as primary` (a cutover). It needs dynamic configuration enabled on the CircleCI project: `holocron setup` turns it on and `holocron doctor ci` fails when it is off. See the config reference in the docs site and spec `tech-circleci-ci-provider`.

### Default branch (`repo.defaultBranch`)

```ts
export default defineConfig({
  repo: { protection: "strict", defaultBranch: "alpha" },
  providers: { source: "github" },
});
```

`holocron setup` syncs GitHub's repo-level default branch (`HEAD`) — what a
fresh clone checks out, what `gh pr create`/the compare UI target by default,
and what Sentinel's `validateConfig()` reads (it only ever reads config from
the repo's default branch, never a PR ref — a deliberate security boundary).
Omit this field to leave GitHub's current setting untouched; most repos never
need it. It exists for a repo using a `main`/`alpha` prerelease-channel split
where active development happens on a non-`main` branch: set this to that
branch so Sentinel validates against what's actually being developed, then
change it back once that branch merges to `main` for a stable cut and stops
being the active branch.

### Doc-comment coverage

```ts
export default defineConfig({
  repoValidation: { docsCoverage: "required" }, // "off" (default) | "warn" | "required"
});
```

Controls `holocron probe docs patch` (skipped, reports without failing, or fails for an export a PR adds or changes
without a doc comment) and whether `holocron setup` adds the `documentation` flag and its statuses to
`codecov.yml`, informational for `"warn"`. It never touches the required checks. See the
[config docs](https://docs.theholocron.dev/holocron/config/#doc-comment-coverage).

### Git hooks

```ts
export default defineConfig({
  hooks: true, // or { prePush: true }
  repo: { protection: "strict" },
  providers: { source: "github" },
});
```

`holocron setup` writes `.husky/pre-push` (runs `holocron run ci` before every
push) and `.husky/pre-commit` (runs `betterleaks stdin --git-diff` on the staged patch + `lint-staged`
before every commit — scoped to staged changes, not the whole history, so a
past false positive can't permanently block future commits) and sets
`package.json#scripts.prepare` to `husky`. Both on by default for
`protection: "strict"`; `false` / `{ prePush: false }` opts out. `holocron
setup --hooks` / `--no-hooks` override per run. Bypass one push with `git push
--no-verify`; bypass one commit with `git commit --no-verify`.

### Claude Code settings

```ts
agent: ["claude", { dcg: true }],
```

Opt-in, in the same form a provider takes: `agent` is a name, or a name with its options. With `dcg: true`, `holocron setup` and `holocron sync` merge a `PreToolUse` hook for Bash calls into `.claude/settings.json`, so the [destructive command guard](/holocron/skills/destructive-command-guard/) (`dcg`) checks each command before Claude Code runs it. The file already there is read and merged, so a repo's own `permissions` and hooks stay, and a second run changes nothing. A file that is not valid JSON, or whose `hooks` is not an object, fails the step and is left as it is. `holocron probe generated check` fails when the hook is missing. A repo that sets nothing gets no file.

Each machine needs the `dcg` binary on its `PATH`. It is not in Homebrew; `./.humans/setup.sh` checks for it in a repo that wires it in and prints the install command, and `./.humans/setup.sh doctor` fails when it is missing.

### Task scripts

`holocron sync` reconciles `package.json#scripts` from the `tasks` manifest
(merge, never clobber — only the managed keys are touched):

```ts
export default defineConfig({
  tasks: ["test:unit", "lint:code", "typecheck"],
  // syncScripts: false,                              // disable the step
  // holocronScript: "node cli/cli/dist/cli.mjs", // override the "holocron" entry
  providers: { source: "github" },
});
```

Writes `"holocron": "<holocronScript ?? 'holocron'>"` plus one script per runnable task, named by the task id
(`test:unit`) and one per suite (`test`, `lint`, `scan`): `turbo run <task>` in a pnpm workspace with a `turbo.json`
(or the tool's own command for a task that runs once at the root), `holocron run <task> --` in a single package.
`holocron probe generated check` fails on a root script that differs from what is generated. `syncScripts: false`
opts out entirely.

### Splitting the task manifest — `astromech.config.ts`

The `tasks` key (plus `syncScripts` / `holocronScript` / `hooks` /
`extraRequiredChecks`) can move to a dedicated
`astromech.config.{ts,js,mjs,json}` at the project root:

```ts
// astromech.config.ts
import { defineConfig } from "@theholocron/astromech/config";

export default defineConfig({
  tasks: [{ name: "lint:unused", required: true }, "publish-wiki"],
  syncScripts: false,
});
```

`@theholocron/astromech`'s `loadTasksConfig` merges it over
`holocron.config`'s `tasks` — **task arrays concatenate**
(`holocron.config` first), the dedicated file **wins on scalars**,
`extraRequiredChecks` concatenate. `holocron run` / `holocron run ci` /
`holocron setup` / `holocron sync` all read the merged result, so the
split is transparent. Useful for keeping the capability/provider config
and the "what this repo runs" manifest in separate files (this repo does).

### `holocron run`

```bash
holocron run <task | suite> [qualifier | job] [--check] [--required] [--filter <pkg>] [--dry-run] [-- <passthrough>]
```

Runs one task, or a suite, locally — resolving turbo vs the package manager vs the tool
itself. Ids are flat and verb-first: `typecheck`, `build`, `test:unit`, `lint:code`.
`holocron run test` runs the `test` suite (every `test:*` leaf the repo lists, in registry order, each reported),
`holocron run test unit` and `holocron run test:unit` run one leaf. The words are joined with `:` and the longest match
wins, so `deploy preview` is `deploy-preview`; the rest is the `job` argument. A `job` targets a sub-job of the tasks
that have them (`holocron run lint commit-msg <file>`). A leaf whose tool isn't installed, or that has no local
equivalent, is skipped with a note — `--required` makes that a failure. For a task with no sub-jobs the `job` slot is the first passthrough arg
(`holocron run build src/`). `holocron run format` writes (prettier), `holocron run format --check` is read-only.
`holocron run --help` lists the tasks grouped under the six intent groups. The old dotted names
(`verification.unitTests`, `sourceQuality.formatting`, …) are no longer accepted: `holocron run <old name>` says `unknown task` and lists the task ids.

**CI runs the identical command.** The reusable workflows (`typecheck`, `test-unit`,
`lint-code`, …) call the `holocron` composite action
(`theholocron/.github/.github/actions/holocron@main`), whose body is
`holocron run <task> [job]`. So `holocron run test:unit` locally and the `test:unit` CI
job execute the same thing — at a turbo root both are
`turbo run <task>`. `test:unit` always runs with coverage (`vitest run --coverage`); there is no `--coverage` flag.

### `holocron sync <app>`

```bash
holocron sync <app> --env <environment>... [--dry-run]
```

`sync secrets` with an app's identifiers filled in from its own config (spec `tool-app-deploy-sync`, #2608). The app is
found like `deploy <app>`'s (`resolveApp()`); `--env` (repeated for more than one; `production`, `preview`) is `parseAppEnv()`'s. An app with a `deployment` provider has its
secrets sent to the project named like it, after `checkProjectDomain()`; one with a `workers` provider has them set on
the Worker script named like it; one with neither (Council) reports nothing to sync and exits 0. `runAppSync()` passes
`runSecretsSync()` the routes and the `repo.secrets.deploy` filter that `sync secrets --env <layer>` would take from the
app's config, so the fail-closed key allow-list is unchanged; an app with a destination and no `repo.secrets.deploy`
fails naming it. A first value that is not an app's name is a step, as before.

### `holocron deploy <app>`

```bash
holocron deploy <app> --env <environment>... [--ref <commit>] [--no-cache] [--no-migrate] [--dry-run]
```

Deploys a workspace app (a package under `apps/`) by name, from the repository root or, with the name left off, from
inside the app's folder (spec `tool-app-deploy-sync`, #2608). `--env` (alias `--environment`, repeated for more
than one) names the standard environments (`parseAppEnv()`, over `environment.normalize()`) to deploy to, `production` and
`preview`; `local`, `development`, `ci` and `test` are refused. Nothing is
written into the command: the app is found by its folder's name (`resolveApp()`), the project takes that name, and the
app's own `holocron.config` names the `deployment` provider and the `domain` the project must serve
(`checkProjectDomain()`, over `Deployment.listDomains()`; a wrong project stops the run before anything is built). It
then does what the app's `deploy` script did: `pnpm run build`, `deploy stage`, `deploy --files`. An app with no
`deployment` provider (Comlink's Worker is made by `setup notifications`, Council is installed by hand) is reported and
exits 0. A first value that is not an app's name is a branch, as before. An app whose `deployment` option `migrate` is
`{ run, env }` (#3383, `commands/app-migrate/`) runs `run` first, once per app and before anything is deployed, with the
target in the variable `env` names (else `HOLOCRON_MIGRATE_VALUE`, which the `deploy-app` workflow fills from the
Environment secret its `migrate-secret` input names); a failing command, or no value, deploys nothing, and `--no-migrate`
skips it.
An app whose `deployment` option `source` is `git` is deployed from `--ref` by the provider (`runAppDeployGit()`), and
a ready deployment is no longer taken for a live one (#3388): for `--env production`, when the app declares a custom
`domain`, `checkDeployedDomains()` reads which deployment that domain serves (the optional
`Deployment.domainDeployment()`, Vercel's `GET /v4/aliases/<domain>`, after a short bounded wait of 5 reads 4 seconds
apart, since the provider assigns a domain while it builds) and fails the app, exit 1, when it is not the new one. A
failed deployment check (Clerk's "Clerk DNS check is incomplete") holds the domain back and leaves the deployment
`STAGED`; the message names the domain, the deployment id, each failed check (`DeploymentRecord.checks`, name and state)
and the link to the deployment page (`DeploymentRecord.inspectUrl`, Vercel's `inspectorUrl`, left out when the provider
gives none), and says that the fix is to read the check there, since the API gives a check's state and not its message.
It never promotes or assigns the domain: a promote forces past the checks and would hide the fault. `--env preview`
never reads the production domain; a preview labelled with the branch of a `branchDomains` entry warns, and only warns,
when that host does not serve it. With several apps a failing one does not stop the others (the exit code is 1), and the
run ends with a summary of each app (deployed, failed, not reached) and, when some are on the new commit and others
are not, a line saying the environment is now on mixed releases and which apps are on which side. `--no-cache` (default
off) builds a `git` app without the provider's build cache: `Deployment.triggerDeployment({ noCache })`, which Vercel's
plugin sends as the build variable `VERCEL_FORCE_NO_BUILD_CACHE=1` (`build.env` of the create-deployment request); it is
refused for a `files` app, which is built on this machine, the same way `--ref` is.

### `holocron deploy on-release`

```bash
holocron deploy on-release [--channel <alpha|main>] [--from <commit>] [--to <commit>] [--record-file <file>] [--record] [--dry-run]
```

Deploys every workspace package whose own `holocron.config` declares
`{ name: "deploy", with: { on: "release" } }` (holocron#930), when the
release (`--channel`: its prerelease identifier, or `main`/empty for a stable
release) is on the task's `channel` (default `main`, the stable release) and changes the package or one of its
`workspace:*` dependencies between `--from` (the previous release's commit,
omitted when there is none) and `--to` (default `HEAD`). It waits for npm to
serve the release's new dependency versions, then runs `pnpm --filter <pkg>
deploy`. A package that doesn't apply is skipped; a deploy that
doesn't succeed exits non-zero. The shared `release` workflow runs it as its own
`deploy` job after the release job (opt in with `deploy-on-release: true`).

Each package is compared from the commit it was last deployed at, not only from
`--from`: a successful deploy is recorded as a `deployed/<package>` tag
(`@theholocron/sentinel` is `deployed/theholocron-sentinel`) at the release
commit, so a release whose deploy job failed is made up by the next release,
even one that touches nothing in the app. A package with no tag yet (or one
whose tag is not an ancestor of `--to`) falls back to `--from`, and the skip line
then says `No deploy is recorded for it yet.`

The tag is written by a second step, so the deploy script never holds a write
token. `--record-file <file>` makes the deploy list the packages that deployed
(failed ones are left out) and write no tag; `--record --record-file <file>` then
tags and pushes them, reading the token from `GITHUB_TOKEN` and handing it to
`git push` in that command's environment only. A tag that cannot be pushed fails
that step, naming the package. `--dry-run` writes nothing.

**An Xcode app** (spec `tech-apple-apps`). `holocron run build <app>` and `holocron run test:unit <app>` (also `run test
unit <app>`) build and test an app of the config's root `apps` list whose `kind` is the `native` provider's name
(`"apple"`; the provider's own `apple` block says how). The word is looked up before turbo and before the `[job]`
argument, so a word that is no such app, a repository with no `native` provider and `holocron run ci` go on as before.
It builds unsigned and touches no installed app; `--dry-run` prints the exact Xcode commands; off a Mac the task is
reported as skipped with the reason. An `apps` entry needs a `name` and a `path`, names are unique, and a name may not be
a subcommand of `install`, `open` or `deploy` (`ConfigError` at load).

The optional `apple.developerTeamId` selects the Apple Developer Team for a signed release archive and export; use
exactly ten uppercase letters or digits. This is a public project setting, not the App Store Connect issuer UUID
or any credential. Omit it to use the Xcode project settings. Unsigned build and test commands ignore this setting.

An optional `apple.release` block supports `buildNumberSetting` (`CURRENT_PROJECT_VERSION` or a custom
`*_BUILD_NUMBER` alias), preview-only `buildNumberFormat: "integer"` and `previewBuildSettings` (literal non-signing
settings), `preArchive` and `postArchive` (app-relative executable and arguments, archive path appended to the latter),
and `hookTimeoutMs` (per-hook deadline in milliseconds, default 300,000, range 1–900,000). The hooks and preview
settings are not used by ordinary builds, tests, installs or production releases; the alias applies to both release targets.

### Generated internal TestFlight delivery

For an Apple app in the root `apps` list with a bundle ID, platform, internal `testflightGroup` and
`developerTeamId`, add this entry to the root task manifest (choose the actual branch, Environment and exact
tool versions for your app):

```ts
{
  name: "deploy-testflight",
  inline: true,
  local: false,
  with: {
    app: "ios",
    ref: "beta/internal",
    environment: "internal-testflight",
    runner: "macos-26",
    "xcode-version": "26.2",
    "node-version": "22.22.0",
  },
}
```

First protect the release branch in GitHub and create the named Environment with deployment limited to that branch.
Keep the three App Store Connect team-key values (`HOLOCRON_APP_STORE_CONNECT_KEY_ID`,
`HOLOCRON_APP_STORE_CONNECT_ISSUER_ID` and `HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY`) in that Environment only.
Use a published compatible CLI and Apple plugin, pin pnpm in the root `packageManager` and commit the lockfile.
Use `holocron sync github` to generate the inline workflow and `holocron probe generated check` to check it.

The workflow runs only for the protected branch's current revision on push or manual dispatch. It checks Apple
access on Linux before macOS, skips dependency lifecycle scripts and calls `holocron deploy <app> --env preview`
for internal TestFlight delivery. It serializes active runs by bundle ID within the repository, not across machines
or repositories. Use one delivery repository and publisher per bundle; do not run direct CLI delivery in parallel.
See the [task manifest architecture](../../docs/agents/architecture/task-manifest-astromech.md) for the full setup
and trust requirements.

### `holocron install <app>` and `holocron open <app>`

```bash
holocron install <app> [--device <which>] [--register] [--yes] [--dry-run]
holocron open <app> [--yes] [--dry-run]
```

For an app of the `native` provider (spec `tech-apple-apps`). `install` builds it signed and installs it over the copy
that is there, on a device (`--device` takes a kind, a name or an ID; `HOLOCRON_APPLE_DEVICE` is the default, then the
only connected device that fits) or in `/Applications` for a Mac app. It never uninstalls, a failed build leaves the
installed app alone, a Mac copy is swapped in only when it is complete, a locked device is not a failure, and a device
is registered with the account only with `--register`. `open` makes the project and opens it in Xcode. Both ask first,
need `--yes` without a terminal and take `--dry-run`; `install skills` and `open requests` are unchanged and their names
may not be an app's. `holocron doctor native` checks what is missing on this machine and `holocron probe apple devices`
lists the devices and simulators it can see.

### Feature flags

An app of the root `apps` list may declare `flags` (`{ key, type, values?, description?, initial, fallback? }`), made through
the `flags` provider (`providers: { flags: "vercel" }`, spec `tech-feature-flags`). `holocron sync flags [--dry-run]` makes
what is missing and keeps descriptions and allowed values; it never changes a current value (the provider owns it) and never
deletes. `holocron list flags [app]`, `holocron show flag <app> <key>` and `holocron doctor flags` read;
`holocron update flag <app> <key> --env <environment> --value <value>` sets a value and always asks for `production`
(`--yes` does not skip it). `setup` writes each app's `flags.ts` (Vercel with Next.js only). The docs site has a
`flags` page.

### `holocron run ci`

```bash
holocron run ci [--all] [--filter <pkg>] [--dry-run]
```

Runs the merge-gating checks locally, in CI order, exiting non-zero on the
first failure — the "will my PR be green?" pre-flight, and what the
`pre-push` hook runs. Default scope is every `{ required: true }` task
(falling back to every `ci: true` task when nothing is marked required).
`--all` forces the full set; `--filter` is a `turbo --filter=` passthrough.
Order comes from the `CI_ORDER` constant in `@theholocron/astromech`
(`typecheck → lint:code → … → test:unit → build → …`). Tasks with no local equivalent
(`scan:code`, `deploy`) are reported as enforced-in-CI, never failures. `format` runs in its
read-only `--check` form.

### `holocron deploy`

`holocron deploy <branch>` (a Git-linked deployment) and `holocron deploy
--files <dir>` (a directory of build output, no linked repo) both trigger a
deployment through the configured `deployment` capability, then **wait for
it to finish**. The command reports success, exit code 0, only when the
deployment reaches `ready`. A deployment that ends `error` or `cancelled`,
or is still building after 10 minutes, is a failure: the exit code is
non-zero and the output includes the provider's own reason
(`DeploymentRecord.errorMessage`, e.g. Vercel's `Command "npm install"
exited with 1`). Providers build asynchronously, so accepting a deployment
isn't the same as it going live (holocron#911).

With `--files`, a deployment that ends `error` because its package install
failed (`Command "npm install" exited with 1`) is deployed again, twice more,
after 60 s and then 120 s: right after a release the registry can lag a
version published seconds earlier (holocron#2406). Each retry is reported, and
when every try fails the command exits non-zero with the deployment URL, the
install error and the manual redeploy command. Any other failure (a build
error, a cancellation, a timeout) is never retried.

Provider plugins support this through the `Deployment` capability's
existing `getDeployment(id)`. They should set `errorMessage` on the
returned `DeploymentRecord` whenever the provider exposes one.

### `holocron check monitor <url>`

Runs every configured `monitoring` check against `<url>` instead of each
check's own configured `url` — no vendor API call, only a plain HTTP
request evaluated locally against the exact same `assertions` already in
`holocron.config.ts`. Built for CI: the `check-preview` task runs
this against a PR's Vercel preview deployment (triggered by
`deployment_status`, not `push`/`pull_request`), reusing the production
check definitions to catch a breaking change before merge instead of
after (holocron#1010).

```ts
export default defineConfig({
  tasks: ["check-preview"],
  providers: {
    monitoring: ["checkly", { accountId: "...", checks: [/* ... */] }],
  },
});
```

Exits non-zero if any check fails — the job's own pass/fail is what
posts as the GitHub check, no separate reporting step needed.

### Skills installer

`holocron setup` can install shared skills from `@theholocron/skills` into the local repo:

```ts
export default defineConfig({
  agent: "claude", // "claude" | "codex" | "gemini"
  skills: ["git-safety", "pr-workflow"], // skill names from @theholocron/skills
  providers: { source: "github" },
});
```

Skills are copied to `.agents/skills/<name>/` and symlinked at the agent's expected path (e.g. `.claude/skills/<name>`). All installed paths are added to a managed block in `.gitignore` automatically.

<!-- prettier-ignore -->
```jsonc
{ "providers": { "source": "github" } }
```

Set `name` explicitly whenever the derived value would be wrong: content
repos without a `package.json` (e.g. `.github`) will fall back to the
directory basename, which may not match what your vault or deployment
provider expects as a project identifier.

### Shareable configs

**Level 1 — per-capability config packages.** Reference a published
package in any provider slot and Holocron resolves its bundled
`{ provider, options }` automatically. Per-project options merge on
top (project wins):

<!-- prettier-ignore -->
```ts
providers: {
  vault: '@acme/holocron-vault',                     // preset only
  source: ['@acme/holocron-github', { repo: 'x' }], // preset + override
}

```

A capability config package exports a `CapabilityConfigPackage` default:

<!-- prettier-ignore -->
```ts
import type { CapabilityConfigPackage } from "@theholocron/cli";
export default {
  provider: "1password",
  options: { vault: "acme-app" },
} satisfies CapabilityConfigPackage;

```

**Level 2 — whole-config presets.** Because the config file can be
JS/TS, a shared base is an import:

<!-- prettier-ignore -->
```ts
// holocron.config.ts
import { acmeConfig } from "@acme/holocron-config";
export default acmeConfig;

```

## Notifications — server as code

A `notifications` provider can declare a whole server in `holocron.config.ts`
(`layout`: categories, channels, roles, access, server settings, welcome screen,
pinned messages, onboarding, the bot application) and the CLI applies and checks it. The
commands and the config are provider-neutral; Discord is the first provider.

| Command                                                                                                                                          | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `holocron setup notifications`                                                                                                                   | Applies the layout; looks everything up by name first, so a re-run changes nothing that matches                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `holocron new channel <name>`                                                                                                                    | Creates one channel (optionally with a webhook whose URL is stored as a secret)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `holocron new server --name <n> --owner <id>`                                                                                                    | Creates the server the layout describes, writes its id into the config, applies the layout, invites the owner, waits for them to join and hands the server over (`--resume` finishes an interrupted hand-over; `--force` allows a second server)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `holocron link account`                                                                                                                          | Links your account on the provider to your GitHub account by signing in with the provider (OAuth, nothing secret kept)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `holocron sync roles`                                                                                                                            | Makes who holds a role match a GitHub team, through the links file (`--keep` only adds; `--provider` picks one)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `holocron reconcile project [board]`                                                                                                             | Sets item statuses where a rule says so: an open blocker means `blocked`, no blocker left means `planned`, closed means `done`, and, from the pull requests that close the item, an open one means `active` and green required checks mean `review` (a failure moves `review` back; GitHub reads them through `closedByPullRequestsReferences`) (status only; `--dry-run` previews; an open item with no status is reported). Runs hourly from `platform.projectReconcile.yml`, which `setup` writes when `providers.projects` declares boards                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `holocron reconcile ci [pull-request] [--max-age <minutes>] [--shadow] [--dry-run]`                                                              | Makes `ci / Required checks` say what the checks on each open pull request call for (spec `process-sentinel-posts-ci`): reads the head commit's check runs and statuses through `source` and posts the verdict with astromech's `postAggregate()`. A check missing or wrong for longer than `--max-age` (default 10) is a failing row, because a webhook was missed. Posts the real check only where `ci.aggregate` is `sentinel` (under `actions` it does nothing; `--shadow` repairs Sentinel's shadow check) and leaves a commit alone where the Actions job already posts it. The manual recovery path and, run every 15 minutes by the `reconcile-ci` task, the sweep                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `holocron doctor notifications [--built-only] [--deliver] [--post]`                                                                              | Step by step: does the server match the layout, do the secrets exist, and does a person (not the bot) own it. A full run also leaves one `🧪 test:` post in the layout's `testChannel`; `--built-only` posts nothing; `--deliver` posts to every channel and removes each post; `--post [channel]` posts the result as the bot (the failures, or only the summary when none fail). It also reads the Checkly feed (webhook, alert channel, subscriptions), the Comlink relay (Worker, route, bindings, the tracker's integration and rule) and the Notifications workflow (the file, and the secrets it reads), posting nothing, so `--built-only` keeps those steps. The `bot-permissions` row compares what the bot's roles hold server-wide with the permissions it needs (`ServerInspection` `botPermissions`; the owner and Administrator hold all, channel overwrites are left to the forum row) and, when some are missing, fails naming them in plain words with the invite link that asks for them again (not a credential); it is skipped, with the reason, when the roles could not be read                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `holocron doctor ci`                                                                                                                             | Has the repo moved to the flat task vocabulary? One row each for the `tasks:` entries (a deprecated alias, with the id that replaces it), the generated callers (file, workflow and job name equal the task id), the `ci` aggregate's `expected` list (no id missing or stale) and where the callers point (`theholocron/.github` or holocron `ci-v1`). Read-only, no provider needed; exits 1 on a failure. `--remote` adds `tag` and `refs` rows that read the hosted files over public URLs (run by `doctor --all` too). `--scan` adds a `repos` row naming each org repository that still calls a `theholocron/.github` reusable (clones every repo, so never in `doctor --all`). `--remote` adds two rows that read public URLs: the `ci-v1` tag exists in holocron, and each file and action the workflows name at it is there. `--shadow [--limit n]` adds a `shadow` row that compares Sentinel's `ci / Required checks (sentinel)` with the Actions `ci / Required checks` on the newest open and merged pull requests (through `source`): a decided pull request where they differ fails the row, and 20 consecutive that agree pass it (SPEC-0099). The ruleset's checks are `doctor repo`'s                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `holocron doctor github-app`                                                                                                                     | Does each GitHub App instance in `githubApps` (`{ name, manifest, environment }`) have what its manifest file (`default_permissions`, `default_events`) declares? Reads the App's id and key from the vault `environment` in memory (never printed), calls `GET /app` and `GET /app/installations` with the App's JWT. Rows per instance: `reachable`, `events` (all subscribed), `permissions` (each granted at least at the manifest's level, `read < write < admin`), `installations` (none lags the App, a pending update fails). Extras on the App are `info` in a row's detail, never a failure. A gap ends with the App's settings page (user- or organization-owned) and, for an installation, its own page. Credentials that cannot be read are a skip; an unreadable manifest or a rejected JWT fails. Read-only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `holocron redeliver webhooks [--since <time>] [--app <name>] [--dry-run] [--yes]`                                                                | Asks GitHub to deliver again the webhooks each `githubApps` instance's endpoint did not accept: reads the App's delivery log with its own JWT (id and key from its vault environment, in memory), keeps the deliveries whose latest attempt failed, and redelivers each once, oldest first (spec `process-sentinel-posts-ci`, recovery 2). Asks first unless `--yes` or `--dry-run`. It repairs every Sentinel handler; replaying is safe because each recomputes from the API                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `holocron cutover ci --to <provider> [--from <provider>] [--branch <name>] [--status] [--dry-run] [--yes]`                                       | Cuts a repo's checks over to another `ci` provider: starts a run on the branch (default: the checked-out one) through the plugin named by `--to`, loaded for its `ci` capability. `--from` (default: the configured `ci` provider) is only checked; nothing is turned off there, so GitHub Actions is not disabled. For `--to circleci` it needs `ci.circleci` and starts a pipeline with the `holocron_cutover` parameter `true`, so the generated config's gated jobs run (`POST /project/gh/<org>/<repo>/pipeline`, spec `tech-circleci-ci-provider`, #3158), with `HOLOCRON_CIRCLECI_TOKEN` (`CIRCLECI_TOKEN`, the keyring entry `circleci`). Cutting back (`--to` the configured provider) is not implemented. `--dry-run` prints the exact request and sends nothing, with no token; a live call asks first unless `--yes`, and without a terminal needs `--yes`; `--status` only reads the newest runs of `--to`. A person runs it, never CI. Not run against live CircleCI: the tests stub every call                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `holocron update ci (--backup on\|off \| --status) [--provider <name>] [--dry-run] [--yes]`                                                      | Turns the CircleCI backup run on (sets the project variable `HOLOCRON_CIRCLECI_BACKUP`) or off (deletes it), or reads it. `on` needs `ci.circleci.mode: "side-by-side"`. `--dry-run` prints the request and sends nothing; a change needs `--yes` or an answer. Needs `HOLOCRON_CIRCLECI_TOKEN` and, for a GitHub App project, `HOLOCRON_CIRCLECI_PROJECT`. Not run against live CircleCI                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `holocron update github-app (--layer <layer> \| --app <name>) (--suspend \| --resume) [--dry-run] [--yes]`                                       | Suspends or resumes every installation of a registered GitHub App (`dev`, `preview` or `prod`), so an instance nobody serves is sent no webhooks: the switch `holocron dev` uses for the dev App (`dev.suspendWhenIdle`), reachable for any `githubApps` entry. It names an App, never all of them; it reads the App's id and key from its vault Environment, as `doctor github-app` does, and an installation already in the wanted state is not called. `--dry-run` lists what would change; a change needs `--yes` or an answer, and suspending `prod` warns that Sentinel then judges no pull request. Not run against live GitHub                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `holocron check release [--branch <name>] [--commits] [--fetch] [--watch [--timeout <minutes>] [--interval <seconds>]] [--json]`                 | Where is each release? One row per release line (each `release` task group, then the repo-wide one): `nothing`, `not started`, `pending`, `released`, `failed` or `skipped`, with the version it will be or was, the commits that count (`--commits` lists them) and why. Reads git (the newest tag and the commits since it, by the org's release rules), npm and, through the `ci` provider, the latest `release` run and its `release <group> / Semantic release` job; with no provider it falls back to git and npm and says so. `--watch` reads again (fetching tags) until every line is done, exit 1 on a failure or the `--timeout` (default 60 minutes); `--json` for scripts. Read-only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `holocron doctor releases`                                                                                                                       | Did npm receive every release tag? One row per release line (each `release` task group, tags `<group>-v<version>`, and the repo-wide `v<version>`) and channel (`latest`, or a prerelease's first identifier such as `alpha`): the newest tag against what each package serves on that dist-tag. A package behind, or not on npm, fails the row, which names the tag and the `refs/notes/semantic-release-<tag>` note to delete and the two known causes (a sigstore 409, `ENEEDAUTH` fixed by `holocron publish package --sync-trust`). `publish package --skip-already-published` retries a sigstore 409 twice, publishes the rest of the group anyway and ends with every failure listed (and in the job summary), so a package left behind is the case to look for here. A tag under 30 minutes old is a skip. Reads git tags and npm's public registry; no provider or token. Read-only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `holocron doctor logs`                                                                                                                           | Does each Axiom dataset the setup ships logs to exist, and does the token reach it? Rows: `token is accepted` (a 401 fails), one `dataset for <service>` for the CLI (`HOLOCRON_AXIOM_DATASET`, resolved by the logger's own chain), Sentinel (`SENTINEL_AXIOM_DATASET`) and any other `dev.serve.logging.datasetVar` (a 404 fails and names the fix), `organization` (`HOLOCRON_AXIOM_ORG`, then `AXIOM_ORG`), and an `info` row per dataset with the `retentionDays` Axiom reports (or says it reported none). Reads through the optional `Logs.readDataset` / `Logs.checkToken`; never creates a dataset or prints a token. A name or token that cannot be read is a skip. Read-only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `holocron doctor wiki`                                                                                                                           | Does the wiki the config declares exist, and does it match the sources? Rows: `organization is set` (`fern/fern.config.json` against the declared `fernOrg`), `docs site is declared` (the `instances:` url and `custom-domain` of `fern/docs.yml`), `docs site answers` and `custom domain answers` (one unauthenticated GET each: a 404 or 5xx fails, a 401/403 passes as restricted, no answer is a skip), `navigation pages exist` (every `path:` of the navigation is on disk), an `info` row for pages under `docs/wiki` the navigation leaves out, and `published pages` (the site's sitemap lists at least as many pages as the navigation; fewer fails and names the wiki workflow). Reads through the optional `Wiki.inspect()`; never publishes, writes or sends a token. A provider that cannot inspect, or a site that cannot be reached, is a skip. Read-only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `holocron doctor errors`                                                                                                                         | Does the error tracker have the organization, projects, keys and alert rules the config relies on? Rows: `organization exists`, and for each project a notifications layout's `relay.errors.projects` declares, `project <slug> exists` (a 404 fails), `project <slug> has a key` (a client key, so an SDK has a DSN; none fails) and `project <slug> has an alert rule` (at least one enabled rule watches its issues; none fails). The Comlink relay's integration and rule stay in `doctor notifications`. Reads through the optional `Errors.inspect()` and returns counts only, never a DSN or key. A missing token or `org`, or alert rules the token cannot read, is a skip. Read-only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `holocron doctor workers`                                                                                                                        | Do the Workers and deployment projects the config declares exist, route and deploy healthily? Declared Workers are the relay Worker of a notifications layout that feeds an error tracker and the reverse proxy of a wiki with a custom domain. Rows per Worker: `<name> Worker is deployed and routed` (the script exists with a route for its host), `has its bindings` (by name, a value is never read) and `latest deployment is healthy` (the newest deployment serves all traffic). Rows per deployment project (the preview project, else one named like the repo): `<project> project exists`, `has its custom domain` (when one is declared) and `latest deployment is healthy` (the newest production deployment is ready; one that errored fails, one still building is information). Reads through the optional `Workers.inspectScript` / `latestDeployment` / `proxyScriptName` and `Deployment.listProjects` / `listDomains` / `latestDeployment`; never deploys or prints a token. A missing token, a 401 or 403, or a provider that cannot read it is a skip. Read-only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `holocron doctor agent`                                                                                                                          | Is the agent setup safe and complete? The Service Account's token file (private, the user's, in a private directory; a machine with none is a skip, not a failure), `op` installed, that the token reads the `agent` Environment and **cannot** read `local`, `dev`, `ci`, `prod` or `preview`, and the agent tokens the plugins declare that the Environment does not hold yet, with where each is made and what it needs. Names, modes and counts only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `holocron doctor environments`                                                                                                                   | Do the deployment environments exist? The ones `repo.environments` declares (their reviewers, wait timer and self-review rule are compared too) plus every environment `repo.secrets.environments` names; none declared is an ok. One row. A missing one fails; an extra one is never a problem; no provider with some expected is a skip                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `holocron doctor project [--post [channel]]`                                                                                                     | Does each board `providers.projects.boards` declares exist and match its template? One row per board, status list, field, view and automation rule; the board's extras and the items `reconcile project` would fix (no status, closed but not done, open blocker but not blocked, blocked without a blocker) are `info` rows, never a failure. A template file that does not read fails, naming the file. Read-only; `--post` shares the failing rows through the `notifications` bot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `holocron doctor repo`                                                                                                                           | Do the repository settings `setup` writes match the config? One row per group the config declares: description and homepage, default branch and merge settings, topics, custom properties, team access, branch protection (and, for `strict`, a `repo-ci-pin` row comparing the App `ci / Required checks` is pinned to with the opt-in `ci.pin`; skipped, saying the option is off, when unset); labels and security settings are always checked, plus a `repo-area-labels` row when `repo.labels.areas` is declared (a declared area with no `area:<name>` label fails; an undeclared `area:` label is an `info` note). Read-only. Reads through optional `Source` methods (`getRepoInfo`, `getProperties`, `listLabels`, `listTeamAccess`, `getRulesetDetail`, `getSecurity`); a group that cannot be read is a skip, not a failure                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `holocron doctor dns`                                                                                                                            | Do the DNS records the config makes setup write exist, pointing where they should? The preview domain's apex and wildcard CNAMEs (Cloudflare), the docs site a wiki provider asks for, and the relay Worker's proxied placeholder; one row per zone. A missing record, another target or a missing proxy fails; an extra record never does. A record `ensureCustomDomain()` returns is not checked, because asking for it creates the domain. The `dns-preview-domains` row lists per-pull-request preview domains whose branch has no open pull request (a skip, never a failure, nothing deleted); with no `source` provider, or no token to read pull requests, it lists the domains as not checked instead of guessing                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `holocron doctor monitoring`                                                                                                                     | Do the checks the `monitoring` provider declares exist in its account, matched by name, with the URL, method and (when stated) frequency, locations, tags (a declared tag the check lacks fails; an extra one does not), activated, should-fail, body and assertions the config sets? One row. A check in the account that is not declared is never a problem. A provider that cannot list its checks, could not load or has no token is a skip                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `holocron doctor secrets [--env <list>] [--only-secrets \| --only-variables] [--strict] [--name <name>] [--verify] [--shared [--allow NAME]...]` | Prints a matrix of every secret and variable by place (1Password Environments, GitHub, deployments; names only, cells `ok`, `n/a`, `MISSING`, `extra`, `?`) and checks the declared ones. `MISSING` fails; `extra` is info (`--strict` fails; `doctor.manualSecrets` is left out; a token named in `doctor.unusedTokens` is a `skip` row with its reason, never `MISSING`, and is not counted); `--name` explains one name and exits 0 (this and `extra` replace `doctor variable-owners`). `--shared` compares the layers named by `--env` (two or more of `local`, `dev`, `ci`, `prod`; all four by default) for a secret that holds the same value in two of them: it reads each Environment in memory, compares the concealed entries by a salted hash made fresh per run, and prints names only, one row per pair of layers (`info`, shown as skipped; `--strict` fails), plus `info` rows for `ci` variables missing from or different in `dev`; `doctor.sharedVariables` and `--allow` leave out names shared on purpose (the old `doctor secrets`). `--verify` also asks each vendor whether the tokens the plugins take are still accepted (online; fails a rejected token or one with 7 days or fewer left; the old `doctor tokens`). It also checks `repo.variables` (the old `doctor variables`). Do the secrets the config says must exist (`repo.secrets`, plus the notification layout's webhook and role secrets and the Chromatic token) exist? One row for the repository, the organization and each environment, each only when something is expected there. Names only; an undeclared secret is never a problem. `--env` takes a comma-separated or repeated list of `local`, `dev`, `ci`, `test`, `prod` and checks only those (`ci` the GitHub secrets, `prod` the deploy destinations; `local`, `dev` and `test` are a skipped row that says why). A scope that cannot be read is a skip `--verify` also fails a date in `repo.secrets.expires` from 7 days before it. |
| `holocron doctor tokens [--check-write]`                                                                                                         | Does every token a plugin declares for a layer carry the permissions the declaration says, and is it fresh? For each layer (`local`, `dev`, `ci`, `prod`) and each token a configured plugin declares for it (`PluginToken.expect`, read by `tokenExpectations()`), reads that layer's Environment in memory and runs the provider's `token` probe against the token it holds (`environmentTokens()`, `runProbe()`: the same flow as `probe <provider> token --environment <layer>`). One row per token per layer: fails for a permission it must not have, one it lacks, a token the layer should hold and does not, or a token past its rotation age or near its expiry. A layer a token lists in `forbiddenLayers` (#2825) gets a row too: `ok` when its Environment does not hold the token, `fail` when it does, `skip` when it cannot be read. A provider with no declared layers or no `token` probe is a skip. Names, counts and dates only; never a token. Goes online. Read-only unless `--check-write`, which also tries a probe's safe no-op write (an organization secret's readers re-set to what they are) so a permission the declaration marks as needing a write (`TokenExpectation.writes`, #3124) can say `write proved` instead of `read only checked (needs write)`; a permission marked read says `needs read: read` (#3119) (not the old `doctor tokens`, which `doctor secrets --verify` replaced: that asked whether one resolved token is still accepted)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `holocron doctor --all`                                                                                                                          | Runs every deep check (`doctor notifications`, `doctor secrets`, ...) and prints one row each, then `N ok, N fail, N skipped` counted in checks. Exits 1 when any check fails. A check that cannot run (no provider, no token) is a skip with the reason. Read-only: notifications runs as `--built-only`, so it posts nothing                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `holocron provider [<name> [setup\|doctor]] [--with <file or key=value>]... [--dry-run] [--yes]`                                                 | Set up or check what only one provider has (a Linear team's labels, project and auto-close/auto-archive), from that provider's own block of `holocron.config`, or, for a provider the config does not name, from `--with` (repeatable: `team=ENG`, or a `.json`/`.ts`/`.js` file holding the provider's options object; it goes over the config entry's options where there is one, never writes the config, and the token still comes from `--token` or the usual chain). A plugin offers it by returning `setup` / `doctor` from `createPlugin`; `doctor` is read-only, `setup` is idempotent, never deletes, supports `--dry-run` and asks first unless `--yes`. Rows are the shared `printCheckRows` ones; nothing secret is printed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `holocron probe [<provider> [<probe>]] [--dry-run] [--yes] [--lcov <path>]`                                                                      | Poke a live provider on purpose: list the probes, inspect something, or run a proof that cleans up after itself. Plugins offer the probes; nothing secret is printed; one that changes things asks first                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `holocron probe usage --vercel [--since <date\|Nd>] [--json]`                                                                                    | What a provider costs, by service and by day, from the provider's own billing data (`--vercel` reads `GET /v1/billing/charges`). One flag per provider, so another provider is one more flag; the same as `probe usage vercel`. Read-only; the token is never printed. `--since` is a date or `Nd` (default `30d`); `--json` prints one document. A plugin offers it as the optional `usage` next to `probes` (`ReadUsage`, `UsageData`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

Channels fed by another service are declared with `feeds` on the channel: `{ name: "uptime", webhook: true, feeds: { monitoring: true } }` (the object form `{ name?, webhook?, avatar?, alerts? }` overrides the alert channel's name, default `Message to #<channel>`, the dedicated webhook's name, default the provider's, and gives that webhook a picture, a file path or `https://` URL, or `{ url, image }` (the URL is tried first, the file in the repo is the fallback), else the provider's own icon (`Monitoring.icon`, a URL and an embedded `data:` image; Checkly provides one), else the layout's `webhookAvatar`). A channel's own `webhook.avatar` and the layout's `webhookAvatar` take the same forms, a path or `https://` URL, or `{ url, image }` (the URL first, the file in the repo as the fallback); a relative path is read from the repository root. `setup` gives the channel a dedicated webhook and hands its URL straight to the `monitoring` provider through `Monitoring.ensureAlertChannel({ name, format: "discord", url? })`, which finds an alert channel of that name or creates one and subscribes every check; the URL is never stored as a secret. It needs a `monitoring` provider that implements `ensureAlertChannel` (Checkly does). `alerts: { failure?, recovery?, degraded?, sslExpiry?, sslExpiryThreshold? }` (`MonitoringAlertSettings`, passed as `ensureAlertChannel({ ..., alerts })`) sets what the alert channel alerts about: a new channel defaults to failure, recovery and degraded on and `sslExpiry` off, and on an existing channel a setting left out is left alone. A check in the `monitoring` provider's `checks` can route itself with `alertChannels: ["Message to #uptime"]` (`MonitoringCheckInput.alertChannels`, the alert channel names): it is then subscribed to those channels only, and a name no feed declares is refused by `setup`. `inspectAlertChannel` returns the channel's `alerts` and the `misrouted` checks that `doctor notifications` reports. Two feeds may not share an alert channel name, and a feed's webhook may not share the channel's own webhook name (compared without regard to case).

Channels fed by the error tracker add `feeds: { errors: true }` and a layout `relay: { host, zone?, script?, code? }`: `setup` makes a dedicated webhook, points `host` at the Comlink Worker (a proxied DNS record via `dns`), and deploys it via `workers.deployScript` with the webhook URL as `COMLINK_<SOURCE>_WEBHOOK`. The URL never leaves the Worker's secret; other secrets on the script are kept. A service other than the error tracker is declared in `relay.sources: { <id>: { capability, provider?, name?, events?, scope?, options? } }` and carried by a channel with `feeds.relay.<id>`: `capability` is `deployment`, `dns`, `vault`, `auth`, `workers` or `source` (the GitHub plugin: one repository as `scope`, or an organization as `options.org`, made with the admin or organization token); `provider` names the plugin for a capability the root config gives to another one (`vercel` for `deployment`; `setup` loads it by name with the options of the config that names it, root or a workspace package's, and refuses, before writing, one that is missing, cannot make a webhook or has no token; `doctor notifications` finds it the same way and skips the `relay-source:<id>` row, with the reason, when it cannot load or read it); `setup` asks the provider of `capability` to make the vendor's webhook (optional `ensureRelaySource`, found again by its URL, never deleted), hands the Worker `COMLINK_<ID>_SECRET` (when the provider made or chose a secret) and `COMLINK_<ID>_WEBHOOK` in the same deploy, and `doctor notifications` adds a `relay-source:<id>` row (optional `inspectRelaySource`). With `relay.errors: { projects, integration?, rule?, frequency? }` it also ensures the tracker's integration and alert rule (`errors.ensureRelay`) and deploys the Worker with the integration's signing secret. Needs `errors`, `workers` and `dns`; only one channel may be fed.

`holocron sync secrets --env <environment> --worker <script>` also sets every key of the vault environment on a deployed Worker as a secret, through the optional `Workers.setSecret(script, name, value)` (write-only; the Cloudflare plugin implements it). The Worker must already exist. Sync only adds and updates: it never removes a binding, because a Worker also holds secrets that are not in the vault (for Comlink, the `COMLINK_<SOURCE>_WEBHOOK` that `setup notifications` sets), so a key deleted from the vault must be deleted from the Worker separately. Keys are written one at a time and each is reported; if one fails, the exit code is 1 and re-running finishes the rest, since every write is idempotent.

`holocron sync secrets --env <environment>` also writes **CircleCI project environment variables** for the `keys` of a `repo.secrets.sync` entry with `scope: "circleci"` (required: only listed names are sent), through the CircleCI plugin's `secrets` capability loaded by name, so GitHub stays the `secrets` provider. `--to circleci` writes only these. Every job of the CircleCI project reads them, shadow jobs included, so list only a narrowly scoped token such as `HOLOCRON_STATUS_TOKEN` (spec `tech-circleci-ci-provider`, #3160).

`holocron sync secrets --env <environment>` also writes GitHub Actions **variables** when `repo.variables.sync` has an entry for that environment: each key goes through the `source` provider's `syncVariables` (repo scope) or `syncOrgVariables` (`org=<name>`), one call per key and never pruning, so a name the vault lacks or holds blank is skipped and GitHub keeps its value. Keep these in a vault environment of their own (a vault does not tell a visible value from a secret one, and a variable is readable afterwards). An environment declared only by variable entries pushes nothing to `secrets` or `deployment`. Values are never printed. `doctor secrets` checks that the names exist at their scope.

`holocron list secrets [--scope repo|environment|organization] [--env <name>] [--json]` prints the names (never the values; GitHub does not return them) of the secrets at each scope, sorted, under a heading per scope. With no `--scope` it lists the repository, plus the organization (`--org`, `HOLOCRON_ORG` or the config's `org`) and the `--env` environment when they are known; `--scope` lists one. A scope that cannot be listed is reported under its heading and the rest are still listed; the exit code is 1 if any fails. `--json` prints `[{ scope, names, error? }]`. It is read-only, so `--dry-run` does not apply. Comparing the names with what the config expects is `doctor secrets`, which also covers the keys of the vault environments declared in `repo.secrets.sync`.

A channel with `kind: "forum"` is a forum, with `tags` (each a `name`, an `emoji` and whether it is `moderated`; the `emoji` is a Unicode character or a server emoji written `":git_merge:"`, which needs a picture declared elsewhere in the layout, in a reaction's `image` or an `emojis` entry, or `setup` refuses the layout, and which must exist on the server before the channel is written); `setup` adds and corrects the tags but never removes one, and a text channel of the same name must be deleted first, since neither kind can become the other. A forum takes no `webhook` and none of the webhook feeds (`monitoring`, `errors`); its one feed is `feeds: { prs: true }`, the pull-request feed, where Sentinel keeps one post per pull request tagged with its state. The object form `feeds: { prs: { exclude: { repos?: ["owner/name"], authors?: ["login"] } } }` leaves some pull requests out. `feeds.prs` belongs to a forum (a text channel with it is refused) and the forum's `tags` must hold all eight states, `draft`, `conflicts`, `failing`, `changes requested`, `ready`, `in review`, `merged` and `closed`, or `setup` refuses the layout. `setup` does nothing more for it; `doctor notifications` checks that the forum exists, has those tags and that the bot can start posts and manage threads in it (`ServerInspection` `botThreads`, filled in by the Discord provider after the forum's own permission overwrites). `defaultReaction` is the emoji Discord offers on every post (its Get Started step "Set a default reaction for posts"); Discord allows only one, so `starterReactions` lists more (`["👍", "👎", "❓"]` for approve, disapprove, question) that the bot adds to the first message of each post `sync specs` makes. Existing posts are left alone, a reaction the bot cannot add is skipped, and `doctor notifications` checks `defaultReaction`. A reaction is a Unicode emoji (`"✅"`) or one of the server's own emoji written between colons (`":git_merge:"`, 2 to 32 letters, digits and underscores); the object form `{ emoji: ":git_merge:", image: ".holocron/media/emoji/git_merge.png" }` also names the file `setup` makes the emoji from when the server has none (PNG, JPEG, GIF, WebP or AVIF, at most 256 KiB, under `.holocron/media/`; checked by its bytes before anything is written; an emoji that exists is left alone unless its picture differs from the file (the Discord plugin compares it with the copy on Discord's CDN, and an emoji it cannot compare is left alone), when it is made again (new id; the old emoji and the reactions made with it are lost) after asking, or with `--yes`; `--dry-run` only previews; the bot then needs Create Guild Expressions, which the invite link asks for only when the layout gives an emoji an `image`). The layout's own `emojis: [{ emoji: ":git_commit:", image }]` declares server emoji no reaction names; `setup` makes them with the others and `doctor notifications` expects them on the server. A word without colons (`git_merge`) is refused, not sent as text. `doctor notifications` has an `emoji` row that fails by name for each server emoji the server lacks, and its `channels` row compares the default reaction in the same spelling. A forum's `autoArchiveMinutes` (`60`, `1440`, `4320` or `10080`, Discord's four values; `60` is the shortest) is its default idle time before a post is archived and leaves the list; `setup` sets it and changes nothing when it already matches, and `doctor notifications` reports a difference in the `channels` row. `feeds: { prs: { retainDays: 30 } }` names how many days after a pull request closes its post may be deleted (a positive whole number, off when absent); it is declared and checked only, and nothing deletes a post until `holocron sync prs` (#2853) is built. The pull-request tag `waiting` is now `in review`: `setup` makes the new tag and never deletes the old one, and `doctor notifications` lists a remaining `waiting` tag as information (`pr-feed-retired-tag`) so a person deletes it in Discord; an existing post is re-tagged on its next event.

`holocron sync specs [--channel <forum>] [--files <paths...>] [--pr <number>] [--refresh] [--refresh-origin] [--refresh-titles] [--withdraw] [--notify]` keeps one forum post per ADR and spec in step with the files: it makes the post (titled with the document's own title, tagged with the file's status), writes its address into the file as `discussion.url`, and turns a gatekeeper's retag into an edit of the file's `status:` line in the working tree for a pull request. `--files` syncs only those files and `--pr` names a pull request on their posts, for a pull request that is still open. `--refresh-origin` is a one-off repair: it rewrites the `PR:` line of existing posts to the one the current rule names (the optional `prLine` of `DiscussionPatch`, and of `DiscussionPost`), and nothing else in them. `--refresh-titles` is the same kind of one-off repair for the title: it renames each existing post whose title differs from the current rule's (the optional `title` of `DiscussionPatch`, and of `DiscussionPost`) and changes nothing else; a rate limit stops it cleanly, reports how many documents are left, and the next run continues. The id that opens a post is a link to the file on the default branch (`repo.defaultBranch`, else `HEAD`) once the file is there, and plain text while `--pr` names an open pull request; the normal sync rewrites a post's id line (and only that line) whenever it is not the one the rule gives and no `--pr` is given, which covers a file that moved and a post made while its pull request was open, so it needs no extra request when every post is right and `--refresh` is no longer needed for it. `--refresh` runs the `PR:`, title and id-link repairs in one pass (the id link is the optional `idLine` of `DiscussionPatch`, and of `DiscussionPost`, which changes only the message's first line); `--refresh-origin` and `--refresh-titles` still do only their own. `--withdraw` (with `--files`, on the base branch) tags the posts of a pull request closed unmerged `withdrawn` and closes them; `withdrawn` is a tag only, never a file `status:`, and the next sync puts the file's own status back. It cannot be combined with `--refresh`, `--refresh-origin` or `--refresh-titles`. `--dry-run` previews it. The posts behind it are also usable for other keys, such as a pull request (`owner/repo#123`, the state a tag name): `DiscussionPatch.body` replaces the first message's text (the provider keeps its footer), and the optional `Notifications` methods `postDiscussionMessage(channel, key, content, { quiet })` (a closed post is unarchived, written to and closed again), `readDiscussionMessages(channel, key, limit)` (text, newest first, 50 by default) and `dedupeDiscussion(channel, key)` (keeps the oldest post of the key, deletes the rest, returns how many) append to, read and repair a post, and `duplicateDiscussions(channel)` lists the keys with more than one post without deleting: `holocron cleanup posts [channel] [--provider <name>] [--yes]` uses the two to clear duplicates that are already there (the forum with `feeds.prs` by default; `--dry-run` previews it). See the [`sync specs` page](https://docs.theholocron.dev/holocron/commands/sync-specs/).

Pinned messages are declared under the provider's `layout` as `pinned: [{ channel, content }]` or `pinned: [{ channel, file }]` (`channel` is a channel in the layout, `content` up to 2000 characters, `file` a text file in the repository, such as `.holocron/pinned/rules.md`, whose contents are the message and win over a hand edit; `doctor notifications` reports the drift); the layout is the whole set of messages the bot has pinned in those channels.

Config shape added for role sync and sign-in (all under the provider's `layout`):

| Field                                | Meaning                                                                                                                                                     |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `testChannel`                        | The channel (it must declare a webhook) the doctor posts its one self-removing test message to.                                                             |
| `roles[].team`                       | A GitHub team slug. The role follows that team: given to linked members, taken from linked people who left. Never touches holders nobody has linked.        |
| `links.hostedUrl`                    | A hosted sign-in service (Sentinel). `link` asks `<hostedUrl>/api/link` and uses it when it answers `{ "service": "link" }`; otherwise it signs in locally. |
| `links.localPort`                    | The port of the local sign-in listener (default `53682`, bound to `127.0.0.1` only).                                                                        |
| `links.repo` / `links.path`          | Where the links file lives (default `<org>/.github-private` and `notifications/<provider>-links.json`).                                                     |
| `application.intents.members`        | Switches the Server Members Intent on or off (needed to list who holds a role).                                                                             |
| `application.intents.messageContent` | Switches the Message Content Intent on or off (needed to read message text and embeds).                                                                     |
| `application.redirectUris`           | Redirect URIs that must be registered. Check-only: the API cannot set them, so `setup` and the doctor say what to add in the developer portal.              |

The links file is `{ "version": 1, "links": [{ "github": "<id>", "login": "<login>", "member": "<id>" }] }`: two public ids per person.
It is read and written through the `source` capability with the `github.user-sync` token (fine-grained, **only** the
private config repo, Contents read and write), so no other token needs Contents on other repositories.

Capability surface behind it (all optional, so providers without the concept omit them):

- `Source.teamMembers(teamSlug, org?)`, `Source.readFile(path, repo?)` (returns the `version` a later write must present),
  `Source.writeFile(path, content, { message, version?, repo? })` (a changed `version` is refused: a real conflict check).
- `Notifications.createServer({ name, force? })`, `inviteLink(channel)`, `hasMember(id)`, `transferServer(id)` and `serverOwner()`: create a server, invite its owner, check they joined, hand it over, and say who owns it.
- `Notifications.roleMembers(role)`, `addRoleMember(role, memberId)`, `removeRoleMember(role, memberId)`.
- `Notifications.checkDelivery({ channel, name, category?, text })`: posts through a channel's webhook, reads the post back and removes it, and says which step fails.
- `Notifications.signIn()` returning `{ authorizeUrl, complete }`: the provider-neutral shape of "prove which account you own".
- `Notifications.sendWithId(channel, message)`, `findMessage(channel, marker)`, `startThread(message, name)`,
  `postToThread(threadId, lines)` and `readThread(threadId)`: post a message and get it back as a `NotificationsPostedMessage`
  (`id`, `channelId`, `threadId?`), find an earlier post by a marker in its text, start a thread on it, and write and read
  the thread. Looking up and then posting is not atomic; a caller serialises its own runs.
- `Notifications.ensureApplication` returns `{ updated, todo? }`; each `todo` is a step only a person can do (a portal setting
  the API ignores) and is reported as a failure until done.

Provider credentials for Discord: `discord.holonet` is the **bot token** (Bot → Reset Token), `discord.holonet.oauth` is the
**OAuth client secret** (OAuth2 → Reset Secret). They are different values; the API can create or read neither.

See the [command pages](https://theholocron.dev/holocron/commands/setup-notifications/) for each command's options.

## Ideas

- **`holocron setup council [--vault <folder>] [--dry-run] [--yes]`** — installs the Council Obsidian plugin: it copies
  the built `apps/council/dist/main.js` and `apps/council/manifest.json` into `<vault>/.obsidian/plugins/holocron-council/`
  (vault from `--vault`, else the folder of the `ideas` provider, through the optional `Ideas.notesDir()`), updates them on a
  second run, changes nothing when they match, never deletes or writes through a link, and ends by naming the step it
  cannot do, turning the plugin on in Obsidian. It does not build.
- **`holocron sync ideas [--dry-run] [--yes]`** — files the ideas that are ready: it reads them through the `ideas`
  provider (`providers.ideas: ["obsidian", { dir }]`, an Obsidian vault; `HOLOCRON_IDEAS_DIR` overrides `dir`; the older
  `ideas.dir` is deprecated and read as that entry when `providers.ideas` is absent) and, for each one whose status is
  the filing state (`ideas.states.file`, default `in-progress`) with no issue, creates an issue through the `issues`
  provider (title the first `#` heading as a Conventional Commits title, `type(scope): text`, from the note's optional `type:` and
  `scope:` properties, default `feat`; body the note plus a footer with the note's path, the date filed and `Filed from idea: <title>`) and records it with
  `Ideas.markFiled` (an `issue:` property, for Obsidian). Ideas with attachments are skipped. It never deletes, asks first
  unless `--dry-run` or `--yes`, and a second run changes nothing.
- **`holocron new spec <issue> [--name <topic>] [--dry-run] [--yes]`** — the spec-time step: reads the issue through the
  `issues` provider (`#1234`, `1234` or a Linear key) and writes `.notes/<name>.spec.md` (`tech-` and the title in
  kebab-case, or `--name` as the whole name) with `status: draft`, `issue:`, `blocked-by: []`, no `id`, and the issue's text
  under `## Problem` less the `Filed from idea:` line and the marker. It never overwrites a file, never edits the issue or
  touches the vault, and asks first unless `--dry-run` or `--yes`.
- **`holocron new issue <title> [--body <text> | --body-file <path|->] [--label <name>]... [--assignee <login>]... [--milestone <value>] [--type <kind>] [--priority <level>] [--effort <size>] [--start-date <date>] [--target-date <date>] [--parent <key>] [--blocked-by <key>]... [--project <board>] [--area <name>]... [--repo <owner/name>] [--dry-run] [--yes]`** — files an
  issue through the `issues` provider (`Issues.create`: GitHub or Linear) and prints its key; what the tracker cannot hold (a second Linear assignee, an unknown user) is listed as not carried across. It asks first unless
  `--dry-run` or `--yes` (without a terminal it refuses instead) and does not look for a duplicate. The field flags (`Issues.create`'s
  `IssueFields`: Type, Priority, Effort, the dates, parent, blockers) are checked first, a field the tracker refuses is listed and never loses the issue,
  `--project` puts the issue on a board `providers.projects.boards` declares, and `--area` adds `area:<name>` from `repo.labels.areas` (`RepoLabels`).
- **`holocron update issue <key> [--title <text>] [--body <text> | --body-file <path|->] [--state open|closed [--state-reason completed|not_planned]] [--add-label <name>]... [--remove-label <name>]... [--assignee <login>]... [--milestone <value>] [--unblock <key>]... [--clear <field>]...` plus the `new issue` field flags `[--dry-run] [--yes]`** — changes an issue through the
  optional `Issues.update(key, IssuePatch)`: only what is named is touched, nothing is cleared unless `--clear` names it, what is already as asked is not written, and what the tracker cannot hold is listed as not carried across.
  It edits the tracker's issue only (not a pull request or the board's status). `--state-reason completed|not_planned` (with `--state closed` only; a failing row otherwise) carries `IssuePatch.stateReason`: GitHub closes as completed or not planned, Linear ignores it.
- **`holocron new work <title> [--spec [name]] [--effort high|medium|low] [--assignee <login>]...` plus every `new issue` flag `[--dry-run] [--yes]`** — files the issue with all its fields (it calls `runIssueCreate()`, so the fields, `--project`, `--area`, the confirmation and `--dry-run` are `new issue`'s) and, with `--spec`, writes the draft spec stub `.notes/<name>.spec.md` from it (`runIdeasPromote()`, the `new spec` path; the name defaults to `tech-<title>`). The assignee defaults to the GitHub login in git's config (`github.user`, else a `users.noreply.github.com` email; never the token's identity), `--assignee` overrides it, and with no login the issue is filed unassigned and a row says so. Effort is asked on a terminal when `--effort` is absent (not with `--yes` or `--dry-run`); an agent passes it. It makes no branch and no commit: the last line names `holocron start work <key> --spec <path>`, which makes the spec the first commit. The spec's name and path are checked before the issue is filed.
- **`holocron start work <issue> [--name <slug>] [--title <text>] [--base <branch>] [--no-worktree] [--worktree-path <path>] [--spec <file>] [--one-pr] [--type bug|feature|task] [--effort high|medium|low] [--assignee <login>]... [--project <board>] [--no-draft] [--do-not-merge] [--no-pr] [--dry-run] [--yes]`** — starts a piece of work (spec `tool-work-commands`, #2429, part 3): reads the issue, sets its start date (and Effort), makes the branch `<type>/<issue>-<slug>` and a worktree under `.claude/worktrees/<slug>-<hash>` (a 6-character hash of the issue and title ends the folder, so two issues never share one), makes the first commit (the spec file, or an empty commit titled like the pull request), pushes, and opens a draft pull request linked to the issue (`Closes`, or `Refs` for a spec-only pull request). It asks first unless `--dry-run` or `--yes`; `--dry-run` runs only the reads and writes nothing, local version control included. Run again, it carries on from the first undone step. The board status is left to the open pull request. See `docs/src/content/docs/commands/start-work.mdx`.
- **`holocron start agent [--dry-run] -- <command> [args...]`** — starts an agent's program in the foreground with the credentials of the `agent` Environment and nothing else (spec `tech-agent-secrets`, #2711): the Service Account's token is read from an owner-only file (`~/.config/holocron/agent.token`, or `HOLOCRON_AGENT_TOKEN_FILE`), used for one in-memory read of the CLI's own `<org>/holocron - agent`, the same in every repository (#3163), and never given to the program, which gets that Environment's variables and `HOLOCRON_ENVIRONMENT=agent`. See `docs/src/content/docs/commands/start-agent.mdx`.
- **`holocron update work <issue> [--title <text>] [--issue-title <text>] [--label <name>]... [--remove-label <name>]... [--assignee <login>]... [--milestone <title>] [--unblock <key>]... [--pr <number>] [--start [--name <slug>] [--base <branch>] [--spec <file>] [--one-pr]] [--status <status> [--force] [--board <name>]]` plus the `update issue` field flags `[--dry-run] [--yes]`** — keeps the issue, its pull request and the board in step (spec `tool-work-commands`, part 5). It finds the open pull request by its `<type>/<issue>-<slug>` branch (or `--pr`), updates the issue through `Issues.update` and the pull request's title, labels, assignees, milestone and board through `Source.updatePullRequest`, and adds the `area:<name>` labels the pull request's changed folders earn (`repo.labels.areas`; `Source.listPullRequestFiles`) to both, never removing a label. `--start` runs `start work` first. `--status` is last and refuses In Review, Blocked and Done without `--force` (the board's automation owns them); any hand-set status is temporary. Asks once first unless `--dry-run` or `--yes`.
- **Protected branches** (`repo.protectedBranches`, #2894, spec `tech-protected-branches`). A list of plain branch names in `.holocron/repo.ts` (none by default; no wildcard, ref, keyword or the default branch; checked when the config loads by `validateRepoProtectedBranches()`). With a `protection` preset, `holocron setup` makes one more ruleset per branch, `holocron-branch-<name>`, from the one `buildRulesetPayload(checks, pins, branch)` (the default branch's rules, required checks and bypass, aimed at `refs/heads/<branch>`; `upsertProtectedBranches()`), never deleting one, and the classic-protection fallback protects the listed branches too. `doctor repo` has a `repo-protected-branch-<name>` row each (present, active, the right ref, the same rules, checks and pins; `SourceRulesetDetail.includes` carries the ref). This repository lists `alpha`. `repo.ruleset` (#3293: `requireExtraApprovalForUnattributedChanges`, `dismissStaleReviewsOnPush`, `strictRequiredStatusChecks`, `dismissalRestriction`, `bypassActors`, and `mergeMethods`, #3348; `validateRepoRuleset()`) sets what that payload wrote as fixed values; the defaults are those values, and `doctor repo` reports a live ruleset that differs. `mergeMethods` (default `["squash"]`; `merge`, `squash`, `rebase`) is the pull request rule's `allowed_merge_methods` and, through `repoSettingsFor()`, the repository's `allow_squash_merge`, `allow_merge_commit` and `allow_rebase_merge`; `setup` also sets the squash commit title to the pull request title and its message to the pull request body, so the subject semantic-release reads is the title. A repo that relied on merge commits or rebase merges declares them before its next `holocron setup`.
- **Area labels** (`repo.labels`, spec `tech-github-area-labels`, #2430 part 2). `repo.labels.areas` (name to folder patterns, `!` excludes) and `repo.labels.scopes` (title scope to area), `kinds` and `fallbackKinds` (kind label to issue Type, for the `issue-types` backfill, #2495) and `repos` (`owner/name` list) are checked when the config loads (`validateRepoLabels()`, a `ConfigError` naming `repo.labels.areas.<name>`). `holocron setup` makes the declared `area:<name>` labels through the optional `Source.ensureLabels()` (create only, `--dry-run` writes nothing; they are never in `CANONICAL_LABELS` or `STALE_LABELS`), and `doctor repo` has a `repo-area-labels` row. The one mapping is exported from `@theholocron/cli` for Sentinel and the backfill probe: `areaLabelsForFiles(files, areas)`, `areaLabelsForTitle(title, scopes)`, `areaForScope(scope, scopes)`, `titleScopes(title)`, `pathMatches(path, pattern)`, `areaLabelDefs(areas)` and `AREA_PREFIX`.
- **`holocron close work <issue> [--wait [--timeout <minutes>]] [--abandon] [--keep-worktree] [--pr <number>] [--dry-run] [--yes]`** — the end of a piece of work (spec `tool-work-commands`, part 6). It never merges. For an open pull request it asks whether the required checks are green through the optional `Source.getPullRequestChecks` (with `--wait`, polling until green or red or `--timeout` minutes, default 30): the `ci / Required checks` aggregate where the repo posts one, and where `ci.aggregate` is `none` each required check itself (the list is the live ruleset's required contexts, else the config's; an optional check never blocks and a failure of one is listed; a required check that has not posted keeps the wait going until the timeout), stops on anything but green naming the failing checks, and on green asks, marks the pull request ready (`Source.markReady`), adds the area labels through `update work` and takes closed blockers off the issue. Run again after the merge it removes the worktree and the local branch (never forced; `--keep-worktree` leaves them) and checks the remote branch is gone. `--abandon` always asks, stops when the branch holds unpushed commits, closes the pull request, withdraws the spec's post (`sync specs --withdraw`), removes the worktree and branch and asks whether to close the issue as not planned. `--dry-run` writes nothing, local git included.

## Screenshots

- **`holocron screenshot [--app <name>] [--base-url <url>] [--check | --body [--show-before]] [--dry-run]`** — before and
  after UI screenshots in the pull request (spec `tool-screenshot-command`, #3401). The config's top-level `screenshots`
  block lists, by app (only a web app is built), each page's `file` (a committed `<name>.screenshot.png` beside the source it
  shows), `path`, `auth` and `redacts`, and each app's optional `baseUrl` (default `http://localhost:3000`), `viewport`
  (1280 by 800), `signInPath` (`/login`) and `user` (the auth provider's id for the test user). With no flag it opens each
  page in Playwright (loaded from the repository, never a dependency of the CLI) and writes the picture only when its bytes
  changed; `--check` writes nothing and fails on a stale file. After the author commits and pushes, `--body` puts the new and
  changed pictures into the open pull request's body between `<!-- holocron:screenshots -->` markers, leaving the rest of
  the text alone (`--show-before` adds the file at the merge base). A page with `auth: true` signs in through the `auth`
  provider's optional `createSignInToken()`; an element marked `data-redacted="true"` is covered in the picture, and a page
  with `redacts: true` fails when it has none. Not verified against a real browser, Clerk instance or pull request.

## Syncing tooling

<!--alex ignore postman-postwoman-->

- **`holocron sync tooling [--dry-run]`** — runs each `tooling` provider's `sync()` (the Postman plugin pushing a
  workspace, its collections and environments) without `setup`'s other steps. It loads only the `tooling` providers and the
  `credentials` provider their tokens may come from, so an unreachable vault or DNS provider cannot fail it. One row per
  provider, a throwing provider is a failing row and the others still run, `--dry-run` calls none, and there is no
  confirmation (like `setup`). Run it with `--cwd <app>` for an app's own config.

## Keeping pull request posts in step

- **`holocron sync prs [--repo <owner/name>]... [--provider <name>] [--yes]`** — reads the open pull requests of every repository that has posts in the forum (`--repo` restricts it; the token must read them all, and a repository it cannot read is one skipped row) (`source`
  `readPullRequestState`) and the forum with `feeds.prs`, and puts each post's tag, title and first message right with the
  same `renderPullRequest()` Sentinel's feed uses, archiving the posts of closed or merged pull requests. A tag changed by
  hand is set back (Discord does not set a pull request's state). Reports a post whose pull request is gone and a key with
  several posts; deletes a closed pull request's post only past `feeds.prs.retainDays` and never one a person wrote in.
  Idempotent; `--dry-run` prints the changes; a rate limit stops it with a `left` count. See the
  [command page](../../docs/src/content/docs/commands/sync-prs.mdx).

## Announcing releases

- **`holocron sync releases --from <sha> --to <sha> [--tag <tag>] [--channel releases] [--yes]`** — posts one message
  in `#releases` for the public packages whose `version` differs between the two commits (private packages and apps left
  out), listing up to eight of the release's changes with their ticket links (read from `git log`), ending with a `-# release [<id>]` marker, and a thread on it with a list item per package, each linking to its version on npm. Idempotent: a rerun finds
  the message by its marker, starts a thread only if it has none and posts only the missing lines. `--dry-run` prints
  the post. Needs a `notifications` provider with `sendWithId`, `findMessage`, `startThread`, `postToThread` and
  `readThread` (Discord); the release workflow's `announce` job runs it. See the
  [command page](../../docs/src/content/docs/commands/sync-releases.mdx).

## Publishing templates

- **`holocron sync templates [--dry-run] [--yes]`** — publishes each `templates/<type>/` folder to
  `<org>/<type>-template` (spec `tech-template-repos`, #2926): compares the folder with the repo's default branch,
  writes only the difference through the `source` provider (files made, replaced, and removed when the folder no longer
  has them), then tags the repo `templates-v<version>` with the version in `templates/package.json` and moves its major tag
  (`templates-v1`) to the same commit. The `templates` release runs it after tagging (#2934). A rerun writes
  nothing; a tag already at the same content is a success and one at other content is a failing row. It never creates
  or deletes a repository (a missing one fails its row), and one failing template does not stop the others. Needs a
  `source` provider with the optional `listFiles`, `deleteFile`, `ensureTag` and `moveTag` beside `readFile` and `writeFile`
  (GitHub). See the [command page](../../docs/src/content/docs/commands/sync-templates.mdx).

## Syncing issues

- **`holocron sync issues --from <a> --to <b> [--since <time>] [--yes]`** — one direction of an issue sync between two
  trackers (`github`, `linear:team=ENG`); swap the ends for the other direction. Unlike `holocron migrate` it updates what
  it made: it creates a missing issue, sets title, description, state, priority, labels, kind (the GitHub Type, the kind
  label on Linear; `IssueRecord.kind`) and assignee when they differ, and
  adds the comments the target lacks (oldest first, never edited or deleted). It writes nothing to the source, and changes
  a target issue only when a migrate or sync made it (the recorded `holocron:migrated-from` marker or attachment). A source
  issue that itself carries such an address is skipped, which stops the two directions echoing each other. The report
  counts created, updated, unchanged, skipped (guard) and left, and ends with the `not carried across` list. A rate limit
  stops the run with a `left` count. A target needs the optional `Issues.sync`; GitHub and Linear have it. `--limit <n>` and
  `--order <oldest|newest>` (also on `migrate issues` and `migrate project`) read only that many issues from the source,
  from the first-created or the last-created end, for a trial run; the source's `Issues.export` honours
  `IssueSelector.limit` and `order`, and the run prints `limited to N of M`. On a terminal, `migrate` and `sync issues` show a spinner with a counter for the read and the write (`Reading issues from github… 12 of 40`, `Writing to linear… 3 of 20`); piped, in CI or with `--quiet` they print nothing extra. A provider feeds it through the optional `onProgress(done, total)` of `ExportInfo` and `ImportOptions`.

## Cleaning up

- **`holocron apply properties [--yes]`** — adds the capabilities the organization's `holocron_capabilities`
  custom property does not allow yet (`holocron doctor repo` names them). The allowed values are organization-wide, so it
  asks first (`--yes` skips the question; `--dry-run` only reads). It only adds values: nothing is removed or reordered
  and the rest of the definition is kept. It needs a token with the organization's Custom properties: admin.
- **`holocron apply issue-types [--update] [--yes]`** — makes the organization's issue Types match the `issueTypes` the
  org area declares: creates the missing ones in declaration order and, with `--update`, sets a differing description or
  colour. It never deletes, renames or turns a Type on or off, asks first (`--yes` skips the question; `--dry-run` only
  reads), refuses to write when existing plus new Types would pass GitHub's 25, and needs the organization permission
  Issue types: write (`HOLOCRON_ORG_TOKEN`) and an organization admin.
- **`holocron cleanup branches [--local | --remote]`** — lists the branches whose pull request is merged,
  grouped, each saying whether it lives locally, on the remote or both; then asks, and offers a checklist with the
  proven-merged ones ticked. Proven merged means an ancestor of `origin/alpha` or `origin/main`, or the head (or an
  ancestor, or one of the commits) of a merged pull request. Branches with more commits than their merged PR, with
  an open PR, checked out (here or in a worktree), or never merged are listed unticked. `--dry-run` only lists;
  `--yes` deletes every proven-merged branch without asking. Pull requests and remote branches come from the
  `source` provider (`Source.listPullRequests`, `listPullRequestCommits`, `listBranches`, `deleteBranch`).

## Upgrading

- **`holocron upgrade node <to>`** — patches every Node.js version pin
  (`engines.node`, `.nvmrc`, `.node-version`, `.github/workflows/*`,
  `Dockerfile`, `.tool-versions`) to a new major. The rewrite is
  `runUpgradeNode()` in `@theholocron/astromech/upgrade`; the command only
  binds the logger and reads `upgrade.node.extra`.
- **`holocron upgrade deps`** — bumps every `@theholocron/*` pin in
  `pnpm-workspace.yaml` (`catalog:` and every named `catalogs.*`) to its latest
  published version, then migrates `holocron.config.ts` from the 7.x preset
  shape (`const { repo, workflows } = node()` + `repo.requiredChecks` +
  `workflows:`) to the current composed-preset API (`const preset = node()` +
  `...preset` + `tasks:` + `extraRequiredChecks:`). Mechanical transforms only —
  review the result, then `pnpm install && holocron run ci`. `--pins-only` skips
  the config migration; `--dry-run` prints without writing.

## Auth — fine-grained tokens

Each GitHub capability resolves its own fine-grained PAT so a compromised
credential only affects that feature. Store them once in the OS keyring
(macOS Keychain, Windows Credential Manager, libsecret on Linux):

```sh
holocron new token github.read     ghp_xxx  # clone + CI run listing
holocron new token github.issues   ghp_xxx  # issue management
holocron new token github.pulls    ghp_xxx  # open and change pull requests (an agent's; the admin token is the fallback)
holocron new token github.sync     ghp_xxx  # sync-github workflow templates
holocron new token github.release  ghp_xxx  # semantic-release
holocron new token github.admin    ghp_xxx  # setup, secrets, environments
holocron new token github.user-sync ghp_xxx # the files that link GitHub accounts to other services' members
```

The resolution chain per capability is:

```text
--token flag → HOLOCRON_<FEATURE>_TOKEN env var → keyring("github.<feature>")
```

See [`docs/tokens.md`](../../docs/tokens.md) for required PAT scopes per feature.

A plugin lists the tokens it takes in a `tokens: PluginToken[]` export (each resolver exposes its own as `.token`), as
`{ envName, vendorEnvName?, keyringKey, verifiable?, optional? }`, so `holocron doctor secrets` (the `local` and `dev` columns, and `--verify`) and
`export tokens` can find them. Set `optional: true` on a token the plugin only falls back to, such as the Discord
webhook a post uses when it names no channel: the checks that expect every listed token do not expect it, and
`export tokens` marks it `(optional)` when it has no value. `verifiable: false` marks a token `verifyToken` does not
apply to.

The token commands:

```sh
holocron check token github.read   # re-verify a stored token
holocron remove token github.read   # remove a stored token
holocron list tokens                # show all stored providers
holocron list skills                # the skills installed in .agents/skills/
holocron remove skill --all         # remove every installed skill (or name some; a bare call asks on a terminal)
holocron export tokens             # tokens as NAME=value lines in a private .credentials, to import into a credentials environment
holocron export tokens --only HOLOCRON_SENTRY_TOKEN  # one token, to the clipboard
holocron export requests --dry-run   # convert the repo's request collections for each tooling provider that can export, writing nothing
holocron export requests --to bruno --yes  # write api/.export/bruno/ (ignored by version control; never inside the source folder)
holocron open requests --dry-run   # which secrets the request workspace reads, from which vault entries; reads and starts nothing
holocron open requests --environment preview --url https://<branch>-api.example.dev   # a pull request's API preview: the preview layer's secrets, a command's output for a short-lived token, a checked base URL
holocron open requests --environment dev,local   # start Bruno with each named layer's signing secrets (default: dev only; prod only when named), a private file until Bruno quits
holocron upload coverage --uploads '[{"flag":"utils","files":"utils/*/coverage/lcov.info"}]' --allow-empty  # upload the coverage reports, one flag per group, through the coverage provider (Codecov: the job's OIDC token, no stored token)
holocron export tokens --blank --vendor-names --file --only VERCEL_TOKEN --only HOLOCRON_RELEASE_TOKEN  # the stored ones filled, the rest empty
holocron new github-app --name "My App - dev" --webhook-url https://<tunnel>/api/webhook --manifest apps/sentinel/github-app.manifest.json  # a GitHub App from a manifest (the flow is in @theholocron/dagobah); its id, key and webhook secret to a private .credentials
holocron new instance sentinel --env preview  # a whole app instance: project, domain, secrets, the GitHub App, deploy; names only the tokens a person creates
holocron new tunnel --name sentinel-dev --hostname sentinel-dev.example.dev --port 3000 --run  # a named tunnel with a stable hostname to a local port
holocron list projects           # the org's project boards (also: create [template], close <number-or-name>, setup)
holocron migrate project v5 --from github --to github:repo=acme/new --dry-run  # preview putting a board's issues on a board of the same name in the target (GitHub; --template picks the template a missing board is made from, default roadmap); a target without boards (Linear) gets a project of that name instead
holocron migrate issues --all --from github --to linear:team=ENG --limit 20 --order newest --dry-run  # a trial run: read only the 20 last-created issues (--order oldest, the default, reads the first created); prints `limited to 20 of M`, and a second run with the same limit selects the same issues (`migrate issues` and `migrate project`, and `sync issues`; not `migrate issue`)
holocron project status 1234 "In Progress"  # set an issue's status on the board by its key (a status of the board's template; --board picks one of several; --dry-run prints the change; asks nothing; the issue must already be on the board)
holocron move issues v4 v5 --dry-run  # preview carrying the open items of one project board to another; without --dry-run it asks first (--yes skips)
holocron doctor project         # does each declared board match its template? (read-only; --post shares the failures)
holocron dev                    # the app, its vault variables and the tunnel, in one command (settings: `dev` in holocron.config)
```

## Logging

Operational output goes through `@theholocron/observability/logger` — separate
from the user-facing `print` surface. Local/interactive runs are quiet by
default: no colorized or raw structured console output, regardless of the
resolved level (Axiom shipping, when configured, is unaffected). CI is
untouched — its existing stdout output still appears. Global flags:

```sh
holocron doctor --log debug # show console output at this level (opt back in)
holocron doctor --verbose   # log level → debug, and shows console output
holocron doctor --quiet     # log level → error, and shows console output
holocron doctor --debug     # print "Run ID: <uuid>" at command end for Axiom lookup
```

Level resolution (highest priority first): `--log <level>` → `--verbose` /
`--quiet` → `HOLOCRON_LOG_LEVEL` → `log.level` in `holocron.config` →
`"info"`.

```ts
export default defineConfig({
  log: { level: "warn" },
});
```

Axiom shipping activates when a token (`HOLOCRON_AXIOM_TOKEN` / `AXIOM_TOKEN`
→ OS keyring `axiom.<org>` → `axiom`) **and** a dataset
(`HOLOCRON_AXIOM_DATASET` / `AXIOM_DATASET` → `log.axiom.dataset` in
`holocron.config` → the credential chain, where the 1Password-synced
`AXIOM_DATASET` lives) both resolve; env vars win. The token is never read from a
config file.

Each service has one dataset for all its environments (ADR-0019; the CLI's is `holocron`); each line carries `env`
(`local`, `development`, `ci`, `test`, `production`), so a query filters by it.
`log.axiom.dataset` is only a per-repo override. The dataset side of the
resolution is **execution-context-aware** (ADR-0012): a `global`-context command
(`clone`, `new`, `new token`, `upgrade node`, `plugin create`, …) is not "about"
any repo, so it skips the repo's `log.axiom.dataset` and uses the CLI's dataset
from the environment or credential chain. `repo-aware` / `workspace` commands
(`doctor`, `deploy`, `sync`, …) keep the full chain above. See the [logging guide](https://docs.theholocron.dev/holocron/logging/).

### Telemetry

The CLI reports on itself through three sinks: **Sentry** (errors), **Axiom**
(logs), and **PostHog** (anonymous usage analytics — command frequency,
duration, failure rates, keyed to a one-way `sha256(hostname + username)`
fingerprint). PostHog activates from `HOLOCRON_POSTHOG_PROJECT_TOKEN` → `POSTHOG_PROJECT_TOKEN`
→ a shipped ingest-only key (on by default). `HOLOCRON_TELEMETRY=false` disables
all three.

For a committed, repo-wide opt-out, add a `telemetry` block to `holocron.config`
— the version-controlled peer of `HOLOCRON_TELEMETRY=false` (the env var still
wins; this is an override layer applied after config loads):

```ts
import { defineConfig } from "@theholocron/cli";

export default defineConfig({
  // …
  telemetry: {
    enabled: false, // no-ops Sentry + PostHog for every command
    // analytics: "none",  // alternative: PostHog off, Sentry error reporting kept
  },
});
```

Each SDK sits behind an interface from `@theholocron/observability` —
`ErrorSink` (Sentry) / `AnalyticsSink` (PostHog); the adapters, and the only
`@sentry/node` / `posthog-node` imports, live in that package. the orchestration is `createCliTelemetry` in `@theholocron/kyber/observability`;
`observability/telemetry.ts` binds it to the Holocron-specific credential resolution
(`observability/resolve-telemetry.ts`). See the
[telemetry guide](https://docs.theholocron.dev/holocron/telemetry/).

### Command log

Every command run is recorded: the command, the flag **names** (never values or positionals), the repository, the exit code,
the duration and who ran it (`agent` or `human`). It is one `command_run` event through the logger (Axiom), and an agent's
run is also one line in the `#agent-log` Discord channel. `notifications.commandLog` in `holocron.config` picks whose runs are
posted: `"agents"` (default), `"all"` or `"off"`. Nothing is recorded in CI or under test. See the
[command log guide](https://docs.theholocron.dev/holocron/command-log/).

With `notifications.commandThreads` (`"off"` by default, `"agents"` or `"all"`) a run also opens a thread in `#agent-log`,
named `holocron <command> — <timestamp>`, and streams the CLI logger's lines (`info` and above, the message and the numeric
fields only) into it in batches while it runs. The run's `commandLog` line is the thread's last post. It is best effort,
bounded by the same two second deadline at the end, and never changes the exit code or the output.

`holocron setup` and `holocron sync` also write `.github/workflows/platform.notifications.yml` (#1579), the workflow that
tells Discord about a failed run on the default branch and about a deploy through the org's `HOLOCRON_NOTIFY_WEBHOOK_*`
secrets (a missing secret skips the post). It watches the workflow of every task in `tasks`; `notifications.workflows`
lists the names to watch instead, and `notifications.workflow: false` writes none (a copy written earlier is removed on
the next `sync`). Only the repository root's config writes it.

### ESLint bundle options

Most repos need nothing here — `@theholocron/eslint-config`'s `library()`
bundle resolves with zero committed file (Bucket A: `eslint --config
<shared path>`, no per-repo `eslint.config.ts` needed). A package with a
genuine, deliberate exception — e.g. Web Crypto globals a Node-targeted
package still needs, exempted via `library()`'s own `browserPackages`
option in that package's own `eslint.config.ts` — should also declare the
same paths in `holocron.config`'s `eslint.browserPackages`:

```ts
export default defineConfig({
  eslint: {
    browserPackages: ["clients/github-client/src/app-auth"],
  },
});
```

This doesn't replace the package's own `eslint.config.ts` (local/CI linting
still resolves that file directly) — it's the signal Sentinel's centralized
static-analysis check (holocron#849/#858) reads instead, since that check
never reads a PR's own committed config files. Without it, Sentinel flags a
false-positive `eslint-plugin-n` node-builtins finding on exactly the files
the local override exists to exempt.

## What's in here

- `src/plugin/capabilities.ts` — the 27 capability interfaces that
  providers implement
- `src/config.ts` — config schema, `defineConfig`, `resolveConfig`,
  `CapabilityConfigPackage`
- `src/config/config-system.ts` — `defineConfig`, `loadConfig` (reads `holocron.config.*`;
  file discovery via [`@theholocron/datapad`](../datapad)) and `compose`, all built from
  kyber's `createConfigSystem`; Holocron's own rules sit beside it in `config/config`,
  `compose/{merge-*,task-name}` and `load-config/{derive-defaults,read-package-json-name}`
- `src/observability/logger.ts` — CLI-side `@theholocron/observability/logger` wiring
  (`buildCliLogger`, `resolveLogLevel`)
- `src/plugin/loader/loader.ts` — `PluginLoader`, a binding of kyber's `createPluginSystem`
  (`@theholocron/kyber/plugins`: dynamic-imports plugins, resolves capability config packages,
  builds the capability registry); Holocron's prefix, plugin options and the credentials / `.env`
  step are passed in
- `src/cli/cli.ts` — yargs entry, dispatches subcommands. `holocron run` / `ci` are
  delegated to [`@theholocron/astromech`](../astromech) (`createAstromech`).
  `holocron sync` / `holocron setup` write each repo's `.github/workflows/*.yml`
  thin callers from `astromech.thinCallers()`; `holocron sync github` pushes the
  reusable `workflow_call` implementations + composite actions from
  `astromech.reusableTemplates()` (written in `ci/`) to `theholocron/.github` (a pure sync target —
  never hand-edit its `.github/workflows/*`).
- `src/commands/` — `setup`, `sync`, `doctor`, `deploy`,
  `check monitor`, `list secrets`, `new secret`, `sync secrets`, `publish package`,
  `publish bump-versions`, `publish tag`, `sync github`, `upgrade node`,
  `upgrade deps`, `new plugin`, `check token`, `check release`, `export tokens`, `export requests`, `open requests`, `upload coverage`, `setup notifications`,
  `new channel`, `link account`,
  `sync roles`, `doctor agent`, `doctor ci`, `doctor dns`, `doctor environments`, `doctor monitoring`, `doctor notifications`, `doctor project`, `doctor repo`, `doctor secrets`
  `sync roles`, `reconcile project`, `doctor ci`, `doctor dns`, `doctor environments`, `doctor monitoring`, `doctor notifications`, `doctor repo`, `doctor secrets`
- `src/commands/deep-checks/` — `DEEP_CHECKS`, the registry every `doctor <capability>` is
  listed in; the shared row renderer and `declaredVsActual` helper are in `@theholocron/kyber/ui`
- `src/interactive-menu/` — the interactive fallback's Holocron data: `command-catalog`
  (`COMMAND_REGISTRY`, built with kyber's `createCommandRegistry`; each entry's `positionals`/`options`), `run-menu-entries`
  and `probe-menu-entries` (menu entries built at run time), and `menu.ts`,
  kyber's `createMenu` bound to the `holocron` bin and `HOLOCRON_` env prefix.
  The engine itself (the picker, argv and secret env, the dry-run preview, the spawn)
  and the prompting pieces — `promptForPositionals`, `promptForOptions` — live in
  `@theholocron/kyber` (`/menu`, `/prompts`), which has no knowledge of commands.
- `src/plugin/probes/connection-probe/` — the `connectionProbe` a plugin offers, kyber's `connectionProbe` (`@theholocron/kyber/checks`)
  typed as the plugin system's `Probe` with `verify` returning `VerifyTokenResult`; `check monitor` runs its checks
  with kyber's `runCheckAgainstUrl`.
- `src/commands/move-tag/` — the `publish tag` yargs command, the registry entry and `runMoveTag`, which adds the
  command-bound logger to kyber's `moveMajorTag` (`@theholocron/kyber/git`).

## Status

Published on npm under the `alpha` dist-tag. APIs may still shift before
stable v2.0.0. Design in
[`docs/wiki/specifications/tech-architecture.spec.md`](../../docs/wiki/specifications/tech-architecture.spec.md).
