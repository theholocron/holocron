<!-- editorconfig-checker-disable-file -->

# icons — agent operating contract

`CLAUDE.md` is a symlink to this file. These rules apply to the icon packages in this folder (`@theholocron/symbolset-icons`, the data, and `@theholocron/icon-component`, the React component, formerly one package in the `theholocron/components` repo). Repo-wide rules are in the root
`AGENTS.md`. The group releases on its own version line, tags `icons-v*`.

- **No UI library, and the data has no React.** `symbolset-icons` holds the outlines, names and sprites generated from the
  licensed Symbolset fonts and imports nothing; `icon-component` draws them with React and depends on it. The group
  depends on nothing in `components/`, `adapters/` or `themes/`.
- **The generated sets are committed and are not edited by hand.** `src/generated` holds one folder per set. Change the
  generator and regenerate; the generator reads the licensed download only when it regenerates, so a checkout builds and
  tests from the committed files. Keep them byte for byte as generated: they are excluded from Prettier and the
  EditorConfig check, and Sentinel's formatting fix must not rewrite them.
- **The licence travels with the package.** Each set's `license.txt` ships in `LICENSES/<set>.txt`; copy it when a set is
  added. The package is not affiliated with Oak Studios.
- **Tests:** `symbolset-icons` runs the generator's tests in Node (`test:unit`); `icon-component` runs its stories and
  browser tests through `test:storybook`, because the repo's generic unit job installs no browser.
