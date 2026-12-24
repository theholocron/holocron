# `@theholocron/cli-adapter-template`

<!-- holocron:description -->

A CLI template built on the adapter pattern: one command per file over a domain interface and an adapter, soft-skip when a dependency is missing, idempotent steps.

<!-- /holocron:description -->

<!-- holocron:template-only -->

## Use this template

This section is for the moment you create a repository from this template. It is not in the repository you create.

### One command (recommended)

You need [Node.js](https://nodejs.org) 22 or later, [pnpm](https://pnpm.io) and the [GitHub CLI](https://cli.github.com), signed in once with `gh auth login`. From the folder where the new repository should live, run:

```bash
pnpm dlx @theholocron/cli new repo cli-adapter my-repo \
  --description "What my-repo does" \
  --homepage "https://my-repo.example.com" \
  --no-open-source
```

It creates `theholocron/my-repo` from this template, renames every `cli-adapter-template` reference, installs the packages, runs `holocron sync` (the workflows, hooks and settings files this template leaves out) and runs `holocron setup` (branch rules, labels and teams).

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
   git grep -n -e "cli-adapter-template" -e "<description>" -e "<homepage>"
   ```

   Replace `cli-adapter-template` with your repository's name, and fill in the description and the homepage.

3. Install the packages and generate the files this template leaves out (workflows, hooks and settings files):

   ```bash
   pnpm install
   pnpm exec holocron sync
   ```

4. Commit and push:

   ```bash
   git add -A
   git commit -s -m "chore: bootstrap from cli-adapter-template"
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
npm install --global @theholocron/cli-adapter-template
```

## Usage

```bash
cli-adapter-template --help

# Create an item in the example registry unless it already exists
cli-adapter-template ensure item my-item

# The same, as JSON
cli-adapter-template ensure item my-item --json

# Fail, instead of skipping, when EXAMPLE_API_TOKEN is not set
cli-adapter-template ensure item my-item --require
```

<!-- /holocron:installation -->

## The adapter pattern

Each command is one file in `src/commands/`. It depends on a **domain interface** (`src/domain/registry.ts`) and never on a vendor; the **adapter** that implements the interface (`src/adapters/http-registry.ts`) is the only code that knows the vendor's API, and the **`Adapters` factory** (`src/config.ts`) is the one place that builds an adapter, lazily, from the environment variables it needs. A test swaps in a **fake adapter** (`src/__tests__/fake-registry.ts`), so no test touches the network.

```text
src/
  cli.ts                 bin entry: run(hideBin(process.argv))
  run.ts                 the yargs program; maps every domain error to an exit code
  config.ts              Adapters factory (reads the keys of .env.example)
  output.ts              Io (stdout, stderr, colours) and emit(); the one place that prints
  domain/
    errors.ts            ProviderApiError, NotFoundError, MissingConfigError
    registry.ts          the interface a command depends on
  adapters/
    http-registry.ts     the vendor implementation of the interface
  commands/
    ensure.ts            the example command: `ensure item <name>`
  __tests__/
    helpers.ts           captureIo(), stubFetch()
    fake-registry.ts     the in-memory fake adapter
    adapters.ts          adaptersWith(fake) and a throwing exit
```

Two rules every command follows, and the example command shows both:

- **Soft-skip over hard-fail.** A missing or optional dependency (here, `EXAMPLE_API_TOKEN` not set) skips the step with a note and exits 0. Offer `--require` for the caller who wants the same condition to fail (exit 2).
- **Idempotent steps.** Check, then create, and treat "already exists" as success: the lookup finds the item, or the create answers `409` because another run won the race. Running a command twice changes nothing the second time.

Exit codes (`src/run.ts`): `2` a missing environment variable, `3` something not found, `4` a provider API error, `1` anything else.

### Add a command

1. Write the interface the command needs in `src/domain/<thing>.ts` (add an error type to `src/domain/errors.ts` only if the three do not fit).
2. Implement it in `src/adapters/<vendor>.ts`: an options object with an injectable `fetch`, one private `request()` that throws `ProviderApiError` for every failure, narrow response shapes.
3. Add a getter to `Adapters` and `createAdapters()` in `src/config.ts`; it throws `MissingConfigError` for a missing variable. Add the variable to `.env.example`.
4. Write `src/commands/<verb>.ts` over `Adapters` and `Io`, and register it in `src/run.ts`.
5. Write a fake in `src/__tests__/` and test the command against it, plus the adapter against `stubFetch()`.

An HTTP client for a vendor the whole organization talks to belongs in `theholocron/holocron` (`clients/`), not in this repository.

## Environment Variables

Copy `.env.example` to `.env` and configure as needed. The keys in it are the names the CLI reads, and the values belong in 1Password. Replace the `EXAMPLE_` prefix with your vendor's.

| Variable            | Default                      | Description                                         |
| ------------------- | ---------------------------- | --------------------------------------------------- |
| `EXAMPLE_API_TOKEN` | -                            | Token of the example registry; unset skips the step |
| `EXAMPLE_API_URL`   | `https://api.example.com/v1` | Base URL of the registry API                        |

## Development

<!-- holocron:development -->

```bash
pnpm build         # compile src/ → dist/
pnpm dev           # run via tsx (no build needed)
pnpm test          # run tests
pnpm test:coverage # run tests with coverage
pnpm typecheck     # type-check without emitting
pnpm lint          # run ESLint
```

<!-- /holocron:development -->

## What's Included

| Category          | Tool                                                              | Purpose                                                            |
| ----------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| **CLI framework** | [Yargs](https://yargs.js.org/)                                    | Command routing, option parsing, auto-completion                   |
| **Pattern**       | Domain interface, adapter, `Adapters` factory, fake adapter, `Io` | Commands that test without a network and swap a vendor in one file |
| **Terminal**      | [Chalk](https://github.com/chalk/chalk)                           | Semantic colours behind `Io`                                       |
| **Build**         | [tsdown](https://tsdown.dev/)                                     | Compiles `src/cli.ts` to `dist/cli.mjs` with a Node.js shebang     |
| **Tests**         | [Vitest](https://vitest.dev/)                                     | Unit tests with coverage thresholds                                |
| **CI/CD**         | GitHub Actions + semantic-release                                 | Automated lint, test, typecheck, and publish on push to `main`     |

## Wiki

`fern/` holds the config of this repository's wiki (decisions, standards and specifications, written under `docs/wiki/`), so `holocron sync` and the `publish-wiki` workflow work in a new repository from the start. `new repo` renames its address after your repository; the Fern organization and the domain are the ones in `providers.wiki` of `holocron.config.ts`, so change them there if the wiki should live elsewhere.

## Releases

<!-- holocron:releases -->

Releases are automated via [semantic-release](https://semantic-release.gitbook.io) on push to `main`. See [CHANGELOG.md](CHANGELOG.md) for the release history.

<!-- /holocron:releases -->
