# `@theholocron/cli-template`

<!-- holocron:description -->

A modern CLI template with pre-configured tools, best practices, and CI/CD setup for rapid project development.

<!-- /holocron:description -->

<!-- holocron:template-only -->

## Use this template

This section is for the moment you create a repository from this template. It is not in the repository you create.

### One command (recommended)

You need [Node.js](https://nodejs.org) 22 or later, [pnpm](https://pnpm.io) and the [GitHub CLI](https://cli.github.com), signed in once with `gh auth login`. From the folder where the new repository should live, run:

```bash
pnpm dlx @theholocron/cli new repo cli my-repo \
  --description "What my-repo does" \
  --homepage "https://my-repo.example.com" \
  --no-open-source
```

It creates `theholocron/my-repo` from this template, renames every `cli-template` reference, installs the packages, runs `holocron sync` (the workflows, hooks and settings files this template leaves out) and runs `holocron setup` (branch rules, labels and teams).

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
   git grep -n -e "cli-template" -e "<description>" -e "<homepage>"
   ```

   Replace `cli-template` with your repository's name, and fill in the description and the homepage.

3. Install the packages and generate the files this template leaves out (workflows, hooks and settings files):

   ```bash
   pnpm install
   pnpm exec holocron sync
   ```

4. Commit and push:

   ```bash
   git add -A
   git commit -s -m "chore: bootstrap from cli-template"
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

```bash
npm install --global @theholocron/cli-template
```

## Usage

```bash
cli-template --help

# Run a command
cli-template log

# Use with debug output
cli-template log --debug

# Use with verbose output
cli-template log --verbose
```

<!-- /holocron:installation -->

## Environment Variables

Copy `.env.example` to `.env` and configure as needed. Variables follow a two-level namespace cascade: `HOLOCRON_*` sets org-wide defaults, `CLI_TEMPLATE_*` overrides them per-tool. Replace both prefixes with your own when building on this template.

| Variable                    | Default | Description                                    |
| --------------------------- | ------- | ---------------------------------------------- |
| `CLI_TEMPLATE_DEBUG`        | `false` | Enable debug output                            |
| `CLI_TEMPLATE_VERBOSE`      | `false` | Enable verbose logging                         |
| `CLI_TEMPLATE_SENTRY_DSN`   | —       | Sentry DSN — enables error telemetry when set  |
| `CLI_TEMPLATE_NO_TELEMETRY` | —       | Set to any value to opt out of error telemetry |

## Development

<!-- holocron:development -->

```bash
pnpm build         # compile src/ → dist/
pnpm dev         # run via tsx (no build needed)
pnpm test          # run tests
pnpm test:coverage # run tests with coverage
pnpm typecheck     # type-check without emitting
pnpm lint          # run ESLint
```

<!-- /holocron:development -->

## What's Included

| Category          | Tool                                                                                         | Purpose                                                             |
| ----------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| **CLI framework** | [Yargs](https://yargs.js.org/)                                                               | Command routing, option parsing, env-var binding, auto-completion   |
| **Prompts**       | [Inquirer](https://github.com/SBoudrias/Inquirer.js)                                         | Interactive select, confirm, and search prompts                     |
| **Config**        | [Conf](https://github.com/sindresorhus/conf)                                                 | Persistent user preferences with JSON-schema validation             |
| **Logging**       | [Winston](https://github.com/winstonjs/winston)                                              | Structured file logging; terminal output via style utilities        |
| **Terminal UI**   | [Chalk](https://github.com/chalk/chalk) + [Ora](https://github.com/sindresorhus/ora)         | Colour output and spinners for long-running tasks                   |
| **Environment**   | [@theholocron/env-utils](https://github.com/theholocron/holocron/tree/alpha/utils/env-utils) | Namespace-scoped env var parsing with cascade priority              |
| **Updates**       | [update-notifier](https://github.com/yeoman/update-notifier)                                 | Prompts users to upgrade when a new version is published            |
| **Telemetry**     | [Sentry](https://sentry.io)                                                                  | Error tracking and command-level tracing; disabled until DSN is set |
| **Build**         | [tsdown](https://tsdown.dev/)                                                                | Compiles `src/cli.ts` → `dist/cli.mjs` with a Node.js shebang       |
| **CI/CD**         | GitHub Actions + semantic-release                                                            | Automated lint, test, typecheck, and publish on push to `main`      |

## Wiki

`fern/` holds the config of this repository's wiki (decisions, standards and specifications, written under `docs/wiki/`), so `holocron sync` and the `publish-wiki` workflow work in a new repository from the start. `new repo` renames its address after your repository; the Fern organization and the domain are the ones in `providers.wiki` of `holocron.config.ts`, so change them there if the wiki should live elsewhere.

## Releases

<!-- holocron:releases -->

Releases are automated via [semantic-release](https://semantic-release.gitbook.io) on push to `main`. See [CHANGELOG.md](CHANGELOG.md) for the release history.

<!-- /holocron:releases -->
