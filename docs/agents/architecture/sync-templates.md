# Publishing templates (`sync templates`)

`holocron sync templates [--dry-run] [--yes]` (`commands/sync-templates/`, #2926, spec `tech-template-repos`, rollout
step 3 of epic #2906) is a step of `sync`, a `workspace` command like `sync releases`.

- **Modules.** `template-folders/` (`templateFolders()`: the subfolders of `templates/`, sorted; files at its root and
  `node_modules` or dot folders are not templates), `template-files/` (`templateFiles()`: a folder's files as
  `TemplateFile` (`path`, `mode`, `content` as a Buffer), sorted; an `lstat` walk that lists a regular file with `100755`
  when the owner's execute bit is set, else `100644`, and a symlink as `120000` whose content is its `readlink` target,
  never followed; `.git` and `node_modules` skipped; a binary file is its bytes), `blob-sha/` (`blobSha()`:
  `sha1("blob <size>\0" + bytes)`, what `git hash-object` prints), `templates-version/` (`templatesVersion()`: the group
  version from `templates/package.json`), `plan-template-sync/` (`planTemplateSync()`: the folder against the repo's
  tree entries by path, mode and blob sha, giving `create`, `update`, `remove`, `modes` and the `changes` for one
  commit) and `run-sync-templates/` (the orchestration).
- **Read first, write after.** Every template is planned (read-only) before anything is written; `--dry-run` stops
  there, otherwise one question (or `--yes`) covers the run, and without a terminal it refuses (`NonInteractiveError`).
- **One commit per template** (#2962, gaps 2, 3 and 12 of #2941). No file is read from the repo: `Source.readTree(repo)`
  returns every file of the default branch with its mode and git blob sha and the commit it read, and the plan compares
  by path, mode and sha, so an exec-bit change and a symlink are exact and a rerun with nothing to change makes no
  `commitFiles` call and no commit. `Source.commitFiles({ repo, message, changes, base })` is the one write: the GitHub
  plugin (`capabilities/files.ts`, `commitRepoFiles()`) reads the default branch's head, refuses it when it is no longer
  `base` (the commit `readTree` read), makes a base64 blob per file (8 at a time), ONE tree on the head's tree
  (`base_tree`; a removal is an entry with `sha: null`), ONE commit whose parent is the head and `updateRef` without
  `force`; a 422 or 409 there is "moved while the commit was made". A change is `{ path, mode, content }` (`SourceFileMode`
  `100644`, `100755` or `120000`; a symlink's content is its target path) or `{ path, remove: true }`. Nothing is lost on
  a refusal: the branch is untouched and the objects made are unreachable. The github client's `createTree` takes
  `sha: string | null`. `Source.ensureTag(tag, repo)` (`true` made, `false` already at the same commit or tree, a tag at
  another tree throws) and `moveTag(tag, repo)` (#2934: points a floating major tag at the head; the GitHub plugin forces
  that ref update) follow the commit. All use the user-sync token, then the org token, like `readFile`. `readFile`,
  `writeFile`, `deleteFile` and `listFiles` stay for other code. A row says `committed <sha7> (<C> created, <U> replaced,
<R> removed)` or `already up to date`; a dry run adds the modes it would change.
- **Tag at other content** (#3318). The files are written before the tag, so a folder that changed without a version bump
  (a `ci:` or `docs:` commit under `templates/` does not release) leaves the repo updated and the version tag at the older
  tree. `ensureTag` throws `TagConflictError` (`@theholocron/cli`, matched by `name` across package copies) and the row is a
  `skip` ("published, but templates-v<version> is at older content ... the next release of the templates group tags it"), not a
  failure; that template's major tag is left alone, so the run stays green until a releasing commit tags it. Any other
  `ensureTag` error is still a `fail`. Before this, every release run failed on such a folder.
- **Soft skip.** One row per template; a failure (missing repo, 403, a branch that moved, tag conflict) is that template's `fail`
  row and the run goes on; the report status is `fail` when any failed.
- **Major tag.** After the version tag each repo's `templates-v<major>` is moved to the same commit (`moveTag`), so
  `templates-v1` follows the newest minor. A failure there is that template's `fail` row.
- **Run by the release** (#2934). `ci/workflows/release.yml` (the reusable behind `ci.release.yml`; edit that source, then
  `holocron sync`) has a `Publish the templates` step in the `release` job, for `inputs.group == 'templates'`, after the
  Release step: `node cli/cli/dist/cli.mjs sync templates`, which is `--dry-run` for every push to `main` and for a `dry_run` run, and `--yes` only when the repository variable `HOLOCRON_TEMPLATES_PUBLISH` is `true` (declared in `.holocron/repo.ts` as `variables.repo`, written by `holocron setup`, #3036) or the run is a manual one with `dry_run` off (#2960: the first publish writes to eight other repositories, so it is switched on on purpose). It runs even when the run
  made no release, so a sync that failed after its tag is finished by the next one, and only from `main` (the group's
  release is `main` only, and an alpha tree must never reach the tags people pin); a dry run only reads, so it may run
  from any branch. The CLI is built by the setup action when `dist/` is missing, as it is for the `ci` group's own
  `publish tag`. The secret `HOLOCRON_TEMPLATES_TOKEN` (Contents and Workflows read/write on the `*-template` repos only; CI only,
  declared in `.holocron/repo.ts` and `tokens.mdx`) is mapped onto `HOLOCRON_USER_SYNC_TOKEN`, which the plugin reads
  first for files outside the repo, and onto `HOLOCRON_ADMIN_TOKEN`, because the GitHub source does not start without an
  admin or pulls token. **A dry run previews the version in `templates/package.json`**: a dry run of semantic-release
  does not bump it, so the tag shown is the checked-in one, and the version the release will compute is the one its own
  dry-run log names. Tags that are annotated are followed to their commit before they are compared with the branch head.
- **First release.** Read it before trusting it: run `release` with `group=templates` and `dry_run=true` and check the
  version. A group with no reachable tag computes `1.0.0` (a squash promotion leaves the old `templates-v*` tags off `main`),
  so plant a stand-in tag for the group before the first real run.
- **Not done here.** Not verified against the real repos. A ruleset that needs a pull request or signed commits refuses the ref update (the commit is unsigned and has no `Signed-off-by`).
- **From a terminal** (`read-templates-token/`). `readTemplatesToken()` loads the plugins (which fills the credential store
  from the `local`/`dev` Environments) and reads `HOLOCRON_TEMPLATES_TOKEN` with `resolveValue()`; the command hands it to
  the plugins as `cliTokens.github`, so `holocron sync templates --yes` needs no copy of the token. Not read when a
  `--token` was given or in CI; a miss is a logged note, never an error. The `ci` layer holds only the workflow's copy.
- **Through a pull request** (#2941, gap 5). `Source.readTree` also returns the default `branch`; `commitFiles` takes an optional `branch` (made from the head, or forced back to it when a run before left it: `pointBranchAt()` in `files.ts`) and the optional `Source.mergePullRequest(number, { method, title })` (GitHub: `PUT /pulls/{n}/merge`; a 405 or 409 is `merged: false` with the reason, never a throw). `runSyncTemplates()` uses them when the source has `createPullRequest` and `mergePullRequest`: commit on `sync/templates-v<version>`, open a non-draft pull request into the default branch, squash-merge it, delete the branch, then tag. A pull request held by checks leaves a `skip` row with the number, no tag, and a rerun after the merge tags. A source without those methods commits straight to the default branch. Not verified live: that the template repos' rulesets allow the merge with this token.
