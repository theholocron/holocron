# Templates live proof (runbook)

**Proving `sync templates` and `new repo` against real repositories** (#2935, spec `tech-template-repos`, epic #2906). The PRs that added both (#2926, #2924) tested with fakes. This runbook is for the maintainer: an agent prepared it and does not run it. Every step marked **WRITES TO GITHUB** changes a real repository; the others read only.

Run from a checkout of this repo on `main` with `pnpm install && pnpm build` done. The commands use the built CLI; `h` is a shell function that points at this checkout, so it keeps working after you `cd` somewhere else, and the commands below stay short.

```sh
CHECKOUT="$PWD"        # once, from the checkout
h() { node "$CHECKOUT/cli/cli/dist/cli.mjs" "$@"; }
V=$(node -p "require('./templates/package.json').version"); M=${V%%.*}   # the tags below are templates-v$V and templates-v$M
```

Tokens are named, never written in a command. Give each through the 1Password Environment (the CLI reads the one for your layer; `h doctor tokens` shows what it found) or, for one command, an environment variable set on that command alone (`HOLOCRON_X=... h ...`), as [Tokens](../../src/content/docs/tokens.mdx) describes. Do not store a repository token in the macOS Keychain, and never put a value in an argument: arguments are visible to every process on the machine in `ps`.

## Read the known gaps first

The code read for this runbook found gaps that can make a live step fail (list in the PR for #2935 and in [Known gaps](#known-gaps-found-by-reading-the-code)). Gap 1 (the token chain of `sync templates`) will stop step 3 for most setups, so settle the token before you start.

## Step 0: preconditions (read only)

| Check                                      | Command                                                                                                                                                                                              | Expect                                                                                                       |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| On `main`, clean, group version            | `git status -sb && node -p "require('./templates/package.json').version"`                                                                                                                            | `## main...origin/main`, no changes, the version `$V` (`1.0.0` or newer)                                     |
| The tag exists in this repo                | `git ls-remote --tags origin 'templates-v*'`                                                                                                                                                         | `refs/tags/templates-v$V` and `templates-v$M` (the version from the first row)                               |
| The template repo exists and is a template | `gh repo view theholocron/node-template --json isTemplate,defaultBranchRef,visibility`                                                                                                               | `"isTemplate": true`; note the default branch name                                                           |
| Branch rules on the template repo          | `gh api repos/theholocron/node-template/rulesets --jq '.[].name'` and `gh api repos/theholocron/node-template/branches/<default> --jq .protected`                                                    | Empty and `false`. A ruleset or protection that needs a pull request blocks the ref update of step 3 (Gap 5) |
| Record where the repo is now (rollback)    | `gh api repos/theholocron/node-template/commits/<default> --jq .sha`                                                                                                                                 | A 40 character sha. **Write it down as `BEFORE`**                                                            |
| Record what is in it                       | `gh api 'repos/theholocron/node-template/git/trees/<default>?recursive=1' --jq '.tree[]\|select(.type=="blob")\|.path' \| sort > /tmp/node-template-before.txt; wc -l /tmp/node-template-before.txt` | A file count (the v4 content: about 14 workflows under `.github/workflows/`)                                 |

Tokens: `gh` logged in (`gh auth status`); nothing from this CLI yet.

## Step 1: dry run of `sync templates` (reads GitHub, writes nothing)

```sh
h sync templates --dry-run
```

Tokens: `HOLOCRON_USER_SYNC_TOKEN` (`github.user-sync`), else `HOLOCRON_ORG_TOKEN`. Reading `node-template` needs **Contents: read** on that repository, which the user-sync token as documented (`.github-private` only) does not have (Gap 1). Use a token that has Contents on the template repos, in the `HOLOCRON_USER_SYNC_TOKEN` slot.

Expect, one row per template folder (today only `node`), then a summary:

```text
  sync templates  node  theholocron/node-template  dry run, nothing written: <C> to create, <U> to replace, <R> to remove (modes: CLAUDE.md new -> 120000, ...); would tag templates-v<V> and move templates-v<M>

0 ok, 0 fail, 1 skipped
```

A dry run records each row as `skipped`, so `0 ok, 0 fail, 1 skipped` is the pass. Exit code 0 (`echo $?`). Record `C`, `U`, `R`. The `(modes: ...)` part lists every file the commit would write as an executable (`100755`) or a symlink (`120000`), and any existing file whose mode changes; the template's `CLAUDE.md` is a `120000` entry and `README.md`, `.gitignore` and `.gitattributes` are `100755`. Then check the counts against Step 0's file list:

- `R` should be about the v4 leftovers: the generated workflows under `.github/workflows/`, `.husky/`, `.editorconfig`, `codecov.yml`, `devmoji.config.cjs` and the like. Anything in `R` that is a file a person wrote and the template should keep is a finding; stop before step 3.
- `C` should include `holocron.config.ts` (or `.json`), `knip.config.ts`, `release.config.ts` and `docs/`.
- A `fail` row naming `403` is Gap 1; a row saying `was not found` is a missing or invisible template repo (the run goes on to the next template and exits 1; it never creates a repo).
- If the terminal asks "run it for real?" after the dry run (`offerRealRun`), answer **no**. Step 3 is a separate decision.

Look in GitHub: nothing changed. `gh api repos/theholocron/node-template/commits/<default> --jq .sha` still equals `BEFORE`; `gh api repos/theholocron/node-template/tags --jq '.[].name'` shows no `templates-v*`.

## Step 2: what the folder carries besides plain text (read only)

A symlink and the executable bit travel in the commit as modes (`120000`, `100755`), and a binary file as its exact bytes. Know them before step 3, to compare with step 1's `(modes: ...)` list:

```sh
find templates/node -type l          # symlinks: expect templates/node/CLAUDE.md
find templates/node -type f -perm -u+x   # executable files: README.md, .gitignore, .gitattributes
```

## Step 3: real run of `sync templates` (**WRITES TO GITHUB**)

```sh
h sync templates          # asks "Publish 1 template(s) as templates-v$V?"; answer yes
# or, without a terminal:  h sync templates --yes
```

Tokens: as step 1, with **Contents: read and write**, and **Workflows: read and write** on the template repos (the run removes the old files under `.github/workflows/`, and GitHub refuses a change to a workflow file without that permission, Gap 1).

It writes ONE commit for the template (`chore: sync from theholocron/holocron templates-v<V>`) through the git data API: a blob per file, one tree on top of the head's tree (the removals are entries with no sha), one commit whose parent is the head, and a ref update that is not forced. Then it tags. One push to the default branch starts that repo's own workflows once, not once per file.

Expect:

```text
  sync templates  node  theholocron/node-template  committed <sha7> (<C> created, <U> replaced, <R> removed); tagged templates-v<V>; templates-v<M> moved here

1 ok, 0 fail, 0 skipped
```

Exit code 0, with `C`, `U`, `R` equal to Step 1's. If someone pushes to `node-template` between the run's read and its ref update, the update is refused (it is a fast-forward, never forced), the row fails with `... moved since it was read` or `... not a fast-forward`, nothing is lost and nothing is tagged: run it again. Then record where the repo is now, for the rollback: `gh api repos/theholocron/node-template/commits/<default> --jq .sha` is `AFTER`.

Confirm in GitHub:

1. One commit: `gh api repos/theholocron/node-template/commits/<default> --jq '{message: .commit.message, parents: (.parents|map(.sha))}'` shows `chore: sync from theholocron/holocron templates-v<V>` with exactly one parent, and that parent is `BEFORE`.
2. Tags: `gh api repos/theholocron/node-template/git/ref/tags/templates-v$V --jq .object.sha` and the same for `templates-v$M` both equal `gh api repos/theholocron/node-template/commits/<default> --jq .sha`.
3. Contents equal the folder:

   ```sh
   gh api 'repos/theholocron/node-template/git/trees/<default>?recursive=1' --jq '.tree[]|select(.type=="blob")|.path' | sort > /tmp/node-template-after.txt
   (cd templates/node && find . \( -type f -o -type l \) | sed 's|^\./||' | sort) > /tmp/node-template-folder.txt
   diff /tmp/node-template-after.txt /tmp/node-template-folder.txt && echo identical
   ```

   The folder list includes symlinks, and the symlink is published, so expect `identical`; any difference is a finding. Check the modes too: `gh api 'repos/theholocron/node-template/git/trees/<default>?recursive=1' --jq '.tree[]|select(.mode!="100644")|"\(.mode) \(.path)"'` lists `120000 CLAUDE.md` and `100755` for each executable file of step 2.

4. No `.github/workflows/` and no `theholocron/.github` reference left: `gh api repos/theholocron/node-template/contents/.github/workflows` answers 404, and `gh search code --repo theholocron/node-template 'theholocron/.github'` finds nothing.
5. The repo is still a template: `gh repo view theholocron/node-template --json isTemplate --jq .isTemplate` prints `true`.

## Step 4: a rerun makes no commit (**reads GitHub**; it would write if the proof did not pass)

```sh
h sync templates --dry-run
h sync templates --yes
```

Expect for both: `0 to create, 0 to replace, 0 to remove` (dry run) and `already up to date; templates-v<V> already there; templates-v<M> already here` (real), exit 0. In GitHub the default branch sha is unchanged from the end of step 3 and the tag is where it was. Any commit made here means the plan and the published bytes disagree (for example a line ending or trailing newline): that is a finding.

## Step 5: dry run of `new repo` (no GitHub write)

Pick a throwaway name that cannot clash: `<handle>-holocron-proof-2935`. The template is owned by `theholocron` whatever `--org` is (`new.ts:391`), so use the default org.

```sh
cd "$(mktemp -d)"
h new repo node <throwaway> --description "Live proof of #2935; delete me" --no-open-source --dry-run
```

Tokens: none read. Expect:

```text
  Would create theholocron/<throwaway> from template theholocron/node-template
  Would clone to <cwd>/<throwaway>
  Would patch all casing variants of "node-template" → "<throwaway>"
  Would replace <description> → "Live proof of #2935; delete me"
  Would generate holocron.config.ts
  Would run holocron sync in <cwd>/<throwaway>
```

`--no-open-source` (or `--open-source`) is required (#2941 gap 7): with neither flag and no terminal `new repo` exits 1 before anything is made, a dry run included; on a terminal it asks, with private as the default. Pass `--no-open-source` for the throwaway.

## Step 6: `new repo node <throwaway>` for real (**WRITES TO GITHUB**: creates a repo, then `setup` changes it and the org)

```sh
h new repo node <throwaway> --description "Live proof of #2935; delete me" --no-open-source
```

Tokens, by name:

- `gh` logged in with permission to create a repository in `theholocron` (`gh auth status`). Not a Holocron token. Without it `gh repo create` fails (Gap 6).
- `HOLOCRON_ADMIN_TOKEN` (`github.admin`): `new repo` reads it from `--token` or the keyring only, not from the environment or the 1Password Environment (Gap 11), and `--token` puts the value in the child's arguments (Gap 9). So prefer the `--no-verify` flow below and give the token to `sync` yourself, on that one command.
- `HOLOCRON_ORG_TOKEN` (`github.org`) and `HOLOCRON_DEPLOY_TOKEN` (`github.deploy`): used by `setup` (teams, custom properties, Pages); leave `setup` for a later step.

What it does, in order, and what to see: `gh repo create ... --template=theholocron/node-template --private --clone`; `gh repo edit --visibility=private`; `Detected template slug: node-template`; `<N> files patched`; `Generated holocron.config.ts`; a commit `chore: bootstrap from node-template` (signed off); `pnpm install`; `Running holocron sync…`; `Running holocron setup…`; `Updating pnpm-lock.yaml to match package.json…` (a second `pnpm install`, #3008: `sync` adds the `turbo` devDependency, so the lockfile from the first install is stale until this one); the `Next:` list.

If `pnpm install` fails the run stops with `status: fail` (exit 1) and neither `sync` nor `setup` ran; the repo and clone exist.

**Recommended flow: `--no-verify`**, which skips install, sync and setup together, so no token is in the process that installs packages (a dependency's install script runs with your environment and could read it) and `setup` stays away from the org:

```sh
h new repo node <throwaway> --description "Live proof of #2935; delete me" --no-open-source --no-verify
cd <throwaway>
pnpm install                                   # no repository token in this shell's environment
HOLOCRON_ADMIN_TOKEN=... h sync                # the token on this one command, from your 1Password Environment
pnpm install                                   # again, with no token: sync edited package.json, and the lockfile has to match it (#3008)
```

Leave `setup` for a later step (run the last `pnpm install` after it too, when it changes `package.json`). Without that last install the lockfile is stale and every job of the new repo fails at Setup with `ERR_PNPM_OUTDATED_LOCKFILE`. The full command above (without `--no-verify`) is what a person runs; it needs the token in `--token` or the keyring (Gap 11) and installs packages in a process that holds it.

### Checks after step 6 (in the clone, `cd <throwaway>`)

| Check                                   | Command                                                                                                        | Expect                                                                                                                                                                             |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rename is complete                      | `grep -rIn 'node-template\|Node Template\|theholocron/node' . --exclude-dir=node_modules --exclude-dir=.git`   | No lines. A hit is a finding                                                                                                                                                       |
| Placeholders filled                     | `grep -rIn '<description>\|<homepage>\|<runtime_environment>' . --exclude-dir=node_modules --exclude-dir=.git` | No lines (`<homepage>` stays if the wizard got no homepage; note it)                                                                                                               |
| Template-only block stripped            | `grep -n 'holocron:template-only' README.md`                                                                   | No lines                                                                                                                                                                           |
| The config `new repo` wrote             | `cat holocron.config.ts`                                                                                       | See Gap 4: only `withNode()` and `withTypecheck()`; the template's own tasks are gone                                                                                              |
| `sync` left generated files uncommitted | `git status --short`                                                                                           | `.github/workflows/ci.*.yml`, `turbo.json`, `.github/dependabot.yml`, `AGENTS.md` org block and the rest, as changes (documented: the sync output is for you to review and commit) |
| Generated files are consistent          | `pnpm exec holocron probe generated check`                                                                     | Exit 0, no differing file (run it **before** committing: it compares with what `sync` would write)                                                                                 |
| Nothing pins the old line               | `grep -rn 'theholocron/.github\|holocron-config' . --exclude-dir=node_modules --exclude-dir=.git`              | No lines                                                                                                                                                                           |
| `CLAUDE.md`                             | `ls -l CLAUDE.md`                                                                                              | A symlink to `AGENTS.md`, as in the template (it is published as one since #2962; a regular file is a finding)                                                                     |
| The repo in GitHub                      | `gh repo view theholocron/<throwaway> --json visibility,isTemplate,description`                                | `PRIVATE`, `false`, the description                                                                                                                                                |
| What `setup` applied                    | `h doctor repo` and `gh api repos/theholocron/<throwaway>/rulesets --jq '.[].name'`                            | Rows pass or are explained; the ruleset lists the required checks                                                                                                                  |

### Required checks with no hand edits (**WRITES TO GITHUB**: a branch and a pull request in the throwaway repo)

The proof is that the checks pass for the files exactly as the tools wrote them, so commit them without editing:

```sh
git switch -c chore/live-proof
git add -A
git commit -s -m "chore: add generated files"
git push -u origin HEAD
gh pr create --fill --base <default> --head chore/live-proof
gh pr checks --watch
for id in $(gh api repos/theholocron/<throwaway>/rulesets --jq '.[].id'); do gh api repos/theholocron/<throwaway>/rulesets/$id --jq '.rules[]|select(.type=="required_status_checks")|.parameters.required_status_checks[].context'; done
```

Expect: every context in the last command appears green in `gh pr checks`, no context pending forever (a required check whose workflow does not exist would get stuck), `DCO` among them, `scan:secrets` among them. A red or missing required check is a finding; write down which and whether a hand edit would have fixed it. Do not make that edit.

Tokens: `gh` only (its own login). The workflows use the repository's own Actions secrets, which `setup` writes; a check that fails for a missing secret is a finding about `setup`.

## Step 7: roll back (**WRITES TO GITHUB**)

Delete the throwaway first, it is the only thing with no history to keep:

```sh
gh auth refresh -s delete_repo          # once; the scope is not in a default login
gh repo delete theholocron/<throwaway> --yes
rm -rf "<the clone>"
```

Tokens: `gh` with `delete_repo`. Check `gh repo view theholocron/<throwaway>` answers "Could not resolve". A team's access to the repo goes with it; org-level Actions variables `setup` may have set are shared and are not undone, so list them with `gh variable list --org theholocron` before and after step 6 and compare. Anything `setup` wrote for the repository (rulesets, secrets, custom property values) is deleted with it.

Then undo the template repo. First check that nothing else landed since the proof: `gh api repos/theholocron/node-template/commits/<default> --jq .sha` must equal `AFTER` (from step 3). If it does not, stop: restoring `BEFORE`'s tree would erase the later work. Revert only the proof's commits instead: `git revert --no-edit <BEFORE>..<AFTER>` in a clone, then push.

When the branch is still at `AFTER`, go back by **adding one commit** that restores `BEFORE`'s tree (no force push, works with branch protection that blocks rewrites):

```sh
cd "$(mktemp -d)"
gh repo clone theholocron/node-template && cd node-template
git rm -rq . && git checkout <BEFORE> -- .
git add -A
git commit -s -m "revert: restore the template repo to <BEFORE> (live proof of #2935)"
git push origin HEAD
```

The one-line alternative, if you may rewrite the default branch (it is a force push; only when the branch is still at `AFTER`): `gh api -X PATCH repos/theholocron/node-template/git/refs/heads/<default> -f sha=<BEFORE> -F force=true`.

Then delete both tags (they would point at a commit that no longer represents the repo; step 0 showed no `templates-v*` tag existed, so none needs restoring):

```sh
gh api -X DELETE repos/theholocron/node-template/git/refs/tags/templates-v$V
gh api -X DELETE repos/theholocron/node-template/git/refs/tags/templates-v$M
```

Confirm: `gh api repos/theholocron/node-template/git/trees/<default>?recursive=1 --jq '.tree[]|select(.type=="blob")|.path' | sort | diff - /tmp/node-template-before.txt` prints nothing, and `gh api repos/theholocron/node-template/git/ref/tags/templates-v$V` and `.../templates-v$M` both answer 404. A later `sync templates --yes` then repeats the proof from step 3. The `templates-v*` tags in **this** repo are never touched.

## Step 8: record the result

Fill the table in the spec's Rollout section (`docs/wiki/specifications/tech-template-repos.spec.md`, "Live proof") from `not yet run` to `proved <date>` or `failed: <what>`, and open an issue for each break.

## Tokens at a glance

| Step | Writes | Names (from [Tokens](../../src/content/docs/tokens.mdx))                                                                                                   |
| ---- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0, 2 | no     | `gh` login only                                                                                                                                            |
| 1    | no     | `HOLOCRON_USER_SYNC_TOKEN`, else `HOLOCRON_ORG_TOKEN`; Contents read on the template repos                                                                 |
| 3, 4 | yes    | the same slot with Contents read/write and Workflows read/write on the template repos                                                                      |
| 5    | no     | none                                                                                                                                                       |
| 6    | yes    | `gh` login (create a repository in the org); `HOLOCRON_ADMIN_TOKEN` (`github.admin`), `HOLOCRON_ORG_TOKEN`, `HOLOCRON_DEPLOY_TOKEN` for `sync` and `setup` |
| 6 PR | yes    | `gh` login                                                                                                                                                 |
| 7    | yes    | `gh` login with `delete_repo`; push access to the template repo                                                                                            |

## Known gaps found by reading the code

Nothing here was run. Each is a place where a live step is expected to fail or leave something out; they are collected in #2941.

1. **`sync templates` has no usable token by default.** `plugins/holocron-plugin-github/src/capabilities/source.ts:416,420,424` (and `readFile`/`writeFile`, `:295`, `:304`) use `userSyncClient ?? orgClient ?? client`. `HOLOCRON_USER_SYNC_TOKEN` is documented as scoped to `.github-private` only (`docs/src/content/docs/tokens.mdx:143`), and the org token has no Contents permission. When the user-sync token is set, it is used with no fallback, so every read of `node-template` answers 403 (`files.ts:8`, the message names the user-sync token). Deleting `.github/workflows/*` also needs **Workflows: write**, which neither token lists. The sync token (`HOLOCRON_SYNC_TOKEN`: Contents and Workflows read/write, org owner) fits but is not in the chain.
2. **Fixed by #2962** (a symlink is published as a `120000` entry). The number stays so the other references hold.
3. **Fixed by #2962** (the executable bit is a `100755` entry, compared by mode). The number stays so the other references hold.
4. **`new repo` replaces the template's config with a smaller one.** `cli/cli/src/commands/new/new.ts:108` writes `compose(withNode(), withTypecheck())`; `templates/node/holocron.config.ts:6` is `compose(withNode(), withTypecheck(), withDocs(), withWiki())` plus `lint:unused`, `release` (`run-build`), `sync-repo`, the `wiki` provider and `uses_external_packages: false`. The new repo keeps `docs/`, `astro.config.ts`, `knip.config.ts` and `release.config.ts` with no task for them, so required checks and generated workflows differ from the template's intent. `scan:secrets` survives only because `withNode()` lists it (`presets/capabilities/node.ts:49`), not because of the template. `docs/agents/architecture/templates.md` says the placeholders do not matter to the rewrite, but not that the tasks are lost.
5. **Branch rules on a template repo.** `sync templates` updates the default branch's ref through the git data API (`commitFiles`, `files.ts`); a ruleset requiring a pull request, signed commits or DCO refuses it. The commit message `chore: sync from ...` has no `Signed-off-by` and the commit is unsigned. Not known whether `node-template` has rules; step 0 reads them.
6. **`gh` login is never checked.** `preflight()` (`new.ts:265-270`) runs `gh --version` only. A logged-out `gh` fails inside `gh repo create` (`new.ts:342-348`) with `NewError: gh repo create failed: Command failed: gh repo create ...`; nothing was created, so it is safe, but the message does not say "run `gh auth login`". The dry run (`new.ts:322`) does not check either.
7. **`new repo` made the repo public by default** (fixed in #2941: the flag is required, or asked with private as the default). Then `setup` runs with the org and admin tokens against whatever was made.
8. **`new repo` runs `setup` on a repo whose bootstrap commit is not pushed.** `new.ts:519-526` calls the bare `holocron` (not `self`, unlike `sync` at `:508`), so it may be another version than the one running; and `sync`'s files are left uncommitted (documented in `new-repo.mdx`), so the "no hand edits" check needs a commit the runbook adds. The `--no-verify` help (`new-repo.args.ts:75`) mentions install and setup but not sync.
9. **The admin token goes on the child's command line.** `new.ts:508` and `:522` pass `--token <value>` as an argument, visible to other users of the machine in `ps` while `sync` and `setup` run.
10. **A missing template repo.** Handled: a failing row `was not found: it does not exist, or the token cannot see it` (`files.ts:28`), exit 1, no repo created, other templates continue. `new repo` with a missing template fails in `gh repo create` (see 6). It does not check `isTemplate`: a repo that is not marked as a template fails in `gh` with its own message.
11. **`new repo` takes its admin token from `--token` or the keyring only.** `newRepoCommand` reads the parsed `--token` arguments and `runNew` falls back to the keyring; `HOLOCRON_ADMIN_TOKEN` in the environment, or in the 1Password Environment, is not read, so with neither, the repo is created and `sync` is skipped. Repository tokens are not kept in the macOS Keychain, so the token cannot be given in the supported way.
12. **Fixed by #2962** (one commit as a fast-forward of the head that was read; a branch that moved is refused). The number stays so the other references hold.
