# theholocron/cli-adapter-template — agent operating contract

`CLAUDE.md` is a symlink to this file, so Claude, Codex, and every other agent
read the same rules. Put durable, repo-wide agent guidance here.

## What this repo is

<description>

## Architecture

- Single published npm package (`@theholocron/cli-adapter-template`) with a CLI binary.
- TypeScript source in `src/`, compiled to `dist/` via `tsdown`.
- Entry point: `src/cli.ts`.
- Tested with vitest, against a fake adapter (`src/__tests__/fake-registry.ts`); no test touches the network.

## Code patterns

- **Adapter pattern.** Each command is one file in `src/commands/` over an interface in `src/domain/X.ts` and its
  implementation in `src/adapters/X.ts`, registered in the `Adapters` factory in `src/config.ts`. Skip it for pure
  utility libraries where the swap risk is essentially zero.
- **Soft-skip over hard-fail** when a dependency is missing or optional, and make every step idempotent (check, then
  create; treat "already exists" / 409 as success).
- **`.env.example` is the contract.** The keys in it are the names the CLI reads; no hardcoded variable lists.
- **All output goes through `Io`** (`src/output.ts`); errors are the three in `src/domain/errors.ts`, mapped to exit
  codes in `src/run.ts`.

## Quality

- `pnpm build` — tsdown
- `pnpm test` — vitest
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm lint` — ESLint
