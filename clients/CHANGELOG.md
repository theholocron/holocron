## [2.25.0](https://github.com/theholocron/holocron/compare/clients-v2.24.0...clients-v2.25.0) (2027-01-02)

### Features

* **apple:** add read-only TestFlight access preflight ([#3495](https://github.com/theholocron/holocron/issues/3495)) ([15c392d](https://github.com/theholocron/holocron/commit/15c392df4e898f857ad77587d4bf7de670d7c258)), references [#3492](https://github.com/theholocron/holocron/issues/3492) [#3493](https://github.com/theholocron/holocron/issues/3493) [rando-id/rando.id#1122](https://github.com/rando-id/rando.id/issues/1122) [PKCS#8](https://github.com/PKCS/issues/8) [#3493](https://github.com/theholocron/holocron/issues/3493)

## [2.24.0](https://github.com/theholocron/holocron/compare/clients-v2.23.0...clients-v2.24.0) (2026-12-28)

### Features

* **cli:** add a flags capability, with Vercel Flags as its first provider ([#3487](https://github.com/theholocron/holocron/issues/3487)) ([14f6458](https://github.com/theholocron/holocron/commit/14f645899dc41cce1fa51427b240ff5197f04bc3)), references [#3485](https://github.com/theholocron/holocron/issues/3485) [#3484](https://github.com/theholocron/holocron/issues/3484)

## [2.23.0](https://github.com/theholocron/holocron/compare/clients-v2.22.0...clients-v2.23.0) (2026-12-28)

### Features

* **clients,plugins:** a Better Auth client and an auth plugin ([#3475](https://github.com/theholocron/holocron/issues/3475)) ([d2a2fd3](https://github.com/theholocron/holocron/commit/d2a2fd34e3a72d9da2afb9b46a915dc4a806da8a)), closes [#3463](https://github.com/theholocron/holocron/issues/3463)

## [2.22.0](https://github.com/theholocron/holocron/compare/clients-v2.21.0...clients-v2.22.0) (2026-12-27)

### Features

* **clients:** ✨ add a client for the App Store Connect API ([#3471](https://github.com/theholocron/holocron/issues/3471)) ([51be171](https://github.com/theholocron/holocron/commit/51be1714cb07b7a7b177ce386c595aea6b0ecfdc)), references [#3466](https://github.com/theholocron/holocron/issues/3466) [#3470](https://github.com/theholocron/holocron/issues/3470)
* **http-client:** ✨ let the token be a function ([#3470](https://github.com/theholocron/holocron/issues/3470)) ([29b54ba](https://github.com/theholocron/holocron/commit/29b54ba9a5d790dd4107988956c98c0507b69629)), references [#3466](https://github.com/theholocron/holocron/issues/3466) [#3469](https://github.com/theholocron/holocron/issues/3469)

## [2.21.0](https://github.com/theholocron/holocron/compare/clients-v2.20.0...clients-v2.21.0) (2026-12-24)

### Features

* **clerk-client:** verify Clerk webhooks ([#3447](https://github.com/theholocron/holocron/issues/3447)) ([68dc9eb](https://github.com/theholocron/holocron/commit/68dc9ebc49da0b58b2757418d2fd156756a7ed78)), references [#3438](https://github.com/theholocron/holocron/issues/3438) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **clients:** add @theholocron/maps-client with a MapsAdapter and Nominatim implementation ([#3451](https://github.com/theholocron/holocron/issues/3451)) ([54f961e](https://github.com/theholocron/holocron/commit/54f961e69dfcfd62c2f69ce9711dea5684be45f4)), references [#725](https://github.com/theholocron/holocron/issues/725) [#3440](https://github.com/theholocron/holocron/issues/3440) [#3432](https://github.com/theholocron/holocron/issues/3432)

## [2.20.0](https://github.com/theholocron/holocron/compare/clients-v2.19.0...clients-v2.20.0) (2026-12-24)

### Features

* **http-client:** accept an AbortSignal per request ([#3449](https://github.com/theholocron/holocron/issues/3449)) ([ac78b48](https://github.com/theholocron/holocron/commit/ac78b483336ff3072e86be57f94770e84702454f)), references [#3437](https://github.com/theholocron/holocron/issues/3437) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **tsconfig:** set noUncheckedIndexedAccess and noImplicitOverride in every preset ([#3431](https://github.com/theholocron/holocron/issues/3431)) ([539d937](https://github.com/theholocron/holocron/commit/539d937d40d5594df4847f7f960f4d536e5c8433)), closes [#3417](https://github.com/theholocron/holocron/issues/3417), references [#3430](https://github.com/theholocron/holocron/issues/3430) [#3430](https://github.com/theholocron/holocron/issues/3430)

### Chores

* type the repository for noUncheckedIndexedAccess and noImplicitOverride ([#3430](https://github.com/theholocron/holocron/issues/3430)) ([a8adf34](https://github.com/theholocron/holocron/commit/a8adf3460fb3ca57420de1fd2168c8bc86c6f552)), references [#3417](https://github.com/theholocron/holocron/issues/3417)

## [2.19.0](https://github.com/theholocron/holocron/compare/clients-v2.18.1...clients-v2.19.0) (2026-12-22)

### Features

* **deploy:** point a PR's web/admin preview at the PR's own API preview ([#3421](https://github.com/theholocron/holocron/issues/3421)) ([84c10a6](https://github.com/theholocron/holocron/commit/84c10a6f4e655359cd2f5fe37ccd15f0abb937a5)), closes [#3420](https://github.com/theholocron/holocron/issues/3420), references [#3416](https://github.com/theholocron/holocron/issues/3416)

## [2.18.1](https://github.com/theholocron/holocron/compare/clients-v2.18.0...clients-v2.18.1) (2026-12-22)

### Bug Fixes

* **vercel:** 🐛 write production and preview secrets as sensitive, not encrypted ([#3414](https://github.com/theholocron/holocron/issues/3414)) ([50d15ea](https://github.com/theholocron/holocron/commit/50d15ea845acd4a238d45a064e55a2fc74c61f3e)), closes [#3413](https://github.com/theholocron/holocron/issues/3413), references [rando-id/rando.id#641](https://github.com/rando-id/rando.id/issues/641)

## [2.18.0](https://github.com/theholocron/holocron/compare/clients-v2.17.0...clients-v2.18.0) (2026-12-21)

### Features

* **cli:** ✨ holocron screenshot: before and after UI screenshots in the PR ([#3404](https://github.com/theholocron/holocron/issues/3404)) ([9c1783e](https://github.com/theholocron/holocron/commit/9c1783e3d7842a3c548f5fcd55a9d86f34788b4f)), closes [#3401](https://github.com/theholocron/holocron/issues/3401), references [#3402](https://github.com/theholocron/holocron/issues/3402)

## [2.17.0](https://github.com/theholocron/holocron/compare/clients-v2.16.0...clients-v2.17.0) (2026-12-21)

### Features

* **probe:** holocron probe usage --vercel, what a provider costs by service and day ([#3398](https://github.com/theholocron/holocron/issues/3398)) ([80ec208](https://github.com/theholocron/holocron/commit/80ec2082a450647c2878460fc52de1235fe736d8)), closes [#3395](https://github.com/theholocron/holocron/issues/3395)

## [2.16.0](https://github.com/theholocron/holocron/compare/clients-v2.15.0...clients-v2.16.0) (2026-12-20)

### Features

* **deploy:** ✨ fail a deploy whose domain was held back, summarise a run, add --no-cache ([#3392](https://github.com/theholocron/holocron/issues/3392)) ([352ca00](https://github.com/theholocron/holocron/commit/352ca007fd3c6aa13172f3c6ac45875384888467)), closes [#3388](https://github.com/theholocron/holocron/issues/3388) [#3388](https://github.com/theholocron/holocron/issues/3388), references [rando-id/rando.id#623](https://github.com/rando-id/rando.id/issues/623)

## [2.15.0](https://github.com/theholocron/holocron/compare/clients-v2.14.0...clients-v2.15.0) (2026-12-20)

### Features

* **deploy:** per-PR preview domains and teardown for git-source apps ([#3386](https://github.com/theholocron/holocron/issues/3386)) ([4d717dd](https://github.com/theholocron/holocron/commit/4d717dd1b9798da522c3b874e42bf5c6b3c5fd53)), references [#3352](https://github.com/theholocron/holocron/issues/3352)

## [2.14.0](https://github.com/theholocron/holocron/compare/clients-v2.13.0...clients-v2.14.0) (2026-12-19)

### Features

* **check:** ✨ add `check release` to show where each release group is ([#3381](https://github.com/theholocron/holocron/issues/3381)) ([55d219c](https://github.com/theholocron/holocron/commit/55d219c9fa6ec9f0c54efbe5623b4ff72407fc42)), closes [#3380](https://github.com/theholocron/holocron/issues/3380)

## [2.13.0](https://github.com/theholocron/holocron/compare/clients-v2.12.0...clients-v2.13.0) (2026-12-19)

### Features

* **vercel:** ✨ label a git-source preview with its branch domain's branch ([#3379](https://github.com/theholocron/holocron/issues/3379)) ([9675a2a](https://github.com/theholocron/holocron/commit/9675a2abf95343404729e6f6603272e6d8edcff4)), closes [#3378](https://github.com/theholocron/holocron/issues/3378)

## [2.12.0](https://github.com/theholocron/holocron/compare/clients-v2.11.0...clients-v2.12.0) (2026-12-17)

### Features

* **vercel:** branch-assigned domains, sha in git-source deploys and preview metadata ([#3354](https://github.com/theholocron/holocron/issues/3354)) ([b04491e](https://github.com/theholocron/holocron/commit/b04491e314ec6dbcccc95b59456b00232c3c82a3)), closes [#3353](https://github.com/theholocron/holocron/issues/3353)

## [2.11.0](https://github.com/theholocron/holocron/compare/clients-v2.10.1...clients-v2.11.0) (2026-12-17)

### Features

* **cli:** squash-only merge policy on generated rulesets and repository settings ([#3349](https://github.com/theholocron/holocron/issues/3349)) ([2a90347](https://github.com/theholocron/holocron/commit/2a903474208cace4509c851151e5b228ba2dfd0f)), closes [#3348](https://github.com/theholocron/holocron/issues/3348), references [#3348](https://github.com/theholocron/holocron/issues/3348)

### CI

* **security:** make betterleaks the required secret scan and remove gitleaks ([#3308](https://github.com/theholocron/holocron/issues/3308)) ([5159943](https://github.com/theholocron/holocron/commit/5159943d94b814bf009970fb7ccce087a46d59c0)), closes [#1573](https://github.com/theholocron/holocron/issues/1573), references [#1573](https://github.com/theholocron/holocron/issues/1573) [#1573](https://github.com/theholocron/holocron/issues/1573)

## [2.10.1](https://github.com/theholocron/holocron/compare/clients-v2.10.0...clients-v2.10.1) (2026-12-16)

### Bug Fixes

* **neon:** 🐛 accept organization and project-scoped API keys ([#3302](https://github.com/theholocron/holocron/issues/3302)) ([2630526](https://github.com/theholocron/holocron/commit/2630526bf57dec4e569b74d61de869278f0c3089)), closes [#3301](https://github.com/theholocron/holocron/issues/3301), references [#3301](https://github.com/theholocron/holocron/issues/3301)

## [2.10.0](https://github.com/theholocron/holocron/compare/clients-v2.9.0...clients-v2.10.0) (2026-12-15)

### Features

* **cli:** make the ruleset's review, status check and bypass settings configurable ([#3294](https://github.com/theholocron/holocron/issues/3294)) ([ce86b62](https://github.com/theholocron/holocron/commit/ce86b62195a18e31138c0d80d90de271698fa724)), closes [#3293](https://github.com/theholocron/holocron/issues/3293), references [#3293](https://github.com/theholocron/holocron/issues/3293)

## [2.9.0](https://github.com/theholocron/holocron/compare/clients-v2.8.0...clients-v2.9.0) (2026-12-13)

### Features

* **fullstory-client:** ✨ add the FullStory client ([#3271](https://github.com/theholocron/holocron/issues/3271)) ([2c6156c](https://github.com/theholocron/holocron/commit/2c6156c36524011c842f6ab528106922ab1911d8)), references [#3270](https://github.com/theholocron/holocron/issues/3270)

### Documentation

* **repo:** 📚️ add a README to each group folder and AGENTS.md to the groups without one ([#3253](https://github.com/theholocron/holocron/issues/3253)) ([5a27e62](https://github.com/theholocron/holocron/commit/5a27e62f8bd2237cc2d1d0e9c0c3f556370fd0c4)), closes [#3251](https://github.com/theholocron/holocron/issues/3251), references [#3214](https://github.com/theholocron/holocron/issues/3214)

## [2.8.0](https://github.com/theholocron/holocron/compare/clients-v2.7.0...clients-v2.8.0) (2026-12-11)

### Features

* **ci:** setup and doctor keep CircleCI's dynamic configuration setting on ([#3200](https://github.com/theholocron/holocron/issues/3200)) ([0b501e4](https://github.com/theholocron/holocron/commit/0b501e4ea36236c3cda5b104160d10fc52bb5143)), closes [#3198](https://github.com/theholocron/holocron/issues/3198), references [#3198](https://github.com/theholocron/holocron/issues/3198)

## [2.7.0](https://github.com/theholocron/holocron/compare/clients-v2.6.0...clients-v2.7.0) (2026-12-10)

### Features

* **ci:** ✨ 👷 run CircleCI in shadow beside Actions, with an on/off switch ([#3180](https://github.com/theholocron/holocron/issues/3180)) ([9a6cad3](https://github.com/theholocron/holocron/commit/9a6cad3733a710dc238b23181490bc77d6a06c60)), references [#3176](https://github.com/theholocron/holocron/issues/3176)

## [2.6.0](https://github.com/theholocron/holocron/compare/clients-v2.5.0...clients-v2.6.0) (2026-12-10)

### Features

* **ci:** holocron cutover ci and a CircleCI ci provider ([#3175](https://github.com/theholocron/holocron/issues/3175)) ([6e11866](https://github.com/theholocron/holocron/commit/6e1186618eda54d35b7f31a98513f8fc6b31f6f2)), references [#3158](https://github.com/theholocron/holocron/issues/3158)

## [2.5.0](https://github.com/theholocron/holocron/compare/clients-v2.4.4...clients-v2.5.0) (2026-12-08)

### Features

* **cli:** start work takes --do-not-merge and --no-draft ([#3118](https://github.com/theholocron/holocron/issues/3118)) ([147aff5](https://github.com/theholocron/holocron/commit/147aff55d02ca10af0a8a9057515f08c82d4f8d5)), references [#3117](https://github.com/theholocron/holocron/issues/3117)

## [2.4.4](https://github.com/theholocron/holocron/compare/clients-v2.4.3...clients-v2.4.4) (2026-12-08)

### Bug Fixes

* **github-client:** set the readers list to add a repo to an org secret ([#3110](https://github.com/theholocron/holocron/issues/3110)) ([0e0cd06](https://github.com/theholocron/holocron/commit/0e0cd065bcf88269ac3b3b2ed9103c670f2e5e50)), references [#3109](https://github.com/theholocron/holocron/issues/3109)

## [2.4.3](https://github.com/theholocron/holocron/compare/clients-v2.4.2...clients-v2.4.3) (2026-12-07)

### Bug Fixes

* **npm-client:** 🐛 encode every slash of a package name, keeping the @ ([#3102](https://github.com/theholocron/holocron/issues/3102)) ([6f131ca](https://github.com/theholocron/holocron/commit/6f131caeb29e60f717613bfebd804b89681dee52))

## [2.4.2](https://github.com/theholocron/holocron/compare/clients-v2.4.1...clients-v2.4.2) (2026-12-07)

### Bug Fixes

* **templates:** 🐛 let a repo made from a template read the organization's secrets ([#3095](https://github.com/theholocron/holocron/issues/3095)) ([77dfd4f](https://github.com/theholocron/holocron/commit/77dfd4fd67e7769264d01b88cc54500fdb96c184)), closes [#3093](https://github.com/theholocron/holocron/issues/3093), references [#3093](https://github.com/theholocron/holocron/issues/3093)

## [2.4.1](https://github.com/theholocron/holocron/compare/clients-v2.4.0...clients-v2.4.1) (2026-12-06)

### Bug Fixes

* **cli:** 🐛 new repo waits for GitHub to copy the template before it clones ([#3070](https://github.com/theholocron/holocron/issues/3070)) ([53f69fc](https://github.com/theholocron/holocron/commit/53f69fcdded82d529a5eb456da858f3c55be9367)), closes [#3064](https://github.com/theholocron/holocron/issues/3064)

## [2.4.0](https://github.com/theholocron/holocron/compare/clients-v2.3.1...clients-v2.4.0) (2026-12-06)

### Features

* **github:** ✨ create a repository from a template through the API ([#3057](https://github.com/theholocron/holocron/issues/3057)) ([6d11ada](https://github.com/theholocron/holocron/commit/6d11adae023051ef12768c94c4d130bf9dbf41f4)), closes [#3053](https://github.com/theholocron/holocron/issues/3053)

## [2.3.1](https://github.com/theholocron/holocron/compare/clients-v2.3.0...clients-v2.3.1) (2026-12-05)

### Bug Fixes

* **cli:** 🐛 sync templates carries each commit through a pull request ([#3028](https://github.com/theholocron/holocron/issues/3028)) ([621b806](https://github.com/theholocron/holocron/commit/621b80623a9d6c654567f7dd2efb875f69cc61b2)), references [#2941](https://github.com/theholocron/holocron/issues/2941)

## [2.3.0](https://github.com/theholocron/holocron/compare/clients-v2.2.0...clients-v2.3.0) (2026-12-05)

### Features

* **cli:** ✨ sync templates publishes one commit per template ([#2971](https://github.com/theholocron/holocron/issues/2971)) ([a22cd6d](https://github.com/theholocron/holocron/commit/a22cd6d9fd64524448be9bb53e1c9200855f9501)), references [#2962](https://github.com/theholocron/holocron/issues/2962)

### CI

* **templates:** 👷 ✨ the templates release runs sync templates and moves the major tag ([#2938](https://github.com/theholocron/holocron/issues/2938)) ([6771609](https://github.com/theholocron/holocron/commit/67716092bb6d8830d54b5ed13b12651d634bf654)), references [#2934](https://github.com/theholocron/holocron/issues/2934) [#2906](https://github.com/theholocron/holocron/issues/2906) [#1229](https://github.com/theholocron/holocron/issues/1229)

## [2.2.0](https://github.com/theholocron/holocron/compare/clients-v2.1.0...clients-v2.2.0) (2026-12-04)

### Features

* **cli:** sync templates publishes each template to its repo ([#2930](https://github.com/theholocron/holocron/issues/2930)) ([bb04675](https://github.com/theholocron/holocron/commit/bb04675840bda7b52f08dece83464ee9b4e60365)), references [#2926](https://github.com/theholocron/holocron/issues/2926)

## [2.1.0](https://github.com/theholocron/holocron/compare/clients-v2.0.0...clients-v2.1.0) (2026-12-03)

### Features

* **cli:** ✨ protect more than the default branch ([#2896](https://github.com/theholocron/holocron/issues/2896)) ([4fdd312](https://github.com/theholocron/holocron/commit/4fdd31209a04b4251cafb78c6bf60cd4ecf9707e)), closes [#2894](https://github.com/theholocron/holocron/issues/2894), references [#2894](https://github.com/theholocron/holocron/issues/2894)

## [2.0.0](https://github.com/theholocron/holocron/compare/clients-v1.58.0...clients-v2.0.0) (2026-12-03)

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
* **release:** clients 1.0.0 [skip ci] ([7f8274c](https://github.com/theholocron/holocron/commit/7f8274c98b1966603255976d211dc9de53387dc3))

## [1.58.0-alpha.78](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.77...clients-v1.58.0-alpha.78) (2026-12-03)

### Bug Fixes

* **cli:** 🐛 the release announcement hides its link cards with <...>, not the embed flag ([#2886](https://github.com/theholocron/holocron/issues/2886)) ([cb6ede2](https://github.com/theholocron/holocron/commit/cb6ede269d55cf790c743b02b99c4a727b8bc2b7)), references [#2847](https://github.com/theholocron/holocron/issues/2847)

## [1.58.0-alpha.77](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.76...clients-v1.58.0-alpha.77) (2026-12-02)

### Bug Fixes

* **sentinel:** 🐛 find a pull request's post without paging the whole archive ([#2872](https://github.com/theholocron/holocron/issues/2872)) ([b8b76a4](https://github.com/theholocron/holocron/commit/b8b76a4c58633b064adc7a861ad567690612774b)), closes [#2870](https://github.com/theholocron/holocron/issues/2870), references [#2870](https://github.com/theholocron/holocron/issues/2870)

## [1.58.0-alpha.76](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.75...clients-v1.58.0-alpha.76) (2026-12-02)

### Features

* **cli:** 🔄 holocron sync prs keeps every pull request's post in step ([#2865](https://github.com/theholocron/holocron/issues/2865)) ([604a36a](https://github.com/theholocron/holocron/commit/604a36aa8ad233cd53b2eb9f155c36dd02308a0a)), closes [#2853](https://github.com/theholocron/holocron/issues/2853), references [#2853](https://github.com/theholocron/holocron/issues/2853)
* **notifications:** 🏷️ the waiting tag becomes in review, and idle posts leave the list ([#2861](https://github.com/theholocron/holocron/issues/2861)) ([230e5f5](https://github.com/theholocron/holocron/commit/230e5f540c357c16b8f0844fe944d8ff031b527c)), closes [#2852](https://github.com/theholocron/holocron/issues/2852), references [#2852](https://github.com/theholocron/holocron/issues/2852)
* **sentinel:** 🔎 the CI message links the failed job and the logs ([#2862](https://github.com/theholocron/holocron/issues/2862)) ([b956fc6](https://github.com/theholocron/holocron/commit/b956fc6b115d611802891572ae9363bf884fee75)), closes [#2851](https://github.com/theholocron/holocron/issues/2851), references [#2851](https://github.com/theholocron/holocron/issues/2851) [#2851](https://github.com/theholocron/holocron/issues/2851)

### Tests

* **github-client:** 🚨 ✅ the forgotten-mint test no longer assumes the order of the requests ([#2848](https://github.com/theholocron/holocron/issues/2848)) ([4afe311](https://github.com/theholocron/holocron/commit/4afe3112c72a8dbb2bde38a2b3fdb4f795752cd1))

## [1.58.0-alpha.75](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.74...clients-v1.58.0-alpha.75) (2026-12-02)

### Bug Fixes

* **deps:** 🐛 make the 1.58.0 client peer floors satisfiable by the alphas ([#2840](https://github.com/theholocron/holocron/issues/2840)) ([56bfc78](https://github.com/theholocron/holocron/commit/56bfc78aa4b0d7b4ad63994ef270c9ef3ec766fd)), closes [#2839](https://github.com/theholocron/holocron/issues/2839), references [#2839](https://github.com/theholocron/holocron/issues/2839)
* **discord-client:** 🐛 wait out a 429 on a webhook message edit ([#2846](https://github.com/theholocron/holocron/issues/2846)) ([45f4582](https://github.com/theholocron/holocron/commit/45f458252a215a4e64d65ec1a6beccd13516eca9)), closes [#2845](https://github.com/theholocron/holocron/issues/2845), references [#2845](https://github.com/theholocron/holocron/issues/2845)

## [1.58.0-alpha.74](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.73...clients-v1.58.0-alpha.74) (2026-12-02)

### Bug Fixes

* **cli:** 🐛 edit webhook messages through their own webhook in cleanup embeds ([#2842](https://github.com/theholocron/holocron/issues/2842)) ([99492d1](https://github.com/theholocron/holocron/commit/99492d12eb4deaf9fbc5583dd73eb54eb6186781)), closes [#2841](https://github.com/theholocron/holocron/issues/2841)

## [1.58.0-alpha.73](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.72...clients-v1.58.0-alpha.73) (2026-12-02)

### Features

* **cli:** ✨ cleanup embeds hides the link previews under existing Discord messages ([#2824](https://github.com/theholocron/holocron/issues/2824)) ([40cb10f](https://github.com/theholocron/holocron/commit/40cb10f92d4aa1878b533d5b66fafd3af3b3b54b)), closes [#2823](https://github.com/theholocron/holocron/issues/2823), references [#2823](https://github.com/theholocron/holocron/issues/2823)

## [1.58.0-alpha.72](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.71...clients-v1.58.0-alpha.72) (2026-12-01)

### Features

* **npm:** ✨ add the registry capability, an npm client and plugin with a token probe ([#2821](https://github.com/theholocron/holocron/issues/2821)) ([54f57ec](https://github.com/theholocron/holocron/commit/54f57ecaa942d29df36c65e3ca0c7d940e4b5a8d)), closes [#2817](https://github.com/theholocron/holocron/issues/2817), references [#2817](https://github.com/theholocron/holocron/issues/2817)

## [1.58.0-alpha.71](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.70...clients-v1.58.0-alpha.71) (2026-12-01)

### Bug Fixes

* **notifications:** 🐛 🔇 no GitHub preview cards under channel posts ([#2820](https://github.com/theholocron/holocron/issues/2820)) ([b03408f](https://github.com/theholocron/holocron/commit/b03408fa569c80d7ef62532014115678ba378203)), closes [#2816](https://github.com/theholocron/holocron/issues/2816)

## [1.58.0-alpha.70](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.69...clients-v1.58.0-alpha.70) (2026-12-01)

### Features

* **discord:** ✨ post a release message, thread on it and read it back ([#2789](https://github.com/theholocron/holocron/issues/2789)) ([5d7132b](https://github.com/theholocron/holocron/commit/5d7132b44d8e1be03e63968c9e5f024827a6346a)), references [#2777](https://github.com/theholocron/holocron/issues/2777)

### Performance

* **github-client:** ⚡ cache installation access tokens ([#2795](https://github.com/theholocron/holocron/issues/2795)) ([de2d6ba](https://github.com/theholocron/holocron/commit/de2d6bafe069eb7c08c605e7621b9697652cb6ac)), closes [#2794](https://github.com/theholocron/holocron/issues/2794), references [#2794](https://github.com/theholocron/holocron/issues/2794)

## [1.58.0-alpha.69](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.68...clients-v1.58.0-alpha.69) (2026-12-01)

### Bug Fixes

* **github-client:** 🐛 read every page of listSecrets and the other single-page lists ([#2797](https://github.com/theholocron/holocron/issues/2797)) ([e14f1cb](https://github.com/theholocron/holocron/commit/e14f1cb917f209629e322cafe6537b57fc2a3393)), closes [#2796](https://github.com/theholocron/holocron/issues/2796)

## [1.58.0-alpha.68](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.67...clients-v1.58.0-alpha.68) (2026-12-01)

### Features

* **cli:** 🔍 doctor environments lists Environments nothing declares ([#2786](https://github.com/theholocron/holocron/issues/2786)) ([6087dd2](https://github.com/theholocron/holocron/commit/6087dd296b7b38f5a870435bb0d317378ca46ad3)), closes [#2785](https://github.com/theholocron/holocron/issues/2785), references [#2785](https://github.com/theholocron/holocron/issues/2785)

## [1.58.0-alpha.67](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.66...clients-v1.58.0-alpha.67) (2026-11-30)

### Features

* **cli:** ✨ issue views as code (repo.views) ([#2739](https://github.com/theholocron/holocron/issues/2739)) ([838891c](https://github.com/theholocron/holocron/commit/838891c90cdf29fc8cc0987552b3115485cb547b)), references [#2733](https://github.com/theholocron/holocron/issues/2733)

## [1.58.0-alpha.66](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.65...clients-v1.58.0-alpha.66) (2026-11-30)

### Features

* **doppler:** ✨ make and revoke a service token through the API ([#2727](https://github.com/theholocron/holocron/issues/2727)) ([a8c4922](https://github.com/theholocron/holocron/commit/a8c49220bc2982f103c512d26968ff7b880964a9)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [1.58.0-alpha.65](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.64...clients-v1.58.0-alpha.65) (2026-11-30)

### Features

* **cli:** ✨ provider <name> revoke deletes a token through the provider's API ([#2716](https://github.com/theholocron/holocron/issues/2716)) ([37be089](https://github.com/theholocron/holocron/commit/37be08922b27c1135f364827feb6454356432e37)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [1.58.0-alpha.64](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.63...clients-v1.58.0-alpha.64) (2026-11-30)

### Features

* **axiom:** ✨ token minting through POST /v2/tokens ([#2708](https://github.com/theholocron/holocron/issues/2708)) ([6883d41](https://github.com/theholocron/holocron/commit/6883d41e6808b578aef7e9e16b84aea6ec39dce9)), references [#2682](https://github.com/theholocron/holocron/issues/2682) [#2682](https://github.com/theholocron/holocron/issues/2682)

## [1.58.0-alpha.63](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.62...clients-v1.58.0-alpha.63) (2026-11-29)

### Features

* **plugins:** ✨ whoami for codecov and turbo ([#2710](https://github.com/theholocron/holocron/issues/2710)) ([2ad1559](https://github.com/theholocron/holocron/commit/2ad1559ea807d7d84afe60deda9e7c6e67c867be)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [1.58.0-alpha.62](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.61...clients-v1.58.0-alpha.62) (2026-11-29)

### Features

* **neon:** ✨ whoami and token minting ([#2696](https://github.com/theholocron/holocron/issues/2696)) ([dcbc51f](https://github.com/theholocron/holocron/commit/dcbc51fae4aa7492b6ad29c6c4037883bc530179)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [1.58.0-alpha.61](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.60...clients-v1.58.0-alpha.61) (2026-11-29)

### Features

* **cli:** ✨ new api-token makes a token through the provider's own API ([#2686](https://github.com/theholocron/holocron/issues/2686)) ([383ceb7](https://github.com/theholocron/holocron/commit/383ceb7947692d11e5065fe279ecfbe8a269a1a7)), references [#2682](https://github.com/theholocron/holocron/issues/2682)
* **cli:** ✨ provider whoami for Vercel and Cloudflare tokens ([#2685](https://github.com/theholocron/holocron/issues/2685)) ([e596baf](https://github.com/theholocron/holocron/commit/e596baffe37b943ea6781f9b4cc4e1de2f0b73c3)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [1.58.0-alpha.60](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.59...clients-v1.58.0-alpha.60) (2026-11-29)

### Bug Fixes

* **cli:** 🐛 setup makes the preview instance's project with no framework preset ([#2680](https://github.com/theholocron/holocron/issues/2680)) ([1a5e4f5](https://github.com/theholocron/holocron/commit/1a5e4f513a38f7aa43f525caac1d518fb6cf2bde)), references [#2203](https://github.com/theholocron/holocron/issues/2203)

## [1.58.0-alpha.59](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.58...clients-v1.58.0-alpha.59) (2026-11-26)

### Features

* **sentinel:** ✨ list the config tree in one request through the git trees API ([#2581](https://github.com/theholocron/holocron/issues/2581)) ([9d6c0c2](https://github.com/theholocron/holocron/commit/9d6c0c292c0914d4aa487a69b6e52e77a82c837e)), references [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426)

## [1.58.0-alpha.58](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.57...clients-v1.58.0-alpha.58) (2026-11-26)

### Features

* **github-client:** ✨ getRepoInstallation finds an App's installation on a repository ([#2617](https://github.com/theholocron/holocron/issues/2617)) ([8ec0a03](https://github.com/theholocron/holocron/commit/8ec0a03e63766dfcc73a6337702462cea09a6f73)), closes [#2609](https://github.com/theholocron/holocron/issues/2609)

## [1.58.0-alpha.57](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.56...clients-v1.58.0-alpha.57) (2026-11-26)

### Bug Fixes

* **cloudflare:** 🐛 find a relay destination by name and masked URL ([#2615](https://github.com/theholocron/holocron/issues/2615)) ([c9fcbb8](https://github.com/theholocron/holocron/commit/c9fcbb8fd2ebc8dba06279f439d81c84fcf732d4)), closes [#2609](https://github.com/theholocron/holocron/issues/2609)

## [1.58.0-alpha.56](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.55...clients-v1.58.0-alpha.56) (2026-11-24)

### Features

* **checkly-client:** ✨ create and update status page incidents ([#2602](https://github.com/theholocron/holocron/issues/2602)) ([4f8fe0d](https://github.com/theholocron/holocron/commit/4f8fe0d907b93c76f3eaf9342da50031d5d249f4)), closes [#2591](https://github.com/theholocron/holocron/issues/2591)

## [1.58.0-alpha.55](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.54...clients-v1.58.0-alpha.55) (2026-11-23)

### Features

* **cli:** ✨ suspend the development GitHub App's installations while holocron dev is not running ([#2580](https://github.com/theholocron/holocron/issues/2580)) ([95dce76](https://github.com/theholocron/holocron/commit/95dce76ac140b9991e688a0c472b4445946d92b5)), closes [#1100](https://github.com/theholocron/holocron/issues/1100)

## [1.58.0-alpha.54](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.53...clients-v1.58.0-alpha.54) (2026-11-23)

### Features

* **checkly-client:** ✨ list and read status page incidents ([#2570](https://github.com/theholocron/holocron/issues/2570)) ([33f2fa1](https://github.com/theholocron/holocron/commit/33f2fa15fc4169474c76c3be8f543686501b27b2)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)

## [1.58.0-alpha.53](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.52...clients-v1.58.0-alpha.53) (2026-11-23)

### Features

* **cli:** ✨ holocron reconcile ci posts the ci aggregate from the state it reads ([#2555](https://github.com/theholocron/holocron/issues/2555)) ([dfeff83](https://github.com/theholocron/holocron/commit/dfeff83520414a6e99706d40e47be7eb6dc84e85)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)
* **cli:** ✨ holocron redeliver webhooks and a deliveries row in doctor github-app ([#2560](https://github.com/theholocron/holocron/issues/2560)) ([2c644f9](https://github.com/theholocron/holocron/commit/2c644f98f51a6f29849970572c3d069c9611d1ce)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)

## [1.58.0-alpha.52](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.51...clients-v1.58.0-alpha.52) (2026-11-23)

### Features

* **github:** ✨ read and write the organization's issue Types ([#2547](https://github.com/theholocron/holocron/issues/2547)) ([1ff702f](https://github.com/theholocron/holocron/commit/1ff702fd5d91066f7af2795ab3d83edf25ef1c7c)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)

## [1.58.0-alpha.51](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.50...clients-v1.58.0-alpha.51) (2026-11-22)

### Chores

* **deps:** bump typescript from 5.9.3 to 6.0.3 ([#2393](https://github.com/theholocron/holocron/issues/2393)) ([7510fca](https://github.com/theholocron/holocron/commit/7510fca64c44e23b10c1c0009dc0f1ba3c86a774))

## [1.58.0-alpha.50](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.49...clients-v1.58.0-alpha.50) (2026-11-21)

### Features

* **notifications:** ✨ make the GitHub webhook for the Dependabot source in setup ([#2538](https://github.com/theholocron/holocron/issues/2538)) ([ca95baa](https://github.com/theholocron/holocron/commit/ca95baa6486c6976f222b78bb0092bb629a10d77))

## [1.58.0-alpha.49](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.48...clients-v1.58.0-alpha.49) (2026-11-20)

### Features

* **cloudflare:** ✨ make the Cloudflare notification webhook for a relay source ([#2472](https://github.com/theholocron/holocron/issues/2472)) ([4bf1bb8](https://github.com/theholocron/holocron/commit/4bf1bb8f928c48c70d733f5fa39f04ad7c1b73ba)), closes [#1666](https://github.com/theholocron/holocron/issues/1666) [#2465](https://github.com/theholocron/holocron/issues/2465)

## [1.58.0-alpha.48](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.47...clients-v1.58.0-alpha.48) (2026-11-20)

### Features

* **vercel:** ✨ make the Vercel webhook for a relay source ([#2470](https://github.com/theholocron/holocron/issues/2470)) ([9bcee98](https://github.com/theholocron/holocron/commit/9bcee98757049726f6cd75842e0aa2bfb795d894))

## [1.58.0-alpha.47](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.46...clients-v1.58.0-alpha.47) (2026-11-20)

### Features

* **doppler:** ✨ make the Doppler webhook for a Comlink relay source ([#2469](https://github.com/theholocron/holocron/issues/2469)) ([f284131](https://github.com/theholocron/holocron/commit/f2841319615330165e792c2f0cd51b59ecb109b0)), closes [#1666](https://github.com/theholocron/holocron/issues/1666)

## [1.58.0-alpha.46](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.45...clients-v1.58.0-alpha.46) (2026-11-20)

### Features

* **issues:** ✨ new issue and update issue carry every issue field ([#2446](https://github.com/theholocron/holocron/issues/2446)) ([b62c17a](https://github.com/theholocron/holocron/commit/b62c17ab9d9a0525e97f0155d13cc410b83e25f3)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)
* **source:** add pull request create, update and mark-ready methods ([#2445](https://github.com/theholocron/holocron/issues/2445)) ([a67612b](https://github.com/theholocron/holocron/commit/a67612b0dab0ab95b8415425c05a6e58d66e4518)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)
* **work:** ✨ add close work: ready the pull request, clean up, abandon ([#2457](https://github.com/theholocron/holocron/issues/2457)) ([a8525f0](https://github.com/theholocron/holocron/commit/a8525f08671dd887a3e60fe7b843bd23850e9dba)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)

## [1.58.0-alpha.45](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.44...clients-v1.58.0-alpha.45) (2026-11-20)

### Features

* **notifications:** ✨ 😀 replace a server emoji whose picture changed in setup notifications ([#2443](https://github.com/theholocron/holocron/issues/2443)) ([f1d1b3d](https://github.com/theholocron/holocron/commit/f1d1b3df3398c06f033fb443bb91a8bb8bcf3395)), closes [#2412](https://github.com/theholocron/holocron/issues/2412)

## [1.58.0-alpha.44](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.43...clients-v1.58.0-alpha.44) (2026-11-18)

### Bug Fixes

* **github:** 🐛 read board items' pull requests in a second step, and say each GraphQL error once ([#2416](https://github.com/theholocron/holocron/issues/2416)) ([2d9031a](https://github.com/theholocron/holocron/commit/2d9031aadf3acad50816e1e981fbc9153d2c5e3c)), closes [#2388](https://github.com/theholocron/holocron/issues/2388)

## [1.58.0-alpha.43](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.42...clients-v1.58.0-alpha.43) (2026-11-18)

### Features

* **notifications:** 🎨 custom server emoji for a forum's default and starter reactions ([#2409](https://github.com/theholocron/holocron/issues/2409)) ([285da03](https://github.com/theholocron/holocron/commit/285da0319ae75ce8bb16ac118cd15501f5ad0088)), closes [#2035](https://github.com/theholocron/holocron/issues/2035)

## [1.58.0-alpha.42](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.41...clients-v1.58.0-alpha.42) (2026-11-18)

### Features

* **cli:** 🩺 doctor workers, check the declared Workers and deployment projects ([#2370](https://github.com/theholocron/holocron/issues/2370)) ([ba80c34](https://github.com/theholocron/holocron/commit/ba80c3411c6fb9a2990a7de2acf9239ec2a260ad)), closes [#1563](https://github.com/theholocron/holocron/issues/1563) [#1563](https://github.com/theholocron/holocron/issues/1563)

## [1.58.0-alpha.41](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.40...clients-v1.58.0-alpha.41) (2026-11-18)

### Bug Fixes

* **vitest-config:** 🐛 leave src/testing.ts out of the library bundle's coverage ([#2371](https://github.com/theholocron/holocron/issues/2371)) ([5cd42f7](https://github.com/theholocron/holocron/commit/5cd42f74f46b6bbd026b9c34d69d962fc44271f0)), closes [#1347](https://github.com/theholocron/holocron/issues/1347)

### Documentation

* **monitoring:** 📚️ 📝 a status page is served at <slug>.checkly-status-page.com ([#2337](https://github.com/theholocron/holocron/issues/2337)) ([1ce4b11](https://github.com/theholocron/holocron/commit/1ce4b11d683a0bf729271e44e74ce559724375f5))

## [1.58.0-alpha.40](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.39...clients-v1.58.0-alpha.40) (2026-11-17)

### Features

* **eslint-config:** ✨ type-aware rules, and fix this repo to pass them ([#2313](https://github.com/theholocron/holocron/issues/2313)) ([bfaa45a](https://github.com/theholocron/holocron/commit/bfaa45af3bffadb3398d8fa5af3ce5cd29d40a95)), closes [#851](https://github.com/theholocron/holocron/issues/851) [#851](https://github.com/theholocron/holocron/issues/851) [#1021](https://github.com/theholocron/holocron/issues/1021)

## [1.58.0-alpha.39](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.38...clients-v1.58.0-alpha.39) (2026-11-17)

### Features

* **monitoring:** ✨ 💓 heartbeats, with the ping URL handed to the 1Password import file ([#2308](https://github.com/theholocron/holocron/issues/2308)) ([9b532b0](https://github.com/theholocron/holocron/commit/9b532b06bd092989a50997c08a8e4f9636e91c3e)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)
* **monitoring:** ✨ 📊 declare and check a private Checkly dashboard ([#2306](https://github.com/theholocron/holocron/issues/2306)) ([40f3b2d](https://github.com/theholocron/holocron/commit/40f3b2d224d28910b0c45a4440c9d3c692c08348)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)
* **monitoring:** ✨ 📟️ declare a status page, its components and rules, and its domain record ([#2307](https://github.com/theholocron/holocron/issues/2307)) ([36cdf41](https://github.com/theholocron/holocron/commit/36cdf41f78d5aec5973b8deca709a4998d8ab1d7)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)
* **monitoring:** ✨ tag checks, and declare Comlink's and the docs site's ([#2305](https://github.com/theholocron/holocron/issues/2305)) ([e451d08](https://github.com/theholocron/holocron/commit/e451d083a12b51c238a0985b2def972dce847f58)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)

## [1.58.0-alpha.38](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.37...clients-v1.58.0-alpha.38) (2026-11-17)

### Features

* **ci:** ✨ delete a PR's Vercel previews when it closes ([#2304](https://github.com/theholocron/holocron/issues/2304)) ([965bd62](https://github.com/theholocron/holocron/commit/965bd6205c14a693cd0773263c8ec6ac53ad1b8c)), closes [#1021](https://github.com/theholocron/holocron/issues/1021)

## [1.58.0-alpha.37](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.36...clients-v1.58.0-alpha.37) (2026-11-16)

### Features

* **github:** ✨ write the issue Priority field from sync issues and migrate ([#2254](https://github.com/theholocron/holocron/issues/2254)) ([0547def](https://github.com/theholocron/holocron/commit/0547defb4d437ee51fdcf007c02b695f0e50bdb5)), closes [#2253](https://github.com/theholocron/holocron/issues/2253) [#2253](https://github.com/theholocron/holocron/issues/2253) [#2253](https://github.com/theholocron/holocron/issues/2253) [#1859](https://github.com/theholocron/holocron/issues/1859)

## [1.58.0-alpha.36](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.35...clients-v1.58.0-alpha.36) (2026-11-16)

### Features

* **codecov:** ✨ check a repository's flags and components against its config ([#2237](https://github.com/theholocron/holocron/issues/2237)) ([ca187e1](https://github.com/theholocron/holocron/commit/ca187e1f425ae949623ce8810961440701972bc7)), closes [#2167](https://github.com/theholocron/holocron/issues/2167) [#2147](https://github.com/theholocron/holocron/issues/2147)

## [1.58.0-alpha.35](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.34...clients-v1.58.0-alpha.35) (2026-11-16)

### Bug Fixes

* **github-client:** 🐛 send only writable fields when a custom property definition is written ([#2234](https://github.com/theholocron/holocron/issues/2234)) ([c0d59c1](https://github.com/theholocron/holocron/commit/c0d59c14acde780ffdcbc6bba08a230f59b851b1))

## [1.58.0-alpha.34](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.33...clients-v1.58.0-alpha.34) (2026-11-16)

### Features

* **turbo:** ✨ add the cache capability, a Turbo client and plugin with a token probe ([#2227](https://github.com/theholocron/holocron/issues/2227)) ([6c41043](https://github.com/theholocron/holocron/commit/6c41043b9797839561715cb8b65b3c70fb6fec88)), closes [#2168](https://github.com/theholocron/holocron/issues/2168)

## [1.58.0-alpha.33](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.32...clients-v1.58.0-alpha.33) (2026-11-15)

### Features

* **codecov:** ✨ add the coverage capability and a Codecov plugin with a token probe ([#2228](https://github.com/theholocron/holocron/issues/2228)) ([ed5c8ff](https://github.com/theholocron/holocron/commit/ed5c8ff03da8d07e3c2badb3bdc2f81e9cf64ee7)), closes [#2167](https://github.com/theholocron/holocron/issues/2167)

## [1.58.0-alpha.32](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.31...clients-v1.58.0-alpha.32) (2026-11-14)

### Features

* **axiom:** ✨ add probe axiom token with per-layer permissions and reachable datasets ([#2166](https://github.com/theholocron/holocron/issues/2166)) ([e6963be](https://github.com/theholocron/holocron/commit/e6963be070260fe54fde53603e9162f194a4b052)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2153](https://github.com/theholocron/holocron/issues/2153)

## [1.58.0-alpha.31](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.30...clients-v1.58.0-alpha.31) (2026-11-14)

### Features

* **postman:** ✨ make the workspace and push hand-written collections ([#2181](https://github.com/theholocron/holocron/issues/2181)) ([756a33e](https://github.com/theholocron/holocron/commit/756a33e606385f48cf62d3dd6e8b19eb7f8748dd)), closes [#2180](https://github.com/theholocron/holocron/issues/2180) [#2180](https://github.com/theholocron/holocron/issues/2180)

## [1.58.0-alpha.30](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.29...clients-v1.58.0-alpha.30) (2026-11-14)

### Features

* **cli:** ✨ report token age and expiry for rotation, starting with Cloudflare ([#2161](https://github.com/theholocron/holocron/issues/2161)) ([533f885](https://github.com/theholocron/holocron/commit/533f8850a3f7faafd41124339e717b59dbdba66c)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2157](https://github.com/theholocron/holocron/issues/2157)

## [1.58.0-alpha.29](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.28...clients-v1.58.0-alpha.29) (2026-11-12)

### Refactoring

* **cli:** ♻️ add setup, upgrade, cleanup and apply ([#2119](https://github.com/theholocron/holocron/issues/2119)) ([b2d3e38](https://github.com/theholocron/holocron/commit/b2d3e381494b5c5a4a6e83068040c01b101da58a)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)

## [1.58.0-alpha.28](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.27...clients-v1.58.0-alpha.28) (2026-11-11)

### Features

* **secrets:** name who can read an org secret when the sync writes it ([#2095](https://github.com/theholocron/holocron/issues/2095)) ([abe8825](https://github.com/theholocron/holocron/commit/abe88255ac61fd3edc41b47b9b9e4c97cfcacca2)), closes [#2062](https://github.com/theholocron/holocron/issues/2062)

## [1.58.0-alpha.27](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.26...clients-v1.58.0-alpha.27) (2026-11-09)

### Features

* **issues:** 🔎 let Issues.search filter by text ([#2006](https://github.com/theholocron/holocron/issues/2006)) ([ba0c983](https://github.com/theholocron/holocron/commit/ba0c983f68ebff04649b81b093f38ce2def2e84e)), closes [#2005](https://github.com/theholocron/holocron/issues/2005)

## [1.58.0-alpha.26](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.25...clients-v1.58.0-alpha.26) (2026-11-09)

### Bug Fixes

* **github-client:** 🐛 read every page of a pull request's files ([#2011](https://github.com/theholocron/holocron/issues/2011)) ([2a75ec5](https://github.com/theholocron/holocron/commit/2a75ec5056c1cba9949b95055d2b062b26b646ac)), closes [#2009](https://github.com/theholocron/holocron/issues/2009)

## [1.58.0-alpha.25](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.24...clients-v1.58.0-alpha.25) (2026-11-09)

### Bug Fixes

* **vercel:** 🐛 send the vercel.json installCommand with a deployment made from files ([#1991](https://github.com/theholocron/holocron/issues/1991)) ([cea7f0d](https://github.com/theholocron/holocron/commit/cea7f0d2f2e09990f51b558b5f0baef63d312af2))

## [1.58.0-alpha.24](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.23...clients-v1.58.0-alpha.24) (2026-11-08)

### Features

* **cli:** ✨ add holocron doctor logs to check the Axiom datasets exist ([#1981](https://github.com/theholocron/holocron/issues/1981)) ([d20a512](https://github.com/theholocron/holocron/commit/d20a5122becb2a1ac104588498896f6d042a8925)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)

## [1.58.0-alpha.23](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.22...clients-v1.58.0-alpha.23) (2026-11-08)

### Bug Fixes

* **sentinel:** 🐛 post only what is new in the error review ([#1964](https://github.com/theholocron/holocron/issues/1964)) ([9eb98c3](https://github.com/theholocron/holocron/commit/9eb98c309a811608c2712b9fc6f0700dafaa8089)), closes [#1949](https://github.com/theholocron/holocron/issues/1949) [#1950](https://github.com/theholocron/holocron/issues/1950)

## [1.58.0-alpha.22](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.21...clients-v1.58.0-alpha.22) (2026-11-08)

### Bug Fixes

* **linear:** 🐛 read a team's auto-close state by its id, which Linear's Team has ([#1945](https://github.com/theholocron/holocron/issues/1945)) ([a64cb93](https://github.com/theholocron/holocron/commit/a64cb935a5067b9907b34b0f6da638a434edba07)), closes [#1944](https://github.com/theholocron/holocron/issues/1944)

## [1.58.0-alpha.21](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.20...clients-v1.58.0-alpha.21) (2026-11-08)

### Features

* **issues:** sync issues between trackers, one direction at a time ([#1934](https://github.com/theholocron/holocron/issues/1934)) ([512d402](https://github.com/theholocron/holocron/commit/512d4028e12287be76b7a5d2945117429c519999)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)

## [1.58.0-alpha.20](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.19...clients-v1.58.0-alpha.20) (2026-11-08)

### Features

* **linear:** apply and compare git automation rules, validate issue templates ([#1930](https://github.com/theholocron/holocron/issues/1930)) ([becf6ed](https://github.com/theholocron/holocron/commit/becf6ed6bd9561714f6e9c46dd4fc50c3126c871)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)

## [1.58.0-alpha.19](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.18...clients-v1.58.0-alpha.19) (2026-11-08)

### Bug Fixes

* **plugins:** 🔇 hide link previews in the pull-request feed forum ([#1926](https://github.com/theholocron/holocron/issues/1926)) ([b417ab4](https://github.com/theholocron/holocron/commit/b417ab4c407f6dc995f6f1e052d17aabc35b7e7c)), closes [#1738](https://github.com/theholocron/holocron/issues/1738)

## [1.58.0-alpha.18](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.17...clients-v1.58.0-alpha.18) (2026-11-08)

### Features

* **env:** 🏷️ read the Holocron-owned variables as HOLOCRON_<NAME> first ([#1911](https://github.com/theholocron/holocron/issues/1911)) ([683311c](https://github.com/theholocron/holocron/commit/683311cb5e9b59dc8821b9b9a43fa1bef32a1c32)), closes [#1864](https://github.com/theholocron/holocron/issues/1864) [#1727](https://github.com/theholocron/holocron/issues/1727)

## [1.58.0-alpha.17](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.16...clients-v1.58.0-alpha.17) (2026-11-07)

### Features

* **cli:** ✨ add holocron provider and Linear setup and doctor ([#1916](https://github.com/theholocron/holocron/issues/1916)) ([2005e2f](https://github.com/theholocron/holocron/commit/2005e2f5e65bd99a4759a188632b914958529350)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)
* **plugins:** ✨ add a Linear plugin and `holocron migrate` between trackers ([#1857](https://github.com/theholocron/holocron/issues/1857)) ([9996268](https://github.com/theholocron/holocron/commit/9996268d92a5cb2b05bc3432f524ebef49088e79)), closes [#1856](https://github.com/theholocron/holocron/issues/1856) [#1856](https://github.com/theholocron/holocron/issues/1856)

## [1.58.0-alpha.16](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.15...clients-v1.58.0-alpha.16) (2026-11-07)

### Features

* **sentinel:** ✨ [#prs](https://github.com/theholocron/holocron/issues/prs) post titled repo#N: title, with the description and no Sourcery ([#1918](https://github.com/theholocron/holocron/issues/1918)) ([8c8b1a6](https://github.com/theholocron/holocron/commit/8c8b1a66f7ee688a0d9c3777437deacb1f957a46))

## [1.58.0-alpha.15](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.14...clients-v1.58.0-alpha.15) (2026-11-07)

### Features

* **repo:** ✨ doctor flags capabilities the org property lacks, `repo properties apply` adds them ([#1873](https://github.com/theholocron/holocron/issues/1873)) ([d359f55](https://github.com/theholocron/holocron/commit/d359f559709b32544bccb28a8d832e555f066f7e)), closes [#1862](https://github.com/theholocron/holocron/issues/1862) [#1862](https://github.com/theholocron/holocron/issues/1862)

### Chores

* **env:** 🔒 read env through env-utils lookup, enable noProcessEnv ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1872](https://github.com/theholocron/holocron/issues/1872)) ([25ba866](https://github.com/theholocron/holocron/commit/25ba8667d1054686edb17ce3ceea0c82f8236ac7))

## [1.58.0-alpha.14](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.13...clients-v1.58.0-alpha.14) (2026-11-07)

### Features

* **doctor:** 🩺 holocron doctor github-app checks an App against its manifest ([#1854](https://github.com/theholocron/holocron/issues/1854)) ([81247cf](https://github.com/theholocron/holocron/commit/81247cf307d27d0f9c780a009b155a934de88fc7)), closes [#1851](https://github.com/theholocron/holocron/issues/1851) [#1851](https://github.com/theholocron/holocron/issues/1851)

## [1.58.0-alpha.13](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.12...clients-v1.58.0-alpha.13) (2026-11-07)

### Features

* **notifications:** 🧵 append, edit and de-duplicate posts in a forum thread ([#1841](https://github.com/theholocron/holocron/issues/1841)) ([750baaa](https://github.com/theholocron/holocron/commit/750baaa1fbf29a240a97d65f71a91fae3d2034a6)), closes [#1832](https://github.com/theholocron/holocron/issues/1832)
* **sentinel:** 📡 post a thread per pull request to the [#prs](https://github.com/theholocron/holocron/issues/prs) forum ([#1843](https://github.com/theholocron/holocron/issues/1843)) ([1b7a51e](https://github.com/theholocron/holocron/commit/1b7a51e4ba396e6d4778c867a715c77adf696cdb)), closes [#1833](https://github.com/theholocron/holocron/issues/1833)

### Documentation

* **github-client:** 📝 document the GraphQL client's exports ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1837](https://github.com/theholocron/holocron/issues/1837)) ([1e92d66](https://github.com/theholocron/holocron/commit/1e92d66c0843c5f825cababdcc664e58a77198fd))

## [1.58.0-alpha.12](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.11...clients-v1.58.0-alpha.12) (2026-11-06)

### Features

* **notifications:** ✨ default and starter reactions for forum channels ([#1825](https://github.com/theholocron/holocron/issues/1825)) ([e0571e3](https://github.com/theholocron/holocron/commit/e0571e30502c1dddf58d105771bca68496a67bd7)), closes [#1822](https://github.com/theholocron/holocron/issues/1822)

## [1.58.0-alpha.11](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.10...clients-v1.58.0-alpha.11) (2026-11-06)

### Features

* **github-client:** 📁 list a directory through the Contents API ([#1797](https://github.com/theholocron/holocron/issues/1797)) ([c85f34e](https://github.com/theholocron/holocron/commit/c85f34e8c5760db948c75f595fffaad959a68f7e)), closes [#1784](https://github.com/theholocron/holocron/issues/1784) [#1784](https://github.com/theholocron/holocron/issues/1784) [#1784](https://github.com/theholocron/holocron/issues/1784)

## [1.58.0-alpha.10](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.9...clients-v1.58.0-alpha.10) (2026-11-06)

### Refactoring

* **http-client:** ♻️ remove deprecated token resolver, now in kyber/secrets ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1780](https://github.com/theholocron/holocron/issues/1780)) ([19896c3](https://github.com/theholocron/holocron/commit/19896c3e0642c6acc6202804e4d12aefd3e3094e))

## [1.58.0-alpha.9](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.8...clients-v1.58.0-alpha.9) (2026-11-06)

### Features

* **cli:** 🌿 add the token resolver to kyber's /secrets and deprecate http-client's copy ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1762](https://github.com/theholocron/holocron/issues/1762)) ([711d9cd](https://github.com/theholocron/holocron/commit/711d9cd3979f9d28b01f48de0b5c08e6d2caec7e))

### Refactoring

* **cli:** 🧹 build the token resolvers on kyber's instead of http-client's ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1763](https://github.com/theholocron/holocron/issues/1763)) ([22591ff](https://github.com/theholocron/holocron/commit/22591ff9ca7a155b823812dd2ab85599a82c6d2b))

## [1.58.0-alpha.8](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.7...clients-v1.58.0-alpha.8) (2026-11-05)

### Features

* **github:** add the projects capability for Projects v2 boards ([#1755](https://github.com/theholocron/holocron/issues/1755)) ([6f05088](https://github.com/theholocron/holocron/commit/6f050883778798347f911657c4a75ac62a1c3a67)), closes [#1744](https://github.com/theholocron/holocron/issues/1744) [#1744](https://github.com/theholocron/holocron/issues/1744)

## [1.58.0-alpha.7](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.6...clients-v1.58.0-alpha.7) (2026-11-03)

### Refactoring

* **repo:** ♻️ rename scripts and tasks across this monorepo to the flat ids ([#1646](https://github.com/theholocron/holocron/issues/1646)) ([62f97fe](https://github.com/theholocron/holocron/commit/62f97feec78ebf614e18ffff53eebaa030cfd220)), closes [#1617](https://github.com/theholocron/holocron/issues/1617) [#1617](https://github.com/theholocron/holocron/issues/1617)

### Documentation

* 📝 clear the alex inclusive-language hits across the markdown ([#1559](https://github.com/theholocron/holocron/issues/1559)) ([573580e](https://github.com/theholocron/holocron/commit/573580ee02d288ce5184d69ee8cc09acbdb95042)), closes [#1263](https://github.com/theholocron/holocron/issues/1263) [#868](https://github.com/theholocron/holocron/issues/868) [#1311](https://github.com/theholocron/holocron/issues/1311) [#1354](https://github.com/theholocron/holocron/issues/1354)

## [1.58.0-alpha.6](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.5...clients-v1.58.0-alpha.6) (2026-11-02)

### Features

* **docs:** 📚 measure every package export, not only the root ([#1531](https://github.com/theholocron/holocron/issues/1531)) ([#1555](https://github.com/theholocron/holocron/issues/1555)) ([ac983a2](https://github.com/theholocron/holocron/commit/ac983a26faaacba3bb8980dd8c98c8677c5ab649))

## [1.58.0-alpha.5](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.4...clients-v1.58.0-alpha.5) (2026-11-02)

### Features

* **discord-client:** 🧵 add forum posts and threads to the bot client ([#1539](https://github.com/theholocron/holocron/issues/1539)) ([cbd4e0b](https://github.com/theholocron/holocron/commit/cbd4e0bb6c14a44fcc5c0a0ae6f7ed4dba594754)), closes [#1535](https://github.com/theholocron/holocron/issues/1535)

## [1.58.0-alpha.4](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.3...clients-v1.58.0-alpha.4) (2026-11-01)

### Refactoring

* **sentinel:** ♻️ run the docs-presence check on the shared rules ([#1526](https://github.com/theholocron/holocron/issues/1526)) ([c2d8cec](https://github.com/theholocron/holocron/commit/c2d8cece9c79b8519749ddc5e9b98770d15929e5)), closes [#929](https://github.com/theholocron/holocron/issues/929)

### Documentation

* **clients:** 📝 document the checkly, postman and netlify clients with TSDoc ([#1490](https://github.com/theholocron/holocron/issues/1490)) ([939d4b4](https://github.com/theholocron/holocron/commit/939d4b448420e7c2e35d83b7981e392522c3749f))
* **clients:** 📝 document the clerk and cloudflare clients with TSDoc ([#1496](https://github.com/theholocron/holocron/issues/1496)) ([596c41a](https://github.com/theholocron/holocron/commit/596c41a0dcedf972a6b20f7037b654054d7cbb9d))
* **clients:** 📝 document the remaining clients with TSDoc ([#1503](https://github.com/theholocron/holocron/issues/1503)) ([a5fb573](https://github.com/theholocron/holocron/commit/a5fb57357f65e76f200943205e4c593f74be4bbf))
* **clients:** 📝 document the vercel, sentry and jira clients with TSDoc ([#1502](https://github.com/theholocron/holocron/issues/1502)) ([6555e53](https://github.com/theholocron/holocron/commit/6555e53b07325fc9d307bb0fe44369ff9d6bf5e5))
* **clients:** 📝 trim the client pages the generated reference duplicates ([#1520](https://github.com/theholocron/holocron/issues/1520)) ([5645029](https://github.com/theholocron/holocron/commit/56450296a9ae723f71a2e447e0a987b9b417af48)), closes [#1512](https://github.com/theholocron/holocron/issues/1512)
* **discord-client:** 📝 document the public API with TSDoc ([#1494](https://github.com/theholocron/holocron/issues/1494)) ([f668053](https://github.com/theholocron/holocron/commit/f668053448e20a8745889d6de45033cb1c260f0c))
* **github-client:** 📝 document the public API with TSDoc ([#1501](https://github.com/theholocron/holocron/issues/1501)) ([fae3b9f](https://github.com/theholocron/holocron/commit/fae3b9fabc0e7dabf5009a67ccde960e4083c72b))
* **zendesk-client:** 📝 document the public API with TSDoc ([#1491](https://github.com/theholocron/holocron/issues/1491)) ([e5f70a2](https://github.com/theholocron/holocron/commit/e5f70a2c60909ee54873922faaa61f39589d2566))

## [1.58.0-alpha.3](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.2...clients-v1.58.0-alpha.3) (2026-10-31)

### Features

* **cli:** 🩺 doctor repo — check the repository settings match the config ([#1456](https://github.com/theholocron/holocron/issues/1456)) ([c157fbb](https://github.com/theholocron/holocron/commit/c157fbb34483e63bbd5fcfdf677f1c84fbeeaaf4)), closes [#1454](https://github.com/theholocron/holocron/issues/1454) [#1162](https://github.com/theholocron/holocron/issues/1162)

## [1.58.0-alpha.2](https://github.com/theholocron/holocron/compare/clients-v1.58.0-alpha.1...clients-v1.58.0-alpha.2) (2026-10-31)

### Features

* **cli:** ⏰ doctor tokens warns a week before a token expires ([#1449](https://github.com/theholocron/holocron/issues/1449)) ([8069eab](https://github.com/theholocron/holocron/commit/8069eab96c5a015440750d569965f1629f99008d))

## [1.58.0-alpha.1](https://github.com/theholocron/holocron/compare/clients-v1.57.1-alpha.2...clients-v1.58.0-alpha.1) (2026-10-31)

### Features

* **cli:** ✨ holocron repo cleanup branches ([#1426](https://github.com/theholocron/holocron/issues/1426)) ([5e0d57f](https://github.com/theholocron/holocron/commit/5e0d57f4f200d303446adab6170b080bb87710ee)), closes [#1417](https://github.com/theholocron/holocron/issues/1417)

### Documentation

* 📝 carry the per-repo agent rules into the monorepo groups ([#1425](https://github.com/theholocron/holocron/issues/1425)) ([77f60e1](https://github.com/theholocron/holocron/commit/77f60e19f321a76dddc23d4840a25855e2729fce)), closes [#1394](https://github.com/theholocron/holocron/issues/1394) [#1394](https://github.com/theholocron/holocron/issues/1394)

## [1.57.1-alpha.2](https://github.com/theholocron/holocron/compare/clients-v1.57.1-alpha.1...clients-v1.57.1-alpha.2) (2026-10-30)

### Bug Fixes

* **cloudflare:** 🐛 retry a read that gets a transient 5xx so repo setup does not fail on one ([#1414](https://github.com/theholocron/holocron/issues/1414)) ([55123d5](https://github.com/theholocron/holocron/commit/55123d5facaa1258883c01aa39c92c9305a64797)), closes [#1398](https://github.com/theholocron/holocron/issues/1398) [#1398](https://github.com/theholocron/holocron/issues/1398)
* **github:** 🐛 say which custom property value GitHub refused on a 422 ([#1413](https://github.com/theholocron/holocron/issues/1413)) ([b1735be](https://github.com/theholocron/holocron/commit/b1735be046c75540a2c5ed897fb8acdc903b229c)), closes [#1397](https://github.com/theholocron/holocron/issues/1397)

### Documentation

* **agents:** 📝 point the repo map at the folders in this monorepo ([#1358](https://github.com/theholocron/holocron/issues/1358)) ([84cc3bc](https://github.com/theholocron/holocron/commit/84cc3bc6016c6a5277c964faa724780391f01c96)), closes [#1321](https://github.com/theholocron/holocron/issues/1321)

### Chores

* **platform:** ♻️ build every package from one root tsdown config ([#1375](https://github.com/theholocron/holocron/issues/1375)) ([d8e7a7d](https://github.com/theholocron/holocron/commit/d8e7a7dc87c377eefb2c7e5f29cbaed74f912666)), closes [#1364](https://github.com/theholocron/holocron/issues/1364)
* **platform:** ♻️ resolve the in-repo packages from the workspace ([#1370](https://github.com/theholocron/holocron/issues/1370)) ([26c62c2](https://github.com/theholocron/holocron/commit/26c62c2b32124177339fecc2fdf66f808c1981c3)), closes [#1292](https://github.com/theholocron/holocron/issues/1292) [#1367](https://github.com/theholocron/holocron/issues/1367) [#1364](https://github.com/theholocron/holocron/issues/1364)
* **platform:** 🗂️ organize the pnpm catalogs by group and add a who-uses-what report ([#1384](https://github.com/theholocron/holocron/issues/1384)) ([49246a3](https://github.com/theholocron/holocron/commit/49246a3ea3652a6db9539f947fd73a93c7c5370c)), closes [#1380](https://github.com/theholocron/holocron/issues/1380)

## [1.57.1-alpha.1](https://github.com/theholocron/holocron/compare/clients-v1.57.0...clients-v1.57.1-alpha.1) (2026-10-29)

### Bug Fixes

* **google-client:** 🐛 move googleapis and google-auth-library to current releases together ([#1295](https://github.com/theholocron/holocron/issues/1295)) ([97b5160](https://github.com/theholocron/holocron/commit/97b5160f97ed942ac5c2d442da08cb5adb1ead73)), closes [#1289](https://github.com/theholocron/holocron/issues/1289) [#1294](https://github.com/theholocron/holocron/issues/1294)

### Documentation

* **clients:** 📝 move the package pages into the docs site ([1ef9d41](https://github.com/theholocron/holocron/commit/1ef9d41be303615ddfdd62cc8faf4b615b298202)), closes [#1211](https://github.com/theholocron/holocron/issues/1211)
* **clients:** 📝 state the MIT license in the READMEs ([4f21d31](https://github.com/theholocron/holocron/commit/4f21d31656f51f94b8176a55c2a1293d4338a9d2)), closes [#1211](https://github.com/theholocron/holocron/issues/1211)

### Chores

* **clients:** 🔧 adapt the imported packages to the workspace ([00f5dc3](https://github.com/theholocron/holocron/commit/00f5dc3e4a9016af8922432bd6e9faeb961cce7b)), closes [#1211](https://github.com/theholocron/holocron/issues/1211)

## [1.57.0](https://github.com/theholocron/clients/compare/v1.56.0...v1.57.0) (2026-10-28)

## [1.56.0](https://github.com/theholocron/clients/compare/v1.55.0...v1.56.0) (2026-10-28)

## [1.55.0](https://github.com/theholocron/clients/compare/v1.54.2...v1.55.0) (2026-10-27)

## [1.54.2](https://github.com/theholocron/clients/compare/v1.54.1...v1.54.2) (2026-10-27)

## [1.54.1](https://github.com/theholocron/clients/compare/v1.54.0...v1.54.1) (2026-10-27)

## [1.54.0](https://github.com/theholocron/clients/compare/v1.53.1...v1.54.0) (2026-10-27)

## [1.53.1](https://github.com/theholocron/clients/compare/v1.53.0...v1.53.1) (2026-10-27)

## [1.53.0](https://github.com/theholocron/clients/compare/v1.52.0...v1.53.0) (2026-10-26)

## [1.52.0](https://github.com/theholocron/clients/compare/v1.51.0...v1.52.0) (2026-10-26)

## [1.51.0](https://github.com/theholocron/clients/compare/v1.50.0...v1.51.0) (2026-10-26)

## [1.50.0](https://github.com/theholocron/clients/compare/v1.49.0...v1.50.0) (2026-10-26)

## [1.49.0](https://github.com/theholocron/clients/compare/v1.48.0...v1.49.0) (2026-10-26)

## [1.48.0](https://github.com/theholocron/clients/compare/v1.47.1...v1.48.0) (2026-10-24)

## [1.47.1](https://github.com/theholocron/clients/compare/v1.47.0...v1.47.1) (2026-10-24)

## [1.47.0](https://github.com/theholocron/clients/compare/v1.46.0...v1.47.0) (2026-10-24)

## [1.46.0](https://github.com/theholocron/clients/compare/v1.45.0...v1.46.0) (2026-10-24)

## [1.45.0](https://github.com/theholocron/clients/compare/v1.44.0...v1.45.0) (2026-10-24)

## [1.44.0](https://github.com/theholocron/clients/compare/v1.43.1...v1.44.0) (2026-10-23)

## [1.43.1](https://github.com/theholocron/clients/compare/v1.43.0...v1.43.1) (2026-10-22)

## [1.43.0](https://github.com/theholocron/clients/compare/v1.42.1...v1.43.0) (2026-10-22)

## [1.42.1](https://github.com/theholocron/clients/compare/v1.42.0...v1.42.1) (2026-10-16)

## [1.42.0](https://github.com/theholocron/clients/compare/v1.41.0...v1.42.0) (2026-10-13)

## [1.41.0](https://github.com/theholocron/clients/compare/v1.40.0...v1.41.0) (2026-10-13)

## [1.40.0](https://github.com/theholocron/clients/compare/v1.39.0...v1.40.0) (2026-10-12)

## [1.39.0](https://github.com/theholocron/clients/compare/v1.38.0...v1.39.0) (2026-10-08)

## [1.38.0](https://github.com/theholocron/clients/compare/v1.37.1...v1.38.0) (2026-10-07)

## [1.37.1](https://github.com/theholocron/clients/compare/v1.37.0...v1.37.1) (2026-10-06)

## [1.37.0](https://github.com/theholocron/clients/compare/v1.36.0...v1.37.0) (2026-10-06)

## [1.36.0](https://github.com/theholocron/clients/compare/v1.35.0...v1.36.0) (2026-10-03)

## [1.35.0](https://github.com/theholocron/clients/compare/v1.34.0...v1.35.0) (2026-10-02)

## [1.34.0](https://github.com/theholocron/clients/compare/v1.33.0...v1.34.0) (2026-10-01)

## [1.33.0](https://github.com/theholocron/clients/compare/v1.32.1...v1.33.0) (2026-09-30)

## [1.32.1](https://github.com/theholocron/clients/compare/v1.32.0...v1.32.1) (2026-09-30)

## [1.32.0](https://github.com/theholocron/clients/compare/v1.31.0...v1.32.0) (2026-09-30)

## [1.31.0](https://github.com/theholocron/clients/compare/v1.30.0...v1.31.0) (2026-09-26)

## [1.30.0](https://github.com/theholocron/clients/compare/v1.29.0...v1.30.0) (2026-09-25)

## [1.29.0](https://github.com/theholocron/clients/compare/v1.28.0...v1.29.0) (2026-09-24)

## [1.28.0](https://github.com/theholocron/clients/compare/v1.27.0...v1.28.0) (2026-09-23)

## [1.27.0](https://github.com/theholocron/clients/compare/v1.26.0...v1.27.0) (2026-09-23)

## [1.26.0](https://github.com/theholocron/clients/compare/v1.25.0...v1.26.0) (2026-09-23)

## [1.25.0](https://github.com/theholocron/clients/compare/v1.24.0...v1.25.0) (2026-09-22)

## [1.24.0](https://github.com/theholocron/clients/compare/v1.23.0...v1.24.0) (2026-09-20)

## [1.23.0](https://github.com/theholocron/clients/compare/v1.22.0...v1.23.0) (2026-09-17)

## [1.22.0](https://github.com/theholocron/clients/compare/v1.21.0...v1.22.0) (2026-09-17)

## [1.21.0](https://github.com/theholocron/clients/compare/v1.20.0...v1.21.0) (2026-09-16)

## [1.20.0](https://github.com/theholocron/clients/compare/v1.19.0...v1.20.0) (2026-09-16)

## [1.19.0](https://github.com/theholocron/clients/compare/v1.18.0...v1.19.0) (2026-09-16)

## [1.18.0](https://github.com/theholocron/clients/compare/v1.17.0...v1.18.0) (2026-09-16)

## [1.17.0](https://github.com/theholocron/clients/compare/v1.16.1...v1.17.0) (2026-09-16)

## [1.16.1](https://github.com/theholocron/clients/compare/v1.16.0...v1.16.1) (2026-09-15)

## [1.16.0](https://github.com/theholocron/clients/compare/v1.15.1...v1.16.0) (2026-09-11)

## [1.15.1](https://github.com/theholocron/clients/compare/v1.15.0...v1.15.1) (2026-09-10)

## [1.15.0](https://github.com/theholocron/clients/compare/v1.14.2...v1.15.0) (2026-09-06)

## [1.14.2](https://github.com/theholocron/clients/compare/v1.14.1...v1.14.2) (2026-09-02)

## [1.14.1](https://github.com/theholocron/clients/compare/v1.14.0...v1.14.1) (2026-09-02)

## [1.14.0](https://github.com/theholocron/clients/compare/v1.13.0...v1.14.0) (2026-09-02)

## [1.13.0](https://github.com/theholocron/clients/compare/v1.12.0...v1.13.0) (2026-09-01)

## [1.12.0](https://github.com/theholocron/clients/compare/v1.11.2...v1.12.0) (2026-08-28)

## [1.11.2](https://github.com/theholocron/clients/compare/v1.11.1...v1.11.2) (2026-08-27)

## [1.11.0](https://github.com/theholocron/clients/compare/v1.10.3...v1.11.0) (2026-08-27)

## [1.10.3](https://github.com/theholocron/clients/compare/v1.10.2...v1.10.3) (2026-08-20)

## [1.10.2](https://github.com/theholocron/clients/compare/v1.10.1...v1.10.2) (2026-08-19)

## [1.10.1](https://github.com/theholocron/clients/compare/v1.10.0...v1.10.1) (2026-08-18)

## [1.10.0](https://github.com/theholocron/clients/compare/v1.9.0...v1.10.0) (2026-08-18)

## [1.9.0](https://github.com/theholocron/clients/compare/v1.8.0...v1.9.0) (2026-08-18)

## [1.8.0](https://github.com/theholocron/clients/compare/v1.7.1...v1.8.0) (2026-08-18)

## [1.7.1](https://github.com/theholocron/clients/compare/v1.7.0...v1.7.1) (2026-08-17)

## [1.7.0](https://github.com/theholocron/clients/compare/v1.6.7...v1.7.0) (2026-08-17)

## [1.6.7](https://github.com/theholocron/clients/compare/v1.6.6...v1.6.7) (2026-08-14)

## [1.6.6](https://github.com/theholocron/clients/compare/v1.6.5...v1.6.6) (2026-08-12)

## [1.6.5](https://github.com/theholocron/clients/compare/v1.6.4...v1.6.5) (2026-08-12)

## [1.6.4](https://github.com/theholocron/clients/compare/v1.6.3...v1.6.4) (2026-08-12)

## [1.6.3](https://github.com/theholocron/clients/compare/v1.6.2...v1.6.3) (2026-08-12)

## [1.6.2](https://github.com/theholocron/clients/compare/v1.6.1...v1.6.2) (2026-08-05)

## [1.6.1](https://github.com/theholocron/clients/compare/v1.6.0...v1.6.1) (2026-08-04)

## [1.6.0](https://github.com/theholocron/clients/compare/v1.5.6...v1.6.0) (2026-08-02)

## [1.5.6](https://github.com/theholocron/clients/compare/v1.5.5...v1.5.6) (2026-08-02)

## [1.5.5](https://github.com/theholocron/clients/compare/v1.5.4...v1.5.5) (2026-07-31)

## [1.5.4](https://github.com/theholocron/clients/compare/v1.5.3...v1.5.4) (2026-07-30)

## [1.5.3](https://github.com/theholocron/clients/compare/v1.5.2...v1.5.3) (2026-07-30)

## [1.5.2](https://github.com/theholocron/clients/compare/v1.5.1...v1.5.2) (2026-07-30)

## [1.5.1](https://github.com/theholocron/clients/compare/v1.5.0...v1.5.1) (2026-07-30)

## [1.5.0](https://github.com/theholocron/clients/compare/v1.4.2...v1.5.0) (2026-07-29)

## [1.4.2](https://github.com/theholocron/clients/compare/v1.4.1...v1.4.2) (2026-07-29)

## [1.4.1](https://github.com/theholocron/clients/compare/v1.4.0...v1.4.1) (2026-07-29)

## [1.4.0](https://github.com/theholocron/clients/compare/v1.3.5...v1.4.0) (2026-07-29)

## [1.3.5](https://github.com/theholocron/clients/compare/v1.3.4...v1.3.5) (2026-07-28)

## [1.3.4](https://github.com/theholocron/clients/compare/v1.3.3...v1.3.4) (2026-07-27)

## [1.3.3](https://github.com/theholocron/clients/compare/v1.3.2...v1.3.3) (2026-07-22)

## [1.3.2](https://github.com/theholocron/clients/compare/v1.3.1...v1.3.2) (2026-07-22)

## [1.3.1](https://github.com/theholocron/clients/compare/v1.3.0...v1.3.1) (2026-07-22)

## [1.3.0](https://github.com/theholocron/clients/compare/v1.2.0...v1.3.0) (2026-07-22)

## [1.2.0](https://github.com/theholocron/clients/compare/v1.1.0...v1.2.0) (2026-07-21)

## [1.1.0](https://github.com/theholocron/clients/compare/v1.0.2...v1.1.0) (2026-07-21)

## [1.0.2](https://github.com/theholocron/clients/compare/v1.0.1...v1.0.2) (2026-07-20)

## [1.0.1](https://github.com/theholocron/clients/compare/v1.0.0...v1.0.1) (2026-07-20)

## 1.0.0 (2026-07-20)

## [0.11.5](https://github.com/theholocron/clients/compare/v0.11.4...v0.11.5) (2026-07-20)

## [0.11.4](https://github.com/theholocron/clients/compare/v0.11.3...v0.11.4) (2026-07-20)

## [0.11.3](https://github.com/theholocron/clients/compare/v0.11.2...v0.11.3) (2026-07-20)

## [0.11.2](https://github.com/theholocron/clients/compare/v0.11.1...v0.11.2) (2026-07-19)

## [0.11.1](https://github.com/theholocron/clients/compare/v0.11.0...v0.11.1) (2026-07-19)

## [0.11.0](https://github.com/theholocron/clients/compare/v0.10.1...v0.11.0) (2026-07-19)

## [0.10.1](https://github.com/theholocron/clients/compare/v0.10.0...v0.10.1) (2026-07-18)

## [0.10.0](https://github.com/theholocron/clients/compare/v0.9.0...v0.10.0) (2026-07-18)

## [0.9.0](https://github.com/theholocron/clients/compare/v0.8.1...v0.9.0) (2026-07-18)

## [0.8.1](https://github.com/theholocron/clients/compare/v0.8.0...v0.8.1) (2026-07-18)

## [0.8.0](https://github.com/theholocron/clients/compare/v0.7.0...v0.8.0) (2026-07-17)

## [0.7.0](https://github.com/theholocron/clients/compare/v0.6.2...v0.7.0) (2026-07-17)

## [0.6.2](https://github.com/theholocron/clients/compare/v0.6.1...v0.6.2) (2026-07-17)

## [0.6.1](https://github.com/theholocron/clients/compare/v0.6.0...v0.6.1) (2026-07-17)

## [0.6.0](https://github.com/theholocron/clients/compare/v0.5.0...v0.6.0) (2026-07-17)

## [0.5.0](https://github.com/theholocron/clients/compare/v0.4.0...v0.5.0) (2026-07-17)

## [0.4.0](https://github.com/theholocron/clients/compare/v0.3.2...v0.4.0) (2026-07-16)

## [0.3.2](https://github.com/theholocron/clients/compare/v0.3.1...v0.3.2) (2026-07-16)

## [0.3.1](https://github.com/theholocron/clients/compare/v0.3.0...v0.3.1) (2026-07-16)

## [0.3.0](https://github.com/theholocron/clients/compare/v0.2.3...v0.3.0) (2026-07-16)

## [0.2.3](https://github.com/theholocron/clients/compare/v0.2.2...v0.2.3) (2026-07-15)

## [0.2.2](https://github.com/theholocron/clients/compare/v0.2.1...v0.2.2) (2026-07-13)

## [0.2.1](https://github.com/theholocron/clients/compare/v0.2.0...v0.2.1) (2026-07-13)

## [0.2.0](https://github.com/theholocron/clients/compare/v0.1.0...v0.2.0) (2026-07-13)
