# CLI

The core infrastructure of Holocron: the command-line tool and the libraries it is built from. All five packages are public and release together with the repo-wide release (tags `v*`).

## What is in this folder

| Package                                 | Version | Published | What it is for                                                                                                                                                                                |
| --------------------------------------- | ------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@theholocron/astromech`](./astromech) | 6.0.0   | public    | The Holocron task runner — one task manifest drives `holocron run`, `holocron run ci`, the CI workflows, package.json scripts, linters, and required checks                                   |
| [`@theholocron/cli`](./cli)             | 6.0.0   | public    | The Holocron CLI - a pluggable, capability-based orchestrator for spinning up and operating software projects                                                                                 |
| [`@theholocron/dagobah`](./dagobah)     | 6.0.0   | public    | Local runtime pieces for a web-standard handler: serves it on loopback with its secrets from a 1Password Environment, supervises an app and its tunnel, and runs the GitHub App manifest flow |
| [`@theholocron/datapad`](./datapad)     | 6.0.0   | public    | Generic config-file loading for Holocron — discover, load (JSON/JS/TS/ESM/CJS), and merge `<name>.config.*` files with a typed defineConfig                                                   |
| [`@theholocron/kyber`](./kyber)         | 6.0.0   | public    | The reusable parts of a command-line tool: terminal output, prompts, the interactive menu, the update notifier, safe handling of tokens, a test harness and the global flags                  |

- [`cli/`](./cli) is the `holocron` binary, the runtime and the capability interfaces; its README is the command reference. Docs: [https://docs.theholocron.dev/holocron/cli/](https://docs.theholocron.dev/holocron/cli/).
- [`astromech/`](./astromech) turns the `tasks` array of the config into everything CI runs. Docs: [https://docs.theholocron.dev/holocron/astromech/](https://docs.theholocron.dev/holocron/astromech/).
- [`datapad/`](./datapad) loads and merges `holocron.config.*`. Docs: [https://docs.theholocron.dev/holocron/datapad/](https://docs.theholocron.dev/holocron/datapad/).
- [`dagobah/`](./dagobah) is the local development server and the two-process supervisor behind `holocron dev`. Docs: [https://docs.theholocron.dev/holocron/dagobah/](https://docs.theholocron.dev/holocron/dagobah/).
- [`kyber/`](./kyber) holds the reusable parts of a command-line tool (output, prompts, tokens, plugin loading, flags). Docs: [https://docs.theholocron.dev/holocron/kyber/](https://docs.theholocron.dev/holocron/kyber/).

## What goes here

Code that is part of the CLI's own runtime, or a library that only exists to build a CLI of this kind. Not here: a vendor integration ([`plugins/`](../plugins)), an HTTP client ([`clients/`](../clients)), a generic helper ([`utils/`](../utils)). Anything that can be automated belongs in this CLI. The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

Not a release group: `cli/*` and `plugins/*` are bumped together by the repo-wide release (tags `v*`). See "Releases" in the root `AGENTS.md`.

## Development

Run from the repository root after `./.humans/setup.sh`. Use pnpm only:

```bash
pnpm --filter @theholocron/cli run test:unit
pnpm --filter @theholocron/cli run typecheck
pnpm --filter @theholocron/cli run lint:code
pnpm --filter @theholocron/cli run build
```

The repository's own CI set is `pnpm exec holocron run ci` (needs a build first). Each package's folder layout and the one-function-per-file rule are in [`AGENTS.md`](./AGENTS.md).

## Dependencies

`kyber`, `datapad` and `dagobah` carry no Holocron names and sit under `cli` and `astromech`; `cli` depends on the others, and [`plugins/`](../plugins) depend on `cli`.
