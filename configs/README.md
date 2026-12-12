# Configs

Shareable tool configuration, published as `@theholocron/*-config` packages, so no repository copies a tool config from another.

## What is in this folder

| Package                                                                               | Version | Published | What it is for                                                                             |
| ------------------------------------------------------------------------------------- | ------- | --------- | ------------------------------------------------------------------------------------------ |
| [`@theholocron/astro-config`](./astro-config)                                         | 9.1.2   | public    | Astro configuration factory for theholocron docs sites                                     |
| [`@theholocron/browserslist-config`](./browserslist-config)                           | 9.1.2   | public    | A Browserslist configuration for all browsers and devices supported in the Galaxy          |
| [`@theholocron/commitlint-config`](./commitlint-config)                               | 9.1.2   | public    | A CommitLint configuration for writing well-formatted and consistent Git commits           |
| [`@theholocron/devmoji-config`](./devmoji-config)                                     | 9.1.2   | public    | Shared devmoji configuration for conventional commit emojis                                |
| [`@theholocron/eslint-config`](./eslint-config)                                       | 9.1.2   | public    | A ESLint configuration for writing well-formed Javascript within the Galaxy                |
| [`@theholocron/lighthouse-config`](./lighthouse-config)                               | 9.1.2   | public    | A Lighthouse CI configuration for auditing performance and accessibility within the Galaxy |
| [`@theholocron/lint-staged-config`](./lint-staged-config)                             | 9.1.2   | public    | A Lint Staged configuration for linting code that has been staged in Git within the Galaxy |
| [`@theholocron/markdownlint-config`](./markdownlint-config)                           | 9.1.2   | public    | A markdownlint configuration for documentation in the Galaxy                               |
| [`@theholocron/prettier-config`](./prettier-config)                                   | 9.1.2   | public    | A Prettier configuration for formatting libraries in the Galaxy                            |
| [`@theholocron/rollup-plugin-transform-template`](./rollup-plugin-transform-template) | 9.1.2   | public    | Rollup/Vite/Rolldown plugin that transforms template files into default-exported strings   |
| [`@theholocron/semantic-release-config`](./semantic-release-config)                   | 9.1.2   | public    | A semantic-release configuration for automated versioning and publishing                   |
| [`@theholocron/storybook-config`](./storybook-config)                                 | 9.1.2   | public    | A Storybook configuration for writing tested components within the Galaxy                  |
| [`@theholocron/stylelint-config`](./stylelint-config)                                 | 9.1.2   | public    | A StyleLint configuration for writing well-formed CSS within the Galaxy                    |
| [`@theholocron/tsconfig`](./tsconfig)                                                 | 9.1.2   | public    | TypeScript base configurations for theholocron projects                                    |
| [`@theholocron/tsdown-config`](./tsdown-config)                                       | 9.1.2   | public    | Shared tsdown configurations for @theholocron packages                                     |
| [`@theholocron/vite-config`](./vite-config)                                           | 9.1.2   | public    | Vite configuration presets for libraries, React apps, and Node tools within the Galaxy     |
| [`@theholocron/vitest-config`](./vitest-config)                                       | 9.1.2   | public    | Vitest configuration presets for libraries, React apps, and Storybook within the Galaxy    |

Each package has a page under [https://docs.theholocron.dev/holocron/configs/](https://docs.theholocron.dev/holocron/configs/).

## What goes here

A config for a tool (ESLint, Prettier, TSConfig, Vitest, ...) that more than one repository would otherwise copy. Not here: code that runs a tool for the CLI ([`cli/`](../cli)), or a helper library ([`utils/`](../utils)). The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`configs/` was a separate repository and is now a release group: it releases on its own version line, tagged `configs-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config.

## Development

Run from the repository root after `./.humans/setup.sh`. Use pnpm only:

```bash
pnpm --filter @theholocron/eslint-config run test:unit
pnpm --filter @theholocron/eslint-config run typecheck
pnpm --filter @theholocron/eslint-config run lint:code
pnpm --filter @theholocron/eslint-config run build
```

To add a config, use the [`holocron-skill-config`](../skills/src/holocron-skill-config/SKILL.md) skill. This repository's own lint, format, build and test tooling consumes these packages from the workspace, so a change here shows in its own checks.
