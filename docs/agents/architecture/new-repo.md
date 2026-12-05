# `new repo` and the sync after the rename

`holocron new repo` (`cli/cli/src/commands/new/new.ts`, #2924, rollout step 2 of `tech-template-repos`, epic #2906)
creates the repo from `<org>/<type>-template`, renames the template's slug, writes `holocron.config.ts`, commits the
bootstrap, and unless `--no-verify` then runs `pnpm install`, `holocron sync` and `holocron setup`, in that order.

- **The sync runs the CLI that was started**, not a PATH lookup: `RunNewInput.selfCommand` defaults to
  `[process.execPath, process.argv[1]]`, so the new repo's thin callers (`holocron@ci-v1`), the org `AGENTS.md` block and
  the `generateRepoFiles()` files come from the version that scaffolded it, not a second one. `holocron setup` runs through
  the same `selfCommand` (#2941 gap 8); `--no-verify` skips install, sync and setup, and its help says so.
- **It never fails the creation.** With no admin token (`input.token`, else the `github.admin` keyring entry) the sync is
  skipped; a non-zero exit is caught. Both print `cd <repoDir> && holocron sync`. The report stays `ok`.
- The admin token is looked up once, before the sync: `input.token`, then `resolveValue(["ADMIN_TOKEN"], …, { prefix })`
  (the environment, `.env`, a credentials provider; #2941 gap 13), then the `github.admin` keyring entry. It goes to `sync`
  and `setup` as `HOLOCRON_ADMIN_TOKEN` in the child's environment together with the org and deploy tokens, never as
  `--token` on a command line (#2941 gap 9), and is never printed.
- **Preflight** (`gh-problem/`, `template-problem/`, `default-gh/`; #2941 gaps 6 and 10): `gh --version` and `gh auth
status` run first (a clear `NewError` for a missing or logged-out `gh`, also on a dry run); on a real run
  `gh repo view <org>/<type>-template --json isTemplate` must say `true` before `gh repo create` (a repo that cannot be
  read, or is not flagged, stops with `gh repo edit <repo> --template`). `RunNewInput.gh` injects the runner.
- `--dry-run` prints `Would run holocron sync in <repoDir>` (not with `--no-verify`); the files the sync writes are
  not committed.
- Tests inject `exec` and `selfCommand`; not verified against a real `gh repo create` and a real sync.

**The install gets no credentials.** `pnpm install` runs the lifecycle scripts of every dependency, so `runNew()` starts
it with `cleanEnv: true` and `defaultExec()` (`default-exec/`) removes from its environment the variables that
`withoutTokens()` (`without-tokens/`) recognises: names that start with `HOLOCRON_`, `GITHUB_`, `GH_` or `OP_` and end in
`TOKEN`, `SECRET` or `KEY`. `PATH`, `HOME` and proxy or registry settings stay. `sync` and `setup` run as before with the
tokens they need (#2951, found in the review of #2939).

**A package-less template** (`base`, #2953, found in the review of #2940). `runNew()` reads the clone through its injected
`readFile`: with no `package.json` it prints `No package.json: skipping pnpm install` and goes on to `sync` and `setup`
(pnpm fails on a directory with no manifest), and with a `holocron.config.json` it prints `Kept holocron.config.json` and
writes no `holocron.config.ts` (the loader reads the TypeScript file first, so one next to the JSON would replace its tasks
and settings). Every other template still gets the generated `holocron.config.ts`.
