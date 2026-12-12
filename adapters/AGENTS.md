<!-- editorconfig-checker-disable-file -->

# adapters — agent operating contract

`CLAUDE.md` is a symlink to this file. These rules apply to the `holocron-adapter-<library>` packages in this folder
(today `@theholocron/holocron-adapter-tamagui`, formerly in the `theholocron/components` repo). Repo-wide rules are in
the root `AGENTS.md`. The group releases on its own version line, tags `adapters-v*`.

- **One adapter, one UI library.** An adapter turns the tokens in `themes/design-tokens` into the configuration of one
  UI library. Tamagui code lives only in the Tamagui adapter, and colours live only in the tokens.
- **Dependencies go one way**: `components` depends on `adapters`, `adapters` on `themes`. An adapter never imports from
  `components/`.
- `exports` point at `src/` in the workspace and at `dist/` in the tarball (`publishConfig.exports`, applied by
  `pnpm pack`), so nothing needs building before Storybook, Vitest or the demo apps.
