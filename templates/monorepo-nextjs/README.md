# `@theholocron/monorepo-nextjs-template`

<!-- holocron:description -->

A modern Next.js + React component library template for monorepos with pre-configured tools, best practices, and CI/CD setup for rapid application development.

<!-- /holocron:description -->

<!-- holocron:template-only -->

## Use this template

This section is for the moment you create a repository from this template. It is not in the repository you create.

### One command (recommended)

You need [Node.js](https://nodejs.org) 22 or later, [pnpm](https://pnpm.io) and the [GitHub CLI](https://cli.github.com), signed in once with `gh auth login`. From the folder where the new repository should live, run:

```bash
pnpm dlx @theholocron/cli new repo monorepo-nextjs my-repo \
  --description "What my-repo does" \
  --homepage "https://my-repo.example.com" \
  --no-open-source
```

It creates `theholocron/my-repo` from this template, renames every `monorepo-nextjs-template` reference, installs the packages, runs `holocron sync` (the workflows, hooks and settings files this template leaves out) and runs `holocron setup` (branch rules, labels and teams).

- Say whether the repository is public with `--open-source` or `--no-open-source`. On a terminal you are asked (the default is private); with no terminal and neither flag the command stops.
- `--org <name>` creates it under another owner, and `--help` lists every option.
- `holocron setup` needs tokens: [Tokens](https://docs.theholocron.dev/holocron/tokens/) says which ones and where to keep them. Add `--no-verify` to skip the install, sync and setup and run them yourself.

### Already used the "Use this template" button?

GitHub copied the files and ran nothing, so do the steps `new repo` would have done:

1. Clone your new repository and go into it:

   ```bash
   git clone https://github.com/<owner>/<repo>.git && cd <repo>
   ```

2. Find what still names the template, and change each to your own:

   ```bash
   git grep -n -e "monorepo-nextjs-template" -e "<description>" -e "<homepage>"
   ```

   Replace `monorepo-nextjs-template` with your repository's name, and fill in the description and the homepage.

3. Install the packages and generate the files this template leaves out (workflows, hooks and settings files):

   ```bash
   pnpm install
   pnpm exec holocron sync
   ```

4. Commit and push:

   ```bash
   git add -A
   git commit -s -m "chore: bootstrap from monorepo-nextjs-template"
   git push
   ```

5. Apply the repository settings (this needs the tokens above):

   ```bash
   pnpm exec holocron setup
   ```

6. Delete this section, down to its closing comment, from the README.

<!-- /holocron:template-only -->

## Development

<!-- holocron:development -->

This repo uses [pnpm workspaces](https://pnpm.io/workspaces) with [Turborepo](https://turbo.build/repo) for task orchestration.

```bash
pnpm dev              # start all dev servers concurrently
pnpm build            # build all workspaces (Next.js export + Vite library)
pnpm test             # run Storybook interaction tests (chromium)
pnpm test:coverage    # run tests with coverage
pnpm typecheck        # tsc --noEmit in each workspace
pnpm lint             # ESLint in each workspace
```

<!-- /holocron:development -->

## What's Included

| Tool                                                           | Purpose                                       |
| -------------------------------------------------------------- | --------------------------------------------- |
| [Next.js 16](https://nextjs.org)                               | React framework with App Router (`apps/web`)  |
| [Vite](https://vitejs.dev)                                     | Component library build (`packages/ui`)       |
| [React 19](https://react.dev)                                  | UI framework                                  |
| [TypeScript](https://www.typescriptlang.org)                   | Type safety                                   |
| [Storybook](https://storybook.js.org)                          | Component development and interaction testing |
| [Vitest](https://vitest.dev)                                   | Test runner with browser mode (Playwright)    |
| [Cypress](https://www.cypress.io)                              | End-to-end testing                            |
| [MSW](https://mswjs.io)                                        | API mocking                                   |
| [Turborepo](https://turbo.build/repo)                          | Monorepo task orchestration                   |
| [pnpm workspaces](https://pnpm.io/workspaces)                  | Package management                            |
| [ESLint](https://eslint.org)                                   | Linting                                       |
| [Stylelint](https://stylelint.io)                              | CSS linting                                   |
| [Prettier](https://prettier.io)                                | Formatting                                    |
| [Chromatic](https://www.chromatic.com)                         | Visual regression testing                     |
| [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) | Performance auditing                          |
| [semantic-release](https://semantic-release.gitbook.io)        | Automated releases                            |

## Wiki

`fern/` holds the config of this repository's wiki (decisions, standards and specifications, written under `docs/wiki/`), so `holocron sync` and the `publish-wiki` workflow work in a new repository from the start. `new repo` renames its address after your repository; the Fern organization and the domain are the ones in `providers.wiki` of `holocron.config.ts`, so change them there if the wiki should live elsewhere.

## Releases

<!-- holocron:releases -->

Releases are automated via [semantic-release](https://semantic-release.gitbook.io) on push to `main`. See [CHANGELOG.md](CHANGELOG.md) for the release history.

<!-- /holocron:releases -->

Chromatic and Cypress Cloud are configured but publish and record nothing from a template repository or for a draft pull request (a repository made from the template is not marked as one, so it does both once it has the secrets): add the Chromatic project token (`CHROMATIC_PROJECT_TOKEN`, or `CHROMATIC_PROJECT_TOKEN_<NAME>` per project, as the config names it) and `HOLOCRON_CYPRESS_RECORD_KEY` to turn them on.
