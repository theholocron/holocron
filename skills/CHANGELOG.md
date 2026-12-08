## [2.0.1](https://github.com/theholocron/holocron/compare/skills-v2.0.0...skills-v2.0.1) (2026-12-08)

### Bug Fixes

* **utils:** exports of six utils name the files the build writes, and the build checks them ([#3137](https://github.com/theholocron/holocron/issues/3137)) ([3dae298](https://github.com/theholocron/holocron/commit/3dae2983082656e58d441609edfb2b48d376ffb0)), references [#3136](https://github.com/theholocron/holocron/issues/3136)

## [2.0.0](https://github.com/theholocron/holocron/compare/skills-v1.13.0...skills-v2.0.0) (2026-12-03)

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
* **release:** skills 1.0.0 [skip ci] ([9f1d780](https://github.com/theholocron/holocron/commit/9f1d780765c06a7e51f2c1be383434eb9fee2db2))

## [1.13.0-alpha.2](https://github.com/theholocron/holocron/compare/skills-v1.13.0-alpha.1...skills-v1.13.0-alpha.2) (2026-11-23)

### Features

* **skills:** ✨ say how to choose an issue Type ([#2552](https://github.com/theholocron/holocron/issues/2552)) ([aa736e7](https://github.com/theholocron/holocron/commit/aa736e795ed0342466f51a61503cd9348f8adce7)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)

## [1.13.0-alpha.1](https://github.com/theholocron/holocron/compare/skills-v1.12.1-alpha.5...skills-v1.13.0-alpha.1) (2026-11-20)

### Features

* **skills:** ✨ add work-effort skill for choosing --effort on new work and new issue ([#2488](https://github.com/theholocron/holocron/issues/2488)) ([0d48207](https://github.com/theholocron/holocron/commit/0d482070644860b76df3988e3931b9eca0420120)), closes [#2486](https://github.com/theholocron/holocron/issues/2486)

## [1.12.1-alpha.5](https://github.com/theholocron/holocron/compare/skills-v1.12.1-alpha.4...skills-v1.12.1-alpha.5) (2026-11-16)

### Refactoring

* **codecov:** ♻️ write codecov.yml from the plugin ([#2247](https://github.com/theholocron/holocron/issues/2247)) ([d718ac8](https://github.com/theholocron/holocron/commit/d718ac8611bfdbd633cdf91a37c7c40cadb06764)), closes [#2238](https://github.com/theholocron/holocron/issues/2238) [#2147](https://github.com/theholocron/holocron/issues/2147)

## [1.12.1-alpha.4](https://github.com/theholocron/holocron/compare/skills-v1.12.1-alpha.3...skills-v1.12.1-alpha.4) (2026-11-12)

### Bug Fixes

* **skills:** name the current install command in holocron-skill-skill ([#2128](https://github.com/theholocron/holocron/issues/2128)) ([5311cc2](https://github.com/theholocron/holocron/commit/5311cc2927503a42bb399bf294e13830be07cd16))

## [1.12.1-alpha.3](https://github.com/theholocron/holocron/compare/skills-v1.12.1-alpha.2...skills-v1.12.1-alpha.3) (2026-11-12)

### Refactoring

* **cli:** ♻️ add install and update, and sweep the old names ([#2122](https://github.com/theholocron/holocron/issues/2122)) ([0ea4071](https://github.com/theholocron/holocron/commit/0ea40712fe111cd96ef8b27fbc095d096c264f81)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ add publish bump-versions, package and tag ([#2120](https://github.com/theholocron/holocron/issues/2120)) ([4ed311d](https://github.com/theholocron/holocron/commit/4ed311d746eec70d64e3ed1b6a6632e501bc794e)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ add setup, upgrade, cleanup and apply ([#2119](https://github.com/theholocron/holocron/issues/2119)) ([b2d3e38](https://github.com/theholocron/holocron/commit/b2d3e381494b5c5a4a6e83068040c01b101da58a)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)

## [1.12.1-alpha.2](https://github.com/theholocron/holocron/compare/skills-v1.12.1-alpha.1...skills-v1.12.1-alpha.2) (2026-11-03)

### Refactoring

* **repo:** ♻️ rename scripts and tasks across this monorepo to the flat ids ([#1646](https://github.com/theholocron/holocron/issues/1646)) ([62f97fe](https://github.com/theholocron/holocron/commit/62f97feec78ebf614e18ffff53eebaa030cfd220)), closes [#1617](https://github.com/theholocron/holocron/issues/1617) [#1617](https://github.com/theholocron/holocron/issues/1617)

### Documentation

* 📝 clear the alex inclusive-language hits across the markdown ([#1559](https://github.com/theholocron/holocron/issues/1559)) ([573580e](https://github.com/theholocron/holocron/commit/573580ee02d288ce5184d69ee8cc09acbdb95042)), closes [#1263](https://github.com/theholocron/holocron/issues/1263) [#868](https://github.com/theholocron/holocron/issues/868) [#1311](https://github.com/theholocron/holocron/issues/1311) [#1354](https://github.com/theholocron/holocron/issues/1354)
* **skills:** 📝 rewrite the scaffolding skills for the monorepo ([#1359](https://github.com/theholocron/holocron/issues/1359)) ([1ca2d4c](https://github.com/theholocron/holocron/commit/1ca2d4c5c0a8c89642c35f84a3b13200a72e0cf4)), closes [#1357](https://github.com/theholocron/holocron/issues/1357) [#1200](https://github.com/theholocron/holocron/issues/1200)

## [1.12.1-alpha.1](https://github.com/theholocron/holocron/compare/skills-v1.12.0...skills-v1.12.1-alpha.1) (2026-10-29)

### Bug Fixes

* **skills:** 🐛 point the README's skill links at src/ ([5b4e83b](https://github.com/theholocron/holocron/commit/5b4e83be964eb0425d85d82d2b081e315b915c5d))

### Documentation

* **skills:** 📝 move the skill pages into the docs site ([52eea91](https://github.com/theholocron/holocron/commit/52eea916cec61ca5cec08b7d090720c35f2b6286)), closes [#1208](https://github.com/theholocron/holocron/issues/1208)

### Chores

* **skills:** 🔧 adapt the imported package to the workspace ([c2fd6b5](https://github.com/theholocron/holocron/commit/c2fd6b569e67e5abca8a8f208fe09bc52e9a9daa)), closes [#1208](https://github.com/theholocron/holocron/issues/1208)
* **skills:** 🔧 satisfy the package.json lint rules ([9d08d2a](https://github.com/theholocron/holocron/commit/9d08d2a00ffe02bb059452620bea9594bc98a8ac)), closes [#1208](https://github.com/theholocron/holocron/issues/1208)

## [1.12.0](https://github.com/theholocron/skills/compare/v1.11.0...v1.12.0) (2026-10-16)

### Features

* ✨ ship the ADR template as an asset of the adr skill ([#106](https://github.com/theholocron/skills/issues/106)) ([eaf4248](https://github.com/theholocron/skills/commit/eaf4248a10b0d401aa89545f9e8c19e23836d011))

## [1.11.0](https://github.com/theholocron/skills/compare/v1.10.1...v1.11.0) (2026-10-12)

### Features

* register 5 more Vercel ecosystem skills ([#105](https://github.com/theholocron/skills/issues/105)) ([bd84e99](https://github.com/theholocron/skills/commit/bd84e9907bdf235f4658ebfab185acb389df4a9d)), closes [#101](https://github.com/theholocron/skills/issues/101)

### Documentation

* **commit-standards:** 📚️ add validate-before-committing workflow ([#101](https://github.com/theholocron/skills/issues/101)) ([dfd2286](https://github.com/theholocron/skills/commit/dfd22860e64fe1bb9c48890143d33ed333945884))

## [1.10.1](https://github.com/theholocron/skills/compare/v1.10.0...v1.10.1) (2026-09-15)

### Bug Fixes

* 🐛 drop stale npm prefix from release prepareCmd ([#99](https://github.com/theholocron/skills/issues/99)) ([b8ddf55](https://github.com/theholocron/skills/commit/b8ddf5568d56569f536529003ea459bf56fa6407))

### Refactoring

* ♻️ migrate to intent-based task vocabulary (epic [#672](https://github.com/theholocron/skills/issues/672)) ([#98](https://github.com/theholocron/skills/issues/98)) ([b109803](https://github.com/theholocron/skills/commit/b1098034ee99b241b01f3ccaf93dd747f5f61f45)), closes [theholocron/skills#97](https://github.com/theholocron/skills/issues/97) [theholocron/holocron#692](https://github.com/theholocron/holocron/issues/692) [theholocron/holocron#681](https://github.com/theholocron/holocron/issues/681)

### Documentation

* 📝 pr-workflow — run holocron ci before pushing ([#93](https://github.com/theholocron/skills/issues/93)) ([3b6ed37](https://github.com/theholocron/skills/commit/3b6ed37559ab6bb4be1c7936b73b0d180b9ef105)), closes [theholocron/holocron#586](https://github.com/theholocron/holocron/issues/586) [#92](https://github.com/theholocron/skills/issues/92) [theholocron/holocron#586](https://github.com/theholocron/holocron/issues/586)

### Chores

* ⬆️ migrate to @theholocron/cli 4.16.2 + holocron-config 8.x ([#94](https://github.com/theholocron/skills/issues/94)) ([e266aac](https://github.com/theholocron/skills/commit/e266aac3177b9cf6ee96577a344b1a442b9d5ddc)), closes [#647](https://github.com/theholocron/skills/issues/647)
* 🔧 holocron setup — ruleset + workflow/config sync ([#96](https://github.com/theholocron/skills/issues/96)) ([8d82e0b](https://github.com/theholocron/skills/commit/8d82e0bbe6965fa6a4a98a514673ccdfa2e62f32)), closes [#647](https://github.com/theholocron/skills/issues/647) [#649](https://github.com/theholocron/skills/issues/649) [#649](https://github.com/theholocron/skills/issues/649) [#647](https://github.com/theholocron/skills/issues/647) [theholocron/holocron#654](https://github.com/theholocron/holocron/issues/654) [theholocron/holocron#647](https://github.com/theholocron/holocron/issues/647) [theholocron/holocron#654](https://github.com/theholocron/holocron/issues/654)

## [1.10.0](https://github.com/theholocron/skills/compare/v1.9.2...v1.10.0) (2026-09-06)

### Features

* ✨ add wiki navbar links ([#90](https://github.com/theholocron/skills/issues/90)) ([aad74e2](https://github.com/theholocron/skills/commit/aad74e2283b93ada36fee283a9bb86e20a9ac6f1))

### Chores

* ✨ add wiki icon to fern provider options ([#87](https://github.com/theholocron/skills/issues/87)) ([c035f5d](https://github.com/theholocron/skills/commit/c035f5d1f175da8a7c4baa7389d1e803d69919bb))
* 🗑️ remove orphaned workflow files ([#86](https://github.com/theholocron/skills/issues/86)) ([a743699](https://github.com/theholocron/skills/commit/a743699fb17086b5051d774f3cd0495faccb7f37))

## [1.9.2](https://github.com/theholocron/skills/compare/v1.9.1...v1.9.2) (2026-09-02)

### Chores

* **deps:** bump the all-dependencies group across 1 directory with 8 updates ([#82](https://github.com/theholocron/skills/issues/82)) ([9048870](https://github.com/theholocron/skills/commit/9048870343cf6c48970eb270ecec58b4087bba1d))

## [1.9.1](https://github.com/theholocron/skills/compare/v1.9.0...v1.9.1) (2026-09-02)

### Bug Fixes

* 🐛 pass fern-org and base-path to enable deployment widget ([#84](https://github.com/theholocron/skills/issues/84)) ([de15086](https://github.com/theholocron/skills/commit/de15086033156642e20b23d4feef3ff811a74a96)), closes [#83](https://github.com/theholocron/skills/issues/83)

## [1.9.0](https://github.com/theholocron/skills/compare/v1.8.1...v1.9.0) (2026-09-02)

### Features

* ✨ add wiki() capability — wiki.theholocron.dev/skills ([#81](https://github.com/theholocron/skills/issues/81)) ([ffaef75](https://github.com/theholocron/skills/commit/ffaef7552767e6d6778a1dfc004af1cc6700bc97))

## [1.8.1](https://github.com/theholocron/skills/compare/v1.8.0...v1.8.1) (2026-08-31)

### Bug Fixes

* 🐛 update /adr skill to docs/decisions/ path ([#79](https://github.com/theholocron/skills/issues/79)) ([3d2eeb8](https://github.com/theholocron/skills/commit/3d2eeb8f833a34dd03247cebb2a01700c69fcee4))

## [1.8.0](https://github.com/theholocron/skills/compare/v1.7.0...v1.8.0) (2026-08-31)

### Features

* **skills:** add AI engineering workflow slash commands ([#78](https://github.com/theholocron/skills/issues/78)) ([5993900](https://github.com/theholocron/skills/commit/59939000b0e667b069c1cb2d8619b73d3d453b65)), closes [#66](https://github.com/theholocron/skills/issues/66)

## [1.7.0](https://github.com/theholocron/skills/compare/v1.6.0...v1.7.0) (2026-08-31)

### Features

* ✨ add enforcement checklists to scaffolding and PR skills ([#77](https://github.com/theholocron/skills/issues/77)) ([c27246d](https://github.com/theholocron/skills/commit/c27246d1dbbcec70a4557aa21945193d9c5a727c)), closes [#67](https://github.com/theholocron/skills/issues/67)

## [1.6.0](https://github.com/theholocron/skills/compare/v1.5.0...v1.6.0) (2026-08-31)

### Features

* ⬆️ adopt nodeDocsSite() preset; bump cli, plugin, and holocron-config ([#75](https://github.com/theholocron/skills/issues/75)) ([c4c2c41](https://github.com/theholocron/skills/commit/c4c2c41f2cc456590312a8e38591a569c533bf65))

### Chores

* ⬆️ adopt nodeDocs() preset from @theholocron/holocron-config@7.26.0 ([#68](https://github.com/theholocron/skills/issues/68)) ([793bafd](https://github.com/theholocron/skills/commit/793bafd3a4540dd7b0884b673419e0e890ba2709))
* ⬆️ bump @theholocron/cli and holocron-plugin-github to 3.37.0 ([#69](https://github.com/theholocron/skills/issues/69)) ([f9d5f56](https://github.com/theholocron/skills/commit/f9d5f56a17d35e29bcfcb60b8255dc0c3c85e2f0))
* ⬆️ bump @theholocron/cli and holocron-plugin-github to 3.37.1 ([#71](https://github.com/theholocron/skills/issues/71)) ([24e3760](https://github.com/theholocron/skills/commit/24e3760a1f50764d3c508093323d9ddc5fa3661d))
* sync from holocron.config ([#76](https://github.com/theholocron/skills/issues/76)) ([f802bf3](https://github.com/theholocron/skills/commit/f802bf36e767e6af13a80eaa385a413c290d33d3))

## [1.5.0](https://github.com/theholocron/skills/compare/v1.4.3...v1.5.0) (2026-08-26)

### Features

* adopt RepoIndex on docs index and bump components-doc (4.5+4.6) ([#62](https://github.com/theholocron/skills/issues/62)) ([f02eec4](https://github.com/theholocron/skills/commit/f02eec4d74409b7f77b1cb172176a69e163d0519))

### Bug Fixes

* 🐛 pin conventional-changelog-conventionalcommits to 9.3.1 — semantic-release@25 ships conventional-changelog-writer@8 which is incompatible with preset v10 ([#64](https://github.com/theholocron/skills/issues/64)) ([be1cbbd](https://github.com/theholocron/skills/commit/be1cbbdce86bbdb4118519af7cfdec12d1bd009b))

### Chores

* add sync workflow to holocron.config ([#63](https://github.com/theholocron/skills/issues/63)) ([ff6a05e](https://github.com/theholocron/skills/commit/ff6a05e35af63988ae748ca60e0f2b03f8a2b7a0))
* **deps:** bump the all-dependencies group with 9 updates ([#61](https://github.com/theholocron/skills/issues/61)) ([45ab017](https://github.com/theholocron/skills/commit/45ab0176cc38b6b056a5aeeeed446055d1c9773a))

## [1.4.3](https://github.com/theholocron/skills/compare/v1.4.2...v1.4.3) (2026-08-24)

## [1.4.2](https://github.com/theholocron/skills/compare/v1.4.1...v1.4.2) (2026-08-20)

## [1.4.1](https://github.com/theholocron/skills/compare/v1.4.0...v1.4.1) (2026-08-20)

## [1.4.0](https://github.com/theholocron/skills/compare/v1.3.3...v1.4.0) (2026-08-19)

## [1.3.3](https://github.com/theholocron/skills/compare/v1.3.2...v1.3.3) (2026-08-15)

## [1.3.2](https://github.com/theholocron/skills/compare/v1.3.1...v1.3.2) (2026-08-02)

## [1.3.1](https://github.com/theholocron/skills/compare/v1.3.0...v1.3.1) (2026-07-31)

## [1.3.0](https://github.com/theholocron/skills/compare/v1.2.0...v1.3.0) (2026-07-31)

## [1.2.1](https://github.com/theholocron/skills/compare/v1.2.0...v1.2.1) (2026-07-29)

## [1.2.0](https://github.com/theholocron/skills/compare/v1.1.3...v1.2.0) (2026-07-28)

## [1.1.3](https://github.com/theholocron/skills/compare/v1.1.2...v1.1.3) (2026-07-22)

## [1.1.2](https://github.com/theholocron/skills/compare/v1.1.1...v1.1.2) (2026-07-22)

## [1.1.2](https://github.com/theholocron/skills/compare/v1.1.1...v1.1.2) (2026-07-22)

## [1.1.1](https://github.com/theholocron/skills/compare/v1.1.0...v1.1.1) (2026-07-22)

## [1.1.0](https://github.com/theholocron/skills/compare/v1.0.0...v1.1.0) (2026-07-22)
