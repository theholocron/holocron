## [9.3.0](https://github.com/theholocron/holocron/compare/configs-v9.2.2...configs-v9.3.0) (2026-12-24)

### Features

* **tsconfig:** set noUncheckedIndexedAccess and noImplicitOverride in every preset ([#3431](https://github.com/theholocron/holocron/issues/3431)) ([539d937](https://github.com/theholocron/holocron/commit/539d937d40d5594df4847f7f960f4d536e5c8433)), closes [#3417](https://github.com/theholocron/holocron/issues/3417), references [#3430](https://github.com/theholocron/holocron/issues/3430) [#3430](https://github.com/theholocron/holocron/issues/3430)

### Chores

* type the repository for noUncheckedIndexedAccess and noImplicitOverride ([#3430](https://github.com/theholocron/holocron/issues/3430)) ([a8adf34](https://github.com/theholocron/holocron/commit/a8adf3460fb3ca57420de1fd2168c8bc86c6f552)), references [#3417](https://github.com/theholocron/holocron/issues/3417)

## [9.2.2](https://github.com/theholocron/holocron/compare/configs-v9.2.1...configs-v9.2.2) (2026-12-18)

### Chores

* **deps:** bump storybook from 10.6.10 to 11.0.5 ([#3327](https://github.com/theholocron/holocron/issues/3327)) ([d44da8a](https://github.com/theholocron/holocron/commit/d44da8a0aeb8aab59cb0dd3dcbcf6f732f25e228))

## [9.2.1](https://github.com/theholocron/holocron/compare/configs-v9.2.0...configs-v9.2.1) (2026-12-18)

### Bug Fixes

* **release:** 🐛 stop a release committing .next and make the deploy-app tests hermetic ([#3365](https://github.com/theholocron/holocron/issues/3365)) ([e87e7cd](https://github.com/theholocron/holocron/commit/e87e7cdf1d8dd39dde605a9661a556b26250228a)), references [#3267](https://github.com/theholocron/holocron/issues/3267) [#3267](https://github.com/theholocron/holocron/issues/3267)

## [9.2.0](https://github.com/theholocron/holocron/compare/configs-v9.1.3...configs-v9.2.0) (2026-12-17)

### Features

* **eslint-config:** ✨ carry react-hooks, the React version setting and the next-env.d.ts ignore ([#3340](https://github.com/theholocron/holocron/issues/3340)) ([ee650ba](https://github.com/theholocron/holocron/commit/ee650bad8b0beb51a779ce3de254350ea1ac085c)), closes [#3339](https://github.com/theholocron/holocron/issues/3339)

## [9.1.3](https://github.com/theholocron/holocron/compare/configs-v9.1.2...configs-v9.1.3) (2026-12-13)

### Bug Fixes

* **release:** 🐛 🚀 keep the release commit from adding .next build output ([#3267](https://github.com/theholocron/holocron/issues/3267)) ([148fd62](https://github.com/theholocron/holocron/commit/148fd6297911d3ae99e46aae98ad997b79685aeb)), closes [#3266](https://github.com/theholocron/holocron/issues/3266), references [#3254](https://github.com/theholocron/holocron/issues/3254)

### Documentation

* **repo:** 📚️ add a README to each group folder and AGENTS.md to the groups without one ([#3253](https://github.com/theholocron/holocron/issues/3253)) ([5a27e62](https://github.com/theholocron/holocron/commit/5a27e62f8bd2237cc2d1d0e9c0c3f556370fd0c4)), closes [#3251](https://github.com/theholocron/holocron/issues/3251), references [#3214](https://github.com/theholocron/holocron/issues/3214)

### Chores

* **adapters:** 🔧 move the Tamagui adapter in from theholocron/components ([#3217](https://github.com/theholocron/holocron/issues/3217)) ([f7b6f0d](https://github.com/theholocron/holocron/commit/f7b6f0dcc4fb68742e44582f4f4cd341b6a07ac7)), references [#3214](https://github.com/theholocron/holocron/issues/3214)
* **icons:** move the icon sets in from theholocron/components ([#3218](https://github.com/theholocron/holocron/issues/3218)) ([79782d4](https://github.com/theholocron/holocron/commit/79782d41bacc42ea6bc6e278feb5d0d28f4fc8bb)), references [#3214](https://github.com/theholocron/holocron/issues/3214)
* **themes:** 🔧 move the design tokens in from theholocron/components ([#3216](https://github.com/theholocron/holocron/issues/3216)) ([a626128](https://github.com/theholocron/holocron/commit/a626128fe3a54b91fbc6082465753e339abaf23b)), references [#3214](https://github.com/theholocron/holocron/issues/3214)

## [9.1.2](https://github.com/theholocron/holocron/compare/configs-v9.1.1...configs-v9.1.2) (2026-12-09)

### Bug Fixes

* **configs:** drop all: false from the shared vitest coverage object ([#3151](https://github.com/theholocron/holocron/issues/3151)) ([940cf23](https://github.com/theholocron/holocron/commit/940cf2356321f3d201b2d4bf6132542df7f160f6)), closes [#3142](https://github.com/theholocron/holocron/issues/3142), references [#3142](https://github.com/theholocron/holocron/issues/3142)

## [9.1.1](https://github.com/theholocron/holocron/compare/configs-v9.1.0...configs-v9.1.1) (2026-12-08)

### Bug Fixes

* **utils:** exports of six utils name the files the build writes, and the build checks them ([#3137](https://github.com/theholocron/holocron/issues/3137)) ([3dae298](https://github.com/theholocron/holocron/commit/3dae2983082656e58d441609edfb2b48d376ffb0)), references [#3136](https://github.com/theholocron/holocron/issues/3136)

## [9.1.0](https://github.com/theholocron/holocron/compare/configs-v9.0.0...configs-v9.1.0) (2026-12-05)

### Features

* **templates:** conform base, cli, react, nextjs and monorepo templates ([#2940](https://github.com/theholocron/holocron/issues/2940)) ([5fbc4da](https://github.com/theholocron/holocron/commit/5fbc4da89a9d324195eff3ab511dbaa7ea4bfc3a)), references [#2936](https://github.com/theholocron/holocron/issues/2936)

## [9.0.0](https://github.com/theholocron/holocron/compare/configs-v8.9.0...configs-v9.0.0) (2026-12-03)

### ⚠ BREAKING CHANGES

* the task vocabulary is the flat verb-first one (typecheck, test:unit, lint:code, deploy-preview, ...) and the
  dotted names (verification.unitTests, sourceQuality.staticAnalysis, ...) are deprecated aliases; capabilities and the config
  loader changed with the task manifest rename ([#442](https://github.com/theholocron/holocron/issues/442)). The shareable config packages are TypeScript built with tsdown
  ([#242](https://github.com/theholocron/holocron/issues/242)), the tsconfig package drops the node14, node18 and node-next presets for node-lts ([#218](https://github.com/theholocron/holocron/issues/218)) and the configs were
  modernised ([#213](https://github.com/theholocron/holocron/issues/213)). @theholocron/semantic-release-config needs semantic-release 26, @semantic-release/release-notes-generator 15
  and conventional-changelog-conventionalcommits 10. The docs preset declares the coverage provider, so a repo that spreads it
  needs @theholocron/holocron-plugin-codecov and `coverage` in the organization's holocron_capabilities property. A repo can
  write its required checks in repo.requiredChecks and drop the ci aggregate with ci.aggregate none. Every package line
  moves to a new major.

### Features

* 🚀 promote alpha to main for 5.0.0 ([#2651](https://github.com/theholocron/holocron/issues/2651)) ([30afe59](https://github.com/theholocron/holocron/commit/30afe593b8d873803976f4010da27ad3b61729cf)), references [#1101](https://github.com/theholocron/holocron/issues/1101) [#442](https://github.com/theholocron/holocron/issues/442) [#242](https://github.com/theholocron/holocron/issues/242) [#218](https://github.com/theholocron/holocron/issues/218) [#213](https://github.com/theholocron/holocron/issues/213)

### Chores

* 🧹 revert the 1.0.0 bumps left by the first 5.0.0 release run ([#2895](https://github.com/theholocron/holocron/issues/2895)) ([817feae](https://github.com/theholocron/holocron/commit/817feaec243c5b3610f8e939b8f9cabd66144589))
* **release:** configs 1.0.0 [skip ci] ([cf22fb3](https://github.com/theholocron/holocron/commit/cf22fb3070048400005fc865bba0005c3a5a8f75))

## [8.9.0-alpha.25](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.24...configs-v8.9.0-alpha.25) (2026-12-03)

### Bug Fixes

* **deps:** 🐛 require storybook 10 in vitest-config and drop storybook 9 ([#2885](https://github.com/theholocron/holocron/issues/2885)) ([b51aa01](https://github.com/theholocron/holocron/commit/b51aa01054637cddc0cb471461e81806297def2b)), references [#2873](https://github.com/theholocron/holocron/issues/2873)

## [8.9.0-alpha.24](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.23...configs-v8.9.0-alpha.24) (2026-11-28)

### Bug Fixes

* 🐛 close the open CodeQL alerts ([#2654](https://github.com/theholocron/holocron/issues/2654)) ([d3a4090](https://github.com/theholocron/holocron/commit/d3a40901d05078fd53d8deb29e454d201e76488f)), references [#2651](https://github.com/theholocron/holocron/issues/2651)

## [8.9.0-alpha.23](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.22...configs-v8.9.0-alpha.23) (2026-11-26)

### Bug Fixes

* 🐛 make the release notes work with semantic-release 26 ([#2641](https://github.com/theholocron/holocron/issues/2641)) ([6afb215](https://github.com/theholocron/holocron/commit/6afb21528705ce56feefa32b39fb5fd2e0618a48)), references [#2426](https://github.com/theholocron/holocron/issues/2426)

## [8.9.0-alpha.22](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.21...configs-v8.9.0-alpha.22) (2026-11-22)

### Chores

* **deps:** bump typescript from 5.9.3 to 6.0.3 ([#2393](https://github.com/theholocron/holocron/issues/2393)) ([7510fca](https://github.com/theholocron/holocron/commit/7510fca64c44e23b10c1c0009dc0f1ba3c86a774))

## [8.9.0-alpha.21](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.20...configs-v8.9.0-alpha.21) (2026-11-18)

### Bug Fixes

* **vitest-config:** 🐛 leave src/testing.ts out of the library bundle's coverage ([#2371](https://github.com/theholocron/holocron/issues/2371)) ([5cd42f7](https://github.com/theholocron/holocron/commit/5cd42f74f46b6bbd026b9c34d69d962fc44271f0)), closes [#1347](https://github.com/theholocron/holocron/issues/1347)

## [8.9.0-alpha.20](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.19...configs-v8.9.0-alpha.20) (2026-11-17)

### Bug Fixes

* **eslint-config:** 🐛 say what the type-aware parse error means and how to clear it ([#2328](https://github.com/theholocron/holocron/issues/2328)) ([1a85964](https://github.com/theholocron/holocron/commit/1a85964f776590d4ad05e3ccda063389f70f7071))

## [8.9.0-alpha.19](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.18...configs-v8.9.0-alpha.19) (2026-11-17)

### Features

* **eslint-config:** ✨ type-aware rules, and fix this repo to pass them ([#2313](https://github.com/theholocron/holocron/issues/2313)) ([bfaa45a](https://github.com/theholocron/holocron/commit/bfaa45af3bffadb3398d8fa5af3ce5cd29d40a95)), closes [#851](https://github.com/theholocron/holocron/issues/851) [#851](https://github.com/theholocron/holocron/issues/851) [#1021](https://github.com/theholocron/holocron/issues/1021)

### Chores

* **release:** configs 8.9.0-alpha.19 [skip ci] ([c94879d](https://github.com/theholocron/holocron/commit/c94879d58d5e250f144109aa03037c2f830c2830))

## [8.9.0-alpha.19](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.18...configs-v8.9.0-alpha.19) (2026-11-17)

### Features

* **eslint-config:** ✨ type-aware rules, and fix this repo to pass them ([#2313](https://github.com/theholocron/holocron/issues/2313)) ([bfaa45a](https://github.com/theholocron/holocron/commit/bfaa45af3bffadb3398d8fa5af3ce5cd29d40a95)), closes [#851](https://github.com/theholocron/holocron/issues/851) [#851](https://github.com/theholocron/holocron/issues/851) [#1021](https://github.com/theholocron/holocron/issues/1021)

## [8.9.0-alpha.18](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.17...configs-v8.9.0-alpha.18) (2026-11-16)

### Features

* **codecov:** ✨ check a repository's flags and components against its config ([#2237](https://github.com/theholocron/holocron/issues/2237)) ([ca187e1](https://github.com/theholocron/holocron/commit/ca187e1f425ae949623ce8810961440701972bc7)), closes [#2167](https://github.com/theholocron/holocron/issues/2167) [#2147](https://github.com/theholocron/holocron/issues/2147)

## [8.9.0-alpha.17](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.16...configs-v8.9.0-alpha.17) (2026-11-12)

### Refactoring

* **cli:** ♻️ add setup, upgrade, cleanup and apply ([#2119](https://github.com/theholocron/holocron/issues/2119)) ([b2d3e38](https://github.com/theholocron/holocron/commit/b2d3e381494b5c5a4a6e83068040c01b101da58a)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)

## [8.9.0-alpha.16](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.15...configs-v8.9.0-alpha.16) (2026-11-10)

### Bug Fixes

* **eslint-config:** 🐛 pin the es-builtins rule to the org node floor ([#2038](https://github.com/theholocron/holocron/issues/2038)) ([ea99638](https://github.com/theholocron/holocron/commit/ea99638db718bf30f2a47568cd465e4dc6732c5d))

## [8.9.0-alpha.15](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.14...configs-v8.9.0-alpha.15) (2026-11-09)

### Bug Fixes

* **configs:** 📝 name the docs sites in the astro-config README, to cut a configs release ([#1989](https://github.com/theholocron/holocron/issues/1989)) ([5719964](https://github.com/theholocron/holocron/commit/5719964a6c0a8fd22f57507150d96d1009e7fca4))

## [8.9.0-alpha.14](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.13...configs-v8.9.0-alpha.14) (2026-11-08)

### Features

* **env:** 🏷️ read the synced organization secrets by their HOLOCRON_ name first ([#1983](https://github.com/theholocron/holocron/issues/1983)) ([404e648](https://github.com/theholocron/holocron/commit/404e64864bd93cb8aa432852f8c893e8debdf7bc)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)

## [8.9.0-alpha.13](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.12...configs-v8.9.0-alpha.13) (2026-11-08)

### Features

* **tsdown-config:** ✨ let a package set its own bundle-size limit ([#1961](https://github.com/theholocron/holocron/issues/1961)) ([5f0dcd6](https://github.com/theholocron/holocron/commit/5f0dcd6a589607289a57325d1d2041898f6c36b2)), closes [holocron#762](https://github.com/theholocron/holocron/issues/762) [holocron#922](https://github.com/theholocron/holocron/issues/922) [#1950](https://github.com/theholocron/holocron/issues/1950)

## [8.9.0-alpha.12](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.11...configs-v8.9.0-alpha.12) (2026-11-08)

### Bug Fixes

* **vitest-config:** 🐛 give process-spawning tests a budget that survives a loaded machine ([#1924](https://github.com/theholocron/holocron/issues/1924)) ([c868060](https://github.com/theholocron/holocron/commit/c86806095b9c4011ce82500f66c1cc32e9e115b2)), closes [#1903](https://github.com/theholocron/holocron/issues/1903)

## [8.9.0-alpha.11](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.10...configs-v8.9.0-alpha.11) (2026-11-07)

### Refactoring

* **config:** ♻️ one source for the org slug and .github coordinates ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1897](https://github.com/theholocron/holocron/issues/1897)) ([2e767a5](https://github.com/theholocron/holocron/commit/2e767a531c5465a58bcfab47d24e452e153afe3f))

## [8.9.0-alpha.10](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.9...configs-v8.9.0-alpha.10) (2026-11-07)

### Bug Fixes

* **vitest-config:** 🐛 give each package its own module cache ([#1900](https://github.com/theholocron/holocron/issues/1900)) ([01afe1d](https://github.com/theholocron/holocron/commit/01afe1d616eb75153629f82fa4a961d7e5feaa41))

### Chores

* **env:** 🔒 read env through env-utils lookup, enable noProcessEnv ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1872](https://github.com/theholocron/holocron/issues/1872)) ([25ba866](https://github.com/theholocron/holocron/commit/25ba8667d1054686edb17ce3ceea0c82f8236ac7))

## [8.9.0-alpha.9](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.8...configs-v8.9.0-alpha.9) (2026-11-07)

### Refactoring

* **cli:** 🔐 read monitoring and vite-config env through the credential chain ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1850](https://github.com/theholocron/holocron/issues/1850)) ([7827537](https://github.com/theholocron/holocron/commit/78275378426988c94235a1d323133409081f1e68)), closes [#1849](https://github.com/theholocron/holocron/issues/1849)

## [8.9.0-alpha.8](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.7...configs-v8.9.0-alpha.8) (2026-11-03)

### Refactoring

* **repo:** ♻️ rename scripts and tasks across this monorepo to the flat ids ([#1646](https://github.com/theholocron/holocron/issues/1646)) ([62f97fe](https://github.com/theholocron/holocron/commit/62f97feec78ebf614e18ffff53eebaa030cfd220)), closes [#1617](https://github.com/theholocron/holocron/issues/1617) [#1617](https://github.com/theholocron/holocron/issues/1617)

## [8.9.0-alpha.7](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.6...configs-v8.9.0-alpha.7) (2026-11-02)

### Refactoring

* **release:** ♻️ move groupReleaseConfig into semantic-release-config ([#1558](https://github.com/theholocron/holocron/issues/1558)) ([f11b63c](https://github.com/theholocron/holocron/commit/f11b63c5558115426c4afb0c9e3d3574a1e071d6)), closes [#1246](https://github.com/theholocron/holocron/issues/1246) [#1592](https://github.com/theholocron/holocron/issues/1592) [#1576](https://github.com/theholocron/holocron/issues/1576)

### Documentation

* 📝 clear the alex inclusive-language hits across the markdown ([#1559](https://github.com/theholocron/holocron/issues/1559)) ([573580e](https://github.com/theholocron/holocron/commit/573580ee02d288ce5184d69ee8cc09acbdb95042)), closes [#1263](https://github.com/theholocron/holocron/issues/1263) [#868](https://github.com/theholocron/holocron/issues/868) [#1311](https://github.com/theholocron/holocron/issues/1311) [#1354](https://github.com/theholocron/holocron/issues/1354)

## [8.9.0-alpha.6](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.5...configs-v8.9.0-alpha.6) (2026-11-02)

### Features

* **docs:** 📚 measure every package export, not only the root ([#1531](https://github.com/theholocron/holocron/issues/1531)) ([#1555](https://github.com/theholocron/holocron/issues/1555)) ([ac983a2](https://github.com/theholocron/holocron/commit/ac983a26faaacba3bb8980dd8c98c8677c5ab649))

## [8.9.0-alpha.5](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.4...configs-v8.9.0-alpha.5) (2026-11-01)

### Features

* **astro-config:** ✨ add skipErrorChecking to apiReference ([#1510](https://github.com/theholocron/holocron/issues/1510)) ([9257051](https://github.com/theholocron/holocron/commit/9257051b2092ac7a90254793459dd68293e88aaf)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)

### Documentation

* **array-utils:** 📝 generate the API reference from TSDoc ([#1374](https://github.com/theholocron/holocron/issues/1374)) ([13e2205](https://github.com/theholocron/holocron/commit/13e2205f3e4b2fdaeed21cc4d4fd4ef2462a1d49)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)
* **configs:** 📝 document the shareable config packages with TSDoc ([#1492](https://github.com/theholocron/holocron/issues/1492)) ([1b95008](https://github.com/theholocron/holocron/commit/1b950081f05d5c92ed7811060229629f446ba450))

## [8.9.0-alpha.4](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.3...configs-v8.9.0-alpha.4) (2026-10-31)

### Bug Fixes

* **configs:** 🐛 label released issues "released" on every branch ([#1470](https://github.com/theholocron/holocron/issues/1470)) ([0ec442d](https://github.com/theholocron/holocron/commit/0ec442d549e841d64f10fee861f1461d329d2e48)), closes [#1469](https://github.com/theholocron/holocron/issues/1469) [#1162](https://github.com/theholocron/holocron/issues/1162)

### Documentation

* 📝 carry the per-repo agent rules into the monorepo groups ([#1425](https://github.com/theholocron/holocron/issues/1425)) ([77f60e1](https://github.com/theholocron/holocron/commit/77f60e19f321a76dddc23d4840a25855e2729fce)), closes [#1394](https://github.com/theholocron/holocron/issues/1394) [#1394](https://github.com/theholocron/holocron/issues/1394)
* 📝 update stale references to the archived repos and the old packages/ layout ([#1424](https://github.com/theholocron/holocron/issues/1424)) ([9858306](https://github.com/theholocron/holocron/commit/9858306ee93ba9282ff15a8f238bfb92c7c32861)), closes [#1217](https://github.com/theholocron/holocron/issues/1217) [#1395](https://github.com/theholocron/holocron/issues/1395)

### Chores

* **docs:** 🔧 point the docs site at docs.theholocron.dev/holocron and license it MIT ([#1428](https://github.com/theholocron/holocron/issues/1428)) ([8a67eab](https://github.com/theholocron/holocron/commit/8a67eab5705f48386e264bfec6d2ec5f349972e6))
* **platform:** ♻️ build every package from one root tsdown config ([#1375](https://github.com/theholocron/holocron/issues/1375)) ([d8e7a7d](https://github.com/theholocron/holocron/commit/d8e7a7dc87c377eefb2c7e5f29cbaed74f912666)), closes [#1364](https://github.com/theholocron/holocron/issues/1364)
* **platform:** 🗂️ organize the pnpm catalogs by group and add a who-uses-what report ([#1384](https://github.com/theholocron/holocron/issues/1384)) ([49246a3](https://github.com/theholocron/holocron/commit/49246a3ea3652a6db9539f947fd73a93c7c5370c)), closes [#1380](https://github.com/theholocron/holocron/issues/1380)

## [8.9.0-alpha.3](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.2...configs-v8.9.0-alpha.3) (2026-10-29)

### Features

* **astro-config:** ✨ add apiReference and a plugins option ([#1376](https://github.com/theholocron/holocron/issues/1376)) ([d926523](https://github.com/theholocron/holocron/commit/d926523ff19017620b6e6a9025f6058f970c707e)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)

### Documentation

* **agents:** 📝 point the repo map at the folders in this monorepo ([#1358](https://github.com/theholocron/holocron/issues/1358)) ([84cc3bc](https://github.com/theholocron/holocron/commit/84cc3bc6016c6a5277c964faa724780391f01c96)), closes [#1321](https://github.com/theholocron/holocron/issues/1321)

### Chores

* **configs:** 🔥 remove the per-package changelogs ([#1365](https://github.com/theholocron/holocron/issues/1365)) ([d40c0c2](https://github.com/theholocron/holocron/commit/d40c0c2b649355d27abe5a8d738d98e39b8151f0)), closes [#1364](https://github.com/theholocron/holocron/issues/1364)

## [8.9.0-alpha.2](https://github.com/theholocron/holocron/compare/configs-v8.9.0-alpha.1...configs-v8.9.0-alpha.2) (2026-10-29)

### Bug Fixes

* **devmoji-config:** 🐛 link the releases page of the monorepo ([#1324](https://github.com/theholocron/holocron/issues/1324)) ([c2157d8](https://github.com/theholocron/holocron/commit/c2157d86d1f3b07c07957eb8724214a508ab9045))

### Documentation

* **notes:** 🗂️ merge configs/.notes into the root and move the settled specs ([#1322](https://github.com/theholocron/holocron/issues/1322)) ([dd4642a](https://github.com/theholocron/holocron/commit/dd4642af6fb981a947e06ae203600404eb905bc2)), closes [#1288](https://github.com/theholocron/holocron/issues/1288) [#1271](https://github.com/theholocron/holocron/issues/1271) [#1272](https://github.com/theholocron/holocron/issues/1272) [#1051](https://github.com/theholocron/holocron/issues/1051) [#940](https://github.com/theholocron/holocron/issues/940) [#945](https://github.com/theholocron/holocron/issues/945) [#1010](https://github.com/theholocron/holocron/issues/1010) [#1321](https://github.com/theholocron/holocron/issues/1321)

## [8.9.0-alpha.1](https://github.com/theholocron/holocron/compare/configs-v8.8.2...configs-v8.9.0-alpha.1) (2026-10-29)

### Features

* **tsdown-config:** ✨ run the bundle-size guard from the library preset ([#1292](https://github.com/theholocron/holocron/issues/1292)) ([5ee215f](https://github.com/theholocron/holocron/commit/5ee215f1a23deb783398827ff0b3b97ec7bf3933)), closes [#762](https://github.com/theholocron/holocron/issues/762) [#1291](https://github.com/theholocron/holocron/issues/1291)

### Documentation

* **configs:** 📝 move the package pages into the docs site ([8a3122f](https://github.com/theholocron/holocron/commit/8a3122ffd21ac5ee40add30442902c77129815cc)), closes [#1210](https://github.com/theholocron/holocron/issues/1210)

### Chores

* **configs:** 🔧 adapt the imported packages to the workspace ([90faa5b](https://github.com/theholocron/holocron/commit/90faa5b1b8ec04b80baf14afc8ae1e549dc32478)), closes [#1210](https://github.com/theholocron/holocron/issues/1210)
* **configs:** 🔧 meet the stricter package.json rules where it is safe ([23bdc67](https://github.com/theholocron/holocron/commit/23bdc67499a20e22cb4ef12c9d7c2ff183d2e6e7))

## [8.8.2](https://github.com/theholocron/configs/compare/v8.8.1...v8.8.2) (2026-10-22)

### Bug Fixes

* 🐛 allow vitest 5 in vitest-config peer ranges ([#504](https://github.com/theholocron/configs/issues/504)) ([83b1012](https://github.com/theholocron/configs/commit/83b10128fa54015268a542e65b58e89667f45a04))

## [8.8.1](https://github.com/theholocron/configs/compare/v8.8.0...v8.8.1) (2026-10-20)

### Bug Fixes

* 🐛 adopt turbo.json inputs override for this repo's flat layout ([#502](https://github.com/theholocron/configs/issues/502)) ([ab234d8](https://github.com/theholocron/configs/commit/ab234d82eb73fab30df011252bd332b36e7bfb2c))

## [8.8.0](https://github.com/theholocron/configs/compare/v8.7.1...v8.8.0) (2026-10-17)

### Features

* ✨ move rollup-plugin-transform-template here under a new plugins directory ([#500](https://github.com/theholocron/configs/issues/500)) ([8d2528e](https://github.com/theholocron/configs/commit/8d2528e3f5aab63bca0eaca5833b30190d6a8f18))

## [8.7.1](https://github.com/theholocron/configs/compare/v8.7.0...v8.7.1) (2026-10-08)

### Bug Fixes

* **markdownlint-config:** 🐛 disable front-matter-title heuristic for MD025 ([#499](https://github.com/theholocron/configs/issues/499)) ([d77974f](https://github.com/theholocron/configs/commit/d77974f9d40ecff5d4571883b1f228f4930e3fc8)), closes [#498](https://github.com/theholocron/configs/issues/498)

## [8.7.0](https://github.com/theholocron/configs/compare/v8.6.1...v8.7.0) (2026-10-01)

### Features

* **markdownlint-config:** ✨ curate per-rule severity ([#496](https://github.com/theholocron/configs/issues/496)) ([3f7a8fe](https://github.com/theholocron/configs/commit/3f7a8fed3ac0bd8fd424330a74216eb3e055b58b)), closes [holocron#860](https://github.com/theholocron/holocron/issues/860) [#495](https://github.com/theholocron/configs/issues/495)

## [8.6.1](https://github.com/theholocron/configs/compare/v8.6.0...v8.6.1) (2026-09-30)

### Bug Fixes

* **tsdown-config:** 🐛 resolve outDir against cwd, not the config file's own dir ([#494](https://github.com/theholocron/configs/issues/494)) ([c02ff69](https://github.com/theholocron/configs/commit/c02ff69830ca5f3ed123ff7da8a05786e0a00ad1)), closes [theholocron/clients#376](https://github.com/theholocron/clients/issues/376)

## [8.6.0](https://github.com/theholocron/configs/compare/v8.5.4...v8.6.0) (2026-09-30)

### Features

* **markdownlint-config:** ✨ require a language on every fenced code block ([#492](https://github.com/theholocron/configs/issues/492)) ([4ec68f8](https://github.com/theholocron/configs/commit/4ec68f8efd4112cd957c4c847c85c42eed957368)), closes [holocron#859](https://github.com/theholocron/holocron/issues/859) [#491](https://github.com/theholocron/configs/issues/491)

## [8.5.4](https://github.com/theholocron/configs/compare/v8.5.3...v8.5.4) (2026-09-30)

### Bug Fixes

* **eslint-config:** 🐛 library()/nodeApp() no longer clobber the docs/src exemption ([#488](https://github.com/theholocron/configs/issues/488)) ([08ad56f](https://github.com/theholocron/configs/commit/08ad56f3c307aef2651f5d3532093fd323dd871c)), closes [#487](https://github.com/theholocron/configs/issues/487)
* **eslint-config:** 🐛 pin node-builtins compat check to the org-wide >=22 floor ([#490](https://github.com/theholocron/configs/issues/490)) ([eb694e4](https://github.com/theholocron/configs/commit/eb694e44ba085a0397d0c2d128845eec0229e1a0)), closes [holocron#849](https://github.com/theholocron/holocron/issues/849) [#489](https://github.com/theholocron/configs/issues/489)

## [8.5.3](https://github.com/theholocron/configs/compare/v8.5.2...v8.5.3) (2026-09-29)

### Bug Fixes

* **eslint-config:** 🐛 make eslint-plugin-n and @vitest/eslint-plugin required peers ([#485](https://github.com/theholocron/configs/issues/485)) ([a958b1e](https://github.com/theholocron/configs/commit/a958b1eb433f792c83fc3aac4ea79b9783fa0cc5)), closes [theholocron/holocron#855](https://github.com/theholocron/holocron/issues/855) [#484](https://github.com/theholocron/configs/issues/484)

## [8.5.2](https://github.com/theholocron/configs/compare/v8.5.1...v8.5.2) (2026-09-28)

### Bug Fixes

* **turbo:** 🐛 watch every _.ts file for build/test tasks, not only src/_* ([#483](https://github.com/theholocron/configs/issues/483)) ([8910c82](https://github.com/theholocron/configs/commit/8910c82b630c85cae89ed19e2c7beda12d5f0a65)), closes [holocron#672](https://github.com/theholocron/holocron/issues/672) [holocron#680](https://github.com/theholocron/holocron/issues/680) [holocron#681](https://github.com/theholocron/holocron/issues/681) [holocron#845](https://github.com/theholocron/holocron/issues/845)

## [8.5.1](https://github.com/theholocron/configs/compare/v8.5.0...v8.5.1) (2026-09-28)

### Bug Fixes

* **tsdown-config:** 🐛 externalize all dependencies in library(), not only @theholocron/* ([#482](https://github.com/theholocron/configs/issues/482)) ([4466501](https://github.com/theholocron/configs/commit/4466501cc1c43670137fce0fca4e2a0ca8a29e46)), closes [#481](https://github.com/theholocron/configs/issues/481)

## [8.5.0](https://github.com/theholocron/configs/compare/v8.4.8...v8.5.0) (2026-09-27)

### Features

* **markdownlint-config:** add markdownlint config package (holocron[#821](https://github.com/theholocron/configs/issues/821)) ([#479](https://github.com/theholocron/configs/issues/479)) ([f67dbee](https://github.com/theholocron/configs/commit/f67dbeed702133390646417fc701bf683064fb22))

## [8.4.8](https://github.com/theholocron/configs/compare/v8.4.7...v8.4.8) (2026-09-23)

### Bug Fixes

* **holocron-config:** 🐛 declare @theholocron/cli as a real dependency ([#478](https://github.com/theholocron/configs/issues/478)) ([7bd83e9](https://github.com/theholocron/configs/commit/7bd83e9f5c93f94b1cc45888ae6f74786851572f)), closes [#769](https://github.com/theholocron/configs/issues/769) [#771](https://github.com/theholocron/configs/issues/771) [#782](https://github.com/theholocron/configs/issues/782)

## [8.4.7](https://github.com/theholocron/configs/compare/v8.4.6...v8.4.7) (2026-09-23)

### Bug Fixes

* **holocron-config:** 🐛 drop @theholocron/cli peerDependencies check ([#477](https://github.com/theholocron/configs/issues/477)) ([7cc03e6](https://github.com/theholocron/configs/commit/7cc03e65ff71327ea33172fd2573f3a2edf1257a)), closes [#769](https://github.com/theholocron/configs/issues/769) [#771](https://github.com/theholocron/configs/issues/771) [#782](https://github.com/theholocron/configs/issues/782)

## [8.4.6](https://github.com/theholocron/configs/compare/v8.4.5...v8.4.6) (2026-09-23)

### Bug Fixes

- **holocron-config:** 🐛 allow prerelease @theholocron/cli in peer range ([#476](https://github.com/theholocron/configs/issues/476)) ([ec78af9](https://github.com/theholocron/configs/commit/ec78af9a73b34c4f929b2f60286241f92f6ac5b6)), closes [782/#783](https://github.com/782/configs/issues/783)

## [8.4.5](https://github.com/theholocron/configs/compare/v8.4.4...v8.4.5) (2026-09-22)

### Bug Fixes

- **tsdown-config:** resolve entry to an absolute path ([#474](https://github.com/theholocron/configs/issues/474)) ([67c9f90](https://github.com/theholocron/configs/commit/67c9f90b959053f16d44315b3b564057972523d8)), closes [750/#680](https://github.com/750/configs/issues/680) [holocron#680](https://github.com/theholocron/holocron/issues/680) [#762](https://github.com/theholocron/configs/issues/762) [holocron#680](https://github.com/theholocron/holocron/issues/680) [holocron#749](https://github.com/theholocron/holocron/issues/749) [holocron#750](https://github.com/theholocron/holocron/issues/750)

## [8.4.4](https://github.com/theholocron/configs/compare/v8.4.3...v8.4.4) (2026-09-21)

### Bug Fixes

- **lint-staged-config:** 🐛 resolve --config to an absolute path ([#473](https://github.com/theholocron/configs/issues/473)) ([e2a8fe6](https://github.com/theholocron/configs/commit/e2a8fe69776e33966f5b960e9ced3d33776093f1)), closes [theholocron/clients#348](https://github.com/theholocron/clients/issues/348) [theholocron/holocron#672](https://github.com/theholocron/holocron/issues/672) [theholocron/holocron#680](https://github.com/theholocron/holocron/issues/680) [#469](https://github.com/theholocron/configs/issues/469)

## [8.4.3](https://github.com/theholocron/configs/compare/v8.4.2...v8.4.3) (2026-09-21)

### Bug Fixes

- **eslint-config:** 🐛 walk up from cwd to find the repo's .gitignore ([#472](https://github.com/theholocron/configs/issues/472)) ([60b629b](https://github.com/theholocron/configs/commit/60b629bdf6c6951cddc0bc9eeb1852af30424528)), closes [#460](https://github.com/theholocron/configs/issues/460) [#676](https://github.com/theholocron/configs/issues/676) [theholocron/clients#348](https://github.com/theholocron/clients/issues/348) [theholocron/holocron#672](https://github.com/theholocron/holocron/issues/672) [theholocron/holocron#680](https://github.com/theholocron/holocron/issues/680)

## [8.4.2](https://github.com/theholocron/configs/compare/v8.4.1...v8.4.2) (2026-09-21)

### Bug Fixes

- 🐛 give lint-staged-config's prettier/eslint an explicit --config ([#470](https://github.com/theholocron/configs/issues/470)) ([a81c401](https://github.com/theholocron/configs/commit/a81c40162e274dd815ab911ed2c26780ea8405f3)), closes [676/#749](https://github.com/676/configs/issues/749) [#672](https://github.com/theholocron/configs/issues/672) [theholocron/holocron#680](https://github.com/theholocron/holocron/issues/680) [theholocron/clients#348](https://github.com/theholocron/clients/issues/348) [theholocron/holocron#672](https://github.com/theholocron/holocron/issues/672) [theholocron/holocron#680](https://github.com/theholocron/holocron/issues/680) [#469](https://github.com/theholocron/configs/issues/469)

## [8.4.1](https://github.com/theholocron/configs/compare/v8.4.0...v8.4.1) (2026-09-15)

### Bug Fixes

- 🐛 give devmoji-config a ready-to-use default export ([#463](https://github.com/theholocron/configs/issues/463)) ([092f7cf](https://github.com/theholocron/configs/commit/092f7cffa0c5be6561064f97cb1cdad72736cade))
- 🐛 give library() a ready-to-use default export ([#462](https://github.com/theholocron/configs/issues/462)) ([d6b9b44](https://github.com/theholocron/configs/commit/d6b9b441d8ad9d3ac4fc2c256e0f4297f355f944))

## [8.4.0](https://github.com/theholocron/configs/compare/v8.3.0...v8.4.0) (2026-09-15)

### Features

- ✨ bake vitest() into library() unconditionally + browserPackages option ([#461](https://github.com/theholocron/configs/issues/461)) ([897ec55](https://github.com/theholocron/configs/commit/897ec559aeda50fd4bca7355074fbdd3c315728d)), closes [#676](https://github.com/theholocron/configs/issues/676) [#680](https://github.com/theholocron/configs/issues/680)

## [8.3.0](https://github.com/theholocron/configs/compare/v8.2.6...v8.3.0) (2026-09-15)

### Features

- ✨ absorb gitignore-based ignoring + docs/src exception into base() ([#460](https://github.com/theholocron/configs/issues/460)) ([ccc0284](https://github.com/theholocron/configs/commit/ccc02847aa01705f3bea44fb445d88255a56a33e)), closes [#676](https://github.com/theholocron/configs/issues/676) [458/#459](https://github.com/458/configs/issues/459)

## [8.2.6](https://github.com/theholocron/configs/compare/v8.2.5...v8.2.6) (2026-09-15)

### Bug Fixes

- 🐛 fold footer-max-line-length into the shared commitlint config ([#459](https://github.com/theholocron/configs/issues/459)) ([102feb4](https://github.com/theholocron/configs/commit/102feb4567e52e81196f0383da3e972c0e929dae)), closes [#676](https://github.com/theholocron/configs/issues/676) [457/#458](https://github.com/457/configs/issues/458)

## [8.2.5](https://github.com/theholocron/configs/compare/v8.2.4...v8.2.5) (2026-09-15)

### Bug Fixes

- 🐛 drop stale npm prefix from release prepareCmd ([#458](https://github.com/theholocron/configs/issues/458)) ([df22f85](https://github.com/theholocron/configs/commit/df22f85e11ffa8c62cc3309830b2bf424099d83a)), closes [#457](https://github.com/theholocron/configs/issues/457)

### Refactoring

- ♻️ migrate to intent-based task vocabulary (epic [#672](https://github.com/theholocron/configs/issues/672)) ([#457](https://github.com/theholocron/configs/issues/457)) ([1ab954c](https://github.com/theholocron/configs/commit/1ab954ca33e4476847f19273e776097f4482e872)), closes [#455](https://github.com/theholocron/configs/issues/455) [theholocron/holocron#681](https://github.com/theholocron/holocron/issues/681)

## [8.2.4](https://github.com/theholocron/configs/compare/v8.2.3...v8.2.4) (2026-09-15)

### Bug Fixes

- declare @astrojs/react as a peer dependency of astro-config ([#455](https://github.com/theholocron/configs/issues/455)) ([dd7875a](https://github.com/theholocron/configs/commit/dd7875a4c5c55ad56d1f6f5cce9faefcf4c99c21))

## [8.2.3](https://github.com/theholocron/configs/compare/v8.2.2...v8.2.3) (2026-09-12)

### Bug Fixes

- 🐛 rename yamllint.config.yml to .yamllint.yml for auto-detection ([#454](https://github.com/theholocron/configs/issues/454)) ([314ad47](https://github.com/theholocron/configs/commit/314ad47347c62f22a2400496fd8a8430056218c5))

## [8.2.2](https://github.com/theholocron/configs/compare/v8.2.1...v8.2.2) (2026-09-11)

### Bug Fixes

- **hooks:** 🐛 scope pre-commit GitLeaks scan to staged changes ([#453](https://github.com/theholocron/configs/issues/453)) ([9e842a6](https://github.com/theholocron/configs/commit/9e842a6523226662ae57f0f358e5c512fa9dc374))

### Chores

- 🔧 holocron setup — ruleset + workflow/config sync ([#452](https://github.com/theholocron/configs/issues/452)) ([b7425b3](https://github.com/theholocron/configs/commit/b7425b3ca1a4dfecda1c0bddfe9d74bf1f883727)), closes [#647](https://github.com/theholocron/configs/issues/647) [#649](https://github.com/theholocron/configs/issues/649) [#649](https://github.com/theholocron/configs/issues/649) [#647](https://github.com/theholocron/configs/issues/647) [#654](https://github.com/theholocron/configs/issues/654)

## [8.2.1](https://github.com/theholocron/configs/compare/v8.2.0...v8.2.1) (2026-09-10)

### Bug Fixes

- **eslint-config,astro-config:** 🐛 storybook lint crash + astro-config @astrojs/react ([#451](https://github.com/theholocron/configs/issues/451)) ([fb938f3](https://github.com/theholocron/configs/commit/fb938f3b1cdeb36a988ef3f8677dc80853f0363e)), closes [configs#449](https://github.com/theholocron/configs/issues/449) [configs#450](https://github.com/theholocron/configs/issues/450) [theholocron/configs#449](https://github.com/theholocron/configs/issues/449) [theholocron/configs#450](https://github.com/theholocron/configs/issues/450) [theholocron/holocron#647](https://github.com/theholocron/holocron/issues/647)

### Chores

- ⬆️ bump @theholocron/\* to 4.16.2 ([#448](https://github.com/theholocron/configs/issues/448)) ([53926f8](https://github.com/theholocron/configs/commit/53926f8ac31940d2e92205774db45a4138ac2155)), closes [#647](https://github.com/theholocron/configs/issues/647)

## [8.2.0](https://github.com/theholocron/configs/compare/v8.1.1...v8.2.0) (2026-09-09)

### Features

- ✨ manifest-derived required checks (holocron[#586](https://github.com/theholocron/configs/issues/586)) ([#447](https://github.com/theholocron/configs/issues/447)) ([f108e12](https://github.com/theholocron/configs/commit/f108e12cdc36bab04b70875c7d998fe19babb9a5)), closes [#446](https://github.com/theholocron/configs/issues/446)

## [8.1.1](https://github.com/theholocron/configs/compare/v8.1.0...v8.1.1) (2026-09-09)

### Chores

- **deps:** Bump the all-dependencies group with 5 updates ([#443](https://github.com/theholocron/configs/issues/443)) ([af15a26](https://github.com/theholocron/configs/commit/af15a261b9a6eacfd9a60647392c7d38e31e7d85))

## [8.1.0](https://github.com/theholocron/configs/compare/v8.0.0...v8.1.0) (2026-09-09)

### Features

- ✨ node() preset carries the org linter list on the lint task ([#444](https://github.com/theholocron/configs/issues/444)) ([8808a61](https://github.com/theholocron/configs/commit/8808a6124cb7f902c6c0268dc646aa36ec7edbe3)), closes [theholocron/holocron#585](https://github.com/theholocron/holocron/issues/585)

## [8.0.0](https://github.com/theholocron/configs/compare/v7.33.0...v8.0.0) (2026-09-08)

### ⚠ BREAKING CHANGES

- ✨ rename capability workflows → tasks (@theholocron/cli >=4) (#442)

### Features

- ✨ rename capability workflows → tasks (@theholocron/cli >=4) ([#442](https://github.com/theholocron/configs/issues/442)) ([276589d](https://github.com/theholocron/configs/commit/276589de0083602c175342d91d31615f02c65462)), closes [theholocron/holocron#594](https://github.com/theholocron/holocron/issues/594) [theholocron/holocron#593](https://github.com/theholocron/holocron/issues/593)

## [7.33.0](https://github.com/theholocron/configs/compare/v7.32.2...v7.33.0) (2026-09-06)

### Features

- ✨ add wiki navbar links ([#441](https://github.com/theholocron/configs/issues/441)) ([1f0c04f](https://github.com/theholocron/configs/commit/1f0c04f699cb875cd8cc13f6c5abbbd2732f6096))

### Chores

- ✨ add wiki icon to fern provider options ([#438](https://github.com/theholocron/configs/issues/438)) ([033a077](https://github.com/theholocron/configs/commit/033a0771b63025dc9be8dfb84e23fae6fad3fad8))
- 🗑️ remove orphaned workflow files ([#437](https://github.com/theholocron/configs/issues/437)) ([12dc03c](https://github.com/theholocron/configs/commit/12dc03c34e0e298ba5f8f222c985352aa524b3fc))

## [7.32.2](https://github.com/theholocron/configs/compare/v7.32.1...v7.32.2) (2026-09-04)

### Chores

- ✏️ update node preset: codeql → security workflow name ([#436](https://github.com/theholocron/configs/issues/436)) ([141a51b](https://github.com/theholocron/configs/commit/141a51b552c7e0c2eccfa478572a73f1bb4311bd)), closes [#499](https://github.com/theholocron/configs/issues/499) [#499](https://github.com/theholocron/configs/issues/499) [theholocron/configs#435](https://github.com/theholocron/configs/issues/435)
- **deps:** Bump the all-dependencies group across 1 directory with 2 updates ([#426](https://github.com/theholocron/configs/issues/426)) ([01df8d6](https://github.com/theholocron/configs/commit/01df8d672a1f7058a8230bf6dd3103a49c5f00a9))
- sync README and repo metadata ([#433](https://github.com/theholocron/configs/issues/433)) ([c18b1f2](https://github.com/theholocron/configs/commit/c18b1f234ac516119c251ac4e88c3b6e567cfa9a))

## [7.32.1](https://github.com/theholocron/configs/compare/v7.32.0...v7.32.1) (2026-09-02)

### Bug Fixes

- 🐛 add deployments write permission to wiki workflow ([#432](https://github.com/theholocron/configs/issues/432)) ([ee89021](https://github.com/theholocron/configs/commit/ee8902112cac575345c20ff0467cf49db73d5f06))

### Chores

- 🔧 run holocron setup ([#431](https://github.com/theholocron/configs/issues/431)) ([e89747a](https://github.com/theholocron/configs/commit/e89747a70f99f59e8d4e18fb1593cc0f96980159)), closes [#430](https://github.com/theholocron/configs/issues/430)

## [7.32.0](https://github.com/theholocron/configs/compare/v7.31.0...v7.32.0) (2026-09-02)

### Features

- ✨ add wiki() capability — wiki.theholocron.dev/configs ([#428](https://github.com/theholocron/configs/issues/428)) ([40e3bce](https://github.com/theholocron/configs/commit/40e3bce51ebd9ff76939165ca7db444635421bc7))

### Chores

- sync README and repo metadata ([#424](https://github.com/theholocron/configs/issues/424)) ([8479ead](https://github.com/theholocron/configs/commit/8479eaddd2bda31bac985ce5dfc409eb363d9e4d))

## [7.31.0](https://github.com/theholocron/configs/compare/v7.30.0...v7.31.0) (2026-09-02)

### Features

- ✨ add wiki() capability for Fern engineering wiki ([#427](https://github.com/theholocron/configs/issues/427)) ([ba81e20](https://github.com/theholocron/configs/commit/ba81e2014cb30e11e38b5582f97287f403dbdef8))

## [7.30.0](https://github.com/theholocron/configs/compare/v7.29.0...v7.30.0) (2026-09-01)

### Features

- ✨ add workers capability to docs() preset ([#425](https://github.com/theholocron/configs/issues/425)) ([6744925](https://github.com/theholocron/configs/commit/6744925b7532a5048ce235f03d45b0baac10e431))

### Documentation

- 📝 fix preset docs accuracy after react() test param and themes fix ([#422](https://github.com/theholocron/configs/issues/422)) ([e6d11bc](https://github.com/theholocron/configs/commit/e6d11bc2c7a052b8105627a77f7e3c48334d6386))

### Chores

- sync README and repo metadata ([#421](https://github.com/theholocron/configs/issues/421)) ([2b8b99e](https://github.com/theholocron/configs/commit/2b8b99e2501ca95915116fa6a1f81f51a242c9a7))

## [7.29.0](https://github.com/theholocron/configs/compare/v7.28.2...v7.29.0) (2026-08-31)

### Features

- **react:** ✨ add test option to merge chromatic/user-flow overrides into single entry ([#419](https://github.com/theholocron/configs/issues/419)) ([183a170](https://github.com/theholocron/configs/commit/183a17015db49a1b974efda8288b33c90cd3ad42))

### Chores

- sync README and repo metadata ([#418](https://github.com/theholocron/configs/issues/418)) ([ba7ebe5](https://github.com/theholocron/configs/commit/ba7ebe5c313fc2501d8a464de87d80180814aa42))

## [7.28.2](https://github.com/theholocron/configs/compare/v7.28.1...v7.28.2) (2026-08-31)

### Bug Fixes

- **holocron-config:** 🐛 restore react() as preset shim; rename capability to reactCapability ([#417](https://github.com/theholocron/configs/issues/417)) ([76a7d33](https://github.com/theholocron/configs/commit/76a7d33619fd282e51bf9c3638f7fc7cf108b115))

### Chores

- sync README and repo metadata ([#414](https://github.com/theholocron/configs/issues/414)) ([a2b3d5b](https://github.com/theholocron/configs/commit/a2b3d5bd670a6a1fc0c43010cd7d1e180184029b))

## [7.28.1](https://github.com/theholocron/configs/compare/v7.28.0...v7.28.1) (2026-08-31)

### Bug Fixes

- **nodeDocs:** 🐛 include audit required check but not workflow; audit stays repo-specific ([#415](https://github.com/theholocron/configs/issues/415)) ([b64f910](https://github.com/theholocron/configs/commit/b64f910488f2aa60a7094fd2bcd1f836ed5938a2))

## [7.28.0](https://github.com/theholocron/configs/compare/v7.27.0...v7.28.0) (2026-08-31)

### Features

- **holocron-config:** ✨ composable capability factories with preset shims ([#413](https://github.com/theholocron/configs/issues/413)) ([7acc7df](https://github.com/theholocron/configs/commit/7acc7dffbaf6ea8861c68e1bc89a9c44b54f3fc1))

### Documentation

- 📝 ADR 002 — composable preset system ([#410](https://github.com/theholocron/configs/issues/410)) ([2696b27](https://github.com/theholocron/configs/commit/2696b27e1987e1740123fde227a590daa53d14ce))

### Chores

- ⬆️ bump @theholocron/cli and holocron-plugin-github to 3.37.1 ([#407](https://github.com/theholocron/configs/issues/407)) ([b6b33e6](https://github.com/theholocron/configs/commit/b6b33e682e70327dc72421083c68128d05bb85a5))
- sync from holocron.config ([#408](https://github.com/theholocron/configs/issues/408)) ([bba8bab](https://github.com/theholocron/configs/commit/bba8babe39bfda13c825de20e8a7798cee8ed6a7))
- sync from theholocron/holocron ([#411](https://github.com/theholocron/configs/issues/411)) ([fc854bc](https://github.com/theholocron/configs/commit/fc854bcf0bb7e5f6f46571d5714b1b2839133247))

## [7.27.0](https://github.com/theholocron/configs/compare/v7.26.1...v7.27.0) (2026-08-30)

### Features

- ✨ accept test overrides in nextjs() to prevent duplicate workflow entries ([#406](https://github.com/theholocron/configs/issues/406)) ([ae7dc30](https://github.com/theholocron/configs/commit/ae7dc3025b9245fd0d53b4042301da7e2a00dce1))

### Chores

- ⬆️ bump @theholocron/cli and holocron-plugin-github to 3.37.0 ([#405](https://github.com/theholocron/configs/issues/405)) ([3a58735](https://github.com/theholocron/configs/commit/3a58735d6f8fce9d55ce511217a2ebf9beaee7ab))

## [7.26.1](https://github.com/theholocron/configs/compare/v7.26.0...v7.26.1) (2026-08-30)

### Bug Fixes

- 🐛 include CF account ID in nodeDocs deployment provider ([#404](https://github.com/theholocron/configs/issues/404)) ([f2e433b](https://github.com/theholocron/configs/commit/f2e433b72dfb10211e823617e0bd23da64198f74))

### Chores

- sync from theholocron/holocron ([#401](https://github.com/theholocron/configs/issues/401)) ([d31fee8](https://github.com/theholocron/configs/commit/d31fee8d2c01f82e9da839f5d62afd5129ac37bd))

## [7.26.0](https://github.com/theholocron/configs/compare/v7.25.5...v7.26.0) (2026-08-28)

### Features

- ✨ add nodeDocs, nextjs, react, and monorepo presets to holocron-config ([#400](https://github.com/theholocron/configs/issues/400)) ([f0a570a](https://github.com/theholocron/configs/commit/f0a570ad8d98b3338f267cf5ce5423434589c9c1)), closes [#398](https://github.com/theholocron/configs/issues/398)

### Documentation

- 📚 add preset system spec and ADR 001 ([#399](https://github.com/theholocron/configs/issues/399)) ([4645c50](https://github.com/theholocron/configs/commit/4645c50812123e58c042873ee74167aec83461d1))

## [7.25.5](https://github.com/theholocron/configs/compare/v7.25.4...v7.25.5) (2026-08-26)

### Bug Fixes

- **astro-config:** 🐛 bump @astrojs/react to ^5.0.0 — v4 uses @vitejs/plugin-react peered to vite@6, incompatible with Astro 7 / Vite 8 Rolldown ([#395](https://github.com/theholocron/configs/issues/395)) ([7697638](https://github.com/theholocron/configs/commit/7697638abd6d7299a5d522824a4fbee7f33d7ea8))

## [7.25.4](https://github.com/theholocron/configs/compare/v7.25.3...v7.25.4) (2026-08-26)

### Bug Fixes

- 🐛 disable no-nested-exports in packageJson() config ([#394](https://github.com/theholocron/configs/issues/394)) ([72a2121](https://github.com/theholocron/configs/commit/72a2121b0a718547814676f0aff77bd94ac0e7d7))

## [7.25.3](https://github.com/theholocron/configs/compare/v7.25.2...v7.25.3) (2026-08-26)

### Chores

- **deps:** Bump @theholocron/holocron-plugin-github from 3.24.4 to 3.29.12 in the all-dependencies group ([#391](https://github.com/theholocron/configs/issues/391)) ([f7c26b3](https://github.com/theholocron/configs/commit/f7c26b38db2bbe3b26b6c3b59735a10b2ada03c0))

## [7.25.2](https://github.com/theholocron/configs/compare/v7.25.1...v7.25.2) (2026-08-26)

### Bug Fixes

- **eslint-config:** 🐛 disable no-workspace-protocol-in-published-package — pnpm rewrites workspace:\* on publish ([#393](https://github.com/theholocron/configs/issues/393)) ([c5634bf](https://github.com/theholocron/configs/commit/c5634bf082d371a6eb676cf17f9d660a7e3ba151))

## [7.25.1](https://github.com/theholocron/configs/compare/v7.25.0...v7.25.1) (2026-08-26)

### Bug Fixes

- 🐛 pin conventional-changelog-conventionalcommits to 9.3.1 ([#392](https://github.com/theholocron/configs/issues/392)) ([40a66e9](https://github.com/theholocron/configs/commit/40a66e923f5bc2ed1a52086a2ff5d5c3a17af888))

### Chores

- add sync workflow to holocron.config ([#387](https://github.com/theholocron/configs/issues/387)) ([d4feb41](https://github.com/theholocron/configs/commit/d4feb419454d9629c4924809a689c08ff6a8fa21))
- sync from theholocron/holocron ([#388](https://github.com/theholocron/configs/issues/388)) ([b0273f8](https://github.com/theholocron/configs/commit/b0273f88ecd5d5e0de9d4ef4c5f93b32aa729a4c))
- sync from theholocron/holocron ([#389](https://github.com/theholocron/configs/issues/389)) ([e06f549](https://github.com/theholocron/configs/commit/e06f5492d3f3a6140458f4055e3664732c26352b))
- sync from theholocron/holocron ([#390](https://github.com/theholocron/configs/issues/390)) ([1791bb2](https://github.com/theholocron/configs/commit/1791bb2ed3a6ba0c634b6a651dd86f823b89d900))

## [7.25.0](https://github.com/theholocron/configs/compare/v7.24.1...v7.25.0) (2026-08-25)

## [7.24.1](https://github.com/theholocron/configs/compare/v7.24.0...v7.24.1) (2026-08-24)

## [7.24.0](https://github.com/theholocron/configs/compare/v7.23.2...v7.24.0) (2026-08-24)

## [7.23.2](https://github.com/theholocron/configs/compare/v7.23.1...v7.23.2) (2026-08-24)

## [7.23.1](https://github.com/theholocron/configs/compare/v7.23.0...v7.23.1) (2026-08-22)

## [7.23.0](https://github.com/theholocron/configs/compare/v7.22.4...v7.23.0) (2026-08-22)

## [7.22.4](https://github.com/theholocron/configs/compare/v7.22.3...v7.22.4) (2026-08-22)

## [7.22.3](https://github.com/theholocron/configs/compare/v7.22.2...v7.22.3) (2026-08-22)

## [7.22.2](https://github.com/theholocron/configs/compare/v7.22.1...v7.22.2) (2026-08-19)

## [7.22.1](https://github.com/theholocron/configs/compare/v7.22.0...v7.22.1) (2026-08-19)

## [7.22.0](https://github.com/theholocron/configs/compare/v7.21.1...v7.22.0) (2026-08-18)

## [7.21.1](https://github.com/theholocron/configs/compare/v7.21.0...v7.21.1) (2026-08-18)

## [7.21.0](https://github.com/theholocron/configs/compare/v7.20.0...v7.21.0) (2026-08-18)

## [7.20.0](https://github.com/theholocron/configs/compare/v7.19.1...v7.20.0) (2026-08-18)

## [7.19.1](https://github.com/theholocron/configs/compare/v7.19.0...v7.19.1) (2026-08-14)

## [7.19.0](https://github.com/theholocron/configs/compare/v7.18.2...v7.19.0) (2026-08-14)

## [7.18.2](https://github.com/theholocron/configs/compare/v7.18.1...v7.18.2) (2026-08-13)

## [7.18.1](https://github.com/theholocron/configs/compare/v7.18.0...v7.18.1) (2026-08-12)

## [7.18.0](https://github.com/theholocron/configs/compare/v7.17.0...v7.18.0) (2026-08-12)

## [7.17.0](https://github.com/theholocron/configs/compare/v7.16.0...v7.17.0) (2026-08-10)

## [7.16.0](https://github.com/theholocron/configs/compare/v7.15.0...v7.16.0) (2026-08-09)

## [7.15.0](https://github.com/theholocron/configs/compare/v7.14.4...v7.15.0) (2026-08-07)

## [7.14.4](https://github.com/theholocron/configs/compare/v7.14.3...v7.14.4) (2026-08-06)

## [7.14.3](https://github.com/theholocron/configs/compare/v7.14.2...v7.14.3) (2026-08-05)

## [7.14.2](https://github.com/theholocron/configs/compare/v7.14.1...v7.14.2) (2026-08-05)

## [7.14.1](https://github.com/theholocron/configs/compare/v7.14.0...v7.14.1) (2026-08-05)

## [7.14.0](https://github.com/theholocron/configs/compare/v7.13.2...v7.14.0) (2026-08-05)

## [7.13.2](https://github.com/theholocron/configs/compare/v7.13.1...v7.13.2) (2026-08-05)

## [7.13.1](https://github.com/theholocron/configs/compare/v7.13.0...v7.13.1) (2026-08-04)

## [7.13.0](https://github.com/theholocron/configs/compare/v7.12.0...v7.13.0) (2026-08-04)

## [7.12.0](https://github.com/theholocron/configs/compare/v7.11.0...v7.12.0) (2026-08-04)

## [7.11.0](https://github.com/theholocron/configs/compare/v7.10.0...v7.11.0) (2026-08-04)

## [7.10.0](https://github.com/theholocron/configs/compare/v7.9.1...v7.10.0) (2026-08-04)

## [7.9.1](https://github.com/theholocron/configs/compare/v7.9.0...v7.9.1) (2026-08-04)

## [7.9.0](https://github.com/theholocron/configs/compare/v7.8.0...v7.9.0) (2026-08-04)

## [7.8.1](https://github.com/theholocron/configs/compare/v7.8.0...v7.8.1) (2026-08-04)

## [7.8.1](https://github.com/theholocron/configs/compare/v7.8.0...v7.8.1) (2026-08-04)

## [7.8.1](https://github.com/theholocron/configs/compare/v7.8.0...v7.8.1) (2026-08-03)

## [7.8.1](https://github.com/theholocron/configs/compare/v7.8.0...v7.8.1) (2026-08-03)

## [7.8.1](https://github.com/theholocron/configs/compare/v7.8.0...v7.8.1) (2026-08-02)

## [7.8.1](https://github.com/theholocron/configs/compare/v7.8.0...v7.8.1) (2026-08-02)

## [7.8.1](https://github.com/theholocron/configs/compare/v7.8.0...v7.8.1) (2026-08-02)

## [7.8.1](https://github.com/theholocron/configs/compare/v7.8.0...v7.8.1) (2026-08-02)

## [7.8.0](https://github.com/theholocron/configs/compare/v7.7.0...v7.8.0) (2026-08-01)

## [7.7.0](https://github.com/theholocron/configs/compare/v7.6.2...v7.7.0) (2026-07-31)

## [7.6.2](https://github.com/theholocron/configs/compare/v7.6.1...v7.6.2) (2026-07-29)

## [7.6.1](https://github.com/theholocron/configs/compare/v7.6.0...v7.6.1) (2026-07-28)

## [7.6.0](https://github.com/theholocron/configs/compare/v7.5.0...v7.6.0) (2026-07-27)

## [7.5.0](https://github.com/theholocron/configs/compare/v7.4.1...v7.5.0) (2026-07-22)

## [7.4.1](https://github.com/theholocron/configs/compare/v7.4.0...v7.4.1) (2026-07-22)

## [7.4.0](https://github.com/theholocron/configs/compare/v7.3.1...v7.4.0) (2026-07-21)

## [7.3.1](https://github.com/theholocron/configs/compare/v7.3.0...v7.3.1) (2026-07-20)

## [7.3.0](https://github.com/theholocron/configs/compare/v7.2.3...v7.3.0) (2026-07-20)

## [7.2.3](https://github.com/theholocron/configs/compare/v7.2.2...v7.2.3) (2026-07-19)

## [7.2.2](https://github.com/theholocron/configs/compare/v7.2.1...v7.2.2) (2026-07-19)

## [7.2.1](https://github.com/theholocron/configs/compare/v7.2.0...v7.2.1) (2026-07-19)

## [7.2.0](https://github.com/theholocron/configs/compare/v7.1.5...v7.2.0) (2026-07-19)

## [7.1.5](https://github.com/theholocron/configs/compare/v7.1.4...v7.1.5) (2026-07-19)

## [7.1.4](https://github.com/theholocron/configs/compare/v7.1.3...v7.1.4) (2026-07-19)

## [7.1.3](https://github.com/theholocron/configs/compare/v7.1.2...v7.1.3) (2026-07-19)

## [7.1.2](https://github.com/theholocron/configs/compare/v7.1.1...v7.1.2) (2026-07-19)

## [7.1.1](https://github.com/theholocron/configs/compare/v7.1.0...v7.1.1) (2026-07-19)

## [7.1.0](https://github.com/theholocron/configs/compare/v7.0.0...v7.1.0) (2026-07-19)

## [7.0.0](https://github.com/theholocron/configs/compare/v6.1.1...v7.0.0) (2026-07-17)

## [6.1.1](https://github.com/theholocron/configs/compare/v6.1.0...v6.1.1) (2026-07-17)

## [6.1.0](https://github.com/theholocron/configs/compare/v6.0.2...v6.1.0) (2026-07-15)

## [6.0.2](https://github.com/theholocron/configs/compare/v6.0.1...v6.0.2) (2026-07-13)

## [6.0.1](https://github.com/theholocron/configs/compare/v6.0.0...v6.0.1) (2026-07-13)

## [6.0.0](https://github.com/theholocron/configs/compare/v5.2.0...v6.0.0) (2026-07-12)

## [5.2.0](https://github.com/theholocron/configs/compare/v5.1.2...v5.2.0) (2026-07-12)

## [5.1.2](https://github.com/theholocron/configs/compare/v5.1.1...v5.1.2) (2026-07-11)

## [5.1.1](https://github.com/theholocron/configs/compare/v5.1.0...v5.1.1) (2026-07-11)

## [5.1.0](https://github.com/theholocron/configs/compare/v5.0.0...v5.1.0) (2026-07-11)

## [5.0.0](https://github.com/theholocron/configs/compare/v4.2.2...v5.0.0) (2026-07-11)

## [4.2.2](https://github.com/theholocron/configs/compare/v4.2.1...v4.2.2) (2026-07-11)

## [4.2.1](https://github.com/theholocron/configs/compare/v4.2.0...v4.2.1) (2026-07-11)

## [4.2.0](https://github.com/theholocron/configs/compare/v4.1.0...v4.2.0) (2026-07-11)
