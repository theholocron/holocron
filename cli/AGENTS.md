<!-- editorconfig-checker-disable-file -->

# cli — agent operating contract

`CLAUDE.md` is a symlink to this file. These rules apply to the packages in this folder (`cli`, `astromech`, `datapad`,
`dagobah` and `kyber`). Repo-wide rules are in the root `AGENTS.md`, which also lists the CLI's architecture.

- **One function per file, types in `*.type.ts`.** An exported `interface` or `type` lives in `<name>.type.ts`. A module
  sits in a folder named after it, holding the implementation, its test and its type file, plus an `index.ts` barrel that
  re-exports both. Code outside the folder imports through the barrel; files inside import their siblings.
- **Barrels in `config/` and `plugin/`.** Code outside imports the directory's root `index.ts`; between those two
  directories use the specific folder barrels (`config/config/index.js`, `config-system.js`), or the root barrels make a
  runtime import cycle. `src/index.ts` keeps its own curated exports.
- **`astromech`** keeps its curated `config/` and `lint/` `index.ts` (the `./config` and `./lint` subpath exports).
- **`kyber` carries no Holocron names**: anything Holocron-specific (the prefix, the keyring, config paths) is bound in
  `cli/cli`, not here.
- **No third-party observability SDK is imported here**; go through `@theholocron/observability`.
- **Generated files are the same bytes whichever command writes them** (`holocron setup` and `holocron sync`): see the
  root `AGENTS.md`, and run `pnpm exec holocron probe generated check`.
- A public API or config shape change needs `cli/cli/README.md` updated.
