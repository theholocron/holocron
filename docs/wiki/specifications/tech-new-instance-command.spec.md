---
id: SPEC-0114
status: accepted
issue: theholocron/holocron#2679
blocked-by: []
related:
  - theholocron/holocron#2203
  - theholocron/holocron#2659
  - theholocron/holocron#2608
discussion:
  url: https://discord.com/channels/1303969001822486568/1576634113635520562
---

# `holocron new instance`: one command makes a whole instance

## Problem

Making the preview Sentinel (epic #2203) took about ten hand steps, in an order only the spec held: the vault
Environment, `setup` for the project and domain, `new github-app`, a 1Password import, `sync`, a first deploy, a check
and the App's installation. Several steps went wrong in ways the command could have prevented: a Vercel project made with
the Next.js preset (a bare function then does not build), a deploy token that was not the one the project needed, a
secret read from the wrong layer, an Environment named in a workflow before it existed. The maintainer's rule is that the
only manual work should be creating tokens, because those have to be made by hand.

## Decision

### The command

`holocron new instance <app> --env <target> [--dry-run] [--yes]` (`commands/new-instance/`, a `workspace` command; the
`new` verb group). `<app>` is a folder under `apps/` and `<target>` the instance its `deployment` options declare
(`instances.preview`, today the only one). It runs the whole chain, in order, **stops at the first step that does not
work and says what is left**, and can be run again: every step looks at what already exists and skips what is done. It
asks once before the first write (`--yes` skips the question; without a terminal and without `--yes` it is a
`NonInteractiveError`), `--dry-run` runs the reads and writes nothing, and no value is ever printed, logged or returned
to a row.

### What a person still does

Only what no API can do, and each of them is **named**, with where and how:

1. **Create the tokens** the instance needs that only a person can make. The command prints, for each: the variable, the
   plugin that uses it, the vendor page that makes it and the permissions it needs, read from the declarations the
   plugins already carry (`PluginToken.expect`, `tokenExpectations()`, and a new optional `PluginToken.page`, the vendor's
   page). A token a vendor can scope to a project is called out as such.
2. **Import one file** into the layer's 1Password Environment (the CLI cannot write one).
3. **Press "Create GitHub App"** on GitHub once, and **install the App** (GitHub has no API for an installation, so the
   command prints the link and the repositories it will see).

### The declaration

An instance already names its `project` and `domain`. Three optional lists say where each secret of the instance comes
from, so the command knows nothing about Sentinel:

```ts
instances: {
  preview: {
    project: "sentinel-preview",
    domain: "sentinel-preview.theholocron.dev",
    generate: ["CRON_SECRET"],                          // made up (GENERATED_SECRETS)
    values: { HOLOCRON_ENVIRONMENT: "preview", SENTINEL_DEFAULT_BRANCH: "alpha" }, // constants, not secrets
    copy: ["HOLOCRON_AXIOM_ORG", "SENTINEL_REPO"],       // read from the `prod` layer, only if not concealed
  },
}
```

`instanceInputs()` (pure) takes the declaration, the layer's `repo.secrets.deploy` filter (the one list of names the
instance may hold) and the `githubApps` entry for the layer, and gives every name one **source**: `generate`, `value`,
`copy`, `app` (the GitHub App's id, key and webhook secret), or `person` for anything else the filter lists. A name in two
lists, or a `generate` name the CLI does not make, or a `copy`/`values` name the filter does not allow, is a
`ConfigError` naming it, so the declaration cannot drift from what is deployed. Only `person` names are reported as work
for the maintainer.

### The steps

1. **Plan** (read only): load the config, resolve the app and its instance, read the layer's Environment names (never
   values; `readEnvironmentEntries` for `copy`, only the entries it says are not concealed), classify every name.
2. **Project, domain, DNS**: `ensureInstanceProject()`, the function `setup` already uses for the instance, now exported
   so the command does not run the whole of `setup` (which writes about a hundred files and settings). No preset
   (`framework: null`), the domain and its record, idempotent.
3. **The values**: made up (`generateSecretValue()`), constants, copied; collected in memory.
4. **The App**: `runGithubAppCreate()` with its new `collect` option, so the App's credentials join the same collection
   instead of a file of their own. Skipped when the Environment already holds `SENTINEL_GITHUB_APP_ID`.
5. **One import file**: `handOffSecrets()` (the multi-line sibling of `handOffSecret()`, same protections: mode 0600,
   never overwritten, refused unless git ignores it, deleted after the import) writes the collected lines and, for each
   `person` name the Environment lacks, an empty `NAME=` line, so the import creates the slot and the person fills it. The
   command then waits, reads the Environment back with `judgeImport()` and says which names are still blank. Blank names
   stop the run here with the token list from "What a person still does".
6. **Sync, deploy, check**: `runAppSync()` for the target, `runAppDeploy()`, then three read-backs: the webhook answers
   `405` to a GET, `doctor github-app` for the instance's App, `doctor secrets --env <layer>`. Each is a row.
7. **The installation**: prints the App's install link and the repositories its default branches will see
   (`SENTINEL_DEFAULT_BRANCH`), and ends.

A re-run after the person has done their part resumes at the first step that is not done. The order is the one that
worked for the preview instance, and the reasons are kept in the rows, not only in this spec.

### What is reused, and what is new

Reused as they are: `previewInstance()`, `appInstance()`, `appLayer()`, `generateSecretValue()`, `runAppSync()`,
`runAppDeploy()`, `readEnvironmentEntries`, `judgeImport()`, `finishCredentialsFile()`, `tokenExpectations()`.
New: `instanceInputs()`, the `generate` / `values` / `copy` options and their validation, `PluginToken.page`,
`handOffSecrets()`, the `collect` option of `runGithubAppCreate()`, `ensureInstanceProject()` (an extraction), the
read-back rows and `runNewInstance()` with its menu and registry entries.

## Not in scope

Writing a 1Password Environment (`op` cannot). Making a vendor token through an API (`tech-token-minting` is the separate
spec for that, and its commands can fill the `person` list later). Installing the App. A `production` instance: the
production Sentinel is the app itself, made by `setup`, and its deploy has the approval gate.

## Rollout

Each part is its own pull request, with its tests and docs. All are merged.

1. This spec (#2692).
2. The declaration: `generate`, `values` and `copy`, their validation, `instanceInputs()`, `instanceTokenGuide()` and
   `PluginToken.page` (#2693).
3. The hand-off: `handOffSecrets()` and the `collect` option of `runGithubAppCreate()` (#2702).
4. The steps: `ensureInstanceProject()`, the read-back rows and `runNewInstance()` over injected seams (#2699).
5. The command, in three pull requests: the read seams (#2703), the write seams (#2704) and the command itself with its
   registration, docs and `createNewInstanceDeps()` (#2705).

## As built

- **One context.** Both sets of seams take one `InstanceSeamContext` (`cwd`, `dryRun`, `tokens`, `org`, `print`).
- **No rotation.** A name the Environment already holds is never written again, so a rerun does not make a new
  `CRON_SECRET`.
- **A copy that cannot be read.** A `copy` name that `prod` conceals, lacks or holds blank becomes a person's slot, and its
  row says why.
- **`doctor secrets` for the instance.** It has no `preview` environment of its own, so the instance's row is the
  `deploy-<environment>` row of the `prod` run.
- **The App's name** is derived by `githubAppName()` from the organization and the `githubApps` entry's name
  (`theholocron-sentinel-preview`), because no field of the entry holds it. It only matters on the first creation, since
  a run that finds the App's id in the Environment skips the step. The three Apps were renamed to match, and Sentinel
  recognizes both the old and the new logins (#2706).
- **Exit codes.** `fail` and `waiting` are exit code 1; `cancelled` is not.
- **No throwing across a seam.** A write seam returns a `fail` outcome naming no value. The one throw is the question
  without a terminal (`NonInteractiveError`), and `@inquirer/prompts` is loaded only when it is asked, so Sentinel's
  bundle is unchanged.

## Not verified

Against the real services: the whole chain on a fresh app (the preview Sentinel was made by hand, in this order), that a
1Password import with an empty `NAME=` line creates a blank variable, and how 1Password reports an Environment that does
not exist (the seam treats "could not be found" as missing and any other wording as unreadable). Checked live since the
spec was written: that a project-scoped Vercel token can run the domain check and the deploy for a project of its own
(the preview instance's did, 2026-11-29).
