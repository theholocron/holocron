# `new repo` and the sync after the rename

`holocron new repo` (`cli/cli/src/commands/new/new.ts`, #2924, rollout step 2 of `tech-template-repos`, epic #2906)
creates the repo from `<org>/<type>-template`, renames the template's slug, writes `holocron.config.ts`, commits the
bootstrap, and unless `--no-verify` then runs `pnpm install`, `holocron sync` and `holocron setup`, in that order.

- **The sync runs the CLI that was started**, not a PATH lookup: `RunNewInput.selfCommand` defaults to
  `[process.execPath, process.argv[1]]`, so the new repo's thin callers (`holocron@ci-v1`), the org `AGENTS.md` block and
  the `generateRepoFiles()` files come from the version that scaffolded it, not a second one. `holocron setup` still uses
  the `holocron` on `PATH`, as before.
- **It never fails the creation.** With no admin token (`input.token`, else the `github.admin` keyring entry) the sync is
  skipped; a non-zero exit is caught. Both print `cd <repoDir> && holocron sync`. The report stays `ok`.
- The token is looked up once, before the sync, and the same value and the org and deploy tokens (in the child's
  environment only) go to `setup`.
- `--dry-run` prints `Would run holocron sync in <repoDir>` (not with `--no-verify`); the files the sync writes are
  not committed.
- Tests inject `exec` and `selfCommand`; not verified against a real `gh repo create` and a real sync.
