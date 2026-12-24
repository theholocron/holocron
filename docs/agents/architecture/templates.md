# Templates

**A template is source plus a config** (#2927, spec `tech-template-repos`, epic #2906). `templates/<type>/` is what `holocron new repo <type>` copies (until the sync to `theholocron/<type>-template` exists, the template repos stay the copy source). The first, `templates/node`, is the pilot for the other types.

## What a template keeps

- `package.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `src/`, `docs/` (Starlight content and `docs/wiki/` seeds).
- `holocron.config.ts`: `compose(withNode(), withTypecheck(), withDocs(), withWiki())` from `@theholocron/cli/presets` (never `@theholocron/holocron-config`), `scan:secrets` listed in `tasks`, `credentials: ["1password"]` in `providers` (every template, #3074: it is what lets `new repo`'s `sync` and `setup` read the parent's Environments; the provider is a plugin, so each template with a `package.json` also depends on `@theholocron/holocron-plugin-1password` through the `holocron` catalog, #3080, and `describeTemplate()` fails a provider whose plugin package is not a dependency, or is not in the template's `knip.config.ts` `ignoreDependencies`, because a plugin is loaded by name and Knip would report it unused, #3087), `description: "<description>"` and `homepage: "<homepage>"`. `new repo` keeps this file and sets only the repo-specific fields in it (`patchHolocronConfig()`, #3010), so the tasks and the rest stay; a template's config must keep one line per field (`description`, `homepage`, `repo.name`, `repo.topics`, `...preset.repo?.properties`, `...preset.providers`) or `new repo` fails naming it.
- `README.md` (with the `holocron:description` marker block and a `holocron:template-only` block that `new repo` strips), `LICENSE`, the `AGENTS.md` text above the org block and the `CLAUDE.md` symlink (`generateAgentFiles()` never makes it and does nothing without an `AGENTS.md`).
- Tool configs that no generator owns: ESLint, Prettier, tsdown, Vitest, knip, commitlint, Astro, semantic-release, `.gitignore` (without the managed skills and prompts blocks), `.gitattributes`, `.npmrc`, `.node-version`, `.devcontainer/`.

## What it must not keep

Whatever `generateRepoFiles()` returns as a file the template does not already merge into (`AGENTS.md`, `package.json`, `pnpm-workspace.yaml`, `.gitignore` and `.claude/settings.json` are merged, not added): the thin-caller workflows, `turbo.json`, `codecov.yml`, `.github/dependabot.yml`, `.github/labeler.yml`, `.yamllint.yml`, `.yamlignore`, `.editorconfig`, `.editorconfig-checker.json`, `devmoji.config.cjs` and `.husky/*`. Also not kept: files `setup` writes through the provider (`CODEOWNERS`, `.github/dco.yml`, `.github/config.yml`), the obsolete `.alexrc.json` and `.alexignore`, a lockfile, `CHANGELOG.md` and `.git`.

## The wiki scaffolding (#3024)

Wikis are available for every repo made from a template, so each template whose config declares a wiki (all but `base`) ships `fern/docs.yml` and `fern/fern.config.json`: what `holocron setup`'s wiki step would write for the repository, named after the template (`holocron.docs.buildwithfern.com/<type>-template`, `wiki.theholocron.dev/<type>-template`, `edit-this-page` on `<type>-template`), so `new repo`'s rename of the slug makes it the new repository's own. The navigation points at the three `docs/wiki/*/README.md` seeds. Without it `sync wiki` failed and `publish-wiki` had no directory. `describeTemplate()` checks it for any type whose config declares a wiki (the instance, domain and `edit-this-page` carry the slug, the Fern organization matches `providers.wiki`, every page the navigation names exists) and checks that `base` has none. Each template README has a `## Wiki` section.

## What a new repo needs beyond the generated files (#3026)

The live proof of `new repo` found these, and they are fixed at their root:

- **`scan:secrets`**: the betterleaks linter passes no `--config` of its own (`betterleaksScopeConfig()` hands the repo's `betterleaks.toml` when it has one), so a repo with none scans with the built-in rules (#3013); the template ships none.
- **`test:unit` and `build`**: `turboConfig()` leaves out the own-package `build` a task's registry default waits on when the manifest lists no `build` task (a single-package repo from a template lists none), because turbo fails the run on a reference to a task with no entry. `^build` is kept.
- **`deploy-docs`**: the `docs/package.json` of every template has the `build-docs` script the reusable runs, and `@astrojs/react` is a dev dependency (`@theholocron/astro-config` registers it as an integration and pnpm does not hoist a peer to the root, so the docs build failed to resolve it).
- **`deploy-docs` peers (#3104)**: `react` and `react-dom` are dev dependencies too, in every template that has `astro.config.ts` (`node` and `cli` lacked them), so vite finds the `optimizeDeps.include` entries of `@theholocron/astro-config`'s React integration. Without them the docs build only warned (`Failed to resolve dependency: react`) and still completed; the `deploy-docs / Preview` failure seen in `node-template-proof-7` was `CLOUDFLARE_API_TOKEN` missing for wrangler, a repository secret and no template bug. `describeTemplate()` fails when a template with `astro.config.ts` lacks any peer of `@theholocron/astro-config` in its `package.json` or its catalog.
- **`lint:unused`** (knip): each template's `knip.config.ts` lists the system-path tools `holocron run` calls (`ignoreBinaries`) and no ignore that knip reports as no longer needed; `lint-staged` is in each template's `ignoreDependencies` (#3103): only the pre-commit hook `sync` generates runs it and the template keeps no `.husky/`, so knip saw no use and failed the first pull request; `describeTemplate()` fails a template that declares it without the ignore. It does not run knip itself (that needs the dependencies installed, so the network), so re-check with `pnpm exec knip` in a copy after `holocron sync` when a template's dependencies change.
- Not a template issue: GitHub code scanning's "Advanced Security must be enabled" is a setting of a private repository.

## FullStory in `nextjs` (#3225)

`templates/nextjs/src/fullstory/` is self-contained (the template depends on no workspace package): `<FullStory />` is mounted in `app/layout.tsx`, imports `@fullstory/browser` (a plain `catalog:` entry) lazily and records only with `NEXT_PUBLIC_FULLSTORY_ORG_ID` set and consent given through `setConsent()` (kept in `localStorage`); `devMode` unless `NEXT_PUBLIC_ENVIRONMENT` is `production`; revoking calls `setIdentity` consent `false`, anonymous and `shutdown`. It sends no identity. The API key (`HOLOCRON_FULLSTORY_TOKEN`) never appears in a template.

## Versions

No `@theholocron/*` version of its own: the CLI and plugins are `catalog:holocron` entries, the shareable configs `catalog:configs`, and the versions sit in the template's `pnpm-workspace.yaml` (a template is a standalone repo, so it carries its own catalog; dependabot, generated, keeps it moving).

## In this repo

A template is not a workspace package (`pnpm-workspace.yaml` lists `templates`, the group's package, not `templates/*`) and nothing installs it. The root ESLint config ignores `templates/*/**` (no tsconfig for the type-aware rules, no installed dependencies) and the root knip config sets `ignore: ["templates/*/**"]` (nothing imports a template's files). Prettier, EditorConfig, markdownlint and the secret scan still read the files.

## The test

`cli/cli/src/commands/templates/node-template.test.ts` copies the template outside the checkout (so the config loader finds no `.holocron/` above it), links the built CLI and `@theholocron/tsconfig` into its `node_modules`, then: loads the config and runs `generateRepoFiles()`, expecting no returned file in the copy (and `dependabot.yml` and `turbo.json` among those returned, so the check is not empty); checks the presets import, the `scan:secrets` task and that every `@theholocron/*` dependency is a `catalog:` entry; runs `runNew()` with a fake `gh` that copies the template, and checks the rename (package name, description, homepage, README, `AGENTS.md`, the `CLAUDE.md` symlink). Not covered: `holocron sync` after the rename (step 2 of the spec, in `new repo` itself) and `pnpm install` in a copy.

## Live proof

`sync templates` and `new repo` are proved only with fakes. The maintainer's runbook for the live run, with the gaps found by reading the code, is [templates-live-proof](templates-live-proof.md) (#2935); the status of each step is in the spec's Rollout section.

## The shared test helper (#2936)

`describeTemplate(type, options)` (`cli/cli/src/commands/templates/template-shape/`, with `copyTree()`) registers the four checks above for `templates/<type>`, so adding a type is one test file and one folder. The test file mocks `node:child_process` itself (`vi.mock` is hoisted per file) and calls the helper. Options, each optional, default to the `node` pilot: `config` (`"ts"` or `"json"`), `packageJson` (`false` expects none and skips the `catalog:` and package-rename checks), `required` (more paths that must exist), `merged` (more files `generateRepoFiles()` merges into), `absent` (more paths that must not exist) and `slug` (the template's name, default `<type>-template`). `templates/base` is the JSON case: `describeTemplate("base", { config: "json", packageJson: false, ... })`. It has no `package.json`, so no preset, `release` runs with `run-build: false` and `.releaserc.json` (semantic-release; base used release-please before) is its release config.

## The `cli-adapter` type (#3446)

`templates/cli-adapter` is the `cli` shape (bin entry, tsdown `cli` preset, docs, wiki) with the adapter pattern of the Rando CLI instead of the sample `conf` and `log` commands, and without Conf, Winston, Sentry, kyber and env-utils (its only runtime dependencies are `yargs` and `chalk`). One command per file in `src/commands/` depends on `Adapters` and `Io`; the interface is in `src/domain/registry.ts`, its HTTP implementation in `src/adapters/http-registry.ts`, the `Adapters` factory in `src/config.ts` (it validates the variables of `.env.example` when a getter is called and throws `MissingConfigError`), the program and the error-to-exit-code mapping (2 missing config, 3 not found, 4 provider API error, 1 other) in `src/run.ts`. The example command `ensure item <name>` shows both rules: it soft-skips (exit 0) when `EXAMPLE_API_TOKEN` is unset unless `--require` is passed, and it is idempotent (check, then create; a 409 from a racing run is success). The tests use a fake adapter (`src/__tests__/fake-registry.ts`), `captureIo()` and `stubFetch()`. `describeTemplate("cli-adapter", ...)` is the shape test; the template's own build, typecheck, lint and tests were run in a copy outside the checkout (not by CI: a template is not installed here).

## The `cli` template (#2936)

`templates/cli` is the `node` shape plus a command-line tool: a `bin` entry (`src/cli.ts`, built by the tsdown `cli` preset), `.env.example` for the `CLI_TEMPLATE_*` variable namespace (`env.namespaces` in the config) and the `src/commands`, `src/ui`, `src/utils` and telemetry source. Its dependencies are all `catalog:` entries (the third-party ones too), the config is the same preset composition as `node` with the Cloudflare, Codecov and Fern plugins its presets need, and `lint` runs `eslint .` (the source's Docker super-linter script is gone with the generated linter configs). `describeTemplate("cli", ...)` needs no option beyond `required`; the helper had no gap for this type.

## The react type (#2936)

`templates/react` is `node`'s shape plus the React specifics (`app/`, `src/`, `public/`, `index.html`, the Vite, Storybook, Cypress, Chromatic, Lighthouse and Stylelint configs). Its `holocron.config.ts` composes `withNode()`, `withTypecheck()`, `withReact({ test })` (the `run-user-flow` and `run-chromatic` overrides stay), `withDocs()`, a small inline capability that adds the Storybook to the `deploy-docs` task, and `withWiki()`; the old `deploy` and `sync` tasks became `deploy-docs` and `sync-repo`, and `@theholocron/holocron-config` is gone. The lockfile, the generated workflows, hooks and editor files, the unused `Configure.mdx.bak` are not kept. `lint` is now `eslint . && stylelint "**/*.css"` in place of the super-linter container, which the Sentinel and Actions checks replace. The test is one `describeTemplate("react", ...)` call.

## The `nextjs` type (#2936)

`templates/nextjs` is the Next.js application template: `compose(withNode(), withTypecheck(), ...withNextjs({ test }), withDocs(), withWiki())` from `@theholocron/cli/presets` replaces the old `@theholocron/holocron-config` bundle with no capability left over (the `deploy` task of the old config is the `deploy-docs` task with the Storybook entry, and `sync` is `sync-repo`). It keeps the Next.js specifics that nothing generates: `app/`, `page/`, `src/`, `public/`, `next.config.ts`, Storybook, Cypress, Chromatic, Lighthouse and Stylelint configs and `.env.example`. The dependencies are `catalog:` entries; the plugins the presets need (Cloudflare, Codecov, Fern, GitHub, Vercel) are in the `holocron` catalog. The `.gitignore` keeps no managed skills or prompts block, and the old `.alexrc.json`, `.editorconfig*`, `devmoji.config.cjs` and `yamllint.config.yml` are gone. Its test is `nextjs-template.test.ts`, one `describeTemplate("nextjs", ...)` call. Not covered: `pnpm install` or `next build` in a copy.

## The monorepo type (#2936)

`templates/monorepo` keeps the workspace layout: `packages/package-a` (a sample library with its own `tsconfig.json`, `tsdown.config.ts`, `vitest.config.ts` and tests) and the root scripts that call `turbo run`. `turbo.json` is not kept (`generateRepoFiles()` writes it, so `holocron sync` adds it), and `docs/` is a workspace package next to `packages/*` in the template's own `pnpm-workspace.yaml`. The config is `compose(withNode(), withTypecheck(), withDocs(), withWiki(), withMonorepo())`, `extraRequiredChecks` keeps `codecov/project/package-a`, and the old `alex` dependency is gone (the check is Sentinel's). `turbo` and `@codecov/rollup-plugin` are catalog entries. The nested packages are covered by the same root ignores as the rest of the template (`templates/*/**` matches any depth), and `describeTemplate("monorepo", ...)` checks the root `package.json` only, so the packages' own `@theholocron/*` entries are kept to `catalog:configs` by hand.

**The template README** (#2968). The section that every `templates/<type>/README.md` carries between the
`holocron:template-only` markers, right after the description, is the guide for someone who lands on the template repository:
the one command (`pnpm dlx @theholocron/cli new repo <type> <name> ...`, with `--open-source` or `--no-open-source` required) and the by-hand
steps after the "Use this template" button. The old block named `npx @theholocron/cli new <type> ...`, which is a v4
command, under a "Getting Started" heading the org README rule forbids. `base` has no `package.json`, so its steps have no
install and run the CLI with `pnpm dlx`. `template-readme.test.ts` reads every folder of `templates/` and requires the block,
the exact command for the type, and that the pattern `new repo` strips it with leaves nothing of it behind.

## The monorepo-react type (#2963)

`templates/monorepo-react` is `monorepo` plus React: its one package is `packages/package-b` (a Vite library with a `Button`, Storybook, Vitest in browser mode, Cypress and Chromatic configs), and the root keeps the Cypress and Lighthouse configs. `holocron.config.ts` is `compose(withNode(), withTypecheck(), withReact({ test }), withMonorepo(), withDocs(), withStorybookDeploy, withWiki())` (the inline capability adds `package-b`'s Storybook to `deploy-docs`, as `react` does) with `scan:secrets`, `build` and `sync-repo`; the v4 `extraRequiredChecks` names are gone because the presets list the checks v5 posts. The pnpm settings sit in the template's `pnpm-workspace.yaml`, `new repo` offers the type (`monorepo-react`), and `describeTemplate("monorepo-react", ...)` is its test. Not covered: `pnpm install`, a Storybook build or a Chromatic run in a copy.

## The monorepo-nextjs type (#2964)

`templates/monorepo-nextjs` is the `monorepo` shape with a Next.js app and a component library in place of the sample package: `apps/web` (the `nextjs` source, Storybook, Cypress, Chromatic and Stylelint configs, no `holocron` config of its own) and `packages/ui` (a Vite library with Storybook), both listed in its own `pnpm-workspace.yaml` next to `docs`. The config is `compose(withNode(), withTypecheck(), ...withNextjs({ test }), withDocs(), withWiki(), withMonorepo())` with a `deploy-docs` task that lists both Storybooks by `path`. The old per-project Chromatic tokens (`WEB`, `UI`), the `Storybook Publish`, `UI Review`, `UI Tests`, `Test / ...` and `audit / ...` required checks and the `codecov/patch/*` ones are not kept: the v5 workflows post none of them, and `run-chromatic` is the plain `true` the `nextjs` template uses. `chromatic` is a catalog entry (the source pinned `^18.2.0` in each package), `workspace:^` replaces `workspace:*` between `web` and `ui`, and `apps/web/AGENTS.md` (the block `next dev` writes) is not kept, because `next.config.ts` sets `agentRules: false`. The test is `monorepo-nextjs-template.test.ts`, one `describeTemplate("monorepo-nextjs", ...)` call.

- **No tool config the CLI supplies** (#2976). A template carries no `commitlint.config.ts`, `prettier.config.ts`, and,
  where it matches the `library` variant, no `tsdown.config.ts` or `vitest.config.ts` (node): `resolveToolConfig()`
  falls back to the shared `@theholocron/*-config` package when no local file exists, and Sentinel checks commits and
  formatting with the org configs. The shared packages stay in `devDependencies` (the fallback resolves them) and in
  each knip `ignoreDependencies`; `package.json` has `"prettier": "@theholocron/prettier-config"` so an editor finds
  the config. A variant other than `library` (the `cli` tsdown preset, react and Next.js vitest) stays a file.

## Checks a template turns on (#3012)

Every template with the node preset lists `lint:editorconfig`, `lint:markdown` and `lint:commits` with `sentinel: true`
(Sentinel's App is installed on every repository, so no Actions workflow runs them; `required` stays on). A task listed
again in `tasks:` after `...preset.tasks` is not an override: the manifest then holds both entries and the one without
`sentinel` still writes its workflow. So each config adds a small inline capability, `withChecks`, last in `compose()`,
whose tasks replace the preset's by name (`mergeByKey`). The three monorepo templates also run `typecheck` and `test:unit`
with `with: { affected: true }` (`turbo --affected`; the option is a `with` input of the reusable workflows, not a task
field): `monorepo` through `withChecks`, `monorepo-react` and `monorepo-nextjs` with `affected: true` in the `test` option
of `withReact()` / `withNextjs()`, because a `test:unit` entry in `withChecks` would replace the preset's own `with`.
`describeTemplate()` asserts both (`affected` option; the `sentinel` check applies to every `ts` template).

**`validate:deps` is on, `validate:generated` is left out (#3015).** Every template with a `package.json` lists
`{ name: "validate:deps", required: true }` in its `withChecks`, and `describeTemplate()` runs `checkDeps(planDeps(copy))`
and `checkPackageScripts()` on the copy (the same rules as `probe deps check` and `probe generated check`'s script rules).
What had to change for a repo made from a template to pass:

- _Template:_ `turbo` is a `catalog:` entry and a `devDependency` in `node`, `cli`, `react` and `nextjs` (otherwise `sync`
  writes `turbo` with a literal version, `ensureTurboDependency()`); the unused `@commitlint/types` catalog entry is gone
  (`node`, `react`, `nextjs`, `monorepo`); in the three monorepo templates a dependency used only by `packages/*` is in
  `catalogs.packages`, one used only by `apps/*` in `catalogs.apps`, and one used by the root and a package (`eslint-config`,
  `prettier-config`, `tsconfig`, `vitest`, ...) in the default catalog, as the rule in `AGENTS.md` says; the packages'
  `lint` and `test` scripts are `lint:code` and `test:unit` (a suite name in a package would run twice under turbo, and the
  generated `turbo.json` has the leaves), and the root `lint` and `test` call those.
- _Check, `.` in `packages:`:_ `holocron sync` adds `.` to `pnpm-workspace.yaml` (the root as a workspace member, #692), and
  `workspaceDirs()` counted it as a second package of the root with a group of its own (`.`), so every root dependency
  looked shared by two groups. `.` is now the root and is listed once.
- _Check, root-only dependencies:_ the root is no group, so the rule has nothing to say about where its own tooling goes,
  and the org's convention is a catalog per family (`catalogs.holocron`, which `missing-plugin-hint` tells a repo to write,
  and `catalogs.configs`). A dependency that only the root manifest uses may sit in the one named catalog all its entries
  name (`rootOnlyCatalog()` in `plan-deps.ts`); a literal version, two different catalogs, or any use from a package still
  go by the old rule. This also loosens the check for this repo's own root-only tooling.
- _Check, script variants:_ `test:coverage`, `test:storybook` and `test:cypress` are accepted like `test:watch`: the
  reusable `test:unit` workflow runs `pnpm test:storybook` and `sync readme` lists the three.

`validate:generated` stays out: after `holocron sync` on a copy of each template the check still fails on the 11 files only
`setup` writes (`.github/dependabot.yml`, `.yamllint.yml`, `.yamlignore`, `.editorconfig`, `.editorconfig-checker.json`,
`devmoji.config.cjs`, `codecov.yml` and `.husky/*`, issue #3009), and nothing else (the script rules pass). Add
`validate:generated` to the `withChecks` of every template that runs `sync-repo` once #3009 lands, and re-run both probes on
a scratch copy first. Known and not changed here: the monorepos' root `test:coverage`, `test:cypress` and `test:storybook`
scripts call `turbo run <script>`, and the generated `turbo.json` has no such task.

`new repo` also rewrites a TypeScript template's `holocron.config.ts` from the wizard's answers
(`generateHolocronConfig()`), so these entries reach a repo made by the button on GitHub, not one made by `new repo`,
until that rewrite keeps the template's tasks.

## The link check (#2987)

`cli/cli/src/commands/templates/template-links/template-links.test.ts` scans every Markdown and MDX file under `templates/` (the generated `CHANGELOG.md` files left out) and fails on a relative link to a missing file, a link into this repository at a branch other than `main` or at a path that is gone (`github.com/theholocron/holocron/tree|blob/...`), and a `docs.theholocron.dev/holocron/<page>` link with no `docs/src/content/docs/<page>.mdx`. It reads no network. The issue counted about 150 wiki links; by the time it was worked only three (the `env-utils` links in `templates/cli`, pointing at the stale `alpha` branch) were dead.

## One pnpm pin (#2989)

Every `templates/*/package.json` carries this repo's own root `packageManager` value, hash included, so a template
never pins an older pnpm than the repo that makes it. `cli/cli/src/commands/templates/pnpm-pin.test.ts` fails when a
template's pin differs from the root's. When the root pin moves (Dependabot or `corepack use`), move every template's in the
same pull request.

## A repo made from a template reads the organization's secrets (#3093)

`new repo` makes a repository that is no reader of the organization secrets `publish-wiki` (`HOLOCRON_FERN_TOKEN`) and
`deploy-docs` (`HOLOCRON_CLOUDFLARE_TOKEN`) use, because each names its readers (`selected`, spec
`tech-org-secret-visibility`, #2062) when `sync secrets` writes it. The decision (option 1 of the issue) is that `setup`
adds the repository to the readers; it writes no secret and reads no value.

- `repo.secrets.grant` (`RepoSecretGrant`: `{ org, keys }`, names only) lists the organization secrets a repo must read
  although another repo's sync writes them. `templates/node/holocron.config.ts` declares the two above. `validateSecretsGrant()` (`config/validate-secrets-grant/`, #3096) checks it at load: a list of `{ org, keys }` and
  nothing else, `org` one organization's name and named once, `keys` a non-empty list of secret names (letters, digits,
  `_`) with none given twice whatever the case; a bad entry is a `ConfigError` naming `repo.secrets.grant[i]`.
- `Secrets.grantSecretAccess?(org, names)` returns, per name, `granted`, `already`, `not-selected` (visibility `all` or
  `private`: there is no list to join, nothing changes) or `missing`. The GitHub plugin lists the organization's secret
  names and visibility, reads the readers of a `selected` one, resolves this repository's id and calls the client's
  `addSelectedRepository()`, which reads the ids of the current readers and sets the whole list with this one added
  (`PUT /orgs/{org}/actions/secrets/{name}/repositories` with `selected_repository_ids`, the call `sync secrets` makes,
  idempotent). It does not use the add-one endpoint (`PUT .../repositories/{id}`): GitHub answers it 403 for a
  fine-grained token that holds Organization secrets write, a repository that already reads the secret included (#3109).
- `secretGrantsStep()` (`commands/setup/secret-grants-step/`) is `setup`'s `secret access` section: ok for `granted` and
  `already`, skip (with the reason) for the rest or for a provider that cannot grant, `dry-run` rows on `--dry-run`, a
  fail row with the provider's answer on a refusal. `new repo` runs `setup` after `sync`, so a new repo gets it there.
- Token: an organization-secrets write (the "Secrets" organization permission, write; classic `admin:org`). The plugin
  uses its organization client for it: `HOLOCRON_SECRETS_TOKEN`, and the admin token when that is not found (which
  cannot write organization secrets, so the step then fails with a 403).
- Sync and doctor agree through `keepReaders` on a `repo.secrets.sync` entry (organization scope only; a `ConfigError`
  elsewhere). With it, `sync secrets` writes the declared `repos` plus the repositories that read the secret now
  (`withKeptReaders()` in `commands/secrets-sync/`, so a repository `setup` added is not dropped), and writes nothing
  for a secret whose current readers it cannot read, since GitHub would replace them. `doctor secrets` does not report
  an extra reader of such a secret (`OrgReaders.keepReaders`); a declared reader that is missing still fails. Without
  the flag nothing changes. `.holocron/repo.ts` gives `HOLOCRON_FERN_TOKEN` and `HOLOCRON_CLOUDFLARE_TOKEN` an entry
  each with `keepReaders: true` (the same declared readers as before); both commands stay idempotent.
