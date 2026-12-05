# `@theholocron/monorepo-react-template`

<!-- holocron:description -->

A modern React component library template for monorepos with pre-configured tools, best practices, and CI/CD setup for rapid project development.

<!-- /holocron:description -->

<!-- holocron:template-only -->

## Use this template

This section is for the moment you create a repository from this template. It is not in the repository you create.

### One command (recommended)

You need [Node.js](https://nodejs.org) 22 or later, [pnpm](https://pnpm.io) and the [GitHub CLI](https://cli.github.com), signed in once with `gh auth login`. From the folder where the new repository should live, run:

```bash
pnpm dlx @theholocron/cli new repo monorepo-react my-repo \
  --description "What my-repo does" \
  --homepage "https://my-repo.example.com" \
  --no-open-source
```

It creates `theholocron/my-repo` from this template, renames every `monorepo-react-template` reference, installs the packages, runs `holocron sync` (the workflows, hooks and settings files this template leaves out) and runs `holocron setup` (branch rules, labels and teams).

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
   git grep -n -e "monorepo-react-template" -e "<description>" -e "<homepage>"
   ```

   Replace `monorepo-react-template` with your repository's name, and fill in the description and the homepage.

3. Install the packages and generate the files this template leaves out (workflows, hooks and settings files):

   ```bash
   pnpm install
   pnpm exec holocron sync
   ```

4. Commit and push:

   ```bash
   git add -A
   git commit -s -m "chore: bootstrap from monorepo-react-template"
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
pnpm install       # install all deps
pnpm build         # build all packages
pnpm test          # test all packages
pnpm typecheck     # typecheck all packages
pnpm lint          # lint all packages
```

<!-- /holocron:development -->

## What's Included

| Tool                                                    | Purpose                     |
| ------------------------------------------------------- | --------------------------- |
| [React](https://react.dev)                              | UI component framework      |
| [TypeScript](https://www.typescriptlang.org)            | Type safety                 |
| [Vite](https://vite.dev)                                | Library bundler             |
| [Vitest](https://vitest.dev)                            | Test runner with coverage   |
| [Storybook](https://storybook.js.org)                   | Component development       |
| [ESLint](https://eslint.org)                            | Linting                     |
| [Prettier](https://prettier.io)                         | Formatting                  |
| [Turborepo](https://turbo.build/repo)                   | Monorepo task orchestration |
| [pnpm workspaces](https://pnpm.io/workspaces)           | Package management          |
| [semantic-release](https://semantic-release.gitbook.io) | Automated releases          |

## Wiki

`fern/` holds the config of this repository's wiki (decisions, standards and specifications, written under `docs/wiki/`), so `holocron sync` and the `publish-wiki` workflow work in a new repository from the start. `new repo` renames its address after your repository; the Fern organization and the domain are the ones in `providers.wiki` of `holocron.config.ts`, so change them there if the wiki should live elsewhere.

## Releases

<!-- holocron:releases -->

Releases are automated via [semantic-release](https://semantic-release.gitbook.io) on push to `main`. All packages are versioned and published in lockstep. See [CHANGELOG.md](CHANGELOG.md) for the release history.

<!-- /holocron:releases -->
