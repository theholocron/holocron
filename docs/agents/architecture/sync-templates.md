# Publishing templates (`sync templates`)

`holocron sync templates [--dry-run] [--yes]` (`commands/sync-templates/`, #2926, spec `tech-template-repos`, rollout
step 3 of epic #2906) is a step of `sync`, a `workspace` command like `sync releases`.

- **Modules.** `template-folders/` (`templateFolders()`: the subfolders of `templates/`, sorted; files at its root and
  `node_modules` or dot folders are not templates), `template-files/` (`templateFiles()`: a folder's files as
  `path -> text`, `.git` and `node_modules` skipped, a NUL byte throws because the capability writes text),
  `templates-version/` (`templatesVersion()`: the group version from `templates/package.json`), `plan-template-sync/`
  (`planTemplateSync()`: create, update (with the file's `version`) and remove, from the folder, the repo's file list and
  a reader) and `run-sync-templates/` (the orchestration).
- **Read first, write after.** Every template is planned (read-only) before anything is written; `--dry-run` stops
  there, otherwise one question (or `--yes`) covers the run, and without a terminal it refuses (`NonInteractiveError`).
- **Source methods.** It uses `readFile` and `writeFile` and three optional `Source` methods added for it: `listFiles(repo)`
  (every file of the default branch, from the recursive git tree, a truncated tree throws), `deleteFile(path, { message,
repo })` (reads the blob sha, then deletes; already gone is a success) `moveTag(tag, repo)` (#2934: points a floating major tag at the head: made or moved is `true`, already there `false`; the GitHub plugin forces the ref update) and `ensureTag(tag, repo)` (`true` made, `false`
  already at the same commit or the same tree, a tag at another tree throws). The GitHub plugin's versions are in
  `capabilities/files.ts`, with `git.deleteContents()` and `git.getTagRef()` in the github client. All use the user-sync
  token, then the org token, like `readFile`.
- **Tag at other content.** The files are written before the tag, so a folder that changed without a version bump leaves the
  repo updated and the row failing ("bump the version instead of moving the tag"). The release workflow always bumps.
- **Soft skip.** One row per template; a failure (missing repo, binary file, 403, tag conflict) is that template's `fail`
  row and the run goes on; the report status is `fail` when any failed.
- **Major tag.** After the version tag each repo's `templates-v<major>` is moved to the same commit (`moveTag`), so
  `templates-v1` follows the newest minor. A failure there is that template's `fail` row.
- **Run by the release** (#2934). `ci/workflows/release.yml` (the reusable behind `ci.release.yml`; edit that source, then
  `holocron sync`) has a `Publish the templates` step in the `release` job, for `inputs.group == 'templates'`, after the
  Release step: `node cli/cli/dist/cli.mjs sync templates`, which is `--dry-run` for every push to `main` and for a `dry_run` run, and `--yes` only when the repository variable `HOLOCRON_TEMPLATES_PUBLISH` is `true` or the run is a manual one with `dry_run` off (#2960: the first publish writes to eight other repositories, so it is switched on on purpose). It runs even when the run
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
- **Not done here.** One commit per changed file (the contents API), not one commit per template. Not verified against the real repos.
