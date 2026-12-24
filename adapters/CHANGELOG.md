## [2.2.0](https://github.com/theholocron/holocron/compare/adapters-v2.1.0...adapters-v2.2.0) (2026-12-24)

### Features

* **holocron-adapter-tamagui:** build a theme per scheme from a list of packs ([#3459](https://github.com/theholocron/holocron/issues/3459)) ([a3b9b1a](https://github.com/theholocron/holocron/commit/a3b9b1a32228ca0d55700d018525ccef17612a9f)), references [#3435](https://github.com/theholocron/holocron/issues/3435) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3458](https://github.com/theholocron/holocron/issues/3458)
* **theme-component:** add the theme picker, provider and system scheme handling ([#3460](https://github.com/theholocron/holocron/issues/3460)) ([e345468](https://github.com/theholocron/holocron/commit/e345468f7d598be51aac8d9d9c5b58b6ac9a7199)), references [#3436](https://github.com/theholocron/holocron/issues/3436) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3459](https://github.com/theholocron/holocron/issues/3459)

## [2.1.0](https://github.com/theholocron/holocron/compare/adapters-v2.0.0...adapters-v2.1.0) (2026-12-17)

### Features

* **eslint-config:** ✨ carry react-hooks, the React version setting and the next-env.d.ts ignore ([#3340](https://github.com/theholocron/holocron/issues/3340)) ([ee650ba](https://github.com/theholocron/holocron/commit/ee650bad8b0beb51a779ce3de254350ea1ac085c)), closes [#3339](https://github.com/theholocron/holocron/issues/3339)

### Documentation

* **repo:** 📚️ add a README to each group folder and AGENTS.md to the groups without one ([#3253](https://github.com/theholocron/holocron/issues/3253)) ([5a27e62](https://github.com/theholocron/holocron/commit/5a27e62f8bd2237cc2d1d0e9c0c3f556370fd0c4)), closes [#3251](https://github.com/theholocron/holocron/issues/3251), references [#3214](https://github.com/theholocron/holocron/issues/3214)

## [2.0.0](https://github.com/theholocron/holocron/compare/adapters-v1.7.0...adapters-v2.0.0) (2026-12-12)

### ⚠ BREAKING CHANGES

* **components:** adapters and icons. Nothing in them is breaking: the major
  aligns their version line with the components. The adapter publishes the
  same export layout as 1.7.0 and the icons the same entries as 1.8.0, each set
  with its licence in LICENSES.
* **components:** components. The move from Mantine to Tamagui, which shipped
  across the minor releases 1.3.0 to 1.7.0, is declared a major. Coming from
  1.2.x or earlier: @mantine/core and @mantine/hooks are no longer peer
  dependencies of display, forms, interaction and page, which need tamagui ^3
  (and @tabler/icons-react ^3); MantineProvider is replaced by a
  TamaguiProvider whose configuration has the themes primary, success, danger,
  primaryText, dangerText and brand and the space tokens sm, md and xl; the
  exported prop types extend Tamagui's instead of Mantine's (AddRow and
  AddButton take variant "outlined" or "quiet", icon in place of leftSection
  and width in place of fullWidth, and lose loading; DeleteRow and
  AddAdditional take stack props, alignItems in place of align); Rando's
  component prop is a tag name or a component; Select in forms is rebuilt on
  the ARIA combobox pattern and its props no longer extend Mantine's
  ComboboxProps (position, transitionProps, store and onOptionSubmit are gone,
  the list always opens below the input). Nothing changes for 1.7.0.

### Features

* **components:** 💥 ✨ declare the Mantine to Tamagui move a major and align the UI groups at 2.0.0 ([#3223](https://github.com/theholocron/holocron/issues/3223)) ([d4366f7](https://github.com/theholocron/holocron/commit/d4366f7491f05ae10da3a8ca15890504cbf37839)), references [#3214](https://github.com/theholocron/holocron/issues/3214)
