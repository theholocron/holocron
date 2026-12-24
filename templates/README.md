# @theholocron/templates

The repository templates that `holocron new repo` copies, one folder per type. This folder is a tag-only release
group: a private package, no npm publish.

A release tags `templates-v1.x.y` and moves the major tag `templates-v1`, from `main` only, and only a change under
`templates/` counts. All templates share one version line. See
[the template repos spec](../docs/wiki/specifications/tech-template-repos.spec.md) and
[`AGENTS.md`](../AGENTS.md).

The template content is added one type per pull request (epic #2906). So far: `node/`, `base/`, `cli/`, `cli-adapter/`, `react/`, `nextjs/`, `monorepo/`, `monorepo-react/` and `monorepo-nextjs/`.

## How a template is shaped

A template is source plus a config. Each `templates/<type>/` folder keeps only what a person writes:

- `package.json`, `pnpm-workspace.yaml`, `tsconfig.json`, and the source tree (`src/`, `docs/`);
- `holocron.config.ts`, which imports `@theholocron/cli/presets`, lists `scan:secrets` in `tasks` and keeps
  `<description>` and `<homepage>` placeholders;
- `README.md`, `LICENSE`, and the `AGENTS.md` text above the generated org block (`CLAUDE.md` is a symlink to it, because
  `holocron sync` writes `AGENTS.md` only when it exists and never makes the symlink);
- the tool configs that nothing generates (`eslint.config.ts`, `prettier.config.ts`, `tsdown.config.ts`,
  `vitest.config.ts`, `knip.config.ts`, `commitlint.config.ts`, `astro.config.ts`, `release.config.ts`), `.gitignore`,
  `.gitattributes`, `.npmrc`, `.node-version` and `.devcontainer/`.

It keeps no file that `holocron sync` or `holocron setup` writes: no thin-caller workflows, `turbo.json`,
`codecov.yml`, dependabot file, `CODEOWNERS`, git hooks, `.editorconfig`, linter configs for YAML and the editor,
or the org `AGENTS.md` block. It has no lockfile, `CHANGELOG.md` or `.git`. It does keep `fern/` (`docs.yml` and `fern.config.json`) when its config declares a wiki, so a new repository has one from the start.

A template pins no `@theholocron/*` version of its own: the dependencies are `catalog:`, `catalog:configs` or
`catalog:holocron` entries, and the versions are in the template's own `pnpm-workspace.yaml`.

A template is not a workspace package of this repo and is not installed, linted, type-checked or tested here (the root
ESLint and knip configs ignore `templates/*/`). Its test is one call of `describeTemplate()`
(`cli/cli/src/commands/templates/template-shape/`) in `cli/cli/src/commands/templates/<type>-template.test.ts`: it loads the
config, generates every repo file and expects none of them in the template, then runs `holocron new repo` with a fake `gh`
and checks the rename. Adding a type is one test file and one folder.

`base/` is the one template with no `package.json`, so its config is `holocron.config.json` (its tasks are
`scan:secrets`, `release` with `run-build: false` and `sync-repo`) and `.releaserc.json` configures semantic-release.

`cli-adapter/` is the `cli/` shape with the adapter pattern in place of the sample commands (#3446): one command per file in `src/commands/` over an interface in `src/domain/` and an implementation in `src/adapters/`, built by the `Adapters` factory in `src/config.ts`, with an `Io` abstraction (`src/output.ts`), three domain errors mapped to exit codes in `src/run.ts`, soft-skip when a dependency is missing and idempotent steps (409 is success). It has one example command (`ensure item`), one example adapter and an in-memory fake for its tests, and no Conf, Winston, Sentry or kyber.
`react/` adds the Vite, Storybook, Cypress, Chromatic, Lighthouse and Stylelint setup to the `node/` shape, composes `withReact()` and keeps `app/`, `src/`, `public/` and `index.html`.
`nextjs/` is the Next.js application template: the same shape as `node/`, plus the Next.js source (`app/`, `page/`, `src/`, `public/`), `next.config.ts`, Storybook, Cypress, Chromatic, Lighthouse and Stylelint configs and `.env.example`. Its config composes the `withNextjs` preset (React, Storybook and Vercel deployment) with docs and wiki.
`monorepo/` adds `packages/` (a sample `package-a`) to the node shape. Its root scripts call `turbo run`, but `turbo.json` is
not kept: `holocron sync` writes it. Its config adds `withMonorepo()` to the node composition.

## The README of a template

Every template's README opens (right after the description) with a `Use this template` section wrapped in
`<!-- holocron:template-only -->` markers. It gives a new person the exact commands twice: the one command
(`pnpm dlx @theholocron/cli new repo <type> <name>`, with what it needs and what it does) and the steps for someone who
used GitHub's "Use this template" button, which copies the files and runs nothing. `new repo` strips the section from the
repository it creates; the by-hand steps end with deleting it. A unit test over `templates/*/README.md`
(`cli/cli/src/commands/templates/template-readme/`) checks every type, so a new template needs the same section.

## Chromatic and Cypress Cloud

Chromatic and Cypress Cloud are configured but publish and record nothing from a template repository or for a draft pull request (a repository made from the template is not marked as one, so it does both once it has the secrets): add the Chromatic project token (`CHROMATIC_PROJECT_TOKEN`, or `CHROMATIC_PROJECT_TOKEN_<NAME>` per project, as the config names it) and `HOLOCRON_CYPRESS_RECORD_KEY` to turn them on. Each template's `chromatic.config.json` keeps `onlyChanged: true`.
