## [2.3.0](https://github.com/theholocron/holocron/compare/themes-v2.2.0...themes-v2.3.0) (2026-12-24)

### Features

* **design-tokens:** add pack fields and derived contrast, success and danger slots ([#3457](https://github.com/theholocron/holocron/issues/3457)) ([9657c0f](https://github.com/theholocron/holocron/commit/9657c0ff154112f6b1028c5e1f0c74b2f1306b08)), references [#3433](https://github.com/theholocron/holocron/issues/3433) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3458](https://github.com/theholocron/holocron/issues/3458) [#3459](https://github.com/theholocron/holocron/issues/3459) [#3460](https://github.com/theholocron/holocron/issues/3460)
* **design-tokens:** add the theme generator, season windows and a packs export ([#3458](https://github.com/theholocron/holocron/issues/3458)) ([a3c07bc](https://github.com/theholocron/holocron/commit/a3c07bc636b44532b6e0681661c1a76c84999d4d)), references [#3434](https://github.com/theholocron/holocron/issues/3434) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3457](https://github.com/theholocron/holocron/issues/3457)

## [2.2.0](https://github.com/theholocron/holocron/compare/themes-v2.1.0...themes-v2.2.0) (2026-12-24)

### Features

* **brand-kit:** add a package for brand colour roles and a typed asset registry ([#3453](https://github.com/theholocron/holocron/issues/3453)) ([2d6e134](https://github.com/theholocron/holocron/commit/2d6e134531d878e9120278f40bebafffd238fa84)), references [#3441](https://github.com/theholocron/holocron/issues/3441) [#3432](https://github.com/theholocron/holocron/issues/3432)

## [2.1.0](https://github.com/theholocron/holocron/compare/themes-v2.0.2...themes-v2.1.0) (2026-12-12)

### Features

* **design-tokens:** type each scale step as its literal value ([#3261](https://github.com/theholocron/holocron/issues/3261)) ([3b48728](https://github.com/theholocron/holocron/commit/3b48728898b00ccb8853eba2b4bff24fac318f41)), closes [#3258](https://github.com/theholocron/holocron/issues/3258)

### Documentation

* **repo:** 📚️ add a README to each group folder and AGENTS.md to the groups without one ([#3253](https://github.com/theholocron/holocron/issues/3253)) ([5a27e62](https://github.com/theholocron/holocron/commit/5a27e62f8bd2237cc2d1d0e9c0c3f556370fd0c4)), closes [#3251](https://github.com/theholocron/holocron/issues/3251), references [#3214](https://github.com/theholocron/holocron/issues/3214)

### Chores

* **themes:** 🔧 move the design tokens in from theholocron/components ([#3216](https://github.com/theholocron/holocron/issues/3216)) ([a626128](https://github.com/theholocron/holocron/commit/a626128fe3a54b91fbc6082465753e339abaf23b)), references [#3214](https://github.com/theholocron/holocron/issues/3214)

## [2.0.2](https://github.com/theholocron/holocron/compare/themes-v2.0.1...themes-v2.0.2) (2026-12-08)

### Bug Fixes

* **utils:** exports of six utils name the files the build writes, and the build checks them ([#3137](https://github.com/theholocron/holocron/issues/3137)) ([3dae298](https://github.com/theholocron/holocron/commit/3dae2983082656e58d441609edfb2b48d376ffb0)), references [#3136](https://github.com/theholocron/holocron/issues/3136)

## [2.0.1](https://github.com/theholocron/holocron/compare/themes-v2.0.0...themes-v2.0.1) (2026-12-06)

### Refactoring

* **astromech:** ♻️ 🔥 remove the dotted task aliases and LEGACY_NAMES ([#3045](https://github.com/theholocron/holocron/issues/3045)) ([4c0f151](https://github.com/theholocron/holocron/commit/4c0f151da5f09b6279bcc68bca1998dc44f05f2f)), closes [#1624](https://github.com/theholocron/holocron/issues/1624), references [#1612](https://github.com/theholocron/holocron/issues/1612)

## [2.0.0](https://github.com/theholocron/holocron/compare/themes-v1.11.0...themes-v2.0.0) (2026-12-03)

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
* **release:** themes 1.0.0 [skip ci] ([20e7ddf](https://github.com/theholocron/holocron/commit/20e7ddf176a28e0ccd16ad732d2913b58fa9009d))

## [1.11.0-alpha.4](https://github.com/theholocron/holocron/compare/themes-v1.11.0-alpha.3...themes-v1.11.0-alpha.4) (2026-11-22)

### Chores

* **deps:** bump typescript from 5.9.3 to 6.0.3 ([#2393](https://github.com/theholocron/holocron/issues/2393)) ([7510fca](https://github.com/theholocron/holocron/commit/7510fca64c44e23b10c1c0009dc0f1ba3c86a774))

## [1.11.0-alpha.3](https://github.com/theholocron/holocron/compare/themes-v1.11.0-alpha.2...themes-v1.11.0-alpha.3) (2026-11-17)

### Features

* **eslint-config:** ✨ type-aware rules, and fix this repo to pass them ([#2313](https://github.com/theholocron/holocron/issues/2313)) ([bfaa45a](https://github.com/theholocron/holocron/commit/bfaa45af3bffadb3398d8fa5af3ce5cd29d40a95)), closes [#851](https://github.com/theholocron/holocron/issues/851) [#851](https://github.com/theholocron/holocron/issues/851) [#1021](https://github.com/theholocron/holocron/issues/1021)

### Chores

* **release:** themes 1.11.0-alpha.3 [skip ci] ([0a88717](https://github.com/theholocron/holocron/commit/0a88717961e4e93fd493cfbbac41aa7fec44f60c))

## [1.11.0-alpha.3](https://github.com/theholocron/holocron/compare/themes-v1.11.0-alpha.2...themes-v1.11.0-alpha.3) (2026-11-17)

### Features

* **eslint-config:** ✨ type-aware rules, and fix this repo to pass them ([#2313](https://github.com/theholocron/holocron/issues/2313)) ([bfaa45a](https://github.com/theholocron/holocron/commit/bfaa45af3bffadb3398d8fa5af3ce5cd29d40a95)), closes [#851](https://github.com/theholocron/holocron/issues/851) [#851](https://github.com/theholocron/holocron/issues/851) [#1021](https://github.com/theholocron/holocron/issues/1021)

## [1.11.0-alpha.2](https://github.com/theholocron/holocron/compare/themes-v1.11.0-alpha.1...themes-v1.11.0-alpha.2) (2026-11-03)

### Refactoring

* **repo:** ♻️ rename scripts and tasks across this monorepo to the flat ids ([#1646](https://github.com/theholocron/holocron/issues/1646)) ([62f97fe](https://github.com/theholocron/holocron/commit/62f97feec78ebf614e18ffff53eebaa030cfd220)), closes [#1617](https://github.com/theholocron/holocron/issues/1617) [#1617](https://github.com/theholocron/holocron/issues/1617)

## [1.11.0-alpha.1](https://github.com/theholocron/holocron/compare/themes-v1.10.5-alpha.1...themes-v1.11.0-alpha.1) (2026-11-02)

### Features

* **docs:** 📚 measure every package export, not only the root ([#1531](https://github.com/theholocron/holocron/issues/1531)) ([#1555](https://github.com/theholocron/holocron/issues/1555)) ([ac983a2](https://github.com/theholocron/holocron/commit/ac983a26faaacba3bb8980dd8c98c8677c5ab649))

### Documentation

* 📝 carry the per-repo agent rules into the monorepo groups ([#1425](https://github.com/theholocron/holocron/issues/1425)) ([77f60e1](https://github.com/theholocron/holocron/commit/77f60e19f321a76dddc23d4840a25855e2729fce)), closes [#1394](https://github.com/theholocron/holocron/issues/1394) [#1394](https://github.com/theholocron/holocron/issues/1394)
* 📝 trim the config, datapad and docs-theme pages the generated reference duplicates ([#1517](https://github.com/theholocron/holocron/issues/1517)) ([34007c4](https://github.com/theholocron/holocron/commit/34007c414446b400155800dd3c234bd5b280fdc6)), closes [#1512](https://github.com/theholocron/holocron/issues/1512)
* **utils:** 📝 document observability and the utils packages with TSDoc ([#1495](https://github.com/theholocron/holocron/issues/1495)) ([69333e2](https://github.com/theholocron/holocron/commit/69333e291421b9c74822fbca7736217e7a307a0d))

### Chores

* **platform:** ♻️ resolve the in-repo packages from the workspace ([#1370](https://github.com/theholocron/holocron/issues/1370)) ([26c62c2](https://github.com/theholocron/holocron/commit/26c62c2b32124177339fecc2fdf66f808c1981c3)), closes [#1292](https://github.com/theholocron/holocron/issues/1292) [#1367](https://github.com/theholocron/holocron/issues/1367) [#1364](https://github.com/theholocron/holocron/issues/1364)
* **platform:** 🗂️ organize the pnpm catalogs by group and add a who-uses-what report ([#1384](https://github.com/theholocron/holocron/issues/1384)) ([49246a3](https://github.com/theholocron/holocron/commit/49246a3ea3652a6db9539f947fd73a93c7c5370c)), closes [#1380](https://github.com/theholocron/holocron/issues/1380)

## [1.10.5-alpha.1](https://github.com/theholocron/holocron/compare/themes-v1.10.4...themes-v1.10.5-alpha.1) (2026-10-29)

### Bug Fixes

* **docs-theme:** 🐛 document every export and drop the retired package from the loader example ([#1361](https://github.com/theholocron/holocron/issues/1361)) ([e562364](https://github.com/theholocron/holocron/commit/e562364952e5292b08ce2a3ca20ebb8218ed2fb0))

### Documentation

* **themes:** 📝 move the docs-theme page into the docs site ([a01c2f3](https://github.com/theholocron/holocron/commit/a01c2f3ad9c34395d7ff6195d01becf0eb02ae4e)), closes [#1212](https://github.com/theholocron/holocron/issues/1212)

### Chores

* **themes:** 🔧 adapt the imported package to the workspace ([2e7a534](https://github.com/theholocron/holocron/commit/2e7a534eb20daf3da2c9ba73eeef0d6c9e51fbad)), closes [#1212](https://github.com/theholocron/holocron/issues/1212)

## [1.10.4](https://github.com/theholocron/themes/compare/v1.10.3...v1.10.4) (2026-09-15)

### Bug Fixes

* 🐛 drop stale npm prefix from release prepareCmd ([#113](https://github.com/theholocron/themes/issues/113)) ([e896a00](https://github.com/theholocron/themes/commit/e896a0028ea47fcc9775f7d488872df1a59a1060))

### Refactoring

* migrate to intent-based task vocabulary (epic [#672](https://github.com/theholocron/themes/issues/672)) ([#111](https://github.com/theholocron/themes/issues/111)) ([191c765](https://github.com/theholocron/themes/commit/191c765aa6bb12cc681a61397db3dd040d05622c)), closes [theholocron/holocron#681](https://github.com/theholocron/holocron/issues/681)

## [1.10.3](https://github.com/theholocron/themes/compare/v1.10.2...v1.10.3) (2026-09-12)

### Bug Fixes

- 🐛 rename yamllint.config.yml to .yamllint.yml for auto-detection ([#107](https://github.com/theholocron/themes/issues/107)) ([63ad542](https://github.com/theholocron/themes/commit/63ad5423be0f4fa13c9f59307132bbbea0d62622))

### Chores

- 🔧 sync from holocron.config ([#105](https://github.com/theholocron/themes/issues/105)) ([5cfa330](https://github.com/theholocron/themes/commit/5cfa33050da8167644c9c591c38c18d1cf034895))

## [1.10.2](https://github.com/theholocron/themes/compare/v1.10.1...v1.10.2) (2026-09-11)

### Bug Fixes

- **hooks:** 🐛 scope pre-commit GitLeaks scan to staged changes ([#106](https://github.com/theholocron/themes/issues/106)) ([350e791](https://github.com/theholocron/themes/commit/350e791721409131d175bf6197aafdef78c1535c))

### Chores

- ⬆️ migrate to @theholocron/cli 4.16.2 + holocron-config 8.x ([#103](https://github.com/theholocron/themes/issues/103)) ([12473b0](https://github.com/theholocron/themes/commit/12473b013fd136f9337af5de2b98eb1f23270171)), closes [#647](https://github.com/theholocron/themes/issues/647)
- 🔧 holocron setup — ruleset + workflow/config sync ([#104](https://github.com/theholocron/themes/issues/104)) ([439be97](https://github.com/theholocron/themes/commit/439be975a4c528337b41645639b611ee547a7494)), closes [#647](https://github.com/theholocron/themes/issues/647) [#649](https://github.com/theholocron/themes/issues/649) [#649](https://github.com/theholocron/themes/issues/649) [#647](https://github.com/theholocron/themes/issues/647)

## [1.10.1](https://github.com/theholocron/themes/compare/v1.10.0...v1.10.1) (2026-09-08)

### Chores

- **deps:** Bump @types/node from 24.13.3 to 26.4.1 ([#101](https://github.com/theholocron/themes/issues/101)) ([3be9e0a](https://github.com/theholocron/themes/commit/3be9e0a50b07d455e06dee79baef22c33c77d5a5))
- **deps:** Bump globals from 15.15.0 to 17.12.0 ([#99](https://github.com/theholocron/themes/issues/99)) ([b9499e0](https://github.com/theholocron/themes/commit/b9499e0d3c64b937af535294871963de9ca34420))

## [1.10.0](https://github.com/theholocron/themes/compare/v1.9.3...v1.10.0) (2026-09-06)

### Features

- ✨ add wiki navbar links ([#96](https://github.com/theholocron/themes/issues/96)) ([d6b4988](https://github.com/theholocron/themes/commit/d6b4988b4eb4aa6a53648b7e3813f5685cc75bb4))

### Chores

- ✨ add wiki icon and bump Fern to 5.114.1 ([#93](https://github.com/theholocron/themes/issues/93)) ([5dc30a9](https://github.com/theholocron/themes/commit/5dc30a92d33ea1b71976d50d3ae2c68d1e30730e))
- 🗑️ remove orphaned workflow files ([#92](https://github.com/theholocron/themes/issues/92)) ([ed07aa4](https://github.com/theholocron/themes/commit/ed07aa45241890c96ae7c466c2060d43594d0a95))
- sync README and repo metadata ([#91](https://github.com/theholocron/themes/issues/91)) ([639407c](https://github.com/theholocron/themes/commit/639407c4204dd5c11b35fc4806cff235ee9e12b8))

## [1.9.3](https://github.com/theholocron/themes/compare/v1.9.2...v1.9.3) (2026-09-02)

### Chores

- **deps:** Bump the all-dependencies group across 1 directory with 7 updates ([#88](https://github.com/theholocron/themes/issues/88)) ([4328c2e](https://github.com/theholocron/themes/commit/4328c2e1eedafb9192c6589c93257918c42ce52b))

## [1.9.2](https://github.com/theholocron/themes/compare/v1.9.1...v1.9.2) (2026-09-02)

### Chores

- **deps:** Bump @types/node from 24.13.3 to 26.4.0 ([#86](https://github.com/theholocron/themes/issues/86)) ([8ce042d](https://github.com/theholocron/themes/commit/8ce042d4e868b0c6957c9cea94463391998bec48))

## [1.9.1](https://github.com/theholocron/themes/compare/v1.9.0...v1.9.1) (2026-09-02)

### Bug Fixes

- 🐛 pass fern-org and base-path to enable deployment widget ([#90](https://github.com/theholocron/themes/issues/90)) ([9a9d54f](https://github.com/theholocron/themes/commit/9a9d54fe4dedc6a9bf297415f19bc37cc6d46568))

### Chores

- 🔧 bump CLI to ^3.45.1 and run holocron setup ([#89](https://github.com/theholocron/themes/issues/89)) ([e62234a](https://github.com/theholocron/themes/commit/e62234ade6c7d341f284bab7670e73be69e39c7a))

## [1.9.0](https://github.com/theholocron/themes/compare/v1.8.0...v1.9.0) (2026-09-02)

### Features

- ✨ add wiki() capability — wiki.theholocron.dev/themes ([#87](https://github.com/theholocron/themes/issues/87)) ([f930a91](https://github.com/theholocron/themes/commit/f930a915b8ab819047ec63b40814f45afaa59bf7))

### Bug Fixes

- **config:** 🐛 restore nodeDocs() preset; move audit to explicit workflow entry ([#84](https://github.com/theholocron/themes/issues/84)) ([44e773c](https://github.com/theholocron/themes/commit/44e773ce911c7c5ca532805a92b7ca5b8f9cdfc9)), closes [#82](https://github.com/theholocron/themes/issues/82) [#80](https://github.com/theholocron/themes/issues/80)

### Chores

- 🔧 sync from holocron.config ([#83](https://github.com/theholocron/themes/issues/83)) ([342abd8](https://github.com/theholocron/themes/commit/342abd8eab50060656a6ebc5a62a8701d883a9d8))
- sync README and repo metadata ([#80](https://github.com/theholocron/themes/issues/80)) ([05ca60a](https://github.com/theholocron/themes/commit/05ca60ae7ff9b7cc8dc51cf9d0e38f673c8595b9))

## [1.8.0](https://github.com/theholocron/themes/compare/v1.7.4...v1.8.0) (2026-08-31)

### Features

- ✨ ⬆️ adopt compose(node(), docs(), audit()) preset; bump cli, plugin, and holocron-config ([#82](https://github.com/theholocron/themes/issues/82)) ([88db88a](https://github.com/theholocron/themes/commit/88db88a650ca5ea89fa618071e1d614d0d52d561))

### Chores

- ⬆️ adopt nodeDocs() preset ([#76](https://github.com/theholocron/themes/issues/76)) ([d7090ea](https://github.com/theholocron/themes/commit/d7090ea26a515fb9f47d5ea7f3ab3c404be34924))
- 🔧 ⬆️ bump @theholocron/cli and holocron-plugin-github to 3.37.0 ([#78](https://github.com/theholocron/themes/issues/78)) ([30e1e72](https://github.com/theholocron/themes/commit/30e1e724bd06b8c0ede47a15875adc5b239dfa8d))
- 🔧 ⬆️ bump @theholocron/cli and holocron-plugin-github to 3.37.1 ([#79](https://github.com/theholocron/themes/issues/79)) ([0a90178](https://github.com/theholocron/themes/commit/0a90178db88d9d8a1e9581ec3230b5b50de36cc4))
- sync from theholocron/holocron ([#77](https://github.com/theholocron/themes/issues/77)) ([e402cee](https://github.com/theholocron/themes/commit/e402cee36b4c77e6eb6650de1c0e199b8e2ccc88))

## [1.7.4](https://github.com/theholocron/themes/compare/v1.7.3...v1.7.4) (2026-08-26)

### Bug Fixes

- 🐛 add @theholocron/registry-doc as explicit dep ([#74](https://github.com/theholocron/themes/issues/74)) ([0937d34](https://github.com/theholocron/themes/commit/0937d34b1af07e4caa001a17fa85a16627cdfe01))

## [1.7.3](https://github.com/theholocron/themes/compare/v1.7.2...v1.7.3) (2026-08-26)

### Bug Fixes

- 🐛 use absolute paths for TypeDoc entry points ([#73](https://github.com/theholocron/themes/issues/73)) ([9a68cdc](https://github.com/theholocron/themes/commit/9a68cdc9d9329971e85b4f2a93a3f5378cee2197))

## [1.7.2](https://github.com/theholocron/themes/compare/v1.7.1...v1.7.2) (2026-08-26)

### Bug Fixes

- 🐛 pin conventional-changelog-conventionalcommits to 9.3.1 ([#72](https://github.com/theholocron/themes/issues/72)) ([bb50cef](https://github.com/theholocron/themes/commit/bb50cef671ea665ce1f436aec1a8eac87456a1e6))

### Chores

- sync from theholocron/holocron ([#71](https://github.com/theholocron/themes/issues/71)) ([bb7c886](https://github.com/theholocron/themes/commit/bb7c886a2d33b786a1042957901b553cfbf9f000))

## [1.7.1](https://github.com/theholocron/themes/compare/v1.7.0...v1.7.1) (2026-08-25)

## [1.7.0](https://github.com/theholocron/themes/compare/v1.6.0...v1.7.0) (2026-08-25)

## [1.6.0](https://github.com/theholocron/themes/compare/v1.5.0...v1.6.0) (2026-08-23)

## [1.5.0](https://github.com/theholocron/themes/compare/v1.4.5...v1.5.0) (2026-08-22)

## [1.4.5](https://github.com/theholocron/themes/compare/v1.4.4...v1.4.5) (2026-08-20)

## [1.4.4](https://github.com/theholocron/themes/compare/v1.4.3...v1.4.4) (2026-08-20)

## [1.4.3](https://github.com/theholocron/themes/compare/v1.4.2...v1.4.3) (2026-08-18)

## [1.4.2](https://github.com/theholocron/themes/compare/v1.4.1...v1.4.2) (2026-08-18)

## [1.4.1](https://github.com/theholocron/themes/compare/v1.4.0...v1.4.1) (2026-08-18)

## [1.4.0](https://github.com/theholocron/themes/compare/v1.3.5...v1.4.0) (2026-08-18)

## [1.3.5](https://github.com/theholocron/themes/compare/v1.3.4...v1.3.5) (2026-08-13)

## [1.3.4](https://github.com/theholocron/themes/compare/v1.3.3...v1.3.4) (2026-08-11)

## [1.3.3](https://github.com/theholocron/themes/compare/v1.3.2...v1.3.3) (2026-08-11)

## [1.3.2](https://github.com/theholocron/themes/compare/v1.3.1...v1.3.2) (2026-08-04)

## [1.3.1](https://github.com/theholocron/themes/compare/v1.3.0...v1.3.1) (2026-08-02)

## [1.3.0](https://github.com/theholocron/themes/compare/v1.2.2...v1.3.0) (2026-08-01)

## [1.2.2](https://github.com/theholocron/themes/compare/v1.2.1...v1.2.2) (2026-08-01)

## [1.2.1](https://github.com/theholocron/themes/compare/v1.2.0...v1.2.1) (2026-08-01)

## [1.2.0](https://github.com/theholocron/themes/compare/v1.1.0...v1.2.0) (2026-07-31)

## [1.1.0](https://github.com/theholocron/themes/compare/v1.0.9...v1.1.0) (2026-07-30)

## [1.0.9](https://github.com/theholocron/themes/compare/v1.0.8...v1.0.9) (2026-07-29)

## [1.0.8](https://github.com/theholocron/themes/compare/v1.0.7...v1.0.8) (2026-07-29)

## [1.0.7](https://github.com/theholocron/themes/compare/v1.0.6...v1.0.7) (2026-07-29)

## [1.0.6](https://github.com/theholocron/themes/compare/v1.0.5...v1.0.6) (2026-07-29)

## [1.0.5](https://github.com/theholocron/themes/compare/v1.0.4...v1.0.5) (2026-07-29)

## [1.0.4](https://github.com/theholocron/themes/compare/v1.0.3...v1.0.4) (2026-07-29)

## [1.0.3](https://github.com/theholocron/themes/compare/v1.0.2...v1.0.3) (2026-07-29)

## [1.0.2](https://github.com/theholocron/themes/compare/v1.0.1...v1.0.2) (2026-07-29)

## [1.0.1](https://github.com/theholocron/themes/compare/v1.0.0...v1.0.1) (2026-07-29)

## 1.0.0 (2026-07-29)
