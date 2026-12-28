## [1.14.2](https://github.com/theholocron/holocron/compare/ci-v1.14.1...ci-v1.14.2) (2026-12-28)

### Chores

* **deps:** bump the all-actions group across 3 directories with 1 update ([#3476](https://github.com/theholocron/holocron/issues/3476)) ([d121934](https://github.com/theholocron/holocron/commit/d121934835f1bd0ed8b4eac64f20854aec649172))

## [1.14.1](https://github.com/theholocron/holocron/compare/ci-v1.14.0...ci-v1.14.1) (2026-12-25)

### Bug Fixes

* **ci:** load the op-env action: drop the expression from an input description ([#3465](https://github.com/theholocron/holocron/issues/3465)) ([d56e768](https://github.com/theholocron/holocron/commit/d56e768e7f44cd06522a2fab9d25673684505bca)), closes [#3464](https://github.com/theholocron/holocron/issues/3464)

## [1.14.0](https://github.com/theholocron/holocron/compare/ci-v1.13.1...ci-v1.14.0) (2026-12-24)

### Features

* **ci:** add the op-env composite action that reads a 1Password Environment ([#3452](https://github.com/theholocron/holocron/issues/3452)) ([e455d35](https://github.com/theholocron/holocron/commit/e455d35cb744dd890f1101dbd5f084f7f5e38b78)), references [#73](https://github.com/theholocron/holocron/issues/73) [#3442](https://github.com/theholocron/holocron/issues/3442) [#3432](https://github.com/theholocron/holocron/issues/3432)

## [1.13.1](https://github.com/theholocron/holocron/compare/ci-v1.13.0...ci-v1.13.1) (2026-12-23)

### Chores

* **deps:** bump the all-actions group across 3 directories with 6 updates ([#3428](https://github.com/theholocron/holocron/issues/3428)) ([8330b83](https://github.com/theholocron/holocron/commit/8330b8389b91151d0a45af6cea9351c1d05dc3db))

## [1.13.0](https://github.com/theholocron/holocron/compare/ci-v1.12.3...ci-v1.13.0) (2026-12-22)

### Features

* **deploy:** point a PR's web/admin preview at the PR's own API preview ([#3421](https://github.com/theholocron/holocron/issues/3421)) ([84c10a6](https://github.com/theholocron/holocron/commit/84c10a6f4e655359cd2f5fe37ccd15f0abb937a5)), closes [#3420](https://github.com/theholocron/holocron/issues/3420), references [#3416](https://github.com/theholocron/holocron/issues/3416)

## [1.12.3](https://github.com/theholocron/holocron/compare/ci-v1.12.2...ci-v1.12.3) (2026-12-22)

### Bug Fixes

* **ci:** 🐛 make setup-node follow .node-version ([#3419](https://github.com/theholocron/holocron/issues/3419)) ([9197d0c](https://github.com/theholocron/holocron/commit/9197d0ce97ec6055b4ec052c1418a895f3f37ac1)), closes [#3418](https://github.com/theholocron/holocron/issues/3418), references [#3418](https://github.com/theholocron/holocron/issues/3418)

## [1.12.2](https://github.com/theholocron/holocron/compare/ci-v1.12.1...ci-v1.12.2) (2026-12-20)

### Bug Fixes

* **ci:** 🔧 run sync-specs on the default branch, not on alpha ([#3397](https://github.com/theholocron/holocron/issues/3397)) ([4a46ceb](https://github.com/theholocron/holocron/commit/4a46ceb549e3b779f1da9a603ea66f9a82ef0703))

## [1.12.1](https://github.com/theholocron/holocron/compare/ci-v1.12.0...ci-v1.12.1) (2026-12-20)

### Bug Fixes

* **deploy:** 🐛 pass the dns token to preview deploy and cleanup, skip when it is missing ([#3389](https://github.com/theholocron/holocron/issues/3389)) ([b34a8cf](https://github.com/theholocron/holocron/commit/b34a8cf835244e2c41a6838d369d027532aac82b)), references [#3352](https://github.com/theholocron/holocron/issues/3352) [#3352](https://github.com/theholocron/holocron/issues/3352)

## [1.12.0](https://github.com/theholocron/holocron/compare/ci-v1.11.0...ci-v1.12.0) (2026-12-20)

### Features

* **deploy:** per-PR preview domains and teardown for git-source apps ([#3386](https://github.com/theholocron/holocron/issues/3386)) ([4d717dd](https://github.com/theholocron/holocron/commit/4d717dd1b9798da522c3b874e42bf5c6b3c5fd53)), references [#3352](https://github.com/theholocron/holocron/issues/3352)

## [1.11.0](https://github.com/theholocron/holocron/compare/ci-v1.10.2...ci-v1.11.0) (2026-12-19)

### Features

* **deploy:** ✨ run an app's migration command before it is deployed ([#3384](https://github.com/theholocron/holocron/issues/3384)) ([ed3a460](https://github.com/theholocron/holocron/commit/ed3a46022755afd8aa40e4b9ae94e94c3baa58f3)), closes [#3383](https://github.com/theholocron/holocron/issues/3383)

## [1.10.2](https://github.com/theholocron/holocron/compare/ci-v1.10.1...ci-v1.10.2) (2026-12-18)

### Chores

* **deps:** bump the all-actions group across 3 directories with 4 updates ([#3376](https://github.com/theholocron/holocron/issues/3376)) ([f322023](https://github.com/theholocron/holocron/commit/f322023e3d3ad3c430a92e0ea7669889b6147067))

## [1.10.1](https://github.com/theholocron/holocron/compare/ci-v1.10.0...ci-v1.10.1) (2026-12-18)

### Bug Fixes

* **release:** 🐛 stop a release committing .next and make the deploy-app tests hermetic ([#3365](https://github.com/theholocron/holocron/issues/3365)) ([e87e7cd](https://github.com/theholocron/holocron/commit/e87e7cdf1d8dd39dde605a9661a556b26250228a)), references [#3267](https://github.com/theholocron/holocron/issues/3267) [#3267](https://github.com/theholocron/holocron/issues/3267)

## [1.10.0](https://github.com/theholocron/holocron/compare/ci-v1.9.0...ci-v1.10.0) (2026-12-17)

### Features

* **ci:** make the PR preview reusables usable by another repository ([#3361](https://github.com/theholocron/holocron/issues/3361)) ([c5b2a53](https://github.com/theholocron/holocron/commit/c5b2a536a697baab4ed05a231de834c71236c977)), closes [#3357](https://github.com/theholocron/holocron/issues/3357), references [#3356](https://github.com/theholocron/holocron/issues/3356) [#3356](https://github.com/theholocron/holocron/issues/3356) [#3358](https://github.com/theholocron/holocron/issues/3358) [#3356](https://github.com/theholocron/holocron/issues/3356) [#3360](https://github.com/theholocron/holocron/issues/3360)

## [1.9.0](https://github.com/theholocron/holocron/compare/ci-v1.8.0...ci-v1.9.0) (2026-12-17)

### Features

* **cli:** deploy apps from git source with a generic reusable and approvals ([#3356](https://github.com/theholocron/holocron/issues/3356)) ([19f2608](https://github.com/theholocron/holocron/commit/19f260841fbd07f45d335304c41bcf8dcd082db9)), closes [#3355](https://github.com/theholocron/holocron/issues/3355), references [#3354](https://github.com/theholocron/holocron/issues/3354)

## [1.8.0](https://github.com/theholocron/holocron/compare/ci-v1.7.2...ci-v1.8.0) (2026-12-17)

### Features

* **ci:** lint:openapi task, an OpenAPI spec lint with Spectral ([#3347](https://github.com/theholocron/holocron/issues/3347)) ([18a5369](https://github.com/theholocron/holocron/commit/18a5369105886d8dc9db7b411dc8faccc8ab0e6f))

## [1.7.2](https://github.com/theholocron/holocron/compare/ci-v1.7.1...ci-v1.7.2) (2026-12-17)

### Bug Fixes

* **ci:** 🐛 👷 let a visual build that waits for review pass the job ([#3342](https://github.com/theholocron/holocron/issues/3342)) ([85fd675](https://github.com/theholocron/holocron/commit/85fd67505b7add8e2eeddeee387ff2d8f18396cb)), closes [#3341](https://github.com/theholocron/holocron/issues/3341)

## [1.7.1](https://github.com/theholocron/holocron/compare/ci-v1.7.0...ci-v1.7.1) (2026-12-16)

### Chores

* **deps:** bump the all-actions group across 5 directories with 10 updates ([#3324](https://github.com/theholocron/holocron/issues/3324)) ([7fb7593](https://github.com/theholocron/holocron/commit/7fb759397169a8cbd5fc67efdb2e29abc7a199eb))

## [1.7.0](https://github.com/theholocron/holocron/compare/ci-v1.6.0...ci-v1.7.0) (2026-12-16)

### Features

* **scan:** ✨ let scan:code take a query suite, more than one language and no autobuild ([#3320](https://github.com/theholocron/holocron/issues/3320)) ([f1dfbd8](https://github.com/theholocron/holocron/commit/f1dfbd81561115c8026e5477fe7c90d5c2a76e64)), closes [#3314](https://github.com/theholocron/holocron/issues/3314)

### Documentation

* **repo:** 📚️ add a README to each group folder and AGENTS.md to the groups without one ([#3253](https://github.com/theholocron/holocron/issues/3253)) ([5a27e62](https://github.com/theholocron/holocron/commit/5a27e62f8bd2237cc2d1d0e9c0c3f556370fd0c4)), closes [#3251](https://github.com/theholocron/holocron/issues/3251), references [#3214](https://github.com/theholocron/holocron/issues/3214)

### Chores

* **ci:** build a pull request preview only when it has the preview label ([#3209](https://github.com/theholocron/holocron/issues/3209)) ([5f1f1d8](https://github.com/theholocron/holocron/commit/5f1f1d83fd11e02c55dd0841bdf671c002efc4d4)), closes [#3208](https://github.com/theholocron/holocron/issues/3208), references [#3208](https://github.com/theholocron/holocron/issues/3208)
* **ci:** build Chromatic with TurboSnap and skip drafts and Dependabot ([#3286](https://github.com/theholocron/holocron/issues/3286)) ([c4dd58c](https://github.com/theholocron/holocron/commit/c4dd58c368490a11dac26792e001667a8958bb34)), closes [#3281](https://github.com/theholocron/holocron/issues/3281), references [#3281](https://github.com/theholocron/holocron/issues/3281)

### CI

* **security:** 👷 🔒️ bump the advisory betterleaks pin to the stable 2.0.2 ([#3307](https://github.com/theholocron/holocron/issues/3307)) ([af58c18](https://github.com/theholocron/holocron/commit/af58c18aad30ddb433033a03215ab9f0e6cb516e)), references [#1573](https://github.com/theholocron/holocron/issues/1573)
* **security:** make betterleaks the required secret scan and remove gitleaks ([#3308](https://github.com/theholocron/holocron/issues/3308)) ([5159943](https://github.com/theholocron/holocron/commit/5159943d94b814bf009970fb7ccce087a46d59c0)), closes [#1573](https://github.com/theholocron/holocron/issues/1573), references [#1573](https://github.com/theholocron/holocron/issues/1573) [#1573](https://github.com/theholocron/holocron/issues/1573)
* **tooling:** run the UI folders' browser checks only when they change ([#3220](https://github.com/theholocron/holocron/issues/3220)) ([d4db977](https://github.com/theholocron/holocron/commit/d4db977643fbdca7f3a5513eb6c9fa7ebc5c618f)), references [#3214](https://github.com/theholocron/holocron/issues/3214)

## [1.6.0](https://github.com/theholocron/holocron/compare/ci-v1.5.3...ci-v1.6.0) (2026-12-11)

### Features

* **ci:** ✨ show one CircleCI state job, and call the switch backup instead of shadow ([#3196](https://github.com/theholocron/holocron/issues/3196)) ([cf7d2fa](https://github.com/theholocron/holocron/commit/cf7d2faf73c34e9924cac84fac43e6024c8d455d)), closes [#3193](https://github.com/theholocron/holocron/issues/3193), references [#3193](https://github.com/theholocron/holocron/issues/3193)

## [1.5.3](https://github.com/theholocron/holocron/compare/ci-v1.5.2...ci-v1.5.3) (2026-12-11)

### Bug Fixes

* **ci:** 🐛 👷 install Playwright before the release commit's coverage run ([#3195](https://github.com/theholocron/holocron/issues/3195)) ([8d18eeb](https://github.com/theholocron/holocron/commit/8d18eeb33f9ae7757b73d45c486a9c37bdff8a67)), closes [#3181](https://github.com/theholocron/holocron/issues/3181)

## [1.5.2](https://github.com/theholocron/holocron/compare/ci-v1.5.1...ci-v1.5.2) (2026-12-10)

### Bug Fixes

* **ci:** 🐛 👷 fetch the parents so flagged coverage lands on the pull request's commit ([#3197](https://github.com/theholocron/holocron/issues/3197)) ([b9a0091](https://github.com/theholocron/holocron/commit/b9a009121fc15631ef50d82e6412a7442987329a))

## [1.5.1](https://github.com/theholocron/holocron/compare/ci-v1.5.0...ci-v1.5.1) (2026-12-10)

### Bug Fixes

* **ci:** 🐛 👷 upload one coverage flag per group from the Storybook job ([#3194](https://github.com/theholocron/holocron/issues/3194)) ([7c5ce6d](https://github.com/theholocron/holocron/commit/7c5ce6d2fe6dc1d5e1a59c2a9ef4af0973e7fdc0))

## [1.5.0](https://github.com/theholocron/holocron/compare/ci-v1.4.0...ci-v1.5.0) (2026-12-10)

### Features

* **ci:** read the CircleCI project slug from .circleci/info.yml ([#3184](https://github.com/theholocron/holocron/issues/3184)) ([447a349](https://github.com/theholocron/holocron/commit/447a349a2490c3f34d196fb2e177b042a5d25173)), closes [#3183](https://github.com/theholocron/holocron/issues/3183), references [#3183](https://github.com/theholocron/holocron/issues/3183)

## [1.4.0](https://github.com/theholocron/holocron/compare/ci-v1.3.0...ci-v1.4.0) (2026-12-10)

### Features

* **ci:** ✨ 👷 run CircleCI in shadow beside Actions, with an on/off switch ([#3180](https://github.com/theholocron/holocron/issues/3180)) ([9a6cad3](https://github.com/theholocron/holocron/commit/9a6cad3733a710dc238b23181490bc77d6a06c60)), references [#3176](https://github.com/theholocron/holocron/issues/3176)

## [1.3.0](https://github.com/theholocron/holocron/compare/ci-v1.2.1...ci-v1.3.0) (2026-12-10)

### Features

* **ci:** count a task's commit status in the ci aggregate for a CircleCI cutover ([#3174](https://github.com/theholocron/holocron/issues/3174)) ([114f195](https://github.com/theholocron/holocron/commit/114f195778d51bc0b912cc81cec357ae07fbf555))

## [1.2.1](https://github.com/theholocron/holocron/compare/ci-v1.2.0...ci-v1.2.1) (2026-12-09)

### Chores

* **deps:** bump the all-actions group across 4 directories with 4 updates ([#3171](https://github.com/theholocron/holocron/issues/3171)) ([eb27f99](https://github.com/theholocron/holocron/commit/eb27f991be32ae20c97b32ddb7ad368ad6029cd5))

## [1.2.0](https://github.com/theholocron/holocron/compare/ci-v1.1.1...ci-v1.2.0) (2026-12-09)

### Features

* **ci:** scan:code takes a CodeQL config file ([#3148](https://github.com/theholocron/holocron/issues/3148)) ([604eaf8](https://github.com/theholocron/holocron/commit/604eaf8ee58a0417603e4483db72caa486d7e569)), closes [#3147](https://github.com/theholocron/holocron/issues/3147), references [#3147](https://github.com/theholocron/holocron/issues/3147)

## [1.1.1](https://github.com/theholocron/holocron/compare/ci-v1.1.0...ci-v1.1.1) (2026-12-08)

### Bug Fixes

* **ci:** sentry release takes its sourcemap folder as an input and cannot fail a release ([#3139](https://github.com/theholocron/holocron/issues/3139)) ([950adda](https://github.com/theholocron/holocron/commit/950adda037801a42825f81d9a8cff52f3488172d)), references [#3138](https://github.com/theholocron/holocron/issues/3138)

## [1.1.0](https://github.com/theholocron/holocron/compare/ci-v1.0.8...ci-v1.1.0) (2026-12-08)

### Features

* **astromech:** add the opt-in validate:hold check for the do not merge label ([#3121](https://github.com/theholocron/holocron/issues/3121)) ([c334363](https://github.com/theholocron/holocron/commit/c334363564bd4656a08aae3de5d50a784cb13b74)), references [#3120](https://github.com/theholocron/holocron/issues/3120)

### CI

* **security:** bump the advisory betterleaks pin to 2.0.0-rc.17 ([#3085](https://github.com/theholocron/holocron/issues/3085)) ([8e181c6](https://github.com/theholocron/holocron/commit/8e181c62beb098c8a9a7cd5660b4310003858c96)), references [#1573](https://github.com/theholocron/holocron/issues/1573)

## [1.0.8](https://github.com/theholocron/holocron/compare/ci-v1.0.7...ci-v1.0.8) (2026-12-06)

### Refactoring

* **astromech:** ♻️ 🔥 remove the dotted task aliases and LEGACY_NAMES ([#3045](https://github.com/theholocron/holocron/issues/3045)) ([4c0f151](https://github.com/theholocron/holocron/commit/4c0f151da5f09b6279bcc68bca1998dc44f05f2f)), closes [#1624](https://github.com/theholocron/holocron/issues/1624), references [#1612](https://github.com/theholocron/holocron/issues/1612)

## [1.0.7](https://github.com/theholocron/holocron/compare/ci-v1.0.6...ci-v1.0.7) (2026-12-05)

### Bug Fixes

* **ci:** 🐛 👷 clean up a closed pull request's previews without a source provider ([#3042](https://github.com/theholocron/holocron/issues/3042)) ([c3beed4](https://github.com/theholocron/holocron/commit/c3beed46766239385a8d5bebfa626d51f606614f)), closes [#3022](https://github.com/theholocron/holocron/issues/3022)

## [1.0.6](https://github.com/theholocron/holocron/compare/ci-v1.0.5...ci-v1.0.6) (2026-12-05)

### Bug Fixes

* **ci:** the templates release only dry-runs the sync unless publishing is switched on ([#2961](https://github.com/theholocron/holocron/issues/2961)) ([cc76081](https://github.com/theholocron/holocron/commit/cc76081d913514fb14fb023cd972d21240fa5b82)), closes [#2960](https://github.com/theholocron/holocron/issues/2960), references [#2960](https://github.com/theholocron/holocron/issues/2960) [#2941](https://github.com/theholocron/holocron/issues/2941)

### CI

* **templates:** 👷 ✨ the templates release runs sync templates and moves the major tag ([#2938](https://github.com/theholocron/holocron/issues/2938)) ([6771609](https://github.com/theholocron/holocron/commit/67716092bb6d8830d54b5ed13b12651d634bf654)), references [#2934](https://github.com/theholocron/holocron/issues/2934) [#2906](https://github.com/theholocron/holocron/issues/2906) [#1229](https://github.com/theholocron/holocron/issues/1229)

## [1.0.5](https://github.com/theholocron/holocron/compare/ci-v1.0.4...ci-v1.0.5) (2026-12-04)

### Refactoring

* **ci:** 🧭 spell the ci-v1 reference in the templates and drop rehome ([#2909](https://github.com/theholocron/holocron/issues/2909)) ([b4b1552](https://github.com/theholocron/holocron/commit/b4b1552e83daaf4e25e437c07a19d311e75083a9)), references [#2904](https://github.com/theholocron/holocron/issues/2904)

## [1.0.4](https://github.com/theholocron/holocron/compare/ci-v1.0.3...ci-v1.0.4) (2026-12-04)

### Bug Fixes

* **ci:** 🐛 👷 call holocron's own hosted actions by their ci-v1 reference ([#2905](https://github.com/theholocron/holocron/issues/2905)) ([9969f1a](https://github.com/theholocron/holocron/commit/9969f1a219c11ee647e9c2ae7392d3fb3ba50814)), references [#2904](https://github.com/theholocron/holocron/issues/2904)

## [1.0.3](https://github.com/theholocron/holocron/compare/ci-v1.0.2...ci-v1.0.3) (2026-12-04)

### Bug Fixes

* **ci:** 🐛 👷 call every hosted action by its ci-v1 reference ([#2903](https://github.com/theholocron/holocron/issues/2903)) ([08e975e](https://github.com/theholocron/holocron/commit/08e975e2802e84a612bb0639d2a0d80d6f7f9cb1)), closes [#2901](https://github.com/theholocron/holocron/issues/2901), references [#1478](https://github.com/theholocron/holocron/issues/1478)

### Chores

* **ci:** 🔧 👷 drop the old Sentinel App secret names from the reusables ([#2091](https://github.com/theholocron/holocron/issues/2091)) ([daf5ed8](https://github.com/theholocron/holocron/commit/daf5ed8902cdfafb7a4e8f5cebdd8207652e1382)), references [#2058](https://github.com/theholocron/holocron/issues/2058)

## [1.0.2](https://github.com/theholocron/holocron/compare/ci-v1.0.1...ci-v1.0.2) (2026-12-03)

### Refactoring

* **ci:** 🧭 flip CI_HOME to ci-v1 and drop the legacy-name gate ([#1693](https://github.com/theholocron/holocron/issues/1693)) ([c7959b0](https://github.com/theholocron/holocron/commit/c7959b0c83655d24220b526b7cd136998897de37)), references [#1623](https://github.com/theholocron/holocron/issues/1623)

## [1.0.1](https://github.com/theholocron/holocron/compare/ci-v1.0.0...ci-v1.0.1) (2026-12-03)

### Bug Fixes

* **ci:** 🐛 send the release token with the push that moves the major tag ([#2898](https://github.com/theholocron/holocron/issues/2898)) ([6f30600](https://github.com/theholocron/holocron/commit/6f30600772db51261938dd6758f8a45dad871ba6)), closes [#2897](https://github.com/theholocron/holocron/issues/2897), references [#2897](https://github.com/theholocron/holocron/issues/2897) [#1478](https://github.com/theholocron/holocron/issues/1478)

## 1.0.0 (2026-12-03)

### ⚠ BREAKING CHANGES

* **auth:** HOLOCRON_GH_TOKEN and GITHUB_TOKEN are no longer
  accepted as token sources. Set per-feature env vars or store tokens via
  `holocron auth set github.<feature> <PAT>`. See docs/tokens.md and
  NEXT_STEPS.md for migration steps.
* promote 2.0.0-alpha to stable ([#217](https://github.com/theholocron/holocron/issues/217))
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
* **auth:** per-feature GitHub token env vars with fine-grained scopes ([#237](https://github.com/theholocron/holocron/issues/237)) ([a5a50c4](https://github.com/theholocron/holocron/commit/a5a50c4dc16339b423871fd643257d36fec68891)), closes [#231](https://github.com/theholocron/holocron/issues/231), references [#238](https://github.com/theholocron/holocron/issues/238) [#49635](https://github.com/theholocron/holocron/issues/49635)
* **deploy:** replace per-type reusable workflows with unified deploy.yml ([#353](https://github.com/theholocron/holocron/issues/353)) ([ba5443a](https://github.com/theholocron/holocron/commit/ba5443a273e44b5915282f30c6657f4419c13be7)), closes [#341](https://github.com/theholocron/holocron/issues/341)
* **holocron-plugin-cloudflare:** ✨ wire Cloudflare Pages preview deploy to holocron ([#423](https://github.com/theholocron/holocron/issues/423)) ([8a8c2c2](https://github.com/theholocron/holocron/commit/8a8c2c2faf89b85d0c4908754ac5f227dca53391))
* move Sentry release tracking into workflow ([#256](https://github.com/theholocron/holocron/issues/256)) ([122ffc5](https://github.com/theholocron/holocron/commit/122ffc5c3c87d40d0d44eb67cf436dfe9de5bd5c))
* promote 2.0.0-alpha to stable ([#217](https://github.com/theholocron/holocron/issues/217)) ([ec8b802](https://github.com/theholocron/holocron/commit/ec8b8025300d037ba0e2729ebe24e94c0adf160c)), closes [#81](https://github.com/theholocron/holocron/issues/81) [#75](https://github.com/theholocron/holocron/issues/75) [#75](https://github.com/theholocron/holocron/issues/75) [#108](https://github.com/theholocron/holocron/issues/108) [#110](https://github.com/theholocron/holocron/issues/110) [#111](https://github.com/theholocron/holocron/issues/111) [#112](https://github.com/theholocron/holocron/issues/112) [#117](https://github.com/theholocron/holocron/issues/117), references [configs#202](https://github.com/configs/issues/202) [#202](https://github.com/theholocron/holocron/issues/202) [#115](https://github.com/theholocron/holocron/issues/115) [#115](https://github.com/theholocron/holocron/issues/115) [#75](https://github.com/theholocron/holocron/issues/75) [#75](https://github.com/theholocron/holocron/issues/75) [#81](https://github.com/theholocron/holocron/issues/81) [#117](https://github.com/theholocron/holocron/issues/117) [#112](https://github.com/theholocron/holocron/issues/112) [#112](https://github.com/theholocron/holocron/issues/112) [#112](https://github.com/theholocron/holocron/issues/112) [#120](https://github.com/theholocron/holocron/issues/120)
* v2 release line — capability-based plugin architecture ([#83](https://github.com/theholocron/holocron/issues/83)) ([d9211ad](https://github.com/theholocron/holocron/commit/d9211ade3253e3689b968d8d03913c76b289622a)), closes [#74](https://github.com/theholocron/holocron/issues/74), references [#74](https://github.com/theholocron/holocron/issues/74) [#75](https://github.com/theholocron/holocron/issues/75) [#75](https://github.com/theholocron/holocron/issues/75) [#75](https://github.com/theholocron/holocron/issues/75) [theholocron/configs#197](https://github.com/theholocron/configs/issues/197) [#77](https://github.com/theholocron/holocron/issues/77) [#77](https://github.com/theholocron/holocron/issues/77) [#78](https://github.com/theholocron/holocron/issues/78) [#78](https://github.com/theholocron/holocron/issues/78) [#79](https://github.com/theholocron/holocron/issues/79) [#80](https://github.com/theholocron/holocron/issues/80) [#79](https://github.com/theholocron/holocron/issues/79) [#80](https://github.com/theholocron/holocron/issues/80) [#79](https://github.com/theholocron/holocron/issues/79) [#80](https://github.com/theholocron/holocron/issues/80) [#81](https://github.com/theholocron/holocron/issues/81) [#75](https://github.com/theholocron/holocron/issues/75) [#81](https://github.com/theholocron/holocron/issues/81) [#15](https://github.com/theholocron/holocron/issues/15) [#16-20](https://github.com/theholocron/holocron/issues/16-20)

### Bug Fixes

* 🐛 add deployments: write to deploy-preview workflow permissions ([#427](https://github.com/theholocron/holocron/issues/427)) ([f35f88d](https://github.com/theholocron/holocron/commit/f35f88dca044f69512872fa5b93bc48e2a59e2ad))

### Chores

* ⬆️  update deps; run sync ([#481](https://github.com/theholocron/holocron/issues/481)) ([40784d8](https://github.com/theholocron/holocron/commit/40784d821ac21c68638c8f2c0e4baab4dcf8f307)), references [theholocron/cloudflare-client#310](https://github.com/theholocron/cloudflare-client/issues/310)
* **deps:** bump pnpm/action-setup in the all-actions group ([#354](https://github.com/theholocron/holocron/issues/354)) ([5e8353b](https://github.com/theholocron/holocron/commit/5e8353b84c65a1b2377e35e478e1fe7ac53aa4a1))
* **deps:** bump pnpm/action-setup in the all-actions group ([#616](https://github.com/theholocron/holocron/issues/616)) ([fdee7de](https://github.com/theholocron/holocron/commit/fdee7de4f12867ffc26a2e06fa5c7122ff6a4cd1))
* **deps:** bump the all-actions group with 3 updates ([#218](https://github.com/theholocron/holocron/issues/218)) ([3479fcf](https://github.com/theholocron/holocron/commit/3479fcf09cd3c4796dc03027c761aa2b49380d83))
* sync README and repo metadata ([#550](https://github.com/theholocron/holocron/issues/550)) ([4a96cc1](https://github.com/theholocron/holocron/commit/4a96cc1ea228431957d88cbda936760f7fa3487c))

### CI

* 👷 add cleanup job and closed type to deploy workflow ([#436](https://github.com/theholocron/holocron/issues/436)) ([03b3acb](https://github.com/theholocron/holocron/commit/03b3acbdd29b1f1fdde79857cd79ccb3891f336e))
* **release:** add main to push trigger branches for stable releases ([fd7c8fd](https://github.com/theholocron/holocron/commit/fd7c8fdac33780572e724657199e7523f2335fe2))
* **release:** flip to alpha-prerelease branch + main-stable ([#89](https://github.com/theholocron/holocron/issues/89)) ([5891a41](https://github.com/theholocron/holocron/commit/5891a41e5ce86c87763203d33a8e67a4c6e5d5e2)), references [#84](https://github.com/theholocron/holocron/issues/84)
* **release:** install npm 11+ so pnpm's publish delegate does OIDC ([#92](https://github.com/theholocron/holocron/issues/92)) ([d2c1eef](https://github.com/theholocron/holocron/commit/d2c1eef61fd3033de5c1e0cffde55eb11c2a562b))
* **release:** pause push trigger + OIDC fix [clean apply] ([bc79aae](https://github.com/theholocron/holocron/commit/bc79aaeb004df0afdae5ff7a0e35392de24411ee)), references [#91](https://github.com/theholocron/holocron/issues/91)
* **release:** re-enable push trigger now that OIDC works end-to-end ([#93](https://github.com/theholocron/holocron/issues/93)) ([a12d1ed](https://github.com/theholocron/holocron/commit/a12d1ed59fbe1a60fdb864903a6bd89038d6ae33))
* **release:** remove main from push trigger — v2 feat commits would republish as v1.1.0 ([b2051c7](https://github.com/theholocron/holocron/commit/b2051c7189732126999a0c7316c07b14e2802ce2)), references [#93](https://github.com/theholocron/holocron/issues/93)
* **release:** use GH_TOKEN for semantic-release git push ([#222](https://github.com/theholocron/holocron/issues/222)) ([e4dbe43](https://github.com/theholocron/holocron/commit/e4dbe4392e26a53110ee0d232ff8ee578c158409))
* **release:** use RELEASE_TOKEN for semantic-release git push ([#223](https://github.com/theholocron/holocron/issues/223)) ([d2fce32](https://github.com/theholocron/holocron/commit/d2fce323a191d6bff7e7993315999e35e727bbdc))
* **workflows:** split into separated workflows + super-linter for lint ([#86](https://github.com/theholocron/holocron/issues/86)) ([cda0095](https://github.com/theholocron/holocron/commit/cda00950a9719c8674470fa738e66404d4fdf72c)), references [#85](https://github.com/theholocron/holocron/issues/85) [#74](https://github.com/theholocron/holocron/issues/74)
