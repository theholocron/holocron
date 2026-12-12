---
title: Overview
description: A modern React component library template for monorepos with pre-configured tools, best practices, and CI/CD setup for rapid project development.
---

A pnpm workspace monorepo template for `@theholocron` projects that ship React component libraries, with Storybook for development, Vitest for testing, and Chromatic for visual regression.

## Structure

```text
packages/
  package-b/    React component library (Vite + Storybook + Vitest)
```

`package-b` is the primary library package. It includes a `Button` component as a starting point; replace it with your own components. Add new packages under `packages/`: Turborepo handles build ordering and caching across the workspace.

## What's included

- **React 19** shared across all packages
- **TypeScript** with shared `@theholocron/tsconfig` presets
- **Vite** for building each component library to `dist/`
- **Storybook** in `packages/package-b`, built to `_site/sandbox/package-b/` on deploy for live component previews
- **Vitest** with browser mode (Playwright + Chromium) for Storybook interaction tests and component unit tests
- **Cypress** for end-to-end user-flow tests
- **Chromatic** for visual regression testing (`CHROMATIC_PROJECT_TOKEN` secret). Chromatic and Cypress Cloud are configured but publish and record nothing from a template repository or for a draft pull request (a repository made from the template is not marked as one, so it does both once it has the secrets): add the Chromatic project token (`CHROMATIC_PROJECT_TOKEN`, or `CHROMATIC_PROJECT_TOKEN_<NAME>` per project, as the config names it) and `HOLOCRON_CYPRESS_RECORD_KEY` to turn them on.
- **ESLint + Prettier** via shared `@theholocron/eslint-config` and `@theholocron/prettier-config`
- **Turborepo** for task orchestration across packages (`turbo.json` is written by `holocron sync`)
- **pnpm workspaces** with catalog pinning for consistent dependency versions
- **semantic-release** with lockstep versioning, so all packages share a single version
- **Husky + lint-staged** via `@theholocron/lint-staged-config`
- Full CI/CD from the workflows `holocron sync` writes

## Getting started

Use the [Holocron CLI](https://github.com/theholocron/holocron) to scaffold a new repo from this template:

```bash
npx @theholocron/cli new repo monorepo-react my-components \
  --description "My component library" \
  --homepage "https://my-components.example.com" \
  --vault doppler \
  --agent claude
```

## Development

```bash
pnpm install               # install all deps
pnpm build                 # build all packages via Turborepo
pnpm test                  # run Storybook interaction + Vitest tests
pnpm test:coverage         # run tests with coverage
pnpm typecheck             # tsc --noEmit in each package
pnpm lint                  # ESLint across all packages
```

To work on a single package:

```bash
pnpm --filter @theholocron/package-b build:storybook   # build Storybook
pnpm --filter @theholocron/package-b test:unit         # run package-b tests only
```
