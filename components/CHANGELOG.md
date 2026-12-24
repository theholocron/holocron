## [2.8.0](https://github.com/theholocron/holocron/compare/components-v2.7.0...components-v2.8.0) (2026-12-24)

### Features

* **theme-component:** add the theme picker, provider and system scheme handling ([#3460](https://github.com/theholocron/holocron/issues/3460)) ([e345468](https://github.com/theholocron/holocron/commit/e345468f7d598be51aac8d9d9c5b58b6ac9a7199)), references [#3436](https://github.com/theholocron/holocron/issues/3436) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3459](https://github.com/theholocron/holocron/issues/3459)

## [2.7.0](https://github.com/theholocron/holocron/compare/components-v2.6.3...components-v2.7.0) (2026-12-24)

### Features

* **icon-component:** add a React Native entry drawn with react-native-svg ([#3455](https://github.com/theholocron/holocron/issues/3455)) ([f0a777f](https://github.com/theholocron/holocron/commit/f0a777f998d04e9f513aa81393098a63dc38ad2f)), references [#3445](https://github.com/theholocron/holocron/issues/3445) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **tsconfig:** set noUncheckedIndexedAccess and noImplicitOverride in every preset ([#3431](https://github.com/theholocron/holocron/issues/3431)) ([539d937](https://github.com/theholocron/holocron/commit/539d937d40d5594df4847f7f960f4d536e5c8433)), closes [#3417](https://github.com/theholocron/holocron/issues/3417), references [#3430](https://github.com/theholocron/holocron/issues/3430) [#3430](https://github.com/theholocron/holocron/issues/3430)

### Chores

* type the repository for noUncheckedIndexedAccess and noImplicitOverride ([#3430](https://github.com/theholocron/holocron/issues/3430)) ([a8adf34](https://github.com/theholocron/holocron/commit/a8adf3460fb3ca57420de1fd2168c8bc86c6f552)), references [#3417](https://github.com/theholocron/holocron/issues/3417)

## [2.6.3](https://github.com/theholocron/holocron/compare/components-v2.6.2...components-v2.6.3) (2026-12-18)

### Chores

* **deps:** bump storybook from 10.6.10 to 11.0.5 ([#3327](https://github.com/theholocron/holocron/issues/3327)) ([d44da8a](https://github.com/theholocron/holocron/commit/d44da8a0aeb8aab59cb0dd3dcbcf6f732f25e228))

## [2.6.2](https://github.com/theholocron/holocron/compare/components-v2.6.1...components-v2.6.2) (2026-12-18)

### Bug Fixes

* **release:** 🐛 stop a release committing .next and make the deploy-app tests hermetic ([#3365](https://github.com/theholocron/holocron/issues/3365)) ([e87e7cd](https://github.com/theholocron/holocron/commit/e87e7cdf1d8dd39dde605a9661a556b26250228a)), references [#3267](https://github.com/theholocron/holocron/issues/3267) [#3267](https://github.com/theholocron/holocron/issues/3267)

## [2.6.1](https://github.com/theholocron/holocron/compare/components-v2.6.0...components-v2.6.1) (2026-12-17)

### Bug Fixes

* **sentinel:** raise the bundle size limit to 850KB ([#3360](https://github.com/theholocron/holocron/issues/3360)) ([6cf3cec](https://github.com/theholocron/holocron/commit/6cf3cec048bd9e13be810869b1069d1b6c212207))

## [2.6.0](https://github.com/theholocron/holocron/compare/components-v2.5.0...components-v2.6.0) (2026-12-17)

### Features

* **cli:** deploy apps from git source with a generic reusable and approvals ([#3356](https://github.com/theholocron/holocron/issues/3356)) ([19f2608](https://github.com/theholocron/holocron/commit/19f260841fbd07f45d335304c41bcf8dcd082db9)), closes [#3355](https://github.com/theholocron/holocron/issues/3355), references [#3354](https://github.com/theholocron/holocron/issues/3354)

## [2.5.0](https://github.com/theholocron/holocron/compare/components-v2.4.1...components-v2.5.0) (2026-12-17)

### Features

* **eslint-config:** ✨ carry react-hooks, the React version setting and the next-env.d.ts ignore ([#3340](https://github.com/theholocron/holocron/issues/3340)) ([ee650ba](https://github.com/theholocron/holocron/commit/ee650bad8b0beb51a779ce3de254350ea1ac085c)), closes [#3339](https://github.com/theholocron/holocron/issues/3339)

### Documentation

* **specs:** archive the 18 specs whose work shipped ([#3296](https://github.com/theholocron/holocron/issues/3296)) ([90e1314](https://github.com/theholocron/holocron/commit/90e131469778d3d22a596f5c46329795ce80605c)), references [#3269](https://github.com/theholocron/holocron/issues/3269)

### CI

* **security:** make betterleaks the required secret scan and remove gitleaks ([#3308](https://github.com/theholocron/holocron/issues/3308)) ([5159943](https://github.com/theholocron/holocron/commit/5159943d94b814bf009970fb7ccce087a46d59c0)), closes [#1573](https://github.com/theholocron/holocron/issues/1573), references [#1573](https://github.com/theholocron/holocron/issues/1573) [#1573](https://github.com/theholocron/holocron/issues/1573)

## [2.4.1](https://github.com/theholocron/holocron/compare/components-v2.4.0...components-v2.4.1) (2026-12-15)

### Bug Fixes

* scan:secrets reports files git ignores, so the pre-push hook fails after a local build ([#3295](https://github.com/theholocron/holocron/issues/3295)) ([d20ba29](https://github.com/theholocron/holocron/commit/d20ba29866fabfd805402a56141c6fe6073115fa)), closes [#3292](https://github.com/theholocron/holocron/issues/3292), references [#3292](https://github.com/theholocron/holocron/issues/3292)

## [2.4.0](https://github.com/theholocron/holocron/compare/components-v2.3.0...components-v2.4.0) (2026-12-13)

### Features

* **components:** add a FullStory provider to bootstrap ([#3275](https://github.com/theholocron/holocron/issues/3275)) ([fdb1656](https://github.com/theholocron/holocron/commit/fdb1656211889a221785284ff473c7b9238eab61)), references [#3225](https://github.com/theholocron/holocron/issues/3225)

### Chores

* **components:** 🔧 untrack the next build output again ([#3269](https://github.com/theholocron/holocron/issues/3269)) ([e66371c](https://github.com/theholocron/holocron/commit/e66371c8c10e1adf1d65df9eb5bf85acf163ce96)), references [#3267](https://github.com/theholocron/holocron/issues/3267) [#3266](https://github.com/theholocron/holocron/issues/3266)

## [2.3.0](https://github.com/theholocron/holocron/compare/components-v2.2.0...components-v2.3.0) (2026-12-13)

### Features

* **components:** ✨ add a sound toggle that follows the system ([#3265](https://github.com/theholocron/holocron/issues/3265)) ([809391e](https://github.com/theholocron/holocron/commit/809391e7f2e082728cff18156051fd53a9534923)), closes [#3263](https://github.com/theholocron/holocron/issues/3263)
* **components:** ✨ add Tamagui token props to the icon component ([#3268](https://github.com/theholocron/holocron/issues/3268)) ([3be6f01](https://github.com/theholocron/holocron/commit/3be6f016fae828fbf85eea03c6f279abe15874ba)), closes [#3264](https://github.com/theholocron/holocron/issues/3264)

### Bug Fixes

* **release:** 🐛 🚀 keep the release commit from adding .next build output ([#3267](https://github.com/theholocron/holocron/issues/3267)) ([148fd62](https://github.com/theholocron/holocron/commit/148fd6297911d3ae99e46aae98ad997b79685aeb)), closes [#3266](https://github.com/theholocron/holocron/issues/3266), references [#3254](https://github.com/theholocron/holocron/issues/3254)

## [2.2.0](https://github.com/theholocron/holocron/compare/components-v2.1.0...components-v2.2.0) (2026-12-13)

### Features

* **components:** add click sounds with Button Sounds ([#3262](https://github.com/theholocron/holocron/issues/3262)) ([89eccb3](https://github.com/theholocron/holocron/commit/89eccb3bce7abcb29bcabcd55dbee25e447413f4)), closes [#3229](https://github.com/theholocron/holocron/issues/3229), references [#3229](https://github.com/theholocron/holocron/issues/3229)

## [2.1.0](https://github.com/theholocron/holocron/compare/components-v2.0.1...components-v2.1.0) (2026-12-12)

### Features

* **icons:** split the icon data from the React component and move the component to components/ ([#3260](https://github.com/theholocron/holocron/issues/3260)) ([2654f90](https://github.com/theholocron/holocron/commit/2654f90af1775936235d5b269b596a95c63e423a)), closes [#3257](https://github.com/theholocron/holocron/issues/3257), references [#3257](https://github.com/theholocron/holocron/issues/3257)

## [2.0.1](https://github.com/theholocron/holocron/compare/components-v2.0.0...components-v2.0.1) (2026-12-12)

### Bug Fixes

* **templates:** drop the Chromatic projectId and release 1.3.13 ([#3259](https://github.com/theholocron/holocron/issues/3259)) ([b39a065](https://github.com/theholocron/holocron/commit/b39a065083217537225b7ed1335f2a28025e3b27)), closes [#3220](https://github.com/theholocron/holocron/issues/3220) [#3254](https://github.com/theholocron/holocron/issues/3254) [#3256](https://github.com/theholocron/holocron/issues/3256), references [#3255](https://github.com/theholocron/holocron/issues/3255)

### Documentation

* **repo:** 📚️ add a README to each group folder and AGENTS.md to the groups without one ([#3253](https://github.com/theholocron/holocron/issues/3253)) ([5a27e62](https://github.com/theholocron/holocron/commit/5a27e62f8bd2237cc2d1d0e9c0c3f556370fd0c4)), closes [#3251](https://github.com/theholocron/holocron/issues/3251), references [#3214](https://github.com/theholocron/holocron/issues/3214)

## [2.0.0](https://github.com/theholocron/holocron/compare/components-v1.7.0...components-v2.0.0) (2026-12-12)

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
