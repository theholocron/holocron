# Generated files and the repo's Prettier

Issue #3335. `holocron setup` and `holocron sync` write files from templates (thin-caller workflows, Dependabot,
labeler, lint and editor configs, `codecov.yml`, `turbo.json`, `.circleci/config.yml`, the Claude settings and the husky files). They
used to write one fixed layout: double-quoted YAML scalars (`cron: "0 0 * * 1"`), JSON arrays kept on one line up to 120
columns (`formatJson()`). That passes `prettier --check` in this repo, whose config is `@theholocron/prettier-config`,
and fails in a repo whose Prettier differs. Example: rando-id/rando.id (`singleQuote: true`, `printWidth: 100`) had 15
workflows, `.github/labeler.yml` and `turbo.json` rewritten by its own `lint:code` and Sentinel's `format` check after a
fresh sync.

## The design

After a generator returns its entries, `formatGeneratedFiles(entries, root)` replaces each `file` entry's `content` with
`formatGeneratedText({ root, path, content })`, in `cli/cli/src/commands/format-generated-files/` and
`.../format-generated-text/`. `root` is the git root the file is written into, not always the directory of the config
(`sync --cwd <package>` writes into the root).

`formatGeneratedText()`:

1. Returns the content unchanged for a merge path (`AGENTS.md`, `CLAUDE.md`, `package.json`, `pnpm-workspace.yaml`,
   `.gitignore`, `.claude/settings.json`: a generated block or edit inside a file a person writes) or when the text
   starts with `# HAND-MAINTAINED`.
2. Loads the repo's Prettier (`loadPrettier(root)`: `createRequire(<root>/package.json)("prettier")`, so the version its
   `prettier --check` runs). None, or something that is not Prettier's API, returns the content unchanged. The CLI has
   no Prettier dependency of its own.
3. Asks `getFileInfo()` with `.gitignore` and `.prettierignore` of the root: an ignored file, or one with no inferred
   parser (`.husky/*`, `.editorconfig`), is returned unchanged. This honours a repo that lists generated files in its
   `.prettierignore` as a workaround.
4. Formats with `resolveConfig(path, { editorconfig: true })` (what the Prettier CLI does, overrides included) and
   `filepath`. A throw (unparseable text, a plugin that does not load) returns the content unchanged, so a command never
   fails on this step.

The output depends only on the content, the repo's Prettier, its config and the path, so two runs give the same bytes;
formatting is idempotent for the files we generate.

## Where it is applied

One function, every writer: `generateRepoFiles()` (what `setup` writes, and what `probe generated check` generates twice),
`sync`'s `workflows` (and the `actionlint` file), `config` and `turbo` steps, and `generatePackageWorkflows()` for the
workspace packages' own callers. `sync` and `setup` therefore still write the same bytes. `sync`'s `agents`, `private`
and `claude` steps write merges and files with no parser, which the function leaves alone, so they are not wrapped.

`probe generated check` compares the committed copy to the formatted text, so a Prettier-formatted file is not drift and
a real difference still is. It must run where the repo's dependencies are installed (CI does); without Prettier it
compares the generator's own text, which fails for a repo whose layout differs.

## Why not only change the quoting

Quoting the scalars the way Prettier prefers by default would fix the cron lines of a `singleQuote` repo only by
choosing for it; the same class of drift comes from `printWidth` (`turbo.json`), `tabWidth` and `useTabs` (`.cjs`
files), `.editorconfig` and `overrides`. Asking the repo's own Prettier covers all of them, and falls back to today's
bytes when it cannot.

## Not verified

Prettier plugins that need to be resolved from the config's directory; a repo whose CI has no installed dependencies
when it runs `probe generated check`.
