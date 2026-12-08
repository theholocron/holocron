# `new repo` and the sync after the rename

`holocron new repo` (`cli/cli/src/commands/new/new.ts`, #2924, rollout step 2 of `tech-template-repos`, epic #2906)
creates the repo from `<org>/<type>-template`, renames the template's slug, writes `holocron.config.ts`, commits the
bootstrap, and unless `--no-verify` then runs `pnpm install`, `holocron sync`, `holocron setup` and `pnpm install` again,
in that order.

- **The lockfile is refreshed last** (#3008). `sync` needs the first install (the config it loads imports the CLI from
  `node_modules`) and then adds the `turbo` devDependency and fixes `pnpm-workspace.yaml`, so the lockfile of the first
  install no longer matches `package.json` and every Actions job fails at Setup with `ERR_PNPM_OUTDATED_LOCKFILE`.
  `refreshLockfile()` (`new.ts`) runs `pnpm install` once more, with `cleanEnv`, after sync and setup, only when the
  template has a `package.json`; a failure prints `cd <repoDir> && pnpm install` and stays `ok`. The `--no-verify` next
  steps list the second install after setup.

- **The sync runs the CLI that was started**, not a PATH lookup: `RunNewInput.selfCommand` defaults to
  `[process.execPath, process.argv[1]]`, so the new repo's thin callers (`holocron@ci-v1`), the org `AGENTS.md` block and
  the `generateRepoFiles()` files come from the version that scaffolded it, not a second one. `holocron setup` runs through
  the same `selfCommand` (#2941 gap 8); `--no-verify` skips install, sync and setup, and its help says so.
- **The admin token comes first** (#3052, part of #3051). `runNew()` looks it up before `gh`, the template check, a dry run's
  output or any creation step: `input.token`, then `resolveValue(["ADMIN_TOKEN"], …, { prefix })` (the environment,
  `.env`, a credentials provider; #2941 gap 13), then the `github.admin` keyring entry. The command runs in no repository
  of its own, so nothing else loads the `credentials` providers: `loadCredentials()` (`load-credentials/`, #3061) reads
  the config of `configDir` (`--cwd`, default the working folder; `--dir` only says where to clone) and loads those
  providers alone (`credentialsOnlyConfig()`), which fills the credential store from `<org/repo> - local` then `- dev` that
  `resolveValue()` reads. A folder with no config is not an error; it is skipped when a token is passed. With none it throws a `NewError`
  (`missingAdminToken()`, `missing-admin-token/`; the command prints it and exits 1) that names `HOLOCRON_ADMIN_TOKEN`,
  the 1Password Environments `<org/repo> - dev` and `- local` (a person's override) of the repository the command is run
  from, not of the one being made, `holocron new token github.admin <token>` and `--token`; nothing is created, on a dry run and with `--no-verify` too. This replaces the old behaviour, where a missing
  token skipped `sync` and the run still reported `ok`, which left a repo with no workflows. A `sync` that exits non-zero
  is still caught and prints `cd <repoDir> && holocron sync`; the report stays `ok`.
- **The children read the parent's Environments** (#3071). The new repository has none yet, so `sync` and `setup` would
  find no token in 1Password and fall to the keyring. `runNew()` therefore gives them `HOLOCRON_CREDENTIALS_REPO=<org/repo>`
  of the repository it ran in (`slug`, from `loadCredentials()`, which runs with `--token` too so the org and deploy tokens of the chain reach the children), which
  `resolveEnvironments()` reads in place of the child's own remote: the child's `credentials` providers then read
  `<org/repo> - local` and `- dev` of the parent, with the same lazy read, so every token (Cloudflare, read, org, deploy)
  reaches the plugins that ask for it and none is copied into the child's environment. The org and deploy tokens it does
  hand down come from the credentials chain first and the keyring second. That override only has something to act on because every template's config declares `credentials: ["1password"]` (#3074; `describeTemplate()` checks it), as this repository's own config does. Once `new repo` has finished, the new repository reads `<org/repo> - local` and `- dev` of its own, which do not exist until someone makes them.
- The token goes to `sync` and `setup` as `HOLOCRON_ADMIN_TOKEN` in the child's environment together with the org and deploy
  tokens, never as `--token` on a command line (#2941 gap 9), and is never printed.
- **Visibility is never guessed** (#2941 gap 7). `newRepoCommand` exits 1 with "pass --open-source or --no-open-source"
  when neither flag is given and stdin is not a terminal, before the token, the wizard or `runNew()`, so a dry run stops
  too. On a terminal the wizard asks "Open source (a public repository)?" with `No (private)` as the default.
- **Create and clone with the token, no `gh`** (#3054, part of #3051). `runNew()` makes the repository with
  `Source.createRepoFromTemplate()` (#3053): `{ template, owner, name, private: !openSource, description }`, so visibility
  and description are in the one call and the old `gh repo edit` steps and the `gh --version` / `gh auth status` and
  template-flag preflight are gone (`default-gh/`, `gh-problem/`, `template-problem/` and `GhRunner` with them). The command
  runs in no repository, so `loadSource()` (`load-source/`) builds the `github` source over a synthetic config with the admin
  token as `cliToken`; `RunNewInput.source` injects one. A provider with no `createRepoFromTemplate` is a `NewError` before
  anything is created. GitHub copies the template's files after it makes the repository, so `generateFromTemplate()`
  (the GitHub client) waits for the first commit before it returns (a 409 on `GET /commits` means not yet; it looks every
  2 seconds up to 30 times, then fails naming the repository that now exists), and `cloneRepo()` fails on a clone with no
  commit (`git cat-file -e HEAD`) before anything is renamed (#3064). `cloneRepo()` (`clone-repo/`) runs `git clone <plain url> <dir>` with `cleanEnv`, the token in
  `HOLOCRON_CLONE_TOKEN` and a credential helper set through `GIT_CONFIG_COUNT`/`GIT_CONFIG_KEY_n`/`GIT_CONFIG_VALUE_n`
  (so nothing reaches `.git/config`; an inherited helper is emptied first), then `git remote set-url origin <plain url>`; the
  token is in no URL, argument, file or log line. A failed clone says the repository exists and the URL to clone by hand.
  `--is-template` still runs `gh repo edit --template=true`, with the token as `GH_TOKEN`, non-fatal. **`--dir`**
  (default the working directory, must exist) is where `<dir>/<name>` goes; `findCheckout()` (`find-checkout/`) refuses a
  directory inside another git checkout, before the token's first use and on a dry run too (the proof of #2935 cloned into
  the monorepo root). Not verified against the live API or a real clone.
- `--dry-run` prints `Would run holocron sync in <repoDir>` (not with `--no-verify`); the files the sync writes are
  not committed.
- Tests inject `exec` and `selfCommand`; not verified against a real repository creation, clone and sync.

**The install gets no credentials.** `pnpm install` runs the lifecycle scripts of every dependency, so `runNew()` starts
it with `cleanEnv: true` and `defaultExec()` (`default-exec/`) removes from its environment the variables that
`withoutTokens()` (`without-tokens/`) recognises: names that start with `HOLOCRON_`, `GITHUB_`, `GH_` or `OP_` and end in
`TOKEN`, `SECRET` or `KEY`. `PATH`, `HOME` and proxy or registry settings stay. `sync` and `setup` run as before with the
tokens they need (#2951, found in the review of #2939).

**A package-less template** (`base`, #2953, found in the review of #2940). `runNew()` reads the clone through its injected
`readFile`: with no `package.json` it prints `No package.json: skipping pnpm install` and goes on to `sync` and `setup`
(pnpm fails on a directory with no manifest), and with a `holocron.config.json` it prints `Kept holocron.config.json` and
writes no `holocron.config.ts` (the loader reads the TypeScript file first, so one next to the JSON would replace its tasks
and settings). Every other template keeps its own `holocron.config.ts` too (#3010, gap 4 of #2941): `patchHolocronConfig()`
(`patch-holocron-config/`) sets only the repo-specific fields in place, each found by its line (`description`,
`homepage`, `repo.name`, `repo.topics`, `repo.protection`, the `open_source`, `uses_external_packages` and
`runtime_environment` properties, `providers.vault` and `providers.deployment`, `agent`, `skills`; the two lists are
written as Prettier lays them out, `["a", "b"]`, one item a line past 120 columns, so the new repo's own `format` check
passes on its first push, #3113), so the template's
tasks, teams and providers survive. A field the file lacks is a `NewError` that names it (the properties, the vault
and the deployment are added after the `...preset` spread line they follow), and a template with neither config is
still given a generated `holocron.config.ts` (`generateHolocronConfig()`). The description is also
passed to `createRepoFromTemplate()`, so the repository's own description is not empty. The test
(`rename-templates.test.ts`) runs `runNew()` over a copy of every real `templates/*` folder.

**The template's packages move to the new scope** (#2991). The slug rename already turned `@theholocron/<slug>` into
`@<org>/<name>`, but a sample package with a name of its own (`@theholocron/package-a`, `-b` in the monorepo templates)
kept the template's scope. `runNew()` now lists the `name` of every `package.json` in the clone that is in the templates'
scope (`collectPackageNames()`, `commands/rename-scope/`) and puts one pair per name in front of the slug pairs
(`scopeVariants()`: a name that starts with the slug takes the new repo's name, any other keeps its own and takes only the
scope; longest first), so dependencies on siblings, `--filter` in scripts, imports, tsconfig paths and docs follow in one
pass. A name that is not a package of the template (`@theholocron/eslint-config`) is not listed and stays. The scope is
`--scope` (`resolveScope()`, with or without the `@`, a `ScopeError` for one npm would refuse, before the repository is created),
else the org; GitHub URLs keep using the org. The call site in `new.ts` is the `resolveScope()` line after `preflight()`
and the `variants.unshift(...scopeVariants(...))` call. `templates/rename-templates.test.ts` renames a copy of every real
`templates/*` folder and fails on any remaining package name or `<type>-template`.

**The rename is one pass** (#3050). `holocron new repo` renames the template's slug in `patchFiles()` (`commands/new/new.ts`) through `replaceVariants()` (`commands/replace-variants/`): every variant (the org/slug pair, the slug, and its snake, upper, Pascal, camel and title casings) is one regex of the escaped search strings, longest first, and a callback looks each match up, so text a replacement wrote is never searched again. A name that contains the template's slug (`node-template-proof-1`) therefore leaves one copy of the name in every file. The old code ran one `split().join()` per variant and grew such a name (`...-proof-1-proof-1-proof-1`). A name with no overlap renders as before.

**A new repo passes its own `format` check** (#3086, from the proof of #2935). Every template with a `package.json` keeps a
`.prettierignore` that lists `pnpm-lock.yaml` (pnpm writes it with single quotes) and `CHANGELOG.md`, and
`describeTemplate()` fails one that lacks it; it is a template file and not a generated one, because this repository's
own `.prettierignore` has more entries than a generated file would. What `new repo` and `sync` write is laid out the way
Prettier lays it out: the root `tsconfig.json` goes through `formatJson()` (a short array stays on one line), the
`<!-- holocron:description -->` block has a blank line on each side (`new repo` and `sync`'s `description` step), and the
README's tables (`generateReadme()`) are padded to the widest cell.

**CodeQL default setup is off next to `scan:code`** (#3092, from the proof of #2935). GitHub accepts CodeQL results from
one configuration, and it turns the default setup on by itself when a repository becomes public, so a public repo's
`scan:code / Analyze` fails with "CodeQL analyses from advanced configurations cannot be processed when the default setup
is enabled". `setup` already turned it off (`Source.disableDefaultCodeScanning()`); the step is now
`defaultCodeScanningStep()` (`commands/setup/default-code-scanning-step/`): it reads the state first and leaves an
already-off default setup alone (`already off`, no write), and after the write reads it again and fails the row when it
still reads on (before, a write GitHub accepted but did not keep passed as `ok` and only CI showed it). A plan refusal
(403, Advanced Security) is still a skipped row and a permission refusal a failed one. `doctor repo`'s `repo-security` row
says, for a repo with a `scan:code` task whose default setup is on, why that fails the check. **A private repository
without Advanced Security** cannot run `scan:code` or the default setup at all: `setup` skips the step and the row says to
drop the task there; the CLI does not remove the task itself. Not verified against a live repository: the re-read after
the write (GitHub's read could lag the write) and whether the default setup comes back after `setup` ran.
