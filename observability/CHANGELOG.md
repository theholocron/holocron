## [1.1.0](https://github.com/theholocron/holocron/compare/observability-v1.0.1...observability-v1.1.0) (2026-12-24)

### Features

* **tsconfig:** set noUncheckedIndexedAccess and noImplicitOverride in every preset ([#3431](https://github.com/theholocron/holocron/issues/3431)) ([539d937](https://github.com/theholocron/holocron/commit/539d937d40d5594df4847f7f960f4d536e5c8433)), closes [#3417](https://github.com/theholocron/holocron/issues/3417), references [#3430](https://github.com/theholocron/holocron/issues/3430) [#3430](https://github.com/theholocron/holocron/issues/3430)

### Chores

* type the repository for noUncheckedIndexedAccess and noImplicitOverride ([#3430](https://github.com/theholocron/holocron/issues/3430)) ([a8adf34](https://github.com/theholocron/holocron/commit/a8adf3460fb3ca57420de1fd2168c8bc86c6f552)), references [#3417](https://github.com/theholocron/holocron/issues/3417)

### CI

* **security:** make betterleaks the required secret scan and remove gitleaks ([#3308](https://github.com/theholocron/holocron/issues/3308)) ([5159943](https://github.com/theholocron/holocron/commit/5159943d94b814bf009970fb7ccce087a46d59c0)), closes [#1573](https://github.com/theholocron/holocron/issues/1573), references [#1573](https://github.com/theholocron/holocron/issues/1573) [#1573](https://github.com/theholocron/holocron/issues/1573)

## [1.0.1](https://github.com/theholocron/holocron/compare/observability-v1.0.0...observability-v1.0.1) (2026-12-03)

### Bug Fixes

* **observability:** 🐛 publish against env-utils 2 so the CLI starts ([#2899](https://github.com/theholocron/holocron/issues/2899)) [skip ci] ([eb5c562](https://github.com/theholocron/holocron/commit/eb5c56208469b2c2155b2a2e98ce68352efe8ecb)), references [#2651](https://github.com/theholocron/holocron/issues/2651)

## 1.0.0 (2026-12-03)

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

## [0.7.0-alpha.10](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.9...observability-v0.7.0-alpha.10) (2026-12-02)

### Features

* **sentinel:** 🔎 the CI message links the failed job and the logs ([#2862](https://github.com/theholocron/holocron/issues/2862)) ([b956fc6](https://github.com/theholocron/holocron/commit/b956fc6b115d611802891572ae9363bf884fee75)), closes [#2851](https://github.com/theholocron/holocron/issues/2851), references [#2851](https://github.com/theholocron/holocron/issues/2851) [#2851](https://github.com/theholocron/holocron/issues/2851)

## [0.7.0-alpha.9](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.8...observability-v0.7.0-alpha.9) (2026-11-30)

### Features

* **cli:** ✨ an agent layer: its own Environment, never synced, and compared by --shared ([#2718](https://github.com/theholocron/holocron/issues/2718)) ([e80e5f2](https://github.com/theholocron/holocron/commit/e80e5f2933a4a7c2c7e6a251a28a0310e27469dc)), references [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711)

## [0.7.0-alpha.8](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.7...observability-v0.7.0-alpha.8) (2026-11-28)

### Bug Fixes

* 🐛 close the open CodeQL alerts ([#2654](https://github.com/theholocron/holocron/issues/2654)) ([d3a4090](https://github.com/theholocron/holocron/commit/d3a40901d05078fd53d8deb29e454d201e76488f)), references [#2651](https://github.com/theholocron/holocron/issues/2651)

## [0.7.0-alpha.7](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.6...observability-v0.7.0-alpha.7) (2026-11-26)

### Features

* **env-utils:** ✨ add preview to the standard environments ([#2620](https://github.com/theholocron/holocron/issues/2620)) ([e81c217](https://github.com/theholocron/holocron/commit/e81c217d5adfbd6643e79c849e170ac21bc929e4)), closes [#2608](https://github.com/theholocron/holocron/issues/2608)

## [0.7.0-alpha.6](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.5...observability-v0.7.0-alpha.6) (2026-11-22)

### Chores

* **deps:** bump typescript from 5.9.3 to 6.0.3 ([#2393](https://github.com/theholocron/holocron/issues/2393)) ([7510fca](https://github.com/theholocron/holocron/commit/7510fca64c44e23b10c1c0009dc0f1ba3c86a774))

## [0.7.0-alpha.5](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.4...observability-v0.7.0-alpha.5) (2026-11-17)

### Features

* **eslint-config:** ✨ type-aware rules, and fix this repo to pass them ([#2313](https://github.com/theholocron/holocron/issues/2313)) ([bfaa45a](https://github.com/theholocron/holocron/commit/bfaa45af3bffadb3398d8fa5af3ce5cd29d40a95)), closes [#851](https://github.com/theholocron/holocron/issues/851) [#851](https://github.com/theholocron/holocron/issues/851) [#1021](https://github.com/theholocron/holocron/issues/1021)

## [0.7.0-alpha.4](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.3...observability-v0.7.0-alpha.4) (2026-11-10)

### Features

* **observability:** ✨ 🌐 add browser and edge adapters for Sentry and PostHog ([#2040](https://github.com/theholocron/holocron/issues/2040)) ([cf46b57](https://github.com/theholocron/holocron/commit/cf46b57d05d82da47d038439cab6ff15a24b49dc)), closes [#637](https://github.com/theholocron/holocron/issues/637) [#633](https://github.com/theholocron/holocron/issues/633)
* **observability:** ✨ 📱 add React Native adapters for Sentry and PostHog ([#2042](https://github.com/theholocron/holocron/issues/2042)) ([dfe28a6](https://github.com/theholocron/holocron/commit/dfe28a6b88cf3e8dd8d86edcb697e0d520ef3a91)), closes [#637](https://github.com/theholocron/holocron/issues/637) [#633](https://github.com/theholocron/holocron/issues/633) [#637](https://github.com/theholocron/holocron/issues/637)

## [0.7.0-alpha.3](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.2...observability-v0.7.0-alpha.3) (2026-11-08)

### Features

* **env:** 🏷️ read HOLOCRON_ENVIRONMENT before ENVIRONMENT ([#1971](https://github.com/theholocron/holocron/issues/1971)) ([34c7660](https://github.com/theholocron/holocron/commit/34c76602a4e6cef2036d6d703862a8bc93b2f2d1)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)

## [0.7.0-alpha.2](https://github.com/theholocron/holocron/compare/observability-v0.7.0-alpha.1...observability-v0.7.0-alpha.2) (2026-11-07)

### Refactoring

* **kyber:** 🔒 read env through env-utils/lookup in kyber and observability ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1891](https://github.com/theholocron/holocron/issues/1891)) ([ac58fb8](https://github.com/theholocron/holocron/commit/ac58fb879998a5504890ebf049c5d7b1d82ec1e7)), closes [#1890](https://github.com/theholocron/holocron/issues/1890)
* **logging:** ♻️ one Axiom dataset per service, split by the env tag ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1870](https://github.com/theholocron/holocron/issues/1870)) ([7e238d8](https://github.com/theholocron/holocron/commit/7e238d8bbd5b50e8ae70d2b3670f86a88cc4a266)), closes [#1865](https://github.com/theholocron/holocron/issues/1865)

## [0.7.0-alpha.1](https://github.com/theholocron/holocron/compare/observability-v0.6.1-alpha.2...observability-v0.7.0-alpha.1) (2026-11-04)

### Features

* **env-utils:** 🌍 one definition of the environment names and of CI detection ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1696](https://github.com/theholocron/holocron/issues/1696)) ([ffb77bf](https://github.com/theholocron/holocron/commit/ffb77bffafcc44cb4a049ee25f71c3dc3dc550e9))
* **observability:** 🏷️ tag log lines local, dev, ci, stage or prod in one dataset ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1694](https://github.com/theholocron/holocron/issues/1694)) ([a8b2aee](https://github.com/theholocron/holocron/commit/a8b2aee9e72e76502e614306809c4b0f7dfb6a74))

## [0.6.1-alpha.2](https://github.com/theholocron/holocron/compare/observability-v0.6.1-alpha.1...observability-v0.6.1-alpha.2) (2026-11-03)

### Refactoring

* **repo:** ♻️ rename scripts and tasks across this monorepo to the flat ids ([#1646](https://github.com/theholocron/holocron/issues/1646)) ([62f97fe](https://github.com/theholocron/holocron/commit/62f97feec78ebf614e18ffff53eebaa030cfd220)), closes [#1617](https://github.com/theholocron/holocron/issues/1617) [#1617](https://github.com/theholocron/holocron/issues/1617)

### Documentation

* 📝 carry the per-repo agent rules into the monorepo groups ([#1425](https://github.com/theholocron/holocron/issues/1425)) ([77f60e1](https://github.com/theholocron/holocron/commit/77f60e19f321a76dddc23d4840a25855e2729fce)), closes [#1394](https://github.com/theholocron/holocron/issues/1394) [#1394](https://github.com/theholocron/holocron/issues/1394)
* **utils:** 📝 document observability and the utils packages with TSDoc ([#1495](https://github.com/theholocron/holocron/issues/1495)) ([69333e2](https://github.com/theholocron/holocron/commit/69333e291421b9c74822fbca7736217e7a307a0d))

### Chores

* **platform:** ♻️ resolve the in-repo packages from the workspace ([#1370](https://github.com/theholocron/holocron/issues/1370)) ([26c62c2](https://github.com/theholocron/holocron/commit/26c62c2b32124177339fecc2fdf66f808c1981c3)), closes [#1292](https://github.com/theholocron/holocron/issues/1292) [#1367](https://github.com/theholocron/holocron/issues/1367) [#1364](https://github.com/theholocron/holocron/issues/1364)
* **platform:** 🗂️ organize the pnpm catalogs by group and add a who-uses-what report ([#1384](https://github.com/theholocron/holocron/issues/1384)) ([49246a3](https://github.com/theholocron/holocron/commit/49246a3ea3652a6db9539f947fd73a93c7c5370c)), closes [#1380](https://github.com/theholocron/holocron/issues/1380)

## [0.6.1-alpha.1](https://github.com/theholocron/holocron/compare/observability-v0.6.0...observability-v0.6.1-alpha.1) (2026-10-29)

### Bug Fixes

* **observability:** 📝 correct the docs links and drop the duplicate install section ([#1258](https://github.com/theholocron/holocron/issues/1258)) ([fdec2a1](https://github.com/theholocron/holocron/commit/fdec2a187b2ceceb3bd19ba0f5371291e7d1729d))

### Documentation

* **observability:** 📝 move the package docs into the docs site ([88adf03](https://github.com/theholocron/holocron/commit/88adf03ec2e1d7c0e4a950cca14358fa26139a35)), closes [#1207](https://github.com/theholocron/holocron/issues/1207)

### Chores

* fix language ([4032d12](https://github.com/theholocron/holocron/commit/4032d12cab3b02de6e996d05523c4b0ae5007447))
* **observability:** 🔧 adapt the imported package to the workspace ([f97e601](https://github.com/theholocron/holocron/commit/f97e601ae2fccbc665bcb5d8315bbaabd8642c20)), closes [#1207](https://github.com/theholocron/holocron/issues/1207)

## [0.6.0](https://github.com/theholocron/observability/compare/v0.5.0...v0.6.0) (2026-10-16)

### Features

* ✨ add silenceLogger to /testing for muting createLogger in vitest setup files ([#23](https://github.com/theholocron/observability/issues/23)) ([97bff4b](https://github.com/theholocron/observability/commit/97bff4b8dbf0cb90d5e762b8ff657ad4c6f7d1aa))

## [0.5.0](https://github.com/theholocron/observability/compare/v0.4.0...v0.5.0) (2026-10-07)

### Features

- add consoleOutput override to suppress console transports independent of level ([#22](https://github.com/theholocron/observability/issues/22)) ([3bca32a](https://github.com/theholocron/observability/commit/3bca32aa3415ef3c80655a7fd849b02e1b7870a1)), closes [#21](https://github.com/theholocron/observability/issues/21)

## [0.4.0](https://github.com/theholocron/observability/compare/v0.3.2...v0.4.0) (2026-09-23)

### Features

- ✨ add Logger.flush() to drain worker-thread transports before exit ([#18](https://github.com/theholocron/observability/issues/18)) ([03f5080](https://github.com/theholocron/observability/commit/03f5080bb0d8259829cbc9d35067f6196b344ccd))
- ✨ adopt universal generated turbo.json (epic [#672](https://github.com/theholocron/observability/issues/672) Phase 6) ([#16](https://github.com/theholocron/observability/issues/16)) ([7c9e2a7](https://github.com/theholocron/observability/commit/7c9e2a76781902a3a800d394781cfafaad406162)), closes [#691](https://github.com/theholocron/observability/issues/691)

### Bug Fixes

- 🐛 drop stale npm prefix from release prepareCmd ([#14](https://github.com/theholocron/observability/issues/14)) ([ac393d7](https://github.com/theholocron/observability/commit/ac393d7407581db0acb0b08c3274905bb0c0c468))

### Refactoring

- ♻️ migrate to intent-based task vocabulary (epic [#672](https://github.com/theholocron/observability/issues/672)) ([#12](https://github.com/theholocron/observability/issues/12)) ([6cb3fba](https://github.com/theholocron/observability/commit/6cb3fba58da2e74930cca1ec9fc265bac3af5782)), closes [theholocron/holocron#692](https://github.com/theholocron/holocron/issues/692) [theholocron/holocron#681](https://github.com/theholocron/holocron/issues/681)

### Chores

- sync README and repo metadata ([#11](https://github.com/theholocron/observability/issues/11)) ([326e87e](https://github.com/theholocron/observability/commit/326e87ea23be4bdac06195e7e799b506a2d7e061))
- sync README and repo metadata ([#7](https://github.com/theholocron/observability/issues/7)) ([d670e58](https://github.com/theholocron/observability/commit/d670e58fcd20618676dd4e7242d52e7c6b7fe6bf))

## [0.3.2](https://github.com/theholocron/observability/compare/v0.3.1...v0.3.2) (2026-09-11)

### Bug Fixes

- 🐛 rename yamllint.config.yml to .yamllint.yml for auto-detection ([#9](https://github.com/theholocron/observability/issues/9)) ([4867b24](https://github.com/theholocron/observability/commit/4867b248431c9f641e6b20887cda3a0ce7bf49df))

## [0.3.1](https://github.com/theholocron/observability/compare/v0.3.0...v0.3.1) (2026-09-11)

### Bug Fixes

- **hooks:** scope pre-commit GitLeaks scan to staged changes ([#8](https://github.com/theholocron/observability/issues/8)) ([95123e4](https://github.com/theholocron/observability/commit/95123e45373239159f0ba1f64787b778777212ce))

## [0.3.0](https://github.com/theholocron/observability/compare/v0.2.0...v0.3.0) (2026-09-11)

### Features

- ✨ NoopLogger in /core + a /testing subpath (fakeLogger, fakeErrorSink, fakeAnalyticsSink) ([#6](https://github.com/theholocron/observability/issues/6)) ([458b55c](https://github.com/theholocron/observability/commit/458b55c842e769cde610424432c98b9d17752a02)), closes [theholocron/holocron#643](https://github.com/theholocron/holocron/issues/643) [theholocron/holocron#645](https://github.com/theholocron/holocron/issues/645)

### Chores

- ⬆️ bump @theholocron/cli to 4.16.2 + 8.x holocron.config ([#3](https://github.com/theholocron/observability/issues/3)) ([bea3bc3](https://github.com/theholocron/observability/commit/bea3bc31eac382adc01bef5876f2bf17402e42b9)), closes [#642](https://github.com/theholocron/observability/issues/642) [#647](https://github.com/theholocron/observability/issues/647)
- 🔧 holocron setup — ruleset + workflow/config sync ([#5](https://github.com/theholocron/observability/issues/5)) ([069d49b](https://github.com/theholocron/observability/commit/069d49b0b8756cfaf6fdf595cbbebd5b689fafea)), closes [#647](https://github.com/theholocron/observability/issues/647) [#649](https://github.com/theholocron/observability/issues/649) [#649](https://github.com/theholocron/observability/issues/649) [#647](https://github.com/theholocron/observability/issues/647) [theholocron/configs#450](https://github.com/theholocron/configs/issues/450) [theholocron/configs#450](https://github.com/theholocron/configs/issues/450) [#647](https://github.com/theholocron/observability/issues/647)

## [0.2.0](https://github.com/theholocron/observability/compare/v0.1.0...v0.2.0) (2026-09-10)

### Features

- core interfaces + Node adapters + logger ([#2](https://github.com/theholocron/observability/issues/2)) ([9b4d47a](https://github.com/theholocron/observability/commit/9b4d47abf4e2f8ead3d33f84aff0971a1ecae150)), closes [theholocron/holocron#635](https://github.com/theholocron/holocron/issues/635) [theholocron/holocron#636](https://github.com/theholocron/holocron/issues/636)

## [1.7.0](https://github.com/theholocron/observability/compare/v1.6.0...v1.7.0) (2026-09-06)

### Features

- ✨ add wiki navbar links ([#185](https://github.com/theholocron/observability/issues/185)) ([c569469](https://github.com/theholocron/observability/commit/c569469c89754f8ddd5815a6235522f9f915e3be))

### Chores

- ✨ add wiki icon and bump Fern to 5.114.1 ([#182](https://github.com/theholocron/observability/issues/182)) ([cf5cf5a](https://github.com/theholocron/observability/commit/cf5cf5ae673da49167b33201c73dc9ca19e8e186))
- 🗑️ remove orphaned workflow files ([#181](https://github.com/theholocron/observability/issues/181)) ([998af63](https://github.com/theholocron/observability/commit/998af63a234e26c6b6af983e8f6aa6af1f544409))

## [1.6.0](https://github.com/theholocron/observability/compare/v1.5.3...v1.6.0) (2026-09-02)

### Features

- ✨ add wiki/fern docs setup ([#180](https://github.com/theholocron/observability/issues/180)) ([0e6a847](https://github.com/theholocron/observability/commit/0e6a847aa12ead3d6ca3298a4cf6465e19531d74))

### Chores

- 🔧 ⬆️ adopt nodeDocs() preset from @theholocron/holocron-config@7.26.0 ([#178](https://github.com/theholocron/observability/issues/178)) ([4ffc941](https://github.com/theholocron/observability/commit/4ffc941a73cca4259383d73c1b8a2bf2ec6f3b1c))
- sync README and repo metadata ([#177](https://github.com/theholocron/observability/issues/177)) ([a304c3b](https://github.com/theholocron/observability/commit/a304c3baee2544c48804b4de925d896c47aaa09d))

## [1.5.3](https://github.com/theholocron/observability/compare/v1.5.2...v1.5.3) (2026-08-26)

### Bug Fixes

- pin conventional-changelog-conventionalcommits to 9.3.1 ([#175](https://github.com/theholocron/observability/issues/175)) ([6319119](https://github.com/theholocron/observability/commit/6319119f86d317c7db43d9b5e87301da44492548))

### Documentation

- 📚️ add getting-started page, update index with table and CLI snippet, wire sidebar ([#168](https://github.com/theholocron/observability/issues/168)) ([2f947c2](https://github.com/theholocron/observability/commit/2f947c246b68d3a5faab66d22bbe4fa9bd6bae11))

### Chores

- 🔧 bump eslint-config to 7.22.3 and drop n/no-unpublished-import override ([#169](https://github.com/theholocron/observability/issues/169)) ([55ea9e6](https://github.com/theholocron/observability/commit/55ea9e654ac0cbee68da1045d457124cfeaf63ae))
- add development and releases marker blocks to README ([#172](https://github.com/theholocron/observability/issues/172)) ([9a66283](https://github.com/theholocron/observability/commit/9a66283360d49618a326fc071ac16e6dec0773f0))
- add sync workflow to holocron.config ([#171](https://github.com/theholocron/observability/issues/171)) ([10ee27c](https://github.com/theholocron/observability/commit/10ee27c9473a228d312846713a9de41e4bfa5da7))
- sync from theholocron/holocron ([#170](https://github.com/theholocron/observability/issues/170)) ([7e0850a](https://github.com/theholocron/observability/commit/7e0850aec2d9588ee2cd2346aee36107b1560bc9))
- sync from theholocron/holocron ([#173](https://github.com/theholocron/observability/issues/173)) ([348428c](https://github.com/theholocron/observability/commit/348428c960cd4a019d89aa262ce8b2fa57f22059))
- sync from theholocron/holocron ([#174](https://github.com/theholocron/observability/issues/174)) ([4605765](https://github.com/theholocron/observability/commit/4605765d0fe053965cf45494e99d935713174b2b))

## [1.5.2](https://github.com/theholocron/observability/compare/v1.5.1...v1.5.2) (2026-08-20)

## [1.5.1](https://github.com/theholocron/observability/compare/v1.5.0...v1.5.1) (2026-08-18)

## [1.5.0](https://github.com/theholocron/observability/compare/v1.4.0...v1.5.0) (2026-08-18)

## [1.4.0](https://github.com/theholocron/observability/compare/v1.3.2...v1.4.0) (2026-08-15)

## [1.3.2](https://github.com/theholocron/observability/compare/v1.3.1...v1.3.2) (2026-08-03)

## [1.3.1](https://github.com/theholocron/observability/compare/v1.3.0...v1.3.1) (2026-08-03)

## [1.3.0](https://github.com/theholocron/observability/compare/v1.2.1...v1.3.0) (2026-08-03)

# Changelog

## [1.2.1](https://github.com/theholocron/observability/compare/v1.2.0...v1.2.1) (2024-11-08)

### Bug Fixes

- add in tests ([869c1b7](https://github.com/theholocron/observability/commit/869c1b737ea736de9b3dfd9eaf9c183eee49c5a8))

## [1.2.0](https://github.com/theholocron/observability/compare/v1.1.0...v1.2.0) (2024-10-29)

### Features

- ✨ remove changeset for release-please ([c433ab5](https://github.com/theholocron/observability/commit/c433ab50969a141b476e0d84cda8f1d615001035))

## [1.1.0](https://github.com/theholocron/observability/compare/1.0.0...v1.1.0) (2024-10-28)

### Features

- 👷 add parity ([#12](https://github.com/theholocron/observability/issues/12)) ([93d598a](https://github.com/theholocron/observability/commit/93d598a64eb7654db477cc2675670779fb67f9f2))

### Bug Fixes

- typo in tsconfig.json ([b0fac3c](https://github.com/theholocron/observability/commit/b0fac3c0514ce10fdad3aebf8d08347cc03f17a7))
