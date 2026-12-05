# `@theholocron/nextjs-template`

<!-- holocron:description -->

A modern NextJS template with pre-configured tools, best practices, and CI/CD setup for rapid application development.

<!-- /holocron:description -->

<!-- holocron:template-only -->

## Use this template

This section is for the moment you create a repository from this template. It is not in the repository you create.

### One command (recommended)

You need [Node.js](https://nodejs.org) 22 or later, [pnpm](https://pnpm.io) and the [GitHub CLI](https://cli.github.com), signed in once with `gh auth login`. From the folder where the new repository should live, run:

```bash
pnpm dlx @theholocron/cli new repo nextjs my-repo \
  --description "What my-repo does" \
  --homepage "https://my-repo.example.com" \
  --no-open-source
```

It creates `theholocron/my-repo` from this template, renames every `nextjs-template` reference, installs the packages, runs `holocron sync` (the workflows, hooks and settings files this template leaves out) and runs `holocron setup` (branch rules, labels and teams).

- The repository is public unless you pass `--no-open-source`, as above.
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
   git grep -n -e "nextjs-template" -e "<description>" -e "<homepage>"
   ```

   Replace `nextjs-template` with your repository's name, and fill in the description and the homepage.

3. Install the packages and generate the files this template leaves out (workflows, hooks and settings files):

   ```bash
   pnpm install
   pnpm exec holocron sync
   ```

4. Commit and push:

   ```bash
   git add -A
   git commit -s -m "chore: bootstrap from nextjs-template"
   git push
   ```

5. Apply the repository settings (this needs the tokens above):

   ```bash
   pnpm exec holocron setup
   ```

6. Delete this section, down to its closing comment, from the README.

<!-- /holocron:template-only -->

<!-- holocron:installation -->

## Installation

This repository is a workspace root — it is not published. See the
packages under [`packages/`](./packages) for the tools it ships.

<!-- /holocron:installation -->

## Development

<!-- holocron:development -->

| Script                | Command                                                                                                        |
| --------------------- | -------------------------------------------------------------------------------------------------------------- |
| `pnpm build`          | `next build --webpack`                                                                                         |
| `pnpm dev`            | `next dev --webpack`                                                                                           |
| `pnpm preview`        | `npx serve@latest out`                                                                                         |
| `pnpm start`          | `next start`                                                                                                   |
| `pnpm lint`           | `docker run -e LOG_LEVEL=DEBUG -e RUN_LOCAL=true -v .:/tmp/lint --rm ghcr.io/super-linter/super-linter:latest` |
| `pnpm test`           | `vitest`                                                                                                       |
| `pnpm test:coverage`  | `vitest run --project storybook --coverage`                                                                    |
| `pnpm test:storybook` | `vitest run --project storybook --coverage`                                                                    |
| `pnpm test:cypress`   | `cypress open`                                                                                                 |
| `pnpm typecheck`      | `tsc --noEmit`                                                                                                 |
| `pnpm audit`          | `knip`                                                                                                         |

<!-- /holocron:development -->

## What's Included

| Tool                                                    | Purpose                                       |
| ------------------------------------------------------- | --------------------------------------------- |
| [Next.js 16](https://nextjs.org)                        | React framework with App Router               |
| [React 19](https://react.dev)                           | UI framework                                  |
| [TypeScript](https://www.typescriptlang.org)            | Type safety                                   |
| [Storybook](https://storybook.js.org)                   | Component development and interaction testing |
| [Vitest](https://vitest.dev)                            | Test runner with browser mode                 |
| [Playwright](https://playwright.dev)                    | Browser automation for play tests             |
| [MSW](https://mswjs.io)                                 | API mocking                                   |
| [ESLint](https://eslint.org)                            | Linting                                       |
| [Stylelint](https://stylelint.io)                       | CSS linting                                   |
| [Prettier](https://prettier.io)                         | Formatting                                    |
| [semantic-release](https://semantic-release.gitbook.io) | Automated releases                            |

## Releases

<!-- holocron:releases -->

Automated via [semantic-release](https://semantic-release.gitbook.io/semantic-release/).
See the [releases page](https://docs.theholocron.dev/nextjs-template/releases) and [CHANGELOG.md](./CHANGELOG.md).

<!-- /holocron:releases -->
