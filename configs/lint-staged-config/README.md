# Lint Staged Config

A [lint-staged configuration](https://github.com/lint-staged/lint-staged#configuration) for running linters on Git-staged files.

## Installation

```bash
pnpm add -D @theholocron/lint-staged-config lint-staged husky
```

## Usage

### 1. Set up Husky

```bash
npx husky init
```

### 2. Wire lint-staged into the pre-commit hook

Replace the contents of `.husky/pre-commit` with:

```bash
pnpm exec lint-staged
```

Then create a `lint-staged.config.js` at your project root:

```js
export { default } from "@theholocron/lint-staged-config";
```

ESLint runs with the repo's own `eslint.config.*` when it has one at the root (the config CI lints with, including any
per-package overrides); otherwise with the shared `@theholocron/eslint-config` library bundle when it is installed, and
otherwise with ESLint's own discovery.

## What runs on staged files

| File pattern                      | Commands                                    |
| --------------------------------- | ------------------------------------------- |
| `*.{js,jsx}`                      | `prettier --write`, `eslint`                |
| `*.{ts,tsx}`                      | `prettier --write`, `eslint`                |
| `*.css`                           | `stylelint --fix` (see below)               |
| `{*.scss,!(templates)/**/*.scss}` | `stylelint --syntax=scss --fix` (see below) |
| `*.{md,mdx}`                      | `prettier --write`                          |
| `package.json`                    | `sort-package-json`                         |

ESLint skips anything under `templates/` (`--ignore-pattern 'templates/**'`) and stylelint is never given a staged
file under the root `templates/` (the glob leaves it out, so lint-staged runs nothing for it and no command is built from a file name): a template ships its own config and has no installed dependencies in the repo that holds it, so
linting its staged files locally fails on every import, and a run with only template CSS spawns no stylelint at all.
Prettier still formats those files, and CI and Sentinel's checks still read them. A repo with no `templates/` folder is
unaffected.
