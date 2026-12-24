## [2.2.0](https://github.com/theholocron/holocron/compare/icons-v2.1.0...icons-v2.2.0) (2026-12-24)

### Features

* **tsconfig:** set noUncheckedIndexedAccess and noImplicitOverride in every preset ([#3431](https://github.com/theholocron/holocron/issues/3431)) ([539d937](https://github.com/theholocron/holocron/commit/539d937d40d5594df4847f7f960f4d536e5c8433)), closes [#3417](https://github.com/theholocron/holocron/issues/3417), references [#3430](https://github.com/theholocron/holocron/issues/3430) [#3430](https://github.com/theholocron/holocron/issues/3430)

### Chores

* type the repository for noUncheckedIndexedAccess and noImplicitOverride ([#3430](https://github.com/theholocron/holocron/issues/3430)) ([a8adf34](https://github.com/theholocron/holocron/commit/a8adf3460fb3ca57420de1fd2168c8bc86c6f552)), references [#3417](https://github.com/theholocron/holocron/issues/3417)

## [2.1.0](https://github.com/theholocron/holocron/compare/icons-v2.0.0...icons-v2.1.0) (2026-12-12)

### Features

* **icons:** split the icon data from the React component and move the component to components/ ([#3260](https://github.com/theholocron/holocron/issues/3260)) ([2654f90](https://github.com/theholocron/holocron/commit/2654f90af1775936235d5b269b596a95c63e423a)), closes [#3257](https://github.com/theholocron/holocron/issues/3257), references [#3257](https://github.com/theholocron/holocron/issues/3257)

### Documentation

* **repo:** 📚️ add a README to each group folder and AGENTS.md to the groups without one ([#3253](https://github.com/theholocron/holocron/issues/3253)) ([5a27e62](https://github.com/theholocron/holocron/commit/5a27e62f8bd2237cc2d1d0e9c0c3f556370fd0c4)), closes [#3251](https://github.com/theholocron/holocron/issues/3251), references [#3214](https://github.com/theholocron/holocron/issues/3214)

## [2.0.0](https://github.com/theholocron/holocron/compare/icons-v1.8.0...icons-v2.0.0) (2026-12-12)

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
