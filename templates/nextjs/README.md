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
workspace packages for the tools it ships.

<!-- /holocron:installation -->

## Development

<!-- holocron:development -->

| Script                | Command                                     | Same as                  |
| --------------------- | ------------------------------------------- | ------------------------ |
| `pnpm test`           | `holocron run test`                         | `holocron run test`      |
| `pnpm typecheck`      | `holocron run typecheck`                    | `holocron run typecheck` |
| `pnpm lint`           | `holocron run lint`                         | `holocron run lint`      |
| `pnpm build`          | `next build --webpack`                      | `holocron run build`     |
| `pnpm dev`            | `next dev --webpack`                        | —                        |
| `pnpm preview`        | `npx serve@latest out`                      | —                        |
| `pnpm start`          | `npx serve@latest out`                      | —                        |
| `pnpm test:coverage`  | `vitest run --project storybook --coverage` | —                        |
| `pnpm test:storybook` | `vitest run --project storybook --coverage` | —                        |
| `pnpm test:cypress`   | `cypress open`                              | —                        |
| `pnpm run audit`      | `knip`                                      | —                        |

<!-- /holocron:development -->

The tests (`pnpm test`) run in Chromium, which `pnpm install` does not download. Run `pnpm exec playwright install chromium` once.
`pnpm start` and `pnpm preview` serve the static export in `out/`; `pnpm preview` builds it with the sample's mock API (MSW) on.
A plain `pnpm build` leaves the mocks off, so set `NEXT_PUBLIC_API_MOCKING=enabled` to ship them.

## What's Included

| Tool                                                                  | Purpose                                       |
| --------------------------------------------------------------------- | --------------------------------------------- |
| [Next.js 16](https://nextjs.org)                                      | React framework with App Router               |
| [React 19](https://react.dev)                                         | UI framework                                  |
| [TypeScript](https://www.typescriptlang.org)                          | Type safety                                   |
| [Storybook](https://storybook.js.org)                                 | Component development and interaction testing |
| [Vitest](https://vitest.dev)                                          | Test runner with browser mode                 |
| [Playwright](https://playwright.dev)                                  | Browser automation for play tests             |
| [MSW](https://mswjs.io)                                               | API mocking                                   |
| [FullStory](https://developer.fullstory.com/browser/getting-started/) | Session recording, off until consent          |
| [ESLint](https://eslint.org)                                          | Linting                                       |
| [Stylelint](https://stylelint.io)                                     | CSS linting                                   |
| [Prettier](https://prettier.io)                                       | Formatting                                    |
| [semantic-release](https://semantic-release.gitbook.io)               | Automated releases                            |

## FullStory

`src/fullstory/` records sessions with FullStory and is off by default. Recording starts only when `NEXT_PUBLIC_FULLSTORY_ORG_ID` is set (see `.env.example`) and the person has agreed. Your own consent banner or settings page makes that call: `setConsent(true)` starts recording, `setConsent(false)` stops it. The SDK, `@fullstory/browser`, is loaded only after consent, and outside `production` (`NEXT_PUBLIC_ENVIRONMENT`) it runs in FullStory's `devMode`, which does not record. The component sends no user identity; to identify a signed-in user, send the opaque id only, and never secrets or health or financial data. The org id is public. The API key never belongs in this app. A region is part of the org id (`o-ABC123-eu1`); `NEXT_PUBLIC_FULLSTORY_HOST` is for a proxy of your own.

## Wiki

`fern/` holds the config of this repository's wiki (decisions, standards and specifications, written under `docs/wiki/`), so `holocron sync` and the `publish-wiki` workflow work in a new repository from the start. `new repo` renames its address after your repository; the Fern organization and the domain are the ones in `providers.wiki` of `holocron.config.ts`, so change them there if the wiki should live elsewhere.

## Releases

<!-- holocron:releases -->

Automated via [semantic-release](https://semantic-release.gitbook.io/semantic-release/).
See the [releases page](https://docs.theholocron.dev/nextjs-template/releases) and [CHANGELOG.md](./CHANGELOG.md).

<!-- /holocron:releases -->
