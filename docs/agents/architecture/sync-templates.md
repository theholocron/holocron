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
repo })` (reads the blob sha, then deletes; already gone is a success) and `ensureTag(tag, repo)` (`true` made, `false`
  already at the same commit or the same tree, a tag at another tree throws). The GitHub plugin's versions are in
  `capabilities/files.ts`, with `git.deleteContents()` and `git.getTagRef()` in the github client. All use the user-sync
  token, then the org token, like `readFile`.
- **Tag at other content.** The files are written before the tag, so a folder that changed without a version bump leaves the
  repo updated and the row failing ("bump the version instead of moving the tag"). The release workflow always bumps.
- **Soft skip.** One row per template; a failure (missing repo, binary file, 403, tag conflict) is that template's `fail`
  row and the run goes on; the report status is `fail` when any failed.
- **Not done here.** Running it from the `templates` release after the tag, and moving a major tag in each template repo.
  One commit per changed file (the contents API), not one commit per template. Not verified against the real repos.
