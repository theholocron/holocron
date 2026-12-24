<!-- editorconfig-checker-disable-file -->

# themes — agent operating contract

`CLAUDE.md` is a symlink to this file. These rules apply to the packages in this folder (`design-tokens`, `brand-kit` and
`docs-theme`). Repo-wide rules are in the root `AGENTS.md`. The group releases on its own version line, tags `themes-v*`.

- **`design-tokens` imports no UI library.** It is plain data (colour schemes, spacing, radius and type scales); a test
  checks `package.json` and the source for React, Tamagui or any other UI package. Colours live only here.
- **`brand-kit` imports no UI library and holds no brand values.** It is the shape (`BrandColors`, `defineBrand`, the
  asset registry builder); an app keeps its own colours and file names and calls it. It has no dependency on
  `design-tokens`.
- **Dependencies go one way**: `components` depends on `adapters`, `adapters` on `themes/design-tokens`. Nothing in this
  folder imports from `components/` or `adapters/`.
- **`docs-theme`** is a Starlight plugin; the docs sites and `@theholocron/astro-config` use it, so a change to it shows
  in the docs site of this repository.
- All three packages are public; each package README is its reference, and its page is under
  `docs/src/content/docs/themes/`.
