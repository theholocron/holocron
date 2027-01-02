## [6.39.0](https://github.com/theholocron/holocron/compare/v6.38.1...v6.39.0) (2027-01-02)

### Features

* **apple:** add read-only TestFlight access preflight ([#3495](https://github.com/theholocron/holocron/issues/3495)) ([15c392d](https://github.com/theholocron/holocron/commit/15c392df4e898f857ad77587d4bf7de670d7c258)), references [#3492](https://github.com/theholocron/holocron/issues/3492) [#3493](https://github.com/theholocron/holocron/issues/3493) [rando-id/rando.id#1122](https://github.com/rando-id/rando.id/issues/1122) [PKCS#8](https://github.com/PKCS/issues/8) [#3493](https://github.com/theholocron/holocron/issues/3493)

## [6.38.1](https://github.com/theholocron/holocron/compare/v6.38.0...v6.38.1) (2027-01-02)

### Bug Fixes

* **apple:** restrict preview export to internal TestFlight ([#3493](https://github.com/theholocron/holocron/issues/3493)) ([130f3e9](https://github.com/theholocron/holocron/commit/130f3e98b70394ea40591617aa0337dedd9daed0)), references [#3492](https://github.com/theholocron/holocron/issues/3492) [rando-id/rando.id#1122](https://github.com/rando-id/rando.id/issues/1122) [#3466](https://github.com/theholocron/holocron/issues/3466)

### Chores

* **specs:** 🔄 sync spec discussions ([#3494](https://github.com/theholocron/holocron/issues/3494)) ([f2b664a](https://github.com/theholocron/holocron/commit/f2b664aaa9c42738cbfbc7d4af00ef9e415f3ae0)), references [#1535](https://github.com/theholocron/holocron/issues/1535)

## [6.38.0](https://github.com/theholocron/holocron/compare/v6.37.0...v6.38.0) (2026-12-28)

### Features

* **cli:** add a flags capability, with Vercel Flags as its first provider ([#3487](https://github.com/theholocron/holocron/issues/3487)) ([14f6458](https://github.com/theholocron/holocron/commit/14f645899dc41cce1fa51427b240ff5197f04bc3)), references [#3485](https://github.com/theholocron/holocron/issues/3485) [#3484](https://github.com/theholocron/holocron/issues/3484)

### Documentation

* **specs:** propose a provider-neutral flags capability ([#3485](https://github.com/theholocron/holocron/issues/3485)) ([e05bc5e](https://github.com/theholocron/holocron/commit/e05bc5e8788a0e65a8ae8d88678928e51b0cb099)), references [#3484](https://github.com/theholocron/holocron/issues/3484)

### Chores

* **specs:** 🔄 sync spec discussions ([#3486](https://github.com/theholocron/holocron/issues/3486)) ([d6ba4ac](https://github.com/theholocron/holocron/commit/d6ba4acf63d208f371f360087e4a64e4cdba2606)), references [#1535](https://github.com/theholocron/holocron/issues/1535)

## [6.37.0](https://github.com/theholocron/holocron/compare/v6.36.2...v6.37.0) (2026-12-28)

### Features

* **cli:** add a TXT value next to existing ones in new domain ([#3483](https://github.com/theholocron/holocron/issues/3483)) ([92225b7](https://github.com/theholocron/holocron/commit/92225b74f169190f50b61ed0e8738558dc03c368)), closes [#3480](https://github.com/theholocron/holocron/issues/3480)

## [6.36.2](https://github.com/theholocron/holocron/compare/v6.36.1...v6.36.2) (2026-12-28)

### Bug Fixes

* **cli:** doctor releases no longer fails a tag for packages that joined after it ([#3482](https://github.com/theholocron/holocron/issues/3482)) ([54b01fc](https://github.com/theholocron/holocron/commit/54b01fc530264b3a8d47ab8ec60d7d3e1bb76b05)), closes [#3481](https://github.com/theholocron/holocron/issues/3481)

## [6.36.1](https://github.com/theholocron/holocron/compare/v6.36.0...v6.36.1) (2026-12-28)

### Chores

* **deps:** bump jsdom from 26.1.0 to 31.3.0 ([#3478](https://github.com/theholocron/holocron/issues/3478)) ([3bdf114](https://github.com/theholocron/holocron/commit/3bdf1144c55ad7aeb8cf917be639dbcc769ace6a))
* **deps:** bump the all-actions group across 3 directories with 1 update ([#3476](https://github.com/theholocron/holocron/issues/3476)) ([d121934](https://github.com/theholocron/holocron/commit/d121934835f1bd0ed8b4eac64f20854aec649172))

## [6.36.0](https://github.com/theholocron/holocron/compare/v6.35.0...v6.36.0) (2026-12-28)

### Features

* **cli:** ✨ build and test Xcode apps with a native capability and the Apple plugin ([#3468](https://github.com/theholocron/holocron/issues/3468)) ([b7b2558](https://github.com/theholocron/holocron/commit/b7b2558507ed48c0091a74850112bf7e34aa2a16)), references [#3466](https://github.com/theholocron/holocron/issues/3466) [#3467](https://github.com/theholocron/holocron/issues/3467)
* **cli:** ✨ deploy an Xcode app to TestFlight and the App Store ([#3472](https://github.com/theholocron/holocron/issues/3472)) ([aaf4264](https://github.com/theholocron/holocron/commit/aaf426435299f27dce25588b40f1bc7ad5ea35a2)), closes [#3466](https://github.com/theholocron/holocron/issues/3466) [#3471](https://github.com/theholocron/holocron/issues/3471)
* **cli:** ✨ install and open an Xcode app, doctor native and probe apple devices ([#3469](https://github.com/theholocron/holocron/issues/3469)) ([e700b61](https://github.com/theholocron/holocron/commit/e700b612cf067e54a37156e4b1fc6b84b99d70a6)), references [#3466](https://github.com/theholocron/holocron/issues/3466) [#3468](https://github.com/theholocron/holocron/issues/3468)
* **clients,plugins:** a Better Auth client and an auth plugin ([#3475](https://github.com/theholocron/holocron/issues/3475)) ([d2a2fd3](https://github.com/theholocron/holocron/commit/d2a2fd34e3a72d9da2afb9b46a915dc4a806da8a)), closes [#3463](https://github.com/theholocron/holocron/issues/3463)
* **clients:** ✨ add a client for the App Store Connect API ([#3471](https://github.com/theholocron/holocron/issues/3471)) ([51be171](https://github.com/theholocron/holocron/commit/51be1714cb07b7a7b177ce386c595aea6b0ecfdc)), references [#3466](https://github.com/theholocron/holocron/issues/3466) [#3470](https://github.com/theholocron/holocron/issues/3470)

### Documentation

* **specs:** add the Apple apps spec ([#3467](https://github.com/theholocron/holocron/issues/3467)) ([77aa86f](https://github.com/theholocron/holocron/commit/77aa86f9c9c56bc27efcdf774632c218af5b7363)), references [#3466](https://github.com/theholocron/holocron/issues/3466)

### Chores

* **specs:** 🔄 sync spec discussions ([#3474](https://github.com/theholocron/holocron/issues/3474)) ([013ee86](https://github.com/theholocron/holocron/commit/013ee8613d5579822bb7f7527bb31a099353b371)), references [#1535](https://github.com/theholocron/holocron/issues/1535)
* **specs:** 🔄 sync spec discussions ([#3479](https://github.com/theholocron/holocron/issues/3479)) ([a9210f6](https://github.com/theholocron/holocron/commit/a9210f6bbcee43aab0d896329b41d125c9bc4b2f)), references [#1535](https://github.com/theholocron/holocron/issues/1535)

## [6.35.0](https://github.com/theholocron/holocron/compare/v6.34.0...v6.35.0) (2026-12-24)

### Features

* **design-tokens:** add pack fields and derived contrast, success and danger slots ([#3457](https://github.com/theholocron/holocron/issues/3457)) ([9657c0f](https://github.com/theholocron/holocron/commit/9657c0ff154112f6b1028c5e1f0c74b2f1306b08)), references [#3433](https://github.com/theholocron/holocron/issues/3433) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3458](https://github.com/theholocron/holocron/issues/3458) [#3459](https://github.com/theholocron/holocron/issues/3459) [#3460](https://github.com/theholocron/holocron/issues/3460)
* **design-tokens:** add the theme generator, season windows and a packs export ([#3458](https://github.com/theholocron/holocron/issues/3458)) ([a3c07bc](https://github.com/theholocron/holocron/commit/a3c07bc636b44532b6e0681661c1a76c84999d4d)), references [#3434](https://github.com/theholocron/holocron/issues/3434) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3457](https://github.com/theholocron/holocron/issues/3457)
* **holocron-adapter-tamagui:** build a theme per scheme from a list of packs ([#3459](https://github.com/theholocron/holocron/issues/3459)) ([a3b9b1a](https://github.com/theholocron/holocron/commit/a3b9b1a32228ca0d55700d018525ccef17612a9f)), references [#3435](https://github.com/theholocron/holocron/issues/3435) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3458](https://github.com/theholocron/holocron/issues/3458)
* **theme-component:** add the theme picker, provider and system scheme handling ([#3460](https://github.com/theholocron/holocron/issues/3460)) ([e345468](https://github.com/theholocron/holocron/commit/e345468f7d598be51aac8d9d9c5b58b6ac9a7199)), references [#3436](https://github.com/theholocron/holocron/issues/3436) [#3432](https://github.com/theholocron/holocron/issues/3432) [#3459](https://github.com/theholocron/holocron/issues/3459)

## [6.34.0](https://github.com/theholocron/holocron/compare/v6.33.0...v6.34.0) (2026-12-24)

### Features

* **astromech:** fetch a live OpenAPI spec into a file for Spectral ([#3456](https://github.com/theholocron/holocron/issues/3456)) ([cb408f6](https://github.com/theholocron/holocron/commit/cb408f6f0c898fbba6672733e952f2382bffbd43)), references [#3444](https://github.com/theholocron/holocron/issues/3444) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **brand-kit:** add a package for brand colour roles and a typed asset registry ([#3453](https://github.com/theholocron/holocron/issues/3453)) ([2d6e134](https://github.com/theholocron/holocron/commit/2d6e134531d878e9120278f40bebafffd238fa84)), references [#3441](https://github.com/theholocron/holocron/issues/3441) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **clients:** add @theholocron/maps-client with a MapsAdapter and Nominatim implementation ([#3451](https://github.com/theholocron/holocron/issues/3451)) ([54f961e](https://github.com/theholocron/holocron/commit/54f961e69dfcfd62c2f69ce9711dea5684be45f4)), references [#725](https://github.com/theholocron/holocron/issues/725) [#3440](https://github.com/theholocron/holocron/issues/3440) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **icon-component:** add a React Native entry drawn with react-native-svg ([#3455](https://github.com/theholocron/holocron/issues/3455)) ([f0a777f](https://github.com/theholocron/holocron/commit/f0a777f998d04e9f513aa81393098a63dc38ad2f)), references [#3445](https://github.com/theholocron/holocron/issues/3445) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **plugin-bruno:** generate the collection pre-request script ([#3450](https://github.com/theholocron/holocron/issues/3450)) ([ae2f808](https://github.com/theholocron/holocron/commit/ae2f80886d39596fca085d0c8710a20bbcc073de)), references [rando-id/rando.id#698](https://github.com/rando-id/rando.id/issues/698) [#3443](https://github.com/theholocron/holocron/issues/3443) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **templates:** add a cli-adapter template with the adapter pattern ([#3454](https://github.com/theholocron/holocron/issues/3454)) ([814829f](https://github.com/theholocron/holocron/commit/814829f35f16edd05c4afcb15c68d15db1bf0c8b)), references [#3446](https://github.com/theholocron/holocron/issues/3446) [#3432](https://github.com/theholocron/holocron/issues/3432)

## [6.33.0](https://github.com/theholocron/holocron/compare/v6.32.2...v6.33.0) (2026-12-24)

### Features

* **ci:** add the op-env composite action that reads a 1Password Environment ([#3452](https://github.com/theholocron/holocron/issues/3452)) ([e455d35](https://github.com/theholocron/holocron/commit/e455d35cb744dd890f1101dbd5f084f7f5e38b78)), references [#73](https://github.com/theholocron/holocron/issues/73) [#3442](https://github.com/theholocron/holocron/issues/3442) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **clerk-client:** verify Clerk webhooks ([#3447](https://github.com/theholocron/holocron/issues/3447)) ([68dc9eb](https://github.com/theholocron/holocron/commit/68dc9ebc49da0b58b2757418d2fd156756a7ed78)), references [#3438](https://github.com/theholocron/holocron/issues/3438) [#3432](https://github.com/theholocron/holocron/issues/3432)
* **tsconfig:** set noUncheckedIndexedAccess and noImplicitOverride in every preset ([#3431](https://github.com/theholocron/holocron/issues/3431)) ([539d937](https://github.com/theholocron/holocron/commit/539d937d40d5594df4847f7f960f4d536e5c8433)), closes [#3417](https://github.com/theholocron/holocron/issues/3417), references [#3430](https://github.com/theholocron/holocron/issues/3430) [#3430](https://github.com/theholocron/holocron/issues/3430)

### Chores

* type the repository for noUncheckedIndexedAccess and noImplicitOverride ([#3430](https://github.com/theholocron/holocron/issues/3430)) ([a8adf34](https://github.com/theholocron/holocron/commit/a8adf3460fb3ca57420de1fd2168c8bc86c6f552)), references [#3417](https://github.com/theholocron/holocron/issues/3417)

## [6.32.2](https://github.com/theholocron/holocron/compare/v6.32.1...v6.32.2) (2026-12-24)

### Bug Fixes

* **editorconfig:** exclude generated .snap files by default ([#3429](https://github.com/theholocron/holocron/issues/3429)) ([a2495d8](https://github.com/theholocron/holocron/commit/a2495d8d82cda24987c47138474533c7a95ca276))

## [6.32.1](https://github.com/theholocron/holocron/compare/v6.32.0...v6.32.1) (2026-12-23)

### Chores

* **deps:** bump the all-actions group across 3 directories with 6 updates ([#3428](https://github.com/theholocron/holocron/issues/3428)) ([8330b83](https://github.com/theholocron/holocron/commit/8330b8389b91151d0a45af6cea9351c1d05dc3db))

## [6.32.0](https://github.com/theholocron/holocron/compare/v6.31.1...v6.32.0) (2026-12-23)

### Features

* **requests:** ✨ open requests: preview layer, command-made secrets and a session base URL ([#3427](https://github.com/theholocron/holocron/issues/3427)) ([6517880](https://github.com/theholocron/holocron/commit/65178801339b7610d60badab1eab649c12d28b7b)), closes [#3426](https://github.com/theholocron/holocron/issues/3426), references [rando-id/rando.id#687](https://github.com/rando-id/rando.id/issues/687) [#679](https://github.com/theholocron/holocron/issues/679)

## [6.31.1](https://github.com/theholocron/holocron/compare/v6.31.0...v6.31.1) (2026-12-23)

### Chores

* **deps:** ⬆️ raise the vercel-client peer floor to 2.19.0 ([#3425](https://github.com/theholocron/holocron/issues/3425)) ([2b21f48](https://github.com/theholocron/holocron/commit/2b21f485dae7f076b14dce27f327e8e358895731)), references [#3420](https://github.com/theholocron/holocron/issues/3420) [#3421](https://github.com/theholocron/holocron/issues/3421) [#3416](https://github.com/theholocron/holocron/issues/3416) [#3420](https://github.com/theholocron/holocron/issues/3420)

## [6.31.0](https://github.com/theholocron/holocron/compare/v6.30.0...v6.31.0) (2026-12-22)

### Features

* **deploy:** point a PR's web/admin preview at the PR's own API preview ([#3421](https://github.com/theholocron/holocron/issues/3421)) ([84c10a6](https://github.com/theholocron/holocron/commit/84c10a6f4e655359cd2f5fe37ccd15f0abb937a5)), closes [#3420](https://github.com/theholocron/holocron/issues/3420), references [#3416](https://github.com/theholocron/holocron/issues/3416)

## [6.30.0](https://github.com/theholocron/holocron/compare/v6.29.4...v6.30.0) (2026-12-22)

### Features

* **deploy:** ✨ make the labels a deploy-preview task names ([#3424](https://github.com/theholocron/holocron/issues/3424)) ([3e7a288](https://github.com/theholocron/holocron/commit/3e7a2887558c4ebd135fde338f3da308715b88b9)), closes [#3423](https://github.com/theholocron/holocron/issues/3423), references [#3423](https://github.com/theholocron/holocron/issues/3423)

## [6.29.4](https://github.com/theholocron/holocron/compare/v6.29.3...v6.29.4) (2026-12-22)

### Bug Fixes

* **vercel:** 🐛 raise the vercel-client peer floor to 2.18.1 ([#3416](https://github.com/theholocron/holocron/issues/3416)) ([97286cf](https://github.com/theholocron/holocron/commit/97286cf3b7e54a6031a03ae46e2b5a7e6590e4a4)), closes [#3415](https://github.com/theholocron/holocron/issues/3415), references [#3414](https://github.com/theholocron/holocron/issues/3414) [#3414](https://github.com/theholocron/holocron/issues/3414)

## [6.29.3](https://github.com/theholocron/holocron/compare/v6.29.2...v6.29.3) (2026-12-22)

### Bug Fixes

* **vercel:** 🐛 write production and preview secrets as sensitive, not encrypted ([#3414](https://github.com/theholocron/holocron/issues/3414)) ([50d15ea](https://github.com/theholocron/holocron/commit/50d15ea845acd4a238d45a064e55a2fc74c61f3e)), closes [#3413](https://github.com/theholocron/holocron/issues/3413), references [rando-id/rando.id#641](https://github.com/rando-id/rando.id/issues/641)

## [6.29.2](https://github.com/theholocron/holocron/compare/v6.29.1...v6.29.2) (2026-12-21)

### Bug Fixes

* **cli:** 🐛 say a shared failure of holocron screenshot once ([#3411](https://github.com/theholocron/holocron/issues/3411)) ([3f44695](https://github.com/theholocron/holocron/commit/3f44695af3d38a52203e1b9475177deb66744fff)), closes [#3410](https://github.com/theholocron/holocron/issues/3410)
* **plugins:** 🐛 raise the Clerk plugin's clerk-client peer floor to 2.18.0 ([#3412](https://github.com/theholocron/holocron/issues/3412)) ([5af013e](https://github.com/theholocron/holocron/commit/5af013edfeaad0be483f825194ef8a18dcda2f45)), closes [#3409](https://github.com/theholocron/holocron/issues/3409), references [#3404](https://github.com/theholocron/holocron/issues/3404)

## [6.29.1](https://github.com/theholocron/holocron/compare/v6.29.0...v6.29.1) (2026-12-21)

### Bug Fixes

* **cli:** 🐛 let holocron screenshot run, and settle a live page without failing ([#3408](https://github.com/theholocron/holocron/issues/3408)) ([10fa48a](https://github.com/theholocron/holocron/commit/10fa48a2d4baa5f7112366fd332f85223605cb1b)), closes [#3407](https://github.com/theholocron/holocron/issues/3407)

## [6.29.0](https://github.com/theholocron/holocron/compare/v6.28.0...v6.29.0) (2026-12-21)

### Features

* **cli:** ✨ holocron screenshot: before and after UI screenshots in the PR ([#3404](https://github.com/theholocron/holocron/issues/3404)) ([9c1783e](https://github.com/theholocron/holocron/commit/9c1783e3d7842a3c548f5fcd55a9d86f34788b4f)), closes [#3401](https://github.com/theholocron/holocron/issues/3401), references [#3402](https://github.com/theholocron/holocron/issues/3402)

### Documentation

* **specs:** 📝 draft the holocron screenshot command spec ([#3402](https://github.com/theholocron/holocron/issues/3402)) ([018e655](https://github.com/theholocron/holocron/commit/018e655f4467d8d44b41e44064814d2bd9ec53fd)), references [#3401](https://github.com/theholocron/holocron/issues/3401) [#3401](https://github.com/theholocron/holocron/issues/3401) [#3401](https://github.com/theholocron/holocron/issues/3401)

### Chores

* **config:** point the planning board at v6 ([#3406](https://github.com/theholocron/holocron/issues/3406)) ([17d4b6e](https://github.com/theholocron/holocron/commit/17d4b6e4fc4188617dc9e508128a8389dbe78454))
* **specs:** 🔄 sync spec discussions ([#3403](https://github.com/theholocron/holocron/issues/3403)) ([7960386](https://github.com/theholocron/holocron/commit/7960386b6dce81b04762c4ac5cf0b9b309d94671)), references [#1535](https://github.com/theholocron/holocron/issues/1535)

## [6.28.0](https://github.com/theholocron/holocron/compare/v6.27.3...v6.28.0) (2026-12-21)

### Features

* **probe:** holocron probe usage --vercel, what a provider costs by service and day ([#3398](https://github.com/theholocron/holocron/issues/3398)) ([80ec208](https://github.com/theholocron/holocron/commit/80ec2082a450647c2878460fc52de1235fe736d8)), closes [#3395](https://github.com/theholocron/holocron/issues/3395)

## [6.27.3](https://github.com/theholocron/holocron/compare/v6.27.2...v6.27.3) (2026-12-20)

### Bug Fixes

* **cloudflare:** 🐛 name the zones a token can see when no zone matches ([#3399](https://github.com/theholocron/holocron/issues/3399)) ([7584cf4](https://github.com/theholocron/holocron/commit/7584cf4d9f75a2fcb9064a21106072b4d4ccfe13)), closes [#3391](https://github.com/theholocron/holocron/issues/3391), references [rando-id/rando.id#623](https://github.com/rando-id/rando.id/issues/623)

## [6.27.2](https://github.com/theholocron/holocron/compare/v6.27.1...v6.27.2) (2026-12-20)

### Bug Fixes

* **ci:** 🔧 run sync-specs on the default branch, not on alpha ([#3397](https://github.com/theholocron/holocron/issues/3397)) ([4a46ceb](https://github.com/theholocron/holocron/commit/4a46ceb549e3b779f1da9a603ea66f9a82ef0703))
* **vercel:** 🐛 raise the vercel-client peer floor to 2.16.0 ([#3396](https://github.com/theholocron/holocron/issues/3396)) ([50c3b16](https://github.com/theholocron/holocron/commit/50c3b16ed88dcd79d1ede3ce694146d9c6616d93)), references [#3388](https://github.com/theholocron/holocron/issues/3388) [#3392](https://github.com/theholocron/holocron/issues/3392) [rando-id/rando.id#633](https://github.com/rando-id/rando.id/issues/633) [#3388](https://github.com/theholocron/holocron/issues/3388)

### Chores

* **specs:** 🔄 sync spec discussions ([#3400](https://github.com/theholocron/holocron/issues/3400)) ([823f4fb](https://github.com/theholocron/holocron/commit/823f4fb8d43bf52a2fdb04974bc019d693b1681c)), references [#1535](https://github.com/theholocron/holocron/issues/1535)

## [6.27.1](https://github.com/theholocron/holocron/compare/v6.27.0...v6.27.1) (2026-12-20)

### Bug Fixes

* **doctor:** accept any CNAME Vercel recommends for a deployment domain ([#3394](https://github.com/theholocron/holocron/issues/3394)) ([3dc125c](https://github.com/theholocron/holocron/commit/3dc125c199859fba0bb5075e6576f49ad9b83f3a))
* **doctor:** list preview domains as not checked without a source provider ([#3393](https://github.com/theholocron/holocron/issues/3393)) ([07a970b](https://github.com/theholocron/holocron/commit/07a970ba52ba231d54a5d0b05c44dcf4505a0dfe)), references [#3386](https://github.com/theholocron/holocron/issues/3386)

## [6.27.0](https://github.com/theholocron/holocron/compare/v6.26.1...v6.27.0) (2026-12-20)

### Features

* **deploy:** ✨ fail a deploy whose domain was held back, summarise a run, add --no-cache ([#3392](https://github.com/theholocron/holocron/issues/3392)) ([352ca00](https://github.com/theholocron/holocron/commit/352ca007fd3c6aa13172f3c6ac45875384888467)), closes [#3388](https://github.com/theholocron/holocron/issues/3388) [#3388](https://github.com/theholocron/holocron/issues/3388), references [rando-id/rando.id#623](https://github.com/rando-id/rando.id/issues/623)

## [6.26.1](https://github.com/theholocron/holocron/compare/v6.26.0...v6.26.1) (2026-12-20)

### Bug Fixes

* **deploy:** 🐛 pass the dns token to preview deploy and cleanup, skip when it is missing ([#3389](https://github.com/theholocron/holocron/issues/3389)) ([b34a8cf](https://github.com/theholocron/holocron/commit/b34a8cf835244e2c41a6838d369d027532aac82b)), references [#3352](https://github.com/theholocron/holocron/issues/3352) [#3352](https://github.com/theholocron/holocron/issues/3352)

## [6.26.0](https://github.com/theholocron/holocron/compare/v6.25.1...v6.26.0) (2026-12-20)

### Features

* **cli:** ✨ add holocron completion and Figxit completion through pnpm ([#3390](https://github.com/theholocron/holocron/issues/3390)) ([e7388e1](https://github.com/theholocron/holocron/commit/e7388e1871e8387a63c8424d1d65ef52e933b66f))

## [6.25.1](https://github.com/theholocron/holocron/compare/v6.25.0...v6.25.1) (2026-12-20)

### Bug Fixes

* **vercel:** 🐛 raise the vercel-client peer floor to 2.14.0 ([#3387](https://github.com/theholocron/holocron/issues/3387)) ([e482e1b](https://github.com/theholocron/holocron/commit/e482e1b534bf080609d214d6420f2185da9fe5fb)), references [#3386](https://github.com/theholocron/holocron/issues/3386) [#3352](https://github.com/theholocron/holocron/issues/3352) [#3352](https://github.com/theholocron/holocron/issues/3352)

## [6.25.0](https://github.com/theholocron/holocron/compare/v6.24.0...v6.25.0) (2026-12-20)

### Features

* **deploy:** per-PR preview domains and teardown for git-source apps ([#3386](https://github.com/theholocron/holocron/issues/3386)) ([4d717dd](https://github.com/theholocron/holocron/commit/4d717dd1b9798da522c3b874e42bf5c6b3c5fd53)), references [#3352](https://github.com/theholocron/holocron/issues/3352)

## [6.24.0](https://github.com/theholocron/holocron/compare/v6.23.0...v6.24.0) (2026-12-19)

### Features

* **cli:** 🎨 Holocron's Prettier config decides, setup adds it and doctor reports a differing one ([#3385](https://github.com/theholocron/holocron/issues/3385)) ([028ff57](https://github.com/theholocron/holocron/commit/028ff5779bfb0a95fb66b47a91af50a732f1a41a)), closes [#3335](https://github.com/theholocron/holocron/issues/3335), references [#3336](https://github.com/theholocron/holocron/issues/3336)

## [6.23.0](https://github.com/theholocron/holocron/compare/v6.22.1...v6.23.0) (2026-12-19)

### Features

* **deploy:** ✨ run an app's migration command before it is deployed ([#3384](https://github.com/theholocron/holocron/issues/3384)) ([ed3a460](https://github.com/theholocron/holocron/commit/ed3a46022755afd8aa40e4b9ae94e94c3baa58f3)), closes [#3383](https://github.com/theholocron/holocron/issues/3383)

## [6.22.1](https://github.com/theholocron/holocron/compare/v6.22.0...v6.22.1) (2026-12-19)

### Bug Fixes

* **vercel:** ⬆️ require vercel-client 2.13.0 as a peer ([#3382](https://github.com/theholocron/holocron/issues/3382)) ([4b6bf15](https://github.com/theholocron/holocron/commit/4b6bf15138998811a2c25425c408af8873de7e79)), references [#3378](https://github.com/theholocron/holocron/issues/3378)

## [6.22.0](https://github.com/theholocron/holocron/compare/v6.21.0...v6.22.0) (2026-12-19)

### Features

* **check:** ✨ add `check release` to show where each release group is ([#3381](https://github.com/theholocron/holocron/issues/3381)) ([55d219c](https://github.com/theholocron/holocron/commit/55d219c9fa6ec9f0c54efbe5623b4ff72407fc42)), closes [#3380](https://github.com/theholocron/holocron/issues/3380)

## [6.21.0](https://github.com/theholocron/holocron/compare/v6.20.0...v6.21.0) (2026-12-19)

### Features

* **vercel:** ✨ label a git-source preview with its branch domain's branch ([#3379](https://github.com/theholocron/holocron/issues/3379)) ([9675a2a](https://github.com/theholocron/holocron/commit/9675a2abf95343404729e6f6603272e6d8edcff4)), closes [#3378](https://github.com/theholocron/holocron/issues/3378)

## [6.20.0](https://github.com/theholocron/holocron/compare/v6.19.0...v6.20.0) (2026-12-18)

### Features

* **astromech:** ✨ let a task entry carry its own id so one task has several callers ([#3377](https://github.com/theholocron/holocron/issues/3377)) ([1592c0d](https://github.com/theholocron/holocron/commit/1592c0d973f798db6055641d1f0405ce2cadae28)), closes [#3375](https://github.com/theholocron/holocron/issues/3375)

### Chores

* **deps:** bump the all-actions group across 3 directories with 4 updates ([#3376](https://github.com/theholocron/holocron/issues/3376)) ([f322023](https://github.com/theholocron/holocron/commit/f322023e3d3ad3c430a92e0ea7669889b6147067))

## [6.19.0](https://github.com/theholocron/holocron/compare/v6.18.2...v6.19.0) (2026-12-18)

### Features

* **setup:** ✨ let repo.dependabot.ignore hold versions to skip ([#3374](https://github.com/theholocron/holocron/issues/3374)) ([9de8e70](https://github.com/theholocron/holocron/commit/9de8e7015c7b65349205b24a7263708c8cb9bb74)), closes [#3373](https://github.com/theholocron/holocron/issues/3373), references [#3351](https://github.com/theholocron/holocron/issues/3351)

### Chores

* **deps:** bump storybook from 10.6.10 to 11.0.5 ([#3327](https://github.com/theholocron/holocron/issues/3327)) ([d44da8a](https://github.com/theholocron/holocron/commit/d44da8a0aeb8aab59cb0dd3dcbcf6f732f25e228))

## [6.18.2](https://github.com/theholocron/holocron/compare/v6.18.1...v6.18.2) (2026-12-18)

### Bug Fixes

* **ci:** 🐛 remove the steps and jobs an inline workflow can never run ([#3371](https://github.com/theholocron/holocron/issues/3371)) ([b9fa724](https://github.com/theholocron/holocron/commit/b9fa724b9590ad37269160aaeb84108f7ab359ac)), references [#3370](https://github.com/theholocron/holocron/issues/3370) [#3368](https://github.com/theholocron/holocron/issues/3368)

### Chores

* **deps:** bump @storybook/nextjs-vite from 10.6.10 to 11.0.5 ([#3329](https://github.com/theholocron/holocron/issues/3329)) ([233aa90](https://github.com/theholocron/holocron/commit/233aa90a77fbcc2e96cb8fdef854d85073dde8d8))
* **humans:** upgrade installed tools and add the Figxit completion spec ([#3372](https://github.com/theholocron/holocron/issues/3372)) ([37f4559](https://github.com/theholocron/holocron/commit/37f4559816dd546a0738f95d6471467ecd5a6e8e)), references [#3367](https://github.com/theholocron/holocron/issues/3367)

## [6.18.1](https://github.com/theholocron/holocron/compare/v6.18.0...v6.18.1) (2026-12-18)

### Bug Fixes

* **ci:** 🐛 settle the conditions an inline workflow makes constant ([#3370](https://github.com/theholocron/holocron/issues/3370)) ([556a091](https://github.com/theholocron/holocron/commit/556a0916ea5df4d65b622471609eda92cc7701c6)), references [#3369](https://github.com/theholocron/holocron/issues/3369) [#3369](https://github.com/theholocron/holocron/issues/3369) [#3368](https://github.com/theholocron/holocron/issues/3368)

## [6.18.0](https://github.com/theholocron/holocron/compare/v6.17.0...v6.18.0) (2026-12-18)

### Features

* **ci:** 👷 write a task's workflow into a repository outside the organization ([#3369](https://github.com/theholocron/holocron/issues/3369)) ([5cb78e5](https://github.com/theholocron/holocron/commit/5cb78e5761d72b7a9cb5fc6f2ad401ec72807efd)), closes [#3368](https://github.com/theholocron/holocron/issues/3368)

### Chores

* **deps:** bump @storybook/react-vite from 10.6.10 to 11.0.5 ([#3328](https://github.com/theholocron/holocron/issues/3328)) ([7aadd93](https://github.com/theholocron/holocron/commit/7aadd93464e51eba0ae96775d8cb75c3ec1b3608))

## [6.17.0](https://github.com/theholocron/holocron/compare/v6.16.1...v6.17.0) (2026-12-18)

### Features

* **vercel:** 🌐 declare branch-assigned domains in the deployment option ([#3366](https://github.com/theholocron/holocron/issues/3366)) ([2c57d15](https://github.com/theholocron/holocron/commit/2c57d1507ee3e8033ebfac92503d171e7d8372b4)), closes [#3364](https://github.com/theholocron/holocron/issues/3364), references [#3354](https://github.com/theholocron/holocron/issues/3354) [#3352](https://github.com/theholocron/holocron/issues/3352) [rando-id/rando.id#470](https://github.com/rando-id/rando.id/issues/470)

## [6.16.1](https://github.com/theholocron/holocron/compare/v6.16.0...v6.16.1) (2026-12-18)

### Bug Fixes

* **cli:** use the deployment option project for the Vercel project in setup and the doctors ([#3363](https://github.com/theholocron/holocron/issues/3363)) ([729f547](https://github.com/theholocron/holocron/commit/729f547e9b4f7a0a91f1b90e6d8940bdeb0abba6)), closes [#3362](https://github.com/theholocron/holocron/issues/3362)

## [6.16.0](https://github.com/theholocron/holocron/compare/v6.15.1...v6.16.0) (2026-12-17)

### Features

* **ci:** make the PR preview reusables usable by another repository ([#3361](https://github.com/theholocron/holocron/issues/3361)) ([c5b2a53](https://github.com/theholocron/holocron/commit/c5b2a536a697baab4ed05a231de834c71236c977)), closes [#3357](https://github.com/theholocron/holocron/issues/3357), references [#3356](https://github.com/theholocron/holocron/issues/3356) [#3356](https://github.com/theholocron/holocron/issues/3356) [#3358](https://github.com/theholocron/holocron/issues/3358) [#3356](https://github.com/theholocron/holocron/issues/3356) [#3360](https://github.com/theholocron/holocron/issues/3360)

## [6.15.1](https://github.com/theholocron/holocron/compare/v6.15.0...v6.15.1) (2026-12-17)

### Bug Fixes

* **sentinel:** raise the bundle size limit to 850KB ([#3360](https://github.com/theholocron/holocron/issues/3360)) ([6cf3cec](https://github.com/theholocron/holocron/commit/6cf3cec048bd9e13be810869b1069d1b6c212207))

## [6.15.0](https://github.com/theholocron/holocron/compare/v6.14.0...v6.15.0) (2026-12-17)

### Features

* **cli:** deploy apps from git source with a generic reusable and approvals ([#3356](https://github.com/theholocron/holocron/issues/3356)) ([19f2608](https://github.com/theholocron/holocron/commit/19f260841fbd07f45d335304c41bcf8dcd082db9)), closes [#3355](https://github.com/theholocron/holocron/issues/3355), references [#3354](https://github.com/theholocron/holocron/issues/3354)

## [6.14.0](https://github.com/theholocron/holocron/compare/v6.13.0...v6.14.0) (2026-12-17)

### Features

* **vercel:** branch-assigned domains, sha in git-source deploys and preview metadata ([#3354](https://github.com/theholocron/holocron/issues/3354)) ([b04491e](https://github.com/theholocron/holocron/commit/b04491e314ec6dbcccc95b59456b00232c3c82a3)), closes [#3353](https://github.com/theholocron/holocron/issues/3353)

## [6.13.0](https://github.com/theholocron/holocron/compare/v6.12.0...v6.13.0) (2026-12-17)

### Features

* **cli:** squash-only merge policy on generated rulesets and repository settings ([#3349](https://github.com/theholocron/holocron/issues/3349)) ([2a90347](https://github.com/theholocron/holocron/commit/2a903474208cace4509c851151e5b228ba2dfd0f)), closes [#3348](https://github.com/theholocron/holocron/issues/3348), references [#3348](https://github.com/theholocron/holocron/issues/3348)

## [6.12.0](https://github.com/theholocron/holocron/compare/v6.11.1...v6.12.0) (2026-12-17)

### Features

* **ci:** lint:openapi task, an OpenAPI spec lint with Spectral ([#3347](https://github.com/theholocron/holocron/issues/3347)) ([18a5369](https://github.com/theholocron/holocron/commit/18a5369105886d8dc9db7b411dc8faccc8ab0e6f))

## [6.11.1](https://github.com/theholocron/holocron/compare/v6.11.0...v6.11.1) (2026-12-17)

### Bug Fixes

* **astromech:** 🐛 key test:unit, typecheck, lint:code and build on every file of the package ([#3345](https://github.com/theholocron/holocron/issues/3345)) ([54133fb](https://github.com/theholocron/holocron/commit/54133fbded94734a8e410982a09acd921d617a8b)), closes [#3344](https://github.com/theholocron/holocron/issues/3344)

## [6.11.0](https://github.com/theholocron/holocron/compare/v6.10.4...v6.11.0) (2026-12-17)

### Features

* **eslint-config:** ✨ carry react-hooks, the React version setting and the next-env.d.ts ignore ([#3340](https://github.com/theholocron/holocron/issues/3340)) ([ee650ba](https://github.com/theholocron/holocron/commit/ee650bad8b0beb51a779ce3de254350ea1ac085c)), closes [#3339](https://github.com/theholocron/holocron/issues/3339)

## [6.10.4](https://github.com/theholocron/holocron/compare/v6.10.3...v6.10.4) (2026-12-17)

### Bug Fixes

* **ci:** 🐛 👷 let a visual build that waits for review pass the job ([#3342](https://github.com/theholocron/holocron/issues/3342)) ([85fd675](https://github.com/theholocron/holocron/commit/85fd67505b7add8e2eeddeee387ff2d8f18396cb)), closes [#3341](https://github.com/theholocron/holocron/issues/3341)

### CI

* **stale:** 👷 🔥 turn off stale automation on this repository ([#3338](https://github.com/theholocron/holocron/issues/3338)) ([eaf46fa](https://github.com/theholocron/holocron/commit/eaf46faa9fa7da9cca5b10d03c28dd98c07d1e72)), closes [#3337](https://github.com/theholocron/holocron/issues/3337)

## [6.10.3](https://github.com/theholocron/holocron/compare/v6.10.2...v6.10.3) (2026-12-17)

### Bug Fixes

* **codecov:** require only the statuses codecov.yml posts ([#3334](https://github.com/theholocron/holocron/issues/3334)) ([4b27817](https://github.com/theholocron/holocron/commit/4b27817001f1de74b33d960f9c858b988bb19923)), closes [#3331](https://github.com/theholocron/holocron/issues/3331)

## [6.10.2](https://github.com/theholocron/holocron/compare/v6.10.1...v6.10.2) (2026-12-17)

### Bug Fixes

* **ci:** 🐛 👷 run test:unit again on ready_for_review only when it needs it ([#3333](https://github.com/theholocron/holocron/issues/3333)) ([c28378a](https://github.com/theholocron/holocron/commit/c28378a3b869454dd666886436b615aeb9a6f4c7)), references [#3332](https://github.com/theholocron/holocron/issues/3332)

## [6.10.1](https://github.com/theholocron/holocron/compare/v6.10.0...v6.10.1) (2026-12-16)

### Chores

* **deps:** bump @semantic-release/release-notes-generator ([#3326](https://github.com/theholocron/holocron/issues/3326)) ([34c6e02](https://github.com/theholocron/holocron/commit/34c6e023ba724c0e5ae53e8e974d8381e195384a))
* **deps:** bump the all-actions group across 5 directories with 10 updates ([#3324](https://github.com/theholocron/holocron/issues/3324)) ([7fb7593](https://github.com/theholocron/holocron/commit/7fb759397169a8cbd5fc67efdb2e29abc7a199eb))

## [6.10.0](https://github.com/theholocron/holocron/compare/v6.9.1...v6.10.0) (2026-12-16)

### Features

* **sentinel:** serve only the accounts SENTINEL_ALLOWED_OWNERS names ([#3323](https://github.com/theholocron/holocron/issues/3323)) ([bf69cca](https://github.com/theholocron/holocron/commit/bf69cca2b6b6e554f636491818646de7ad0ee20c)), closes [#3322](https://github.com/theholocron/holocron/issues/3322), references [#3322](https://github.com/theholocron/holocron/issues/3322)

## [6.9.1](https://github.com/theholocron/holocron/compare/v6.9.0...v6.9.1) (2026-12-16)

### Bug Fixes

* **release:** skip, not fail, a template whose version tag is at older content ([#3321](https://github.com/theholocron/holocron/issues/3321)) ([772ec62](https://github.com/theholocron/holocron/commit/772ec624aa5573f585526394039e9a79274c3e48))

## [6.9.0](https://github.com/theholocron/holocron/compare/v6.8.1...v6.9.0) (2026-12-16)

### Features

* **ci:** ✨ 👷 let a repo without Sentinel leave the DCO check out of its required checks ([#3319](https://github.com/theholocron/holocron/issues/3319)) ([c13b9b3](https://github.com/theholocron/holocron/commit/c13b9b30f0caa129ec3665baa68d3d986531dd92)), closes [#3315](https://github.com/theholocron/holocron/issues/3315)
* **scan:** ✨ let scan:code take a query suite, more than one language and no autobuild ([#3320](https://github.com/theholocron/holocron/issues/3320)) ([f1dfbd8](https://github.com/theholocron/holocron/commit/f1dfbd81561115c8026e5477fe7c90d5c2a76e64)), closes [#3314](https://github.com/theholocron/holocron/issues/3314)

## [6.8.1](https://github.com/theholocron/holocron/compare/v6.8.0...v6.8.1) (2026-12-16)

### Bug Fixes

* **scan:** 🐛 put the betterleaks scope prefilter at the top level ([#3317](https://github.com/theholocron/holocron/issues/3317)) ([2140ef8](https://github.com/theholocron/holocron/commit/2140ef8d88f34aeff84eec27926c8beb9802225f)), closes [#3316](https://github.com/theholocron/holocron/issues/3316)

## [6.8.0](https://github.com/theholocron/holocron/compare/v6.7.3...v6.8.0) (2026-12-16)

### Features

* **config:** ✨ ⚙️ add repo.properties.sync and skip property sync where the org defines none ([#3313](https://github.com/theholocron/holocron/issues/3313)) ([4d4715e](https://github.com/theholocron/holocron/commit/4d4715ec5a8cdff2d883cc2eda6676bb4177050f)), closes [#3311](https://github.com/theholocron/holocron/issues/3311)

## [6.7.3](https://github.com/theholocron/holocron/compare/v6.7.2...v6.7.3) (2026-12-16)

### Bug Fixes

* **plugin-clerk:** 🐛 treat Clerk's svix_app_exists answer as an existing Svix app ([#3310](https://github.com/theholocron/holocron/issues/3310)) ([a5181c3](https://github.com/theholocron/holocron/commit/a5181c3bde47b309c52c69b91bf7009a36f51d4c)), closes [#3309](https://github.com/theholocron/holocron/issues/3309)

### CI

* **security:** 👷 🔒️ bump the advisory betterleaks pin to the stable 2.0.2 ([#3307](https://github.com/theholocron/holocron/issues/3307)) ([af58c18](https://github.com/theholocron/holocron/commit/af58c18aad30ddb433033a03215ab9f0e6cb516e)), references [#1573](https://github.com/theholocron/holocron/issues/1573)
* **security:** make betterleaks the required secret scan and remove gitleaks ([#3308](https://github.com/theholocron/holocron/issues/3308)) ([5159943](https://github.com/theholocron/holocron/commit/5159943d94b814bf009970fb7ccce087a46d59c0)), closes [#1573](https://github.com/theholocron/holocron/issues/1573), references [#1573](https://github.com/theholocron/holocron/issues/1573) [#1573](https://github.com/theholocron/holocron/issues/1573)

## [6.7.2](https://github.com/theholocron/holocron/compare/v6.7.1...v6.7.2) (2026-12-16)

### Bug Fixes

* **codecov:** 🐛 scaffold require_changes false and add the commentRequireChanges option ([#3306](https://github.com/theholocron/holocron/issues/3306)) ([34a6ed5](https://github.com/theholocron/holocron/commit/34a6ed515636208dcfb6bbcf0e2b01fb0999d11e)), closes [#3305](https://github.com/theholocron/holocron/issues/3305), references [#217](https://github.com/theholocron/holocron/issues/217)
* **plugin-codecov:** 🐛 judge each Codecov token by what it can do ([#3304](https://github.com/theholocron/holocron/issues/3304)) ([edc7d1e](https://github.com/theholocron/holocron/commit/edc7d1e4b81d8dfd20842cf3314e8752ebafd64c)), closes [#3303](https://github.com/theholocron/holocron/issues/3303)

## [6.7.1](https://github.com/theholocron/holocron/compare/v6.7.0...v6.7.1) (2026-12-16)

### Bug Fixes

* **neon:** 🐛 accept organization and project-scoped API keys ([#3302](https://github.com/theholocron/holocron/issues/3302)) ([2630526](https://github.com/theholocron/holocron/commit/2630526bf57dec4e569b74d61de869278f0c3089)), closes [#3301](https://github.com/theholocron/holocron/issues/3301), references [#3301](https://github.com/theholocron/holocron/issues/3301)

## [6.7.0](https://github.com/theholocron/holocron/compare/v6.6.2...v6.7.0) (2026-12-16)

### Features

* **doctor:** ✨ let a repo mark tokens it does not use as skipped ([#3300](https://github.com/theholocron/holocron/issues/3300)) ([47924fe](https://github.com/theholocron/holocron/commit/47924fe27de4b55d8c4ad0c3d665498f2254a86e)), closes [#3299](https://github.com/theholocron/holocron/issues/3299)

## [6.6.2](https://github.com/theholocron/holocron/compare/v6.6.1...v6.6.2) (2026-12-15)

### Bug Fixes

* **plugin-neon:** 🐛 name the API key HOLOCRON_NEON_TOKEN like every other plugin's token ([#3298](https://github.com/theholocron/holocron/issues/3298)) ([41fd3ce](https://github.com/theholocron/holocron/commit/41fd3ce4faa5a03677f6a297e73484d3b0570ec6)), closes [#3297](https://github.com/theholocron/holocron/issues/3297)

### Documentation

* **specs:** archive the 18 specs whose work shipped ([#3296](https://github.com/theholocron/holocron/issues/3296)) ([90e1314](https://github.com/theholocron/holocron/commit/90e131469778d3d22a596f5c46329795ce80605c)), references [#3269](https://github.com/theholocron/holocron/issues/3269)

## [6.6.1](https://github.com/theholocron/holocron/compare/v6.6.0...v6.6.1) (2026-12-15)

### Bug Fixes

* scan:secrets reports files git ignores, so the pre-push hook fails after a local build ([#3295](https://github.com/theholocron/holocron/issues/3295)) ([d20ba29](https://github.com/theholocron/holocron/commit/d20ba29866fabfd805402a56141c6fe6073115fa)), closes [#3292](https://github.com/theholocron/holocron/issues/3292), references [#3292](https://github.com/theholocron/holocron/issues/3292)

## [6.6.0](https://github.com/theholocron/holocron/compare/v6.5.0...v6.6.0) (2026-12-15)

### Features

* **cli:** make the ruleset's review, status check and bypass settings configurable ([#3294](https://github.com/theholocron/holocron/issues/3294)) ([ce86b62](https://github.com/theholocron/holocron/commit/ce86b62195a18e31138c0d80d90de271698fa724)), closes [#3293](https://github.com/theholocron/holocron/issues/3293), references [#3293](https://github.com/theholocron/holocron/issues/3293)

## [6.5.0](https://github.com/theholocron/holocron/compare/v6.4.1...v6.5.0) (2026-12-14)

### Features

* **deploy:** name the Vercel project in the deployment options ([#3291](https://github.com/theholocron/holocron/issues/3291)) ([1c5d960](https://github.com/theholocron/holocron/commit/1c5d960f2ca8a4222624c4c7e672e84d660b72ef)), closes [#3290](https://github.com/theholocron/holocron/issues/3290), references [#3290](https://github.com/theholocron/holocron/issues/3290)

### Documentation

* Axiom's Personal plan allows three datasets, not two ([#3288](https://github.com/theholocron/holocron/issues/3288)) ([056c10d](https://github.com/theholocron/holocron/commit/056c10d6684e1bc001fb0d0f6e628217855a51f1)), references [#3284](https://github.com/theholocron/holocron/issues/3284)
* say which Axiom plan the organization is on and what it limits ([#3289](https://github.com/theholocron/holocron/issues/3289)) ([f1d8489](https://github.com/theholocron/holocron/commit/f1d848966d55d9984adfddcfbb565972c9845c02)), closes [#3284](https://github.com/theholocron/holocron/issues/3284), references [#3284](https://github.com/theholocron/holocron/issues/3284)
* what the free tiers give us and what to trim before they run out ([#3285](https://github.com/theholocron/holocron/issues/3285)) ([f771716](https://github.com/theholocron/holocron/commit/f7717165a06cd049383fc6641d076218e50fc396)), closes [#3207](https://github.com/theholocron/holocron/issues/3207), references [#3207](https://github.com/theholocron/holocron/issues/3207)

### Chores

* **ci:** build Chromatic with TurboSnap and skip drafts and Dependabot ([#3286](https://github.com/theholocron/holocron/issues/3286)) ([c4dd58c](https://github.com/theholocron/holocron/commit/c4dd58c368490a11dac26792e001667a8958bb34)), closes [#3281](https://github.com/theholocron/holocron/issues/3281), references [#3281](https://github.com/theholocron/holocron/issues/3281)
* **monitoring:** set a frequency on every Checkly check ([#3287](https://github.com/theholocron/holocron/issues/3287)) ([d0dcd38](https://github.com/theholocron/holocron/commit/d0dcd38c195520e9ddd96a5485f48ecbb7195fb6)), closes [#3283](https://github.com/theholocron/holocron/issues/3283), references [#3283](https://github.com/theholocron/holocron/issues/3283)

## [6.4.1](https://github.com/theholocron/holocron/compare/v6.4.0...v6.4.1) (2026-12-13)

### Bug Fixes

* **cli:** find a githubApps entry by its layer in update github-app ([#3280](https://github.com/theholocron/holocron/issues/3280)) ([d349071](https://github.com/theholocron/holocron/commit/d3490719b28774bc64a89acbc1d8e516606b7da4))

## [6.4.0](https://github.com/theholocron/holocron/compare/v6.3.0...v6.4.0) (2026-12-13)

### Features

* **cli:** suspend or resume a Sentinel App's installations by layer ([#3278](https://github.com/theholocron/holocron/issues/3278)) ([1a7404d](https://github.com/theholocron/holocron/commit/1a7404d9de70099424e6cde0b9afae3d204ae58e)), closes [#3277](https://github.com/theholocron/holocron/issues/3277), references [#3277](https://github.com/theholocron/holocron/issues/3277)
* **components:** add a FullStory provider to bootstrap ([#3275](https://github.com/theholocron/holocron/issues/3275)) ([fdb1656](https://github.com/theholocron/holocron/commit/fdb1656211889a221785284ff473c7b9238eab61)), references [#3225](https://github.com/theholocron/holocron/issues/3225)
* **fullstory-client:** ✨ add the FullStory client ([#3271](https://github.com/theholocron/holocron/issues/3271)) ([2c6156c](https://github.com/theholocron/holocron/commit/2c6156c36524011c842f6ab528106922ab1911d8)), references [#3270](https://github.com/theholocron/holocron/issues/3270)
* **plugins:** ✨ add the FullStory analytics plugin ([#3272](https://github.com/theholocron/holocron/issues/3272)) ([ed9b981](https://github.com/theholocron/holocron/commit/ed9b9812684bdcfd0f9d436aaa82c814e4e18690)), closes [#3270](https://github.com/theholocron/holocron/issues/3270)
* **templates:** ✨ add FullStory to the Next.js template ([#3276](https://github.com/theholocron/holocron/issues/3276)) ([77b2e7a](https://github.com/theholocron/holocron/commit/77b2e7aa26e8d1c40594127722340f0412ea29d4)), closes [#3225](https://github.com/theholocron/holocron/issues/3225)

### Chores

* **sentinel:** move the cron jobs back to the production instance ([#3211](https://github.com/theholocron/holocron/issues/3211)) ([7ed8122](https://github.com/theholocron/holocron/commit/7ed812228e40654b36f164ebf8e24e5efaffd6da)), closes [#3210](https://github.com/theholocron/holocron/issues/3210), references [#3210](https://github.com/theholocron/holocron/issues/3210)

## [6.3.0](https://github.com/theholocron/holocron/compare/v6.2.0...v6.3.0) (2026-12-13)

### Features

* **components:** ✨ add a sound toggle that follows the system ([#3265](https://github.com/theholocron/holocron/issues/3265)) ([809391e](https://github.com/theholocron/holocron/commit/809391e7f2e082728cff18156051fd53a9534923)), closes [#3263](https://github.com/theholocron/holocron/issues/3263)
* **components:** ✨ add Tamagui token props to the icon component ([#3268](https://github.com/theholocron/holocron/issues/3268)) ([3be6f01](https://github.com/theholocron/holocron/commit/3be6f016fae828fbf85eea03c6f279abe15874ba)), closes [#3264](https://github.com/theholocron/holocron/issues/3264)

## [6.2.0](https://github.com/theholocron/holocron/compare/v6.1.0...v6.2.0) (2026-12-13)

### Features

* **components:** add click sounds with Button Sounds ([#3262](https://github.com/theholocron/holocron/issues/3262)) ([89eccb3](https://github.com/theholocron/holocron/commit/89eccb3bce7abcb29bcabcd55dbee25e447413f4)), closes [#3229](https://github.com/theholocron/holocron/issues/3229), references [#3229](https://github.com/theholocron/holocron/issues/3229)

## [6.1.0](https://github.com/theholocron/holocron/compare/v6.0.1...v6.1.0) (2026-12-12)

### Features

* **icons:** split the icon data from the React component and move the component to components/ ([#3260](https://github.com/theholocron/holocron/issues/3260)) ([2654f90](https://github.com/theholocron/holocron/commit/2654f90af1775936235d5b269b596a95c63e423a)), closes [#3257](https://github.com/theholocron/holocron/issues/3257), references [#3257](https://github.com/theholocron/holocron/issues/3257)

## [6.0.1](https://github.com/theholocron/holocron/compare/v6.0.0...v6.0.1) (2026-12-12)

### Bug Fixes

* **templates:** drop the Chromatic projectId and release 1.3.13 ([#3259](https://github.com/theholocron/holocron/issues/3259)) ([b39a065](https://github.com/theholocron/holocron/commit/b39a065083217537225b7ed1335f2a28025e3b27)), closes [#3220](https://github.com/theholocron/holocron/issues/3220) [#3254](https://github.com/theholocron/holocron/issues/3254) [#3256](https://github.com/theholocron/holocron/issues/3256), references [#3255](https://github.com/theholocron/holocron/issues/3255)

### Documentation

* **repo:** 📚️ add a README to each group folder and AGENTS.md to the groups without one ([#3253](https://github.com/theholocron/holocron/issues/3253)) ([5a27e62](https://github.com/theholocron/holocron/commit/5a27e62f8bd2237cc2d1d0e9c0c3f556370fd0c4)), closes [#3251](https://github.com/theholocron/holocron/issues/3251), references [#3214](https://github.com/theholocron/holocron/issues/3214)

### Chores

* **secrets:** 🔧 stop sharing the release token with the components repo ([#3252](https://github.com/theholocron/holocron/issues/3252)) ([5167919](https://github.com/theholocron/holocron/commit/5167919db7f7c0e78568da0ce21dd7c1c7a3d2cb)), references [#3214](https://github.com/theholocron/holocron/issues/3214) [#147](https://github.com/theholocron/holocron/issues/147) [#3214](https://github.com/theholocron/holocron/issues/3214)

## [6.0.0](https://github.com/theholocron/holocron/compare/v5.28.1...v6.0.0) (2026-12-12)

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

### Chores

* **adapters:** 🔧 move the Tamagui adapter in from theholocron/components ([#3217](https://github.com/theholocron/holocron/issues/3217)) ([f7b6f0d](https://github.com/theholocron/holocron/commit/f7b6f0dcc4fb68742e44582f4f4cd341b6a07ac7)), references [#3214](https://github.com/theholocron/holocron/issues/3214)
* **components:** move the component packages in from theholocron/components ([#3219](https://github.com/theholocron/holocron/issues/3219)) ([a6ffed8](https://github.com/theholocron/holocron/commit/a6ffed8fab7e89ba821250018724569a5c50698e)), references [#3214](https://github.com/theholocron/holocron/issues/3214)
* **icons:** move the icon sets in from theholocron/components ([#3218](https://github.com/theholocron/holocron/issues/3218)) ([79782d4](https://github.com/theholocron/holocron/commit/79782d41bacc42ea6bc6e278feb5d0d28f4fc8bb)), references [#3214](https://github.com/theholocron/holocron/issues/3214)
* **themes:** 🔧 move the design tokens in from theholocron/components ([#3216](https://github.com/theholocron/holocron/issues/3216)) ([a626128](https://github.com/theholocron/holocron/commit/a626128fe3a54b91fbc6082465753e339abaf23b)), references [#3214](https://github.com/theholocron/holocron/issues/3214)
* **tooling:** 🔧 prepare the repo for the components, icons and adapters groups ([#3215](https://github.com/theholocron/holocron/issues/3215)) ([5a7343f](https://github.com/theholocron/holocron/commit/5a7343f115a07a7ca2b07f7016a85e604b681cca)), references [#3214](https://github.com/theholocron/holocron/issues/3214)

### CI

* **tooling:** run the UI folders' browser checks only when they change ([#3220](https://github.com/theholocron/holocron/issues/3220)) ([d4db977](https://github.com/theholocron/holocron/commit/d4db977643fbdca7f3a5513eb6c9fa7ebc5c618f)), references [#3214](https://github.com/theholocron/holocron/issues/3214)

## [5.28.1](https://github.com/theholocron/holocron/compare/v5.28.0...v5.28.1) (2026-12-12)

### Bug Fixes

* **cli:** 🐛 sync-trust binds to the repository that runs it ([#3213](https://github.com/theholocron/holocron/issues/3213)) ([ca0ff21](https://github.com/theholocron/holocron/commit/ca0ff21beb253788dc954300c1af17847894481f)), closes [#3212](https://github.com/theholocron/holocron/issues/3212)

### Chores

* **ci:** build a pull request preview only when it has the preview label ([#3209](https://github.com/theholocron/holocron/issues/3209)) ([5f1f1d8](https://github.com/theholocron/holocron/commit/5f1f1d83fd11e02c55dd0841bdf671c002efc4d4)), closes [#3208](https://github.com/theholocron/holocron/issues/3208), references [#3208](https://github.com/theholocron/holocron/issues/3208)

## [5.28.0](https://github.com/theholocron/holocron/compare/v5.27.1...v5.28.0) (2026-12-11)

### Features

* **sentinel:** fail a production deploy that is not serving the new build ([#3203](https://github.com/theholocron/holocron/issues/3203)) ([25fa68e](https://github.com/theholocron/holocron/commit/25fa68eb277e68ee0a6b76edb2e9ab23e56a87b6)), closes [#3202](https://github.com/theholocron/holocron/issues/3202)

## [5.27.1](https://github.com/theholocron/holocron/compare/v5.27.0...v5.27.1) (2026-12-11)

### Bug Fixes

* **cli:** a bare --token is not sent to a plugin loaded by name ([#3205](https://github.com/theholocron/holocron/issues/3205)) ([c05bc27](https://github.com/theholocron/holocron/commit/c05bc2760aa6a2320ba9b28cdd842555840eb591)), closes [#3204](https://github.com/theholocron/holocron/issues/3204), references [#3204](https://github.com/theholocron/holocron/issues/3204)

## [5.27.0](https://github.com/theholocron/holocron/compare/v5.26.1...v5.27.0) (2026-12-11)

### Features

* **ci:** setup and doctor keep CircleCI's dynamic configuration setting on ([#3200](https://github.com/theholocron/holocron/issues/3200)) ([0b501e4](https://github.com/theholocron/holocron/commit/0b501e4ea36236c3cda5b104160d10fc52bb5143)), closes [#3198](https://github.com/theholocron/holocron/issues/3198), references [#3198](https://github.com/theholocron/holocron/issues/3198)

## [5.26.1](https://github.com/theholocron/holocron/compare/v5.26.0...v5.26.1) (2026-12-11)

### Bug Fixes

* **sentinel:** 🐛 pin editorconfig 4.0.2 so the deployed function starts ([#3201](https://github.com/theholocron/holocron/issues/3201)) ([fe9b546](https://github.com/theholocron/holocron/commit/fe9b5466fbbaac5284eb3c2ac51c950a96dd4168))

## [5.26.0](https://github.com/theholocron/holocron/compare/v5.25.4...v5.26.0) (2026-12-11)

### Features

* **ci:** ✨ show one CircleCI state job, and call the switch backup instead of shadow ([#3196](https://github.com/theholocron/holocron/issues/3196)) ([cf7d2fa](https://github.com/theholocron/holocron/commit/cf7d2faf73c34e9924cac84fac43e6024c8d455d)), closes [#3193](https://github.com/theholocron/holocron/issues/3193), references [#3193](https://github.com/theholocron/holocron/issues/3193)

## [5.25.4](https://github.com/theholocron/holocron/compare/v5.25.3...v5.25.4) (2026-12-11)

### Bug Fixes

* **ci:** 🐛 👷 install Playwright before the release commit's coverage run ([#3195](https://github.com/theholocron/holocron/issues/3195)) ([8d18eeb](https://github.com/theholocron/holocron/commit/8d18eeb33f9ae7757b73d45c486a9c37bdff8a67)), closes [#3181](https://github.com/theholocron/holocron/issues/3181)

## [5.25.3](https://github.com/theholocron/holocron/compare/v5.25.2...v5.25.3) (2026-12-10)

### Bug Fixes

* **ci:** 🐛 👷 fetch the parents so flagged coverage lands on the pull request's commit ([#3197](https://github.com/theholocron/holocron/issues/3197)) ([b9a0091](https://github.com/theholocron/holocron/commit/b9a009121fc15631ef50d82e6412a7442987329a))

## [5.25.2](https://github.com/theholocron/holocron/compare/v5.25.1...v5.25.2) (2026-12-10)

### Bug Fixes

* **ci:** 🐛 👷 upload one coverage flag per group from the Storybook job ([#3194](https://github.com/theholocron/holocron/issues/3194)) ([7c5ce6d](https://github.com/theholocron/holocron/commit/7c5ce6d2fe6dc1d5e1a59c2a9ef4af0973e7fdc0))

### Chores

* **ci:** 🔧 👷 warn before the CircleCI status token expires ([#3192](https://github.com/theholocron/holocron/issues/3192)) ([d57f93e](https://github.com/theholocron/holocron/commit/d57f93eb0d0b98f1b38c92ce6f4bb088d40f3c16)), references [#3160](https://github.com/theholocron/holocron/issues/3160)

## [5.25.1](https://github.com/theholocron/holocron/compare/v5.25.0...v5.25.1) (2026-12-10)

### Chores

* **deps:** bump the all-dependencies group across 1 directory with 13 updates ([#3179](https://github.com/theholocron/holocron/issues/3179)) ([c1a526f](https://github.com/theholocron/holocron/commit/c1a526fac920b68a56b553c259b79ee1bda5d5d6))

## [5.25.0](https://github.com/theholocron/holocron/compare/v5.24.1...v5.25.0) (2026-12-10)

### Features

* **cli:** ✨ sync secrets writes CircleCI project variables ([#3191](https://github.com/theholocron/holocron/issues/3191)) ([906521f](https://github.com/theholocron/holocron/commit/906521f35f7fe2cf4769b884d9f4c782b925a150)), closes [#3160](https://github.com/theholocron/holocron/issues/3160), references [#3160](https://github.com/theholocron/holocron/issues/3160)

## [5.24.1](https://github.com/theholocron/holocron/compare/v5.24.0...v5.24.1) (2026-12-10)

### Bug Fixes

* **ci:** Codecov ignores CircleCI, so a shadow run never blocks a merge ([#3190](https://github.com/theholocron/holocron/issues/3190)) ([6e9f6bc](https://github.com/theholocron/holocron/commit/6e9f6bc4b0fa6f56b1eb6eb6ed7836eea5b0463c)), closes [#3189](https://github.com/theholocron/holocron/issues/3189), references [#3189](https://github.com/theholocron/holocron/issues/3189)

## [5.24.0](https://github.com/theholocron/holocron/compare/v5.23.0...v5.24.0) (2026-12-10)

### Features

* **cli:** declared token expiry dates, and components reads the release token ([#3186](https://github.com/theholocron/holocron/issues/3186)) ([88904da](https://github.com/theholocron/holocron/commit/88904da7bfdfe415c8b5360e765f9dcbdb64a743)), closes [#3185](https://github.com/theholocron/holocron/issues/3185), references [#3185](https://github.com/theholocron/holocron/issues/3185)

## [5.23.0](https://github.com/theholocron/holocron/compare/v5.22.0...v5.23.0) (2026-12-10)

### Features

* **ci:** read the CircleCI project slug from .circleci/info.yml ([#3184](https://github.com/theholocron/holocron/issues/3184)) ([447a349](https://github.com/theholocron/holocron/commit/447a349a2490c3f34d196fb2e177b042a5d25173)), closes [#3183](https://github.com/theholocron/holocron/issues/3183), references [#3183](https://github.com/theholocron/holocron/issues/3183)

### Bug Fixes

* **ci:** run the CircleCI jobs on the large class ([#3188](https://github.com/theholocron/holocron/issues/3188)) ([2a38441](https://github.com/theholocron/holocron/commit/2a384417b7391d8b43ecd59edbe66b8896bfc993)), closes [#3187](https://github.com/theholocron/holocron/issues/3187), references [#3187](https://github.com/theholocron/holocron/issues/3187)

## [5.22.0](https://github.com/theholocron/holocron/compare/v5.21.0...v5.22.0) (2026-12-10)

### Features

* **ci:** ✨ 👷 run CircleCI in shadow beside Actions, with an on/off switch ([#3180](https://github.com/theholocron/holocron/issues/3180)) ([9a6cad3](https://github.com/theholocron/holocron/commit/9a6cad3733a710dc238b23181490bc77d6a06c60)), references [#3176](https://github.com/theholocron/holocron/issues/3176)

### Bug Fixes

* **council:** 🐛 type-check trashNote on Obsidian 1.16 ([#3182](https://github.com/theholocron/holocron/issues/3182)) ([2407016](https://github.com/theholocron/holocron/commit/240701691c85efbf5ffa769cdd2583d9b1e182a7))

## [5.21.0](https://github.com/theholocron/holocron/compare/v5.20.0...v5.21.0) (2026-12-10)

### Features

* **ci:** holocron cutover ci and a CircleCI ci provider ([#3175](https://github.com/theholocron/holocron/issues/3175)) ([6e11866](https://github.com/theholocron/holocron/commit/6e1186618eda54d35b7f31a98513f8fc6b31f6f2)), references [#3158](https://github.com/theholocron/holocron/issues/3158)

### Bug Fixes

* **cli:** a rejected command line no longer runs the command ([#3178](https://github.com/theholocron/holocron/issues/3178)) ([42b8232](https://github.com/theholocron/holocron/commit/42b82322a6587fce07f17268f8510255dba3818d)), closes [#3177](https://github.com/theholocron/holocron/issues/3177), references [#3177](https://github.com/theholocron/holocron/issues/3177)

## [5.20.0](https://github.com/theholocron/holocron/compare/v5.19.0...v5.20.0) (2026-12-10)

### Features

* **ci:** count a task's commit status in the ci aggregate for a CircleCI cutover ([#3174](https://github.com/theholocron/holocron/issues/3174)) ([114f195](https://github.com/theholocron/holocron/commit/114f195778d51bc0b912cc81cec357ae07fbf555))

## [5.19.0](https://github.com/theholocron/holocron/compare/v5.18.0...v5.19.0) (2026-12-09)

### Features

* **sentinel:** a container entry and a Dockerfile, ready if Sentinel has to leave Vercel ([#3173](https://github.com/theholocron/holocron/issues/3173)) ([06a45d0](https://github.com/theholocron/holocron/commit/06a45d0ba98957d9e1eef30e98c10b9ce23a7f73)), closes [#3172](https://github.com/theholocron/holocron/issues/3172), references [#3172](https://github.com/theholocron/holocron/issues/3172) [#3135](https://github.com/theholocron/holocron/issues/3135)

### Chores

* **deps:** bump @sentry/node from 10.75.2 to 11.23.0 ([#3170](https://github.com/theholocron/holocron/issues/3170)) ([c49748f](https://github.com/theholocron/holocron/commit/c49748f9a65d5ffc48d21f0e437c31defd0df12b))
* **deps:** bump googleapis from 190.0.0 to 191.0.0 ([#3168](https://github.com/theholocron/holocron/issues/3168)) ([0ccba0d](https://github.com/theholocron/holocron/commit/0ccba0dae9115bb80508633cb1106f518fc14b70))
* **deps:** bump posthog-node from 5.52.5 to 6.7.0 ([#3169](https://github.com/theholocron/holocron/issues/3169)) ([755cac0](https://github.com/theholocron/holocron/commit/755cac04b516cbef27809d378750d9edebf2f144))
* **deps:** bump the all-actions group across 4 directories with 4 updates ([#3171](https://github.com/theholocron/holocron/issues/3171)) ([eb27f99](https://github.com/theholocron/holocron/commit/eb27f991be32ae20c97b32ddb7ad368ad6029cd5))

## [5.18.0](https://github.com/theholocron/holocron/compare/v5.17.0...v5.18.0) (2026-12-09)

### Features

* **ci:** generate a CircleCI fallback config from the task manifest ([#3166](https://github.com/theholocron/holocron/issues/3166)) ([e88f5c7](https://github.com/theholocron/holocron/commit/e88f5c7f46f163007568b896ca6f9f5809a4af64)), closes [#3157](https://github.com/theholocron/holocron/issues/3157), references [#3157](https://github.com/theholocron/holocron/issues/3157) [#3133](https://github.com/theholocron/holocron/issues/3133)

### Documentation

* **ci:** spec CircleCI as a fallback, side by side and replacement ([#3165](https://github.com/theholocron/holocron/issues/3165)) ([a84ba38](https://github.com/theholocron/holocron/commit/a84ba38fcdcdfd2ce70046d45b28a7c0d447145b)), references [#3133](https://github.com/theholocron/holocron/issues/3133)

### Chores

* spike: investigate Coolify as a place to deploy to ([#3162](https://github.com/theholocron/holocron/issues/3162)) ([760610a](https://github.com/theholocron/holocron/commit/760610ac2137da775d964d87c8ae74c79f1ae984)), references [#3135](https://github.com/theholocron/holocron/issues/3135)

## [5.17.0](https://github.com/theholocron/holocron/compare/v5.16.2...v5.17.0) (2026-12-09)

### Features

* **cli:** the agent Environment is the CLI's own, read from any repository ([#3164](https://github.com/theholocron/holocron/issues/3164)) ([1db3bb8](https://github.com/theholocron/holocron/commit/1db3bb8a4621f5de1d351c01b2112d637e512abd)), closes [#3163](https://github.com/theholocron/holocron/issues/3163), references [#3163](https://github.com/theholocron/holocron/issues/3163)

### Documentation

* **specs:** investigate Architect (arc.codes) ([#3161](https://github.com/theholocron/holocron/issues/3161)) ([254bb34](https://github.com/theholocron/holocron/commit/254bb3444564ab0e65a0b848bba593f7f06aff95)), references [#3134](https://github.com/theholocron/holocron/issues/3134)

## [5.16.2](https://github.com/theholocron/holocron/compare/v5.16.1...v5.16.2) (2026-12-09)

### Bug Fixes

* **ci:** the generated turbo.json caches a Next app's build and keys it on its sources ([#3156](https://github.com/theholocron/holocron/issues/3156)) ([71272f3](https://github.com/theholocron/holocron/commit/71272f398d6a5df5ceeeae7f5aa249a80f064250)), closes [#3155](https://github.com/theholocron/holocron/issues/3155), references [#3155](https://github.com/theholocron/holocron/issues/3155)

## [5.16.1](https://github.com/theholocron/holocron/compare/v5.16.0...v5.16.1) (2026-12-09)

### Bug Fixes

* **cli:** start agent reads through 1Password when the config declares no vault ([#3153](https://github.com/theholocron/holocron/issues/3153)) ([e42b27d](https://github.com/theholocron/holocron/commit/e42b27d0b36889191beab3ee59e02924335c17ce)), closes [#3152](https://github.com/theholocron/holocron/issues/3152), references [#3152](https://github.com/theholocron/holocron/issues/3152)

## [5.16.0](https://github.com/theholocron/holocron/compare/v5.15.2...v5.16.0) (2026-12-09)

### Features

* **ci:** scan:code takes a CodeQL config file ([#3148](https://github.com/theholocron/holocron/issues/3148)) ([604eaf8](https://github.com/theholocron/holocron/commit/604eaf8ee58a0417603e4483db72caa486d7e569)), closes [#3147](https://github.com/theholocron/holocron/issues/3147), references [#3147](https://github.com/theholocron/holocron/issues/3147)

### Bug Fixes

* **ci:** require a task Sentinel runs under Sentinel's check name ([#3146](https://github.com/theholocron/holocron/issues/3146)) ([6b89c68](https://github.com/theholocron/holocron/commit/6b89c68ac6fb99ed76737efab47ba6f86ab35bb1)), closes [#3145](https://github.com/theholocron/holocron/issues/3145), references [#3145](https://github.com/theholocron/holocron/issues/3145)
* **cli:** setup run from a monorepo package no longer writes repo-wide files ([#3150](https://github.com/theholocron/holocron/issues/3150)) ([e7d53c9](https://github.com/theholocron/holocron/commit/e7d53c92ef359682299a03e169383848cf5f4084)), closes [#3149](https://github.com/theholocron/holocron/issues/3149), references [#3149](https://github.com/theholocron/holocron/issues/3149)

### Chores

* **ci:** upload only the cli's sourcemaps to sentry ([#3141](https://github.com/theholocron/holocron/issues/3141)) ([21e0604](https://github.com/theholocron/holocron/commit/21e06040cbfd8417d5c766f6c8d30d8f87768919)), references [#3140](https://github.com/theholocron/holocron/issues/3140)

## [5.15.2](https://github.com/theholocron/holocron/compare/v5.15.1...v5.15.2) (2026-12-08)

### Bug Fixes

* **ci:** sentry release takes its sourcemap folder as an input and cannot fail a release ([#3139](https://github.com/theholocron/holocron/issues/3139)) ([950adda](https://github.com/theholocron/holocron/commit/950adda037801a42825f81d9a8cff52f3488172d)), references [#3138](https://github.com/theholocron/holocron/issues/3138)

## [5.15.1](https://github.com/theholocron/holocron/compare/v5.15.0...v5.15.1) (2026-12-08)

### Bug Fixes

* **cli:** start work uses the issue's own Type for the commit type when --type is not given ([#3132](https://github.com/theholocron/holocron/issues/3132)) ([5c3893b](https://github.com/theholocron/holocron/commit/5c3893bc1c84818873c6666406617ea4cdb062f0)), references [#3131](https://github.com/theholocron/holocron/issues/3131)

## [5.15.0](https://github.com/theholocron/holocron/compare/v5.14.0...v5.15.0) (2026-12-08)

### Features

* **cli:** new issue accepts --repo to file in another repo of the organization ([#3130](https://github.com/theholocron/holocron/issues/3130)) ([a11e7ee](https://github.com/theholocron/holocron/commit/a11e7eeea0b73575f11383ecdf8e098d15c80180))

## [5.14.0](https://github.com/theholocron/holocron/compare/v5.13.0...v5.14.0) (2026-12-08)

### Features

* **astromech:** opt this repo in to the validate:hold check ([#3126](https://github.com/theholocron/holocron/issues/3126)) ([2458ca0](https://github.com/theholocron/holocron/commit/2458ca0b2c4678315bd67d2d88dc0a2d19b5027a)), closes [#3122](https://github.com/theholocron/holocron/issues/3122), references [#3122](https://github.com/theholocron/holocron/issues/3122) [#3121](https://github.com/theholocron/holocron/issues/3121)

### Chores

* 🔧 sync from holocron.config ([#3127](https://github.com/theholocron/holocron/issues/3127)) ([a9d5d68](https://github.com/theholocron/holocron/commit/a9d5d68b07f1868637d23eeec9531228cc4260e5))

## [5.13.0](https://github.com/theholocron/holocron/compare/v5.12.1...v5.13.0) (2026-12-08)

### Features

* **plugin-github:** mark each expected token permission as read or write ([#3125](https://github.com/theholocron/holocron/issues/3125)) ([83da749](https://github.com/theholocron/holocron/commit/83da749de2416a450eb46c08bd2beb62a471e7a5)), references [#3124](https://github.com/theholocron/holocron/issues/3124)

## [5.12.1](https://github.com/theholocron/holocron/compare/v5.12.0...v5.12.1) (2026-12-08)

### Bug Fixes

* **plugin-github:** doctor tokens says read only checked and can prove write with --check-write ([#3123](https://github.com/theholocron/holocron/issues/3123)) ([41c9b98](https://github.com/theholocron/holocron/commit/41c9b98c6dd00733c25790dc6d67eda75109ae88)), references [#3119](https://github.com/theholocron/holocron/issues/3119)

## [5.12.0](https://github.com/theholocron/holocron/compare/v5.11.0...v5.12.0) (2026-12-08)

### Features

* **astromech:** add the opt-in validate:hold check for the do not merge label ([#3121](https://github.com/theholocron/holocron/issues/3121)) ([c334363](https://github.com/theholocron/holocron/commit/c334363564bd4656a08aae3de5d50a784cb13b74)), references [#3120](https://github.com/theholocron/holocron/issues/3120)

## [5.11.0](https://github.com/theholocron/holocron/compare/v5.10.13...v5.11.0) (2026-12-08)

### Features

* **cli:** start work takes --do-not-merge and --no-draft ([#3118](https://github.com/theholocron/holocron/issues/3118)) ([147aff5](https://github.com/theholocron/holocron/commit/147aff55d02ca10af0a8a9057515f08c82d4f8d5)), references [#3117](https://github.com/theholocron/holocron/issues/3117)

## [5.10.13](https://github.com/theholocron/holocron/compare/v5.10.12...v5.10.13) (2026-12-08)

### Bug Fixes

* **cli:** 🐛 new repo writes topics and skills the way prettier lays them out ([#3116](https://github.com/theholocron/holocron/issues/3116)) ([bc1d699](https://github.com/theholocron/holocron/commit/bc1d6994afb8ef8ed7ad6e321fa7a0005f1cc008)), references [#3114](https://github.com/theholocron/holocron/issues/3114) [#3113](https://github.com/theholocron/holocron/issues/3113)

## [5.10.12](https://github.com/theholocron/holocron/compare/v5.10.11...v5.10.12) (2026-12-08)

### Bug Fixes

* **github-plugin:** require the github-client that sets the readers list ([#3112](https://github.com/theholocron/holocron/issues/3112)) ([29890b5](https://github.com/theholocron/holocron/commit/29890b5801e56620caa10404e78bce53125fbe3f)), references [#3111](https://github.com/theholocron/holocron/issues/3111)

### Chores

* 🔧 sync from holocron.config ([#3115](https://github.com/theholocron/holocron/issues/3115)) ([863ca3c](https://github.com/theholocron/holocron/commit/863ca3c0d0030224ad711e102106eafdd10249f7))

## [5.10.11](https://github.com/theholocron/holocron/compare/v5.10.10...v5.10.11) (2026-12-08)

### Bug Fixes

* **github-client:** set the readers list to add a repo to an org secret ([#3110](https://github.com/theholocron/holocron/issues/3110)) ([0e0cd06](https://github.com/theholocron/holocron/commit/0e0cd065bcf88269ac3b3b2ed9103c670f2e5e50)), references [#3109](https://github.com/theholocron/holocron/issues/3109)

## [5.10.10](https://github.com/theholocron/holocron/compare/v5.10.9...v5.10.10) (2026-12-08)

### Bug Fixes

* **cli:** end the start work worktree folder with a hash of the issue and title ([#3108](https://github.com/theholocron/holocron/issues/3108)) ([1b7297e](https://github.com/theholocron/holocron/commit/1b7297e4fd4e757f09346054ae40b03f24080db9)), references [#3107](https://github.com/theholocron/holocron/issues/3107)
* **templates:** ignore lint-staged in each template's knip config ([#3106](https://github.com/theholocron/holocron/issues/3106)) ([4356f6c](https://github.com/theholocron/holocron/commit/4356f6cf5cfac74f4f15a3e3138e9f9fa899bb4e)), closes [#3103](https://github.com/theholocron/holocron/issues/3103), references [#3103](https://github.com/theholocron/holocron/issues/3103)

## [5.10.9](https://github.com/theholocron/holocron/compare/v5.10.8...v5.10.9) (2026-12-07)

### Bug Fixes

* **templates:** declare react and react-dom in the node and cli templates ([#3105](https://github.com/theholocron/holocron/issues/3105)) ([8e7cc77](https://github.com/theholocron/holocron/commit/8e7cc77396facff90dad3a533596012228c85059)), references [#3104](https://github.com/theholocron/holocron/issues/3104)

## [5.10.8](https://github.com/theholocron/holocron/compare/v5.10.7...v5.10.8) (2026-12-07)

### Bug Fixes

* **cli:** start work writes a first commit subject that commitlint accepts ([#3100](https://github.com/theholocron/holocron/issues/3100)) ([f82fde8](https://github.com/theholocron/holocron/commit/f82fde87a949945922a6f7b17de693aa0c741538)), closes [#3099](https://github.com/theholocron/holocron/issues/3099), references [#3099](https://github.com/theholocron/holocron/issues/3099)

## [5.10.7](https://github.com/theholocron/holocron/compare/v5.10.6...v5.10.7) (2026-12-07)

### Bug Fixes

* **cli:** validate repo.secrets.grant at load and raise the github-client peers floor ([#3097](https://github.com/theholocron/holocron/issues/3097)) ([49adb5a](https://github.com/theholocron/holocron/commit/49adb5a34528434a83f9cc0d656a663556d254a6)), closes [#3096](https://github.com/theholocron/holocron/issues/3096), references [#3096](https://github.com/theholocron/holocron/issues/3096) [#3095](https://github.com/theholocron/holocron/issues/3095)

### Chores

* 🔧 sync from holocron.config ([#3098](https://github.com/theholocron/holocron/issues/3098)) ([6fa2266](https://github.com/theholocron/holocron/commit/6fa226645c90812cf2b54e886265d8238be01a37))

## [5.10.6](https://github.com/theholocron/holocron/compare/v5.10.5...v5.10.6) (2026-12-07)

### Bug Fixes

* **templates:** 🐛 let a repo made from a template read the organization's secrets ([#3095](https://github.com/theholocron/holocron/issues/3095)) ([77dfd4f](https://github.com/theholocron/holocron/commit/77dfd4fd67e7769264d01b88cc54500fdb96c184)), closes [#3093](https://github.com/theholocron/holocron/issues/3093), references [#3093](https://github.com/theholocron/holocron/issues/3093)

## [5.10.5](https://github.com/theholocron/holocron/compare/v5.10.4...v5.10.5) (2026-12-07)

### Bug Fixes

* **cli:** 🐛 make setup's CodeQL default-setup step idempotent and checked ([#3094](https://github.com/theholocron/holocron/issues/3094)) ([14d7d9d](https://github.com/theholocron/holocron/commit/14d7d9d20c64970ec0f15e186ab701479ab40c9b)), closes [#3092](https://github.com/theholocron/holocron/issues/3092), references [#3092](https://github.com/theholocron/holocron/issues/3092) [#3092](https://github.com/theholocron/holocron/issues/3092)

## [5.10.4](https://github.com/theholocron/holocron/compare/v5.10.3...v5.10.4) (2026-12-07)

### Bug Fixes

* **cli:** a repo made from a template passes its own format check ([#3090](https://github.com/theholocron/holocron/issues/3090)) ([c8aa6c0](https://github.com/theholocron/holocron/commit/c8aa6c004d17f5e35736b30e38cfcda11b375099)), closes [#3086](https://github.com/theholocron/holocron/issues/3086), references [#3086](https://github.com/theholocron/holocron/issues/3086)

### CI

* **security:** watch for the first stable betterleaks v2 release ([#3091](https://github.com/theholocron/holocron/issues/3091)) ([e5b278a](https://github.com/theholocron/holocron/commit/e5b278a570ab9ef35f4c12e5535838773e54f019)), closes [#1573](https://github.com/theholocron/holocron/issues/1573), references [#3089](https://github.com/theholocron/holocron/issues/3089) [#3089](https://github.com/theholocron/holocron/issues/3089)

## [5.10.3](https://github.com/theholocron/holocron/compare/v5.10.2...v5.10.3) (2026-12-07)

### Bug Fixes

* **templates:** 🐛 list the 1password plugin in each template's knip ignoreDependencies ([#3088](https://github.com/theholocron/holocron/issues/3088)) ([54c1e2b](https://github.com/theholocron/holocron/commit/54c1e2b96a80508d46da08bdaa25e547d32b334e)), closes [#3087](https://github.com/theholocron/holocron/issues/3087)

### CI

* **security:** bump the advisory betterleaks pin to 2.0.0-rc.17 ([#3085](https://github.com/theholocron/holocron/issues/3085)) ([8e181c6](https://github.com/theholocron/holocron/commit/8e181c62beb098c8a9a7cd5660b4310003858c96)), references [#1573](https://github.com/theholocron/holocron/issues/1573)

## [5.10.2](https://github.com/theholocron/holocron/compare/v5.10.1...v5.10.2) (2026-12-07)

### Bug Fixes

* **github:** 🐛 say which token a pull request call used when GitHub answers 403 ([#3083](https://github.com/theholocron/holocron/issues/3083)) ([eda22d5](https://github.com/theholocron/holocron/commit/eda22d5d5dd6f59e84440a66623f1c35cf6c26c0)), closes [#3082](https://github.com/theholocron/holocron/issues/3082) [#2429](https://github.com/theholocron/holocron/issues/2429) [#3054](https://github.com/theholocron/holocron/issues/3054), references [#3082](https://github.com/theholocron/holocron/issues/3082)

### Chores

* **cli:** 🧹 say why 1Password could not be read when a lookup falls through to the keyring ([#3084](https://github.com/theholocron/holocron/issues/3084)) ([43ba88e](https://github.com/theholocron/holocron/commit/43ba88eba12c35d7a20de86d3759fdfdf2f3f658)), closes [#3063](https://github.com/theholocron/holocron/issues/3063) [#2935](https://github.com/theholocron/holocron/issues/2935) [#3061](https://github.com/theholocron/holocron/issues/3061), references [#3063](https://github.com/theholocron/holocron/issues/3063)

## [5.10.1](https://github.com/theholocron/holocron/compare/v5.10.0...v5.10.1) (2026-12-07)

### Bug Fixes

* **templates:** templates declare the 1password provider without depending on its plugin ([#3081](https://github.com/theholocron/holocron/issues/3081)) ([5f09258](https://github.com/theholocron/holocron/commit/5f09258b1c23e36e347fc5f96b61f12966526aea)), references [#3080](https://github.com/theholocron/holocron/issues/3080) [#3074](https://github.com/theholocron/holocron/issues/3074)

## [5.10.0](https://github.com/theholocron/holocron/compare/v5.9.5...v5.10.0) (2026-12-07)

### Features

* **cli:** ✨ declare forbiddenLayers for the codecov, fern, github and sentry tokens ([#3079](https://github.com/theholocron/holocron/issues/3079)) ([97a7b1d](https://github.com/theholocron/holocron/commit/97a7b1d1b407358e8bc2e6e292833cc8be2f3db8)), closes [#3078](https://github.com/theholocron/holocron/issues/3078), references [#3078](https://github.com/theholocron/holocron/issues/3078)

## [5.9.5](https://github.com/theholocron/holocron/compare/v5.9.4...v5.9.5) (2026-12-07)

### Bug Fixes

* **templates:** lint:code and test:unit call themselves in a repo made from the node template ([#3076](https://github.com/theholocron/holocron/issues/3076)) ([f9275cd](https://github.com/theholocron/holocron/commit/f9275cd0d89ff5ff973ae4e307306f04a87e7503)), references [#3075](https://github.com/theholocron/holocron/issues/3075)

## [5.9.4](https://github.com/theholocron/holocron/compare/v5.9.3...v5.9.4) (2026-12-07)

### Bug Fixes

* **cli:** template-made repos have no credentials provider for new repo's children ([#3077](https://github.com/theholocron/holocron/issues/3077)) ([738457e](https://github.com/theholocron/holocron/commit/738457ef2d956d506fbfba43d5d2cf9840113b2b)), references [#3074](https://github.com/theholocron/holocron/issues/3074) [#3071](https://github.com/theholocron/holocron/issues/3071)

## [5.9.3](https://github.com/theholocron/holocron/compare/v5.9.2...v5.9.3) (2026-12-07)

### Bug Fixes

* **cli:** 🐛 new repo's sync and setup read the credentials of the repository it ran in ([#3072](https://github.com/theholocron/holocron/issues/3072)) ([1909331](https://github.com/theholocron/holocron/commit/19093319415cdafc4fb0c0d9b43d8b8c3ecf13e3)), closes [#3071](https://github.com/theholocron/holocron/issues/3071), references [#3071](https://github.com/theholocron/holocron/issues/3071)

### Chores

* **astromech:** remove the frozen-copy machinery now that .github has nothing left to stamp ([#3066](https://github.com/theholocron/holocron/issues/3066)) ([008ede7](https://github.com/theholocron/holocron/commit/008ede71d345acc8745021a244bd2b55944aeac3)), references [#3046](https://github.com/theholocron/holocron/issues/3046) [#1612](https://github.com/theholocron/holocron/issues/1612) [#2923](https://github.com/theholocron/holocron/issues/2923)
* **cli:** 🔧 🧹 group the run menu by suite, not the old dotted namespaces ([#3068](https://github.com/theholocron/holocron/issues/3068)) ([f3f51e6](https://github.com/theholocron/holocron/commit/f3f51e6b606ab978b6ca41d7a538fbae1822635c)), references [#3047](https://github.com/theholocron/holocron/issues/3047) [#1612](https://github.com/theholocron/holocron/issues/1612)
* **templates:** 🔧 🧹 pin every template to this repo's pnpm and test the pin (Closes [#2989](https://github.com/theholocron/holocron/issues/2989)) ([#3067](https://github.com/theholocron/holocron/issues/3067)) ([2df0784](https://github.com/theholocron/holocron/commit/2df078483ba6f5d18494fc9be4aaf363de0c13b0))
* **templates:** repoint the ~150 wiki links the templates still carry ([#3065](https://github.com/theholocron/holocron/issues/3065)) ([ec24384](https://github.com/theholocron/holocron/commit/ec2438478c9f419884af76fdfb92d3a8e385104d)), references [#2987](https://github.com/theholocron/holocron/issues/2987)

## [5.9.2](https://github.com/theholocron/holocron/compare/v5.9.1...v5.9.2) (2026-12-06)

### Bug Fixes

* **cli:** 🐛 new repo waits for GitHub to copy the template before it clones ([#3070](https://github.com/theholocron/holocron/issues/3070)) ([53f69fc](https://github.com/theholocron/holocron/commit/53f69fcdded82d529a5eb456da858f3c55be9367)), closes [#3064](https://github.com/theholocron/holocron/issues/3064)

## [5.9.1](https://github.com/theholocron/holocron/compare/v5.9.0...v5.9.1) (2026-12-06)

### Bug Fixes

* **cli:** 🐛 new repo reads the credentials providers and names the Environments it reads ([#3062](https://github.com/theholocron/holocron/issues/3062)) ([bc4fb96](https://github.com/theholocron/holocron/commit/bc4fb965bc380617239a19219c8be389b06a4167)), closes [#3061](https://github.com/theholocron/holocron/issues/3061)

## [5.9.0](https://github.com/theholocron/holocron/compare/v5.8.1...v5.9.0) (2026-12-06)

### Features

* **cli:** ✨ new repo asks for the admin token before it creates anything ([#3056](https://github.com/theholocron/holocron/issues/3056)) ([5907dcf](https://github.com/theholocron/holocron/commit/5907dcf3bd7daeb1fde89765957d725c4aab0e47)), closes [#3052](https://github.com/theholocron/holocron/issues/3052), references [#3052](https://github.com/theholocron/holocron/issues/3052) [#3052](https://github.com/theholocron/holocron/issues/3052)
* **cli:** ✨ new repo creates and clones with the token, with no gh ([#3060](https://github.com/theholocron/holocron/issues/3060)) ([d9b4136](https://github.com/theholocron/holocron/commit/d9b41363ce164023d0da05f9b1a84b5e09d99e3f)), closes [#3054](https://github.com/theholocron/holocron/issues/3054), references [#3054](https://github.com/theholocron/holocron/issues/3054)
* **github:** ✨ create a repository from a template through the API ([#3057](https://github.com/theholocron/holocron/issues/3057)) ([6d11ada](https://github.com/theholocron/holocron/commit/6d11adae023051ef12768c94c4d130bf9dbf41f4)), closes [#3053](https://github.com/theholocron/holocron/issues/3053)

## [5.8.1](https://github.com/theholocron/holocron/compare/v5.8.0...v5.8.1) (2026-12-06)

### Bug Fixes

* **cli:** 🐛 new repo renames in one pass so a name containing the template's name is not doubled ([#3055](https://github.com/theholocron/holocron/issues/3055)) ([853cefc](https://github.com/theholocron/holocron/commit/853cefcc059986b58c976fbb3d7b77b8d4aed253)), closes [#3050](https://github.com/theholocron/holocron/issues/3050)

## [5.8.0](https://github.com/theholocron/holocron/compare/v5.7.0...v5.8.0) (2026-12-06)

### Features

* **cli:** ✨ new repo renames the package scope of the template ([#3007](https://github.com/theholocron/holocron/issues/3007)) ([0b4fc3b](https://github.com/theholocron/holocron/commit/0b4fc3b55b63cbbf0724f29d13fc8bcce95aae1d)), closes [#2991](https://github.com/theholocron/holocron/issues/2991), references [#2906](https://github.com/theholocron/holocron/issues/2906)
* **cli:** ✨ sync templates reads its token from the ci Environment ([#2975](https://github.com/theholocron/holocron/issues/2975)) ([060d527](https://github.com/theholocron/holocron/commit/060d527ab149c1739b1c526ab3a37ce5d95334fa)), closes [#2974](https://github.com/theholocron/holocron/issues/2974), references [#2974](https://github.com/theholocron/holocron/issues/2974)
* **templates:** ✨ let Sentinel post the lint checks and run the monorepo checks on what changed ([#3014](https://github.com/theholocron/holocron/issues/3014)) ([02572aa](https://github.com/theholocron/holocron/commit/02572aa67bbcadb4b894b7956228d61b5105017e)), references [#3012](https://github.com/theholocron/holocron/issues/3012)

### Bug Fixes

* **astromech:** 🐛 turbo.json leaves out an own-package build the manifest does not list ([#3043](https://github.com/theholocron/holocron/issues/3043)) ([074b90a](https://github.com/theholocron/holocron/commit/074b90a47759e9cc5ebca93d439d4cff1831e0a9)), references [#3026](https://github.com/theholocron/holocron/issues/3026)
* **ci:** 🐛 👷 clean up a closed pull request's previews without a source provider ([#3042](https://github.com/theholocron/holocron/issues/3042)) ([c3beed4](https://github.com/theholocron/holocron/commit/c3beed46766239385a8d5bebfa626d51f606614f)), closes [#3022](https://github.com/theholocron/holocron/issues/3022)
* **cli:** 🐛 close the live-path gaps of new repo, token off the command line ([#3011](https://github.com/theholocron/holocron/issues/3011)) ([7d39f9a](https://github.com/theholocron/holocron/commit/7d39f9a0a9f0dd613d8d5a9c2b0e9411521e4fdc)), references [#2941](https://github.com/theholocron/holocron/issues/2941)
* **cli:** 🐛 doctor ci frozen row leaves out hand-maintained workflows ([#3017](https://github.com/theholocron/holocron/issues/3017)) ([b1ce7ca](https://github.com/theholocron/holocron/commit/b1ce7cabce96d4f5b8e43626672fda72f57d10a7)), references [#2923](https://github.com/theholocron/holocron/issues/2923)
* **cli:** 🐛 new repo asks gh about github.com only ([#3025](https://github.com/theholocron/holocron/issues/3025)) ([e55506b](https://github.com/theholocron/holocron/commit/e55506bc19a81d5bb65ed85b0fc19d95a4bb40ea)), closes [#3023](https://github.com/theholocron/holocron/issues/3023)
* **cli:** 🐛 new repo offers the protection levels the organization's property allows ([#3040](https://github.com/theholocron/holocron/issues/3040)) ([f15a88b](https://github.com/theholocron/holocron/commit/f15a88b993a167c74562e6856d9333d25f300944)), references [#3030](https://github.com/theholocron/holocron/issues/3030)
* **cli:** 🐛 new repo sets visibility with the flag gh requires ([#3041](https://github.com/theholocron/holocron/issues/3041)) ([aa80f1b](https://github.com/theholocron/holocron/commit/aa80f1ba8296e0584e632ff281924feb6ea1f9cb)), references [#3033](https://github.com/theholocron/holocron/issues/3033)
* **cli:** 🐛 refresh the lockfile after sync in new repo ([#3018](https://github.com/theholocron/holocron/issues/3018)) ([8431c29](https://github.com/theholocron/holocron/commit/8431c29c88ea9364c0da1789aa06da119d0a35e3)), closes [#3008](https://github.com/theholocron/holocron/issues/3008)
* **cli:** 🐛 setup writes .github/actionlint.yaml where a caller carries cache-mode ([#3020](https://github.com/theholocron/holocron/issues/3020)) ([2ab489c](https://github.com/theholocron/holocron/commit/2ab489c2807c1ea7e3642b2c5408d85930e37ea7)), closes [#3006](https://github.com/theholocron/holocron/issues/3006), references [#3006](https://github.com/theholocron/holocron/issues/3006)
* **cli:** 🐛 sync templates carries each commit through a pull request ([#3028](https://github.com/theholocron/holocron/issues/3028)) ([621b806](https://github.com/theholocron/holocron/commit/621b80623a9d6c654567f7dd2efb875f69cc61b2)), references [#2941](https://github.com/theholocron/holocron/issues/2941)
* **cli:** 🐛 sync templates finds its token in the local or dev Environment ([#2979](https://github.com/theholocron/holocron/issues/2979)) ([15a20ba](https://github.com/theholocron/holocron/commit/15a20ba62335c3d2e23c71d4ad700bac4a514e1c)), closes [#2978](https://github.com/theholocron/holocron/issues/2978)
* **cli:** 🐛 sync templates names why it found no token ([#2981](https://github.com/theholocron/holocron/issues/2981)) ([6790381](https://github.com/theholocron/holocron/commit/6790381a9946a7e117a421ed719786aea4be2eea)), closes [#2980](https://github.com/theholocron/holocron/issues/2980), references [#2980](https://github.com/theholocron/holocron/issues/2980)
* **cli:** 🐛 sync wiki skips, not fails, before setup has made fern/docs.yml ([#3039](https://github.com/theholocron/holocron/issues/3039)) ([bd94e0a](https://github.com/theholocron/holocron/commit/bd94e0a421245e3a914789606ea6c9707911e250)), references [#3024](https://github.com/theholocron/holocron/issues/3024)
* **cli:** 🐛 sync writes the config files setup writes, so probe generated check passes after sync ([#3027](https://github.com/theholocron/holocron/issues/3027)) ([fec4d4b](https://github.com/theholocron/holocron/commit/fec4d4be1d38a141c62e07929aef92c2c30be0be)), closes [#3009](https://github.com/theholocron/holocron/issues/3009)
* **release:** a failing tag-only group no longer blocks the repo-wide release ([#3049](https://github.com/theholocron/holocron/issues/3049)) ([e55efb5](https://github.com/theholocron/holocron/commit/e55efb5bea60d8e2aea1f051d64e8852b7cc6073)), closes [#3048](https://github.com/theholocron/holocron/issues/3048), references [#3048](https://github.com/theholocron/holocron/issues/3048)
* **templates:** 🐛 a repo made from node-template passes knip, markdownlint and the docs build ([#3037](https://github.com/theholocron/holocron/issues/3037)) ([b63d1bf](https://github.com/theholocron/holocron/commit/b63d1bfdcc5bc68c85df95e36d8ed032b4b3f0bd)), references [#3026](https://github.com/theholocron/holocron/issues/3026)
* **templates:** 🐛 new repo keeps the template's holocron.config.ts and describes the repository ([#3019](https://github.com/theholocron/holocron/issues/3019)) ([dc0d7d5](https://github.com/theholocron/holocron/commit/dc0d7d560a4c8e4c391a15913bd7ca1e85fcc2ea)), closes [#3010](https://github.com/theholocron/holocron/issues/3010)
* **templates:** 🐛 ship the wiki scaffolding and pass knip and the docs build ([#3044](https://github.com/theholocron/holocron/issues/3044)) ([5a5aaae](https://github.com/theholocron/holocron/commit/5a5aaaefbae1a798f08b0218ec801ff30f243375)), closes [#3024](https://github.com/theholocron/holocron/issues/3024), references [#3026](https://github.com/theholocron/holocron/issues/3026)
* **templates:** 🐛 the templates pass probe deps check, and list validate:deps ([#3029](https://github.com/theholocron/holocron/issues/3029)) ([8d03508](https://github.com/theholocron/holocron/commit/8d035081ffebb6837e7ea3f20785cd75d75fcfc2)), references [#3015](https://github.com/theholocron/holocron/issues/3015) [#3009](https://github.com/theholocron/holocron/issues/3009) [#3012](https://github.com/theholocron/holocron/issues/3012)
* **templates:** a repo made from a template fails scan:secrets: no .gitleaks.toml ([#3013](https://github.com/theholocron/holocron/issues/3013)) ([9a89076](https://github.com/theholocron/holocron/commit/9a8907620f01ff514ed13efeb5b359b4b08a2c5b)), closes [#3005](https://github.com/theholocron/holocron/issues/3005), references [#3005](https://github.com/theholocron/holocron/issues/3005) [#2921](https://github.com/theholocron/holocron/issues/2921)

### Refactoring

* **astromech:** ♻️ 🔥 remove the dotted task aliases and LEGACY_NAMES ([#3045](https://github.com/theholocron/holocron/issues/3045)) ([4c0f151](https://github.com/theholocron/holocron/commit/4c0f151da5f09b6279bcc68bca1998dc44f05f2f)), closes [#1624](https://github.com/theholocron/holocron/issues/1624), references [#1612](https://github.com/theholocron/holocron/issues/1612)

### Documentation

* 📚️ 📝 the templates token needs Pull requests: read/write ([#3034](https://github.com/theholocron/holocron/issues/3034)) ([468849b](https://github.com/theholocron/holocron/commit/468849be6a35ad4fb2376b4cfe11d86d67d0e228)), references [#3028](https://github.com/theholocron/holocron/issues/3028) [#2941](https://github.com/theholocron/holocron/issues/2941)

### Chores

* **templates:** 🔧 🔥 drop tool configs the CLI and Sentinel already supply ([#2977](https://github.com/theholocron/holocron/issues/2977)) ([7453a00](https://github.com/theholocron/holocron/commit/7453a007be0bb2acb7f684fccfcb2a07407fa55a)), closes [#2976](https://github.com/theholocron/holocron/issues/2976)

### CI

* **templates:** 👷 declare HOLOCRON_TEMPLATES_PUBLISH so the release publishes the templates ([#3038](https://github.com/theholocron/holocron/issues/3038)) ([5edb5f4](https://github.com/theholocron/holocron/commit/5edb5f44e2ef1c954d7028de6b251fe3f1ce5f9b)), closes [#3036](https://github.com/theholocron/holocron/issues/3036), references [#3036](https://github.com/theholocron/holocron/issues/3036)

### Tests

* **templates:** ✅ prove sync templates and new repo against real repositories ([#3035](https://github.com/theholocron/holocron/issues/3035)) ([dac67f7](https://github.com/theholocron/holocron/commit/dac67f77da7e10087c4a8f5c74d321d50d1e7a92)), references [#2935](https://github.com/theholocron/holocron/issues/2935)

## [5.7.0](https://github.com/theholocron/holocron/compare/v5.6.0...v5.7.0) (2026-12-05)

### Features

* **cli:** ✨ sync templates publishes one commit per template ([#2971](https://github.com/theholocron/holocron/issues/2971)) ([a22cd6d](https://github.com/theholocron/holocron/commit/a22cd6d9fd64524448be9bb53e1c9200855f9501)), references [#2962](https://github.com/theholocron/holocron/issues/2962)
* **templates:** ✨ conform monorepo-nextjs as templates/monorepo-nextjs ([#2973](https://github.com/theholocron/holocron/issues/2973)) ([ea05f76](https://github.com/theholocron/holocron/commit/ea05f764e67412915f0327a04d46f9b91fdf48eb)), references [#2964](https://github.com/theholocron/holocron/issues/2964)
* **templates:** ✨ conform monorepo-react as templates/monorepo-react ([#2972](https://github.com/theholocron/holocron/issues/2972)) ([8be4721](https://github.com/theholocron/holocron/commit/8be4721063b3b3b89f7f480c4be46dd690a3017e)), references [#2963](https://github.com/theholocron/holocron/issues/2963)

### Documentation

* **templates:** 📝 the template READMEs walk a new user through the setup ([#2970](https://github.com/theholocron/holocron/issues/2970)) ([7b20b60](https://github.com/theholocron/holocron/commit/7b20b6077d552c58808513caec143dd949eb262c)), closes [#2968](https://github.com/theholocron/holocron/issues/2968), references [#2963](https://github.com/theholocron/holocron/issues/2963) [#2964](https://github.com/theholocron/holocron/issues/2964) [#2968](https://github.com/theholocron/holocron/issues/2968) [#2906](https://github.com/theholocron/holocron/issues/2906)

## [5.6.0](https://github.com/theholocron/holocron/compare/v5.5.1...v5.6.0) (2026-12-05)

### Features

* **templates:** ✨ ⚛️ conform react as templates/react ([#2943](https://github.com/theholocron/holocron/issues/2943)) ([f20d22b](https://github.com/theholocron/holocron/commit/f20d22b281521eeadbd1fe3306d56ea7fc77defb)), references [#2936](https://github.com/theholocron/holocron/issues/2936)
* **templates:** ✨ 🏗️ conform monorepo as templates/monorepo ([#2945](https://github.com/theholocron/holocron/issues/2945)) ([4607a4d](https://github.com/theholocron/holocron/commit/4607a4da0e22fff2e5bd33df332c849109aa78ff)), references [#2936](https://github.com/theholocron/holocron/issues/2936)
* **templates:** ✨ 🧩 conform the nextjs template as templates/nextjs ([#2944](https://github.com/theholocron/holocron/issues/2944)) ([98b1f33](https://github.com/theholocron/holocron/commit/98b1f33cee5696df0bac49dff08042a5a0206fe6)), references [#2936](https://github.com/theholocron/holocron/issues/2936)
* **templates:** conform base, cli, react, nextjs and monorepo templates ([#2940](https://github.com/theholocron/holocron/issues/2940)) ([5fbc4da](https://github.com/theholocron/holocron/commit/5fbc4da89a9d324195eff3ab511dbaa7ea4bfc3a)), references [#2936](https://github.com/theholocron/holocron/issues/2936)
* **templates:** conform base, cli, react, nextjs and monorepo templates ([#2942](https://github.com/theholocron/holocron/issues/2942)) ([85eee64](https://github.com/theholocron/holocron/commit/85eee6427d86ce5652885ccc5dab036c05a6a2b8)), references [#2936](https://github.com/theholocron/holocron/issues/2936)

### Bug Fixes

* **ci:** the templates release only dry-runs the sync unless publishing is switched on ([#2961](https://github.com/theholocron/holocron/issues/2961)) ([cc76081](https://github.com/theholocron/holocron/commit/cc76081d913514fb14fb023cd972d21240fa5b82)), closes [#2960](https://github.com/theholocron/holocron/issues/2960), references [#2960](https://github.com/theholocron/holocron/issues/2960) [#2941](https://github.com/theholocron/holocron/issues/2941)

### CI

* **templates:** 👷 ✨ the templates release runs sync templates and moves the major tag ([#2938](https://github.com/theholocron/holocron/issues/2938)) ([6771609](https://github.com/theholocron/holocron/commit/67716092bb6d8830d54b5ed13b12651d634bf654)), references [#2934](https://github.com/theholocron/holocron/issues/2934) [#2906](https://github.com/theholocron/holocron/issues/2906) [#1229](https://github.com/theholocron/holocron/issues/1229)

### Tests

* **templates:** prove sync templates and new repo against real repositories ([#2939](https://github.com/theholocron/holocron/issues/2939)) ([d87ee9a](https://github.com/theholocron/holocron/commit/d87ee9a8b336e5466569a370fac82e68cb7b325b)), references [#2935](https://github.com/theholocron/holocron/issues/2935) [#2906](https://github.com/theholocron/holocron/issues/2906) [#2941](https://github.com/theholocron/holocron/issues/2941)

## [5.5.1](https://github.com/theholocron/holocron/compare/v5.5.0...v5.5.1) (2026-12-05)

### Bug Fixes

* **cli:** new repo installs packages without repository tokens in the environment ([#2952](https://github.com/theholocron/holocron/issues/2952)) ([5aa1b2e](https://github.com/theholocron/holocron/commit/5aa1b2e0b600689c1a562fac85fd6a737b6acf9d)), closes [#2951](https://github.com/theholocron/holocron/issues/2951), references [#2951](https://github.com/theholocron/holocron/issues/2951)
* **cli:** new repo scaffolds the package-less base template ([#2954](https://github.com/theholocron/holocron/issues/2954)) ([c354e12](https://github.com/theholocron/holocron/commit/c354e12d186056c0970d7d43973098106b112686)), closes [#2953](https://github.com/theholocron/holocron/issues/2953), references [#2953](https://github.com/theholocron/holocron/issues/2953)

### Documentation

* **templates:** spec layered templates and the command that applies them ([#2947](https://github.com/theholocron/holocron/issues/2947)) ([d241ccf](https://github.com/theholocron/holocron/commit/d241ccf733fa1441cc29a19aa4170536d290909f)), references [#2946](https://github.com/theholocron/holocron/issues/2946) [#2906](https://github.com/theholocron/holocron/issues/2906)

## [5.5.0](https://github.com/theholocron/holocron/compare/v5.4.0...v5.5.0) (2026-12-04)

### Features

* **ci:** a templates release group and folder ([#2929](https://github.com/theholocron/holocron/issues/2929)) ([5b39db5](https://github.com/theholocron/holocron/commit/5b39db58ed93884c3c1915d26cca28c1f8197ec4)), references [#2925](https://github.com/theholocron/holocron/issues/2925)
* **cli:** ✨ new repo runs sync after it renames the template ([#2928](https://github.com/theholocron/holocron/issues/2928)) ([e9cb27d](https://github.com/theholocron/holocron/commit/e9cb27d22777c36140b805acb3064b3a101b6fd6)), references [#2924](https://github.com/theholocron/holocron/issues/2924)
* **cli:** sync templates publishes each template to its repo ([#2930](https://github.com/theholocron/holocron/issues/2930)) ([bb04675](https://github.com/theholocron/holocron/commit/bb04675840bda7b52f08dece83464ee9b4e60365)), references [#2926](https://github.com/theholocron/holocron/issues/2926)
* **templates:** ✨ 📦️ node-template as templates/node, source and config only ([#2931](https://github.com/theholocron/holocron/issues/2931)) ([9f1f209](https://github.com/theholocron/holocron/commit/9f1f209b7f055c2ad3c22eb029bf88de44e9cd92)), references [#2927](https://github.com/theholocron/holocron/issues/2927)

### Chores

* **templates:** repoint .github@main and github-private references ([#2920](https://github.com/theholocron/holocron/issues/2920)) ([4cd83db](https://github.com/theholocron/holocron/commit/4cd83db2fb0659c43a2ff7ef5d6d723dbb6e0082)), references [#1229](https://github.com/theholocron/holocron/issues/1229) [#2906](https://github.com/theholocron/holocron/issues/2906) [#1229](https://github.com/theholocron/holocron/issues/1229)

## [5.4.0](https://github.com/theholocron/holocron/compare/v5.3.0...v5.4.0) (2026-12-04)

### Features

* **cli:** 🩺 doctor --all runs the ci --remote rows; doctor ci --scan lists repos on old refs ([#2919](https://github.com/theholocron/holocron/issues/2919)) ([cba3bc7](https://github.com/theholocron/holocron/commit/cba3bc7b643e08d29800c7c0570c1bff762c0472)), closes [#2918](https://github.com/theholocron/holocron/issues/2918), references [#2918](https://github.com/theholocron/holocron/issues/2918) [#1564](https://github.com/theholocron/holocron/issues/1564)

## [5.3.0](https://github.com/theholocron/holocron/compare/v5.2.1...v5.3.0) (2026-12-04)

### Features

* **cli:** 🩺 doctor ci --remote checks the hosted reusables resolve ([#2916](https://github.com/theholocron/holocron/issues/2916)) ([03495bd](https://github.com/theholocron/holocron/commit/03495bd79a3302a04b7afbd3b4599f319eea1c93)), references [#1564](https://github.com/theholocron/holocron/issues/1564)

## [5.2.1](https://github.com/theholocron/holocron/compare/v5.2.0...v5.2.1) (2026-12-04)

### Bug Fixes

* **cli:** 🐛 make probe ci refs fail while a workflow still calls the frozen copies ([#2917](https://github.com/theholocron/holocron/issues/2917)) ([a1e8aa1](https://github.com/theholocron/holocron/commit/a1e8aa12a64154aa01d7a8166beced8fff1e5936)), closes [#2915](https://github.com/theholocron/holocron/issues/2915), references [#2906](https://github.com/theholocron/holocron/issues/2906)

## [5.2.0](https://github.com/theholocron/holocron/compare/v5.1.5...v5.2.0) (2026-12-04)

### Features

* **notifications:** ✨ generate platform.notifications.yml for every repo ([#2912](https://github.com/theholocron/holocron/issues/2912)) ([ac07bc2](https://github.com/theholocron/holocron/commit/ac07bc2f01eb977d5c717a61a6870ee723225a6d)), closes [#1579](https://github.com/theholocron/holocron/issues/1579), references [#1579](https://github.com/theholocron/holocron/issues/1579)

### Bug Fixes

* **cli:** 🐛 clone without git hooks in probe ci refs so removing the clone cannot fail ([#2914](https://github.com/theholocron/holocron/issues/2914)) ([75be612](https://github.com/theholocron/holocron/commit/75be61297ea25cae3d7d1086529b66d125505dd0)), closes [#2913](https://github.com/theholocron/holocron/issues/2913), references [#2906](https://github.com/theholocron/holocron/issues/2906)

## [5.1.5](https://github.com/theholocron/holocron/compare/v5.1.4...v5.1.5) (2026-12-04)

### Bug Fixes

* **cli:** 🐛 start work bases the branch on the repo's real default branch ([#2908](https://github.com/theholocron/holocron/issues/2908)) ([6266e7f](https://github.com/theholocron/holocron/commit/6266e7ff25b234c6f6e0059886f4d3ec9c0290aa)), closes [#2907](https://github.com/theholocron/holocron/issues/2907), references [#2907](https://github.com/theholocron/holocron/issues/2907)
* **monitoring:** 🐛 replace the corrupt status page logo with the real JPEG ([#2910](https://github.com/theholocron/holocron/issues/2910)) ([c8f5155](https://github.com/theholocron/holocron/commit/c8f51551766589f9776968ed49b7f87a55e9e987)), references [#2355](https://github.com/theholocron/holocron/issues/2355)

## [5.1.4](https://github.com/theholocron/holocron/compare/v5.1.3...v5.1.4) (2026-12-04)

### Bug Fixes

* **ci:** 🐛 👷 call holocron's own hosted actions by their ci-v1 reference ([#2905](https://github.com/theholocron/holocron/issues/2905)) ([9969f1a](https://github.com/theholocron/holocron/commit/9969f1a219c11ee647e9c2ae7392d3fb3ba50814)), references [#2904](https://github.com/theholocron/holocron/issues/2904)

### Refactoring

* **ci:** 🧭 spell the ci-v1 reference in the templates and drop rehome ([#2909](https://github.com/theholocron/holocron/issues/2909)) ([b4b1552](https://github.com/theholocron/holocron/commit/b4b1552e83daaf4e25e437c07a19d311e75083a9)), references [#2904](https://github.com/theholocron/holocron/issues/2904)

## [5.1.3](https://github.com/theholocron/holocron/compare/v5.1.2...v5.1.3) (2026-12-04)

### Bug Fixes

* **ci:** 🐛 👷 call every hosted action by its ci-v1 reference ([#2903](https://github.com/theholocron/holocron/issues/2903)) ([08e975e](https://github.com/theholocron/holocron/commit/08e975e2802e84a612bb0639d2a0d80d6f7f9cb1)), closes [#2901](https://github.com/theholocron/holocron/issues/2901), references [#1478](https://github.com/theholocron/holocron/issues/1478)

### Chores

* **ci:** 🔧 👷 drop the old Sentinel App secret names from the reusables ([#2091](https://github.com/theholocron/holocron/issues/2091)) ([daf5ed8](https://github.com/theholocron/holocron/commit/daf5ed8902cdfafb7a4e8f5cebdd8207652e1382)), references [#2058](https://github.com/theholocron/holocron/issues/2058)

## [5.1.2](https://github.com/theholocron/holocron/compare/v5.1.1...v5.1.2) (2026-12-03)

### Refactoring

* **ci:** 🧭 flip CI_HOME to ci-v1 and drop the legacy-name gate ([#1693](https://github.com/theholocron/holocron/issues/1693)) ([c7959b0](https://github.com/theholocron/holocron/commit/c7959b0c83655d24220b526b7cd136998897de37)), references [#1623](https://github.com/theholocron/holocron/issues/1623)

## [5.1.1](https://github.com/theholocron/holocron/compare/v5.1.0...v5.1.1) (2026-12-03)

### Bug Fixes

* **ci:** 🐛 send the release token with the push that moves the major tag ([#2898](https://github.com/theholocron/holocron/issues/2898)) ([6f30600](https://github.com/theholocron/holocron/commit/6f30600772db51261938dd6758f8a45dad871ba6)), closes [#2897](https://github.com/theholocron/holocron/issues/2897), references [#2897](https://github.com/theholocron/holocron/issues/2897) [#1478](https://github.com/theholocron/holocron/issues/1478)

## [5.1.0](https://github.com/theholocron/holocron/compare/v5.0.0...v5.1.0) (2026-12-03)

### Features

* **cli:** ✨ protect more than the default branch ([#2896](https://github.com/theholocron/holocron/issues/2896)) ([4fdd312](https://github.com/theholocron/holocron/commit/4fdd31209a04b4251cafb78c6bf60cd4ecf9707e)), closes [#2894](https://github.com/theholocron/holocron/issues/2894), references [#2894](https://github.com/theholocron/holocron/issues/2894)

### Chores

* 🔧 sync from holocron.config ([#2900](https://github.com/theholocron/holocron/issues/2900)) ([b0ef046](https://github.com/theholocron/holocron/commit/b0ef046317d7eb61b6e086d41ec48e714ce587c1))

## [5.0.0](https://github.com/theholocron/holocron/compare/v4.19.3...v5.0.0) (2026-12-03)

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

## [5.0.0-alpha.602](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.601...v5.0.0-alpha.602) (2026-12-03)

### Bug Fixes

* **notifications:** 🐛 delete a webhook whose secret could not be stored ([#2890](https://github.com/theholocron/holocron/issues/2890)) ([1a20d83](https://github.com/theholocron/holocron/commit/1a20d83b47cc571185614dfc4f15257ed89d6ece)), closes [#2888](https://github.com/theholocron/holocron/issues/2888), references [#1102](https://github.com/theholocron/holocron/issues/1102)

## [5.0.0-alpha.601](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.600...v5.0.0-alpha.601) (2026-12-03)

### Features

* **cli:** ✨ setup notifications hands a channel's webhook to the private credentials file ([#2889](https://github.com/theholocron/holocron/issues/2889)) ([9a7037b](https://github.com/theholocron/holocron/commit/9a7037bae9d6b85d1cf7a5c7bd2d60acf5f810e5)), closes [#2887](https://github.com/theholocron/holocron/issues/2887), references [#2887](https://github.com/theholocron/holocron/issues/2887)

## [5.0.0-alpha.600](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.599...v5.0.0-alpha.600) (2026-12-03)

### Bug Fixes

* **cli:** 🐛 the release announcement hides its link cards with <...>, not the embed flag ([#2886](https://github.com/theholocron/holocron/issues/2886)) ([cb6ede2](https://github.com/theholocron/holocron/commit/cb6ede269d55cf790c743b02b99c4a727b8bc2b7)), references [#2847](https://github.com/theholocron/holocron/issues/2847)
* **deps:** 🐛 require storybook 10 in vitest-config and drop storybook 9 ([#2885](https://github.com/theholocron/holocron/issues/2885)) ([b51aa01](https://github.com/theholocron/holocron/commit/b51aa01054637cddc0cb471461e81806297def2b)), references [#2873](https://github.com/theholocron/holocron/issues/2873)

## [5.0.0-alpha.599](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.598...v5.0.0-alpha.599) (2026-12-03)

### Bug Fixes

* **cli:** 🐛 post a command record through the channel's own webhook ([#2884](https://github.com/theholocron/holocron/issues/2884)) ([a888470](https://github.com/theholocron/holocron/commit/a888470c5ef35419ea6235a68aceeae57876673b)), references [#2856](https://github.com/theholocron/holocron/issues/2856)

### Documentation

* **specs:** 📚️ 📝 record that an archived post leaves the forum's default view ([#2883](https://github.com/theholocron/holocron/issues/2883)) ([3483cd2](https://github.com/theholocron/holocron/commit/3483cd2b35ec8299a716c43bdc4ebf1a54b3eba0)), references [#2847](https://github.com/theholocron/holocron/issues/2847)

### CI

* **notifications:** 👷 drop the old release line, the release job announces it ([#2882](https://github.com/theholocron/holocron/issues/2882)) ([c2869eb](https://github.com/theholocron/holocron/commit/c2869eb1b436081ff04ac7a87ca7cf46c58c3f51)), references [#releases](https://github.com/theholocron/holocron/issues/releases) [#2847](https://github.com/theholocron/holocron/issues/2847)

## [5.0.0-alpha.598](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.597...v5.0.0-alpha.598) (2026-12-03)

### Features

* **cli:** ✨ sync prs keeps the posts of every repository in step ([#2880](https://github.com/theholocron/holocron/issues/2880)) ([6002531](https://github.com/theholocron/holocron/commit/60025313c057be5fe13da2c40f345650ba22e619))

### Bug Fixes

* **cli:** 🐛 an agent's command record loads only the plugins it posts with, and starts early ([#2881](https://github.com/theholocron/holocron/issues/2881)) ([b04c251](https://github.com/theholocron/holocron/commit/b04c25182e8dee0ce14d8a4acb79d4258eb32bae)), references [#2856](https://github.com/theholocron/holocron/issues/2856)

## [5.0.0-alpha.597](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.596...v5.0.0-alpha.597) (2026-12-03)

### Bug Fixes

* **sentinel:** 🐛 the CI logs link needs no dataset setting ([#2877](https://github.com/theholocron/holocron/issues/2877)) ([81b9521](https://github.com/theholocron/holocron/commit/81b95219bbe222f296867e20550ab7271f1c66df)), references [#2847](https://github.com/theholocron/holocron/issues/2847)

## [5.0.0-alpha.596](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.595...v5.0.0-alpha.596) (2026-12-02)

### Bug Fixes

* **deps:** 🐛 refresh the lockfile and pin the patched ws, terser, glob and cross-spawn ([#2874](https://github.com/theholocron/holocron/issues/2874)) ([439c381](https://github.com/theholocron/holocron/commit/439c381a05ae7a379dbb5600670dc765dda0bd9a)), references [#2873](https://github.com/theholocron/holocron/issues/2873)

## [5.0.0-alpha.595](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.594...v5.0.0-alpha.595) (2026-12-02)

### Bug Fixes

* **sentinel:** 🐛 find a pull request's post without paging the whole archive ([#2872](https://github.com/theholocron/holocron/issues/2872)) ([b8b76a4](https://github.com/theholocron/holocron/commit/b8b76a4c58633b064adc7a861ad567690612774b)), closes [#2870](https://github.com/theholocron/holocron/issues/2870), references [#2870](https://github.com/theholocron/holocron/issues/2870)

### Performance

* **cli:** ⚡ read the credentials providers lazily, so a probe that needs no token reads no secrets ([#2876](https://github.com/theholocron/holocron/issues/2876)) ([afff2bf](https://github.com/theholocron/holocron/commit/afff2bf27575dd93a258675c07d87b4865471732)), references [#2864](https://github.com/theholocron/holocron/issues/2864)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2875](https://github.com/theholocron/holocron/issues/2875)) ([73ce8b2](https://github.com/theholocron/holocron/commit/73ce8b2e3e411d31df8da4ebe71edb89f3c3dbf9))

## [5.0.0-alpha.594](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.593...v5.0.0-alpha.594) (2026-12-02)

### Features

* **ci:** 🚀 the deploy post links the preview or the domain ([#2863](https://github.com/theholocron/holocron/issues/2863)) ([06ea26a](https://github.com/theholocron/holocron/commit/06ea26af192b2e974d411882806c01e17866805b)), references [#2855](https://github.com/theholocron/holocron/issues/2855)
* **cli:** ✨ stream a command's output to a Discord thread ([#2869](https://github.com/theholocron/holocron/issues/2869)) ([6ca3034](https://github.com/theholocron/holocron/commit/6ca303426789176c8c79f8b4d37d8b008cc1797f)), closes [#521](https://github.com/theholocron/holocron/issues/521), references [#agent-log](https://github.com/theholocron/holocron/issues/agent-log)
* **cli:** 📰 the release announcement says what shipped, with ticket links ([#2860](https://github.com/theholocron/holocron/issues/2860)) ([d29f76e](https://github.com/theholocron/holocron/commit/d29f76e489547dd88b37fc8fe673221ae1af5e93)), closes [#2854](https://github.com/theholocron/holocron/issues/2854), references [#2854](https://github.com/theholocron/holocron/issues/2854)
* **cli:** 🔄 holocron sync prs keeps every pull request's post in step ([#2865](https://github.com/theholocron/holocron/issues/2865)) ([604a36a](https://github.com/theholocron/holocron/commit/604a36aa8ad233cd53b2eb9f155c36dd02308a0a)), closes [#2853](https://github.com/theholocron/holocron/issues/2853), references [#2853](https://github.com/theholocron/holocron/issues/2853)
* **cli:** 🛰️ record each holocron command run, tagged by who ran it ([#2866](https://github.com/theholocron/holocron/issues/2866)) ([8024f01](https://github.com/theholocron/holocron/commit/8024f01cd731024adb0e4e8a7beb469f0c474671)), closes [#2856](https://github.com/theholocron/holocron/issues/2856), references [#2856](https://github.com/theholocron/holocron/issues/2856)
* **notifications:** 🏷️ the waiting tag becomes in review, and idle posts leave the list ([#2861](https://github.com/theholocron/holocron/issues/2861)) ([230e5f5](https://github.com/theholocron/holocron/commit/230e5f540c357c16b8f0844fe944d8ff031b527c)), closes [#2852](https://github.com/theholocron/holocron/issues/2852), references [#2852](https://github.com/theholocron/holocron/issues/2852)
* **sentinel:** 🔎 the CI message links the failed job and the logs ([#2862](https://github.com/theholocron/holocron/issues/2862)) ([b956fc6](https://github.com/theholocron/holocron/commit/b956fc6b115d611802891572ae9363bf884fee75)), closes [#2851](https://github.com/theholocron/holocron/issues/2851), references [#2851](https://github.com/theholocron/holocron/issues/2851) [#2851](https://github.com/theholocron/holocron/issues/2851)

### Documentation

* **specs:** 📝 spec Discord notifications v2 ([#2857](https://github.com/theholocron/holocron/issues/2857)) ([ef24aae](https://github.com/theholocron/holocron/commit/ef24aae7b7a485ed454a36b05771361522bf23a3)), references [#2847](https://github.com/theholocron/holocron/issues/2847) [#2847](https://github.com/theholocron/holocron/issues/2847) [#521](https://github.com/theholocron/holocron/issues/521) [#2856](https://github.com/theholocron/holocron/issues/2856)

### CI

* **sentinel:** 👷 Sentinel starts sync-prs every 15 minutes ([#2871](https://github.com/theholocron/holocron/issues/2871)) ([bbe7537](https://github.com/theholocron/holocron/commit/bbe7537a947573b47558bee220430e5e924df8bd)), closes [#2868](https://github.com/theholocron/holocron/issues/2868), references [#2868](https://github.com/theholocron/holocron/issues/2868)

## [5.0.0-alpha.593](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.592...v5.0.0-alpha.593) (2026-12-02)

### Features

* **cli:** 🔧 cleanup embeds takes its channels as a repeatable --channel option ([#2859](https://github.com/theholocron/holocron/issues/2859)) ([a2f06a8](https://github.com/theholocron/holocron/commit/a2f06a80e4c236235cc9676a8ec189950c97ecfd)), references [#2850](https://github.com/theholocron/holocron/issues/2850)
* **config:** ✨ declare the No PR, No Assignee, No Type and No Label issue views ([#2858](https://github.com/theholocron/holocron/issues/2858)) ([f375b03](https://github.com/theholocron/holocron/commit/f375b0377b28dc4f9ee33eef39c2bac4478c9600)), references [#2733](https://github.com/theholocron/holocron/issues/2733)

## [5.0.0-alpha.592](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.591...v5.0.0-alpha.592) (2026-12-02)

### Bug Fixes

* **council:** 🐛 run holocron sync ideas, not holocron ideas sync ([#2844](https://github.com/theholocron/holocron/issues/2844)) ([8d88931](https://github.com/theholocron/holocron/commit/8d889315c9acf4c1654cf6adce05a75107ccc9bb)), closes [#2843](https://github.com/theholocron/holocron/issues/2843), references [#2843](https://github.com/theholocron/holocron/issues/2843)

## [5.0.0-alpha.591](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.590...v5.0.0-alpha.591) (2026-12-02)

### Bug Fixes

* **cli:** 🐛 edit webhook messages through their own webhook in cleanup embeds ([#2842](https://github.com/theholocron/holocron/issues/2842)) ([99492d1](https://github.com/theholocron/holocron/commit/99492d12eb4deaf9fbc5583dd73eb54eb6186781)), closes [#2841](https://github.com/theholocron/holocron/issues/2841)
* **deps:** 🐛 make the 1.58.0 client peer floors satisfiable by the alphas ([#2840](https://github.com/theholocron/holocron/issues/2840)) ([56bfc78](https://github.com/theholocron/holocron/commit/56bfc78aa4b0d7b4ad63994ef270c9ef3ec766fd)), closes [#2839](https://github.com/theholocron/holocron/issues/2839), references [#2839](https://github.com/theholocron/holocron/issues/2839)

## [5.0.0-alpha.590](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.589...v5.0.0-alpha.590) (2026-12-02)

### Features

* **cli:** ✨ cleanup embeds hides the link previews under existing Discord messages ([#2824](https://github.com/theholocron/holocron/issues/2824)) ([40cb10f](https://github.com/theholocron/holocron/commit/40cb10f92d4aa1878b533d5b66fafd3af3b3b54b)), closes [#2823](https://github.com/theholocron/holocron/issues/2823), references [#2823](https://github.com/theholocron/holocron/issues/2823)
* **cli:** doctor tokens fails a token held in a layer it is not declared for ([#2830](https://github.com/theholocron/holocron/issues/2830)) ([aac6020](https://github.com/theholocron/holocron/commit/aac6020148ad2346307cb75350fe8a066954ab51)), closes [#2825](https://github.com/theholocron/holocron/issues/2825)
* **cli:** link each package in a release thread to npm, as a list ([#2837](https://github.com/theholocron/holocron/issues/2837)) ([3aaf0a9](https://github.com/theholocron/holocron/commit/3aaf0a9b52b2587a864183a17a9e611e5c813143)), closes [#2836](https://github.com/theholocron/holocron/issues/2836)
* **notifications:** ✨ declare the Discord Message Content intent in the layout ([#2832](https://github.com/theholocron/holocron/issues/2832)) ([5ba9e2c](https://github.com/theholocron/holocron/commit/5ba9e2c4768246a4d626e3773711f53680db0026)), references [#2828](https://github.com/theholocron/holocron/issues/2828)

### Bug Fixes

* **discord:** post as the bot when sync releases finds no webhook for the channel ([#2829](https://github.com/theholocron/holocron/issues/2829)) ([bcbf18f](https://github.com/theholocron/holocron/commit/bcbf18f88c85f448c29d875dfc04ab7b6f06301a)), closes [#2827](https://github.com/theholocron/holocron/issues/2827)

### Chores

* **deps:** bump @sentry/node from 10.75.2 to 11.20.0 ([#2833](https://github.com/theholocron/holocron/issues/2833)) ([7c795e2](https://github.com/theholocron/holocron/commit/7c795e2d509c836c00e3f551aea41a281c820fa7))
* **deps:** bump posthog-node from 5.52.5 to 6.2.0 ([#2834](https://github.com/theholocron/holocron/issues/2834)) ([efb5c3b](https://github.com/theholocron/holocron/commit/efb5c3bddaa4642646b0ef0af5e9d527c7517ca5))
* **deps:** bump the all-actions group across 3 directories with 4 updates ([#2838](https://github.com/theholocron/holocron/issues/2838)) ([bcb4063](https://github.com/theholocron/holocron/commit/bcb40633ec589d69bb35337368fab887beb8dad0))
* **deps:** bump the all-dependencies group with 20 updates ([#2831](https://github.com/theholocron/holocron/issues/2831)) ([b976391](https://github.com/theholocron/holocron/commit/b976391637739eec3f9c44e1e9dc5418eecfcba2))
* **specs:** 🔧 🔄 sync spec discussions ([#2826](https://github.com/theholocron/holocron/issues/2826)) ([c534100](https://github.com/theholocron/holocron/commit/c534100222d088445a264eb47ee5ce8a9c928377))

## [5.0.0-alpha.589](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.588...v5.0.0-alpha.589) (2026-12-02)

### Features

* **npm:** ✨ add the registry capability, an npm client and plugin with a token probe ([#2821](https://github.com/theholocron/holocron/issues/2821)) ([54f57ec](https://github.com/theholocron/holocron/commit/54f57ecaa942d29df36c65e3ca0c7d940e4b5a8d)), closes [#2817](https://github.com/theholocron/holocron/issues/2817), references [#2817](https://github.com/theholocron/holocron/issues/2817)

## [5.0.0-alpha.588](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.587...v5.0.0-alpha.588) (2026-12-01)

### Bug Fixes

* **discord:** 🐛 require a discord-client that has the thread methods ([#2819](https://github.com/theholocron/holocron/issues/2819)) ([5578581](https://github.com/theholocron/holocron/commit/55785810d7fec45b3e474b4bf150dbab7c3e5e66)), closes [#2818](https://github.com/theholocron/holocron/issues/2818), references [#2818](https://github.com/theholocron/holocron/issues/2818)

## [5.0.0-alpha.587](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.586...v5.0.0-alpha.587) (2026-12-01)

### Bug Fixes

* **github:** 🐛 doctor tokens warns before a GitHub token expires; ADR-0032 ([#2815](https://github.com/theholocron/holocron/issues/2815)) ([c0e533d](https://github.com/theholocron/holocron/commit/c0e533d89c1f6fd650d10f67dd01f4ca2834e3cc)), closes [#2814](https://github.com/theholocron/holocron/issues/2814), references [#2814](https://github.com/theholocron/holocron/issues/2814)
* **notifications:** 🐛 🔇 no GitHub preview cards under channel posts ([#2820](https://github.com/theholocron/holocron/issues/2820)) ([b03408f](https://github.com/theholocron/holocron/commit/b03408fa569c80d7ef62532014115678ba378203)), closes [#2816](https://github.com/theholocron/holocron/issues/2816)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2822](https://github.com/theholocron/holocron/issues/2822)) ([aca0653](https://github.com/theholocron/holocron/commit/aca0653f0d52162f0be5a937d6e7ad79366967a6))

## [5.0.0-alpha.586](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.585...v5.0.0-alpha.586) (2026-12-01)

### Features

* **cli:** doctor agent warns when the Service Account token file is old ([#2813](https://github.com/theholocron/holocron/issues/2813)) ([cd0da67](https://github.com/theholocron/holocron/commit/cd0da67996ff44f3f41477806ab82687dddc6f93)), closes [#2808](https://github.com/theholocron/holocron/issues/2808), references [#2808](https://github.com/theholocron/holocron/issues/2808)

## [5.0.0-alpha.585](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.584...v5.0.0-alpha.585) (2026-12-01)

### Features

* **github:** a narrower token for the pull request methods, so an agent can open pull requests ([#2810](https://github.com/theholocron/holocron/issues/2810)) ([df744a1](https://github.com/theholocron/holocron/commit/df744a1a0b618ceb66dde57904b3c83385e7b576)), closes [#2807](https://github.com/theholocron/holocron/issues/2807), references [#2807](https://github.com/theholocron/holocron/issues/2807)

### Chores

* **ci:** 🧹 drop the Preview fallback from the preview cleanup ([#2812](https://github.com/theholocron/holocron/issues/2812)) ([b40b5a7](https://github.com/theholocron/holocron/commit/b40b5a7630f21c49ad8780933e9e70fce1ea882f)), closes [#2804](https://github.com/theholocron/holocron/issues/2804) [#2809](https://github.com/theholocron/holocron/issues/2809)

## [5.0.0-alpha.584](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.583...v5.0.0-alpha.584) (2026-12-01)

### Features

* **cli:** approve pending npm stages with publish approve ([#2806](https://github.com/theholocron/holocron/issues/2806)) ([01dde92](https://github.com/theholocron/holocron/commit/01dde927a41756c4d6709d6af6b67f55e18cbab7)), closes [#2803](https://github.com/theholocron/holocron/issues/2803)

### Bug Fixes

* **discord:** ignore thread bits on the bot overwrite when reading a channel access ([#2805](https://github.com/theholocron/holocron/issues/2805)) ([8b57ba4](https://github.com/theholocron/holocron/commit/8b57ba4b8d42b3071a8ee2f8f10c2433094e1995)), references [#2802](https://github.com/theholocron/holocron/issues/2802)

### Documentation

* **specs:** 📚️ 📝 the checks-without-aggregate spec is built and accepted ([#2801](https://github.com/theholocron/holocron/issues/2801)) ([22fe168](https://github.com/theholocron/holocron/commit/22fe168fcd99c8bafa11eb9ac5fc5b9d0adf8e58)), closes [#2748](https://github.com/theholocron/holocron/issues/2748)

## [5.0.0-alpha.583](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.582...v5.0.0-alpha.583) (2026-12-01)

### Features

* **cli:** ✨ announce a release in releases with sync releases ([#2790](https://github.com/theholocron/holocron/issues/2790)) ([1ea7fc5](https://github.com/theholocron/holocron/commit/1ea7fc553d93b22db9e89357ba6237abba903be1)), references [#2777](https://github.com/theholocron/holocron/issues/2777)
* **cli:** ✨ stage new packages with an npm stage-only token on publish --initial ([#2788](https://github.com/theholocron/holocron/issues/2788)) ([b79e768](https://github.com/theholocron/holocron/commit/b79e768a0fb965db1087e638ec7f71fb5babc03d)), references [#2777](https://github.com/theholocron/holocron/issues/2777)
* **discord:** ✨ post a release message, thread on it and read it back ([#2789](https://github.com/theholocron/holocron/issues/2789)) ([5d7132b](https://github.com/theholocron/holocron/commit/5d7132b44d8e1be03e63968c9e5f024827a6346a)), references [#2777](https://github.com/theholocron/holocron/issues/2777)

### Performance

* **github-client:** ⚡ cache installation access tokens ([#2795](https://github.com/theholocron/holocron/issues/2795)) ([de2d6ba](https://github.com/theholocron/holocron/commit/de2d6bafe069eb7c08c605e7621b9697652cb6ac)), closes [#2794](https://github.com/theholocron/holocron/issues/2794), references [#2794](https://github.com/theholocron/holocron/issues/2794)

### Documentation

* **specs:** 📝 spec the stage-only npm token and release announcements ([#2787](https://github.com/theholocron/holocron/issues/2787)) ([d0940d5](https://github.com/theholocron/holocron/commit/d0940d5e559a676809680f24d4fe7a874a107274)), references [#2777](https://github.com/theholocron/holocron/issues/2777)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2800](https://github.com/theholocron/holocron/issues/2800)) ([a88e9a5](https://github.com/theholocron/holocron/commit/a88e9a5299e2211386e218f974daedff6245e354))

## [5.0.0-alpha.582](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.581...v5.0.0-alpha.582) (2026-12-01)

### Features

* **cli:** ✨ doctor repo and doctor dns list what exists but nothing declares ([#2799](https://github.com/theholocron/holocron/issues/2799)) ([00a05e6](https://github.com/theholocron/holocron/commit/00a05e6841bc1c07e817f148b13194aac7cfc56b)), closes [#2798](https://github.com/theholocron/holocron/issues/2798)

### Bug Fixes

* **github-client:** 🐛 read every page of listSecrets and the other single-page lists ([#2797](https://github.com/theholocron/holocron/issues/2797)) ([e14f1cb](https://github.com/theholocron/holocron/commit/e14f1cb917f209629e322cafe6537b57fc2a3393)), closes [#2796](https://github.com/theholocron/holocron/issues/2796)

## [5.0.0-alpha.581](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.580...v5.0.0-alpha.581) (2026-12-01)

### Features

* **cli:** 🔍 doctor environments lists Environments nothing declares ([#2786](https://github.com/theholocron/holocron/issues/2786)) ([6087dd2](https://github.com/theholocron/holocron/commit/6087dd296b7b38f5a870435bb0d317378ca46ad3)), closes [#2785](https://github.com/theholocron/holocron/issues/2785), references [#2785](https://github.com/theholocron/holocron/issues/2785)

## [5.0.0-alpha.580](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.579...v5.0.0-alpha.580) (2026-12-01)

### Bug Fixes

* **sentinel:** 🐛 one required-checks verdict per commit per burst ([#2793](https://github.com/theholocron/holocron/issues/2793)) ([502bb78](https://github.com/theholocron/holocron/commit/502bb78b7393762dba5bb4d26b9cada70f61215f)), closes [#2792](https://github.com/theholocron/holocron/issues/2792), references [#2792](https://github.com/theholocron/holocron/issues/2792)

## [5.0.0-alpha.579](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.578...v5.0.0-alpha.579) (2026-12-01)

### Features

* **cli:** ✨ doctor secrets prints a table that fits ([#2784](https://github.com/theholocron/holocron/issues/2784)) ([98c53f4](https://github.com/theholocron/holocron/commit/98c53f45eacfa603084bd9be910abc6d4e24b72c)), closes [#2782](https://github.com/theholocron/holocron/issues/2782), references [#2745](https://github.com/theholocron/holocron/issues/2745)
* **cli:** file ideas with a conventional title and an Obsidian footer ([#2779](https://github.com/theholocron/holocron/issues/2779)) ([507242a](https://github.com/theholocron/holocron/commit/507242a52bc5eb331dbd0bd55e995cf4ef44f4d8)), closes [#2774](https://github.com/theholocron/holocron/issues/2774), references [#2774](https://github.com/theholocron/holocron/issues/2774) [#2774](https://github.com/theholocron/holocron/issues/2774)

### Bug Fixes

* **cli:** 🐛 doctor secrets counts the names a workspace deploy list feeds ([#2783](https://github.com/theholocron/holocron/issues/2783)) ([5dba632](https://github.com/theholocron/holocron/commit/5dba632823d781a089f710de7524573d7df592ef)), closes [#2781](https://github.com/theholocron/holocron/issues/2781), references [#2745](https://github.com/theholocron/holocron/issues/2745)

## [5.0.0-alpha.578](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.577...v5.0.0-alpha.578) (2026-12-01)

### Features

* **astromech:** ✨ the required-checks verdict names the checks not yet posted ([#2773](https://github.com/theholocron/holocron/issues/2773)) ([227df51](https://github.com/theholocron/holocron/commit/227df51fd6d26b41cf3ded6bb6fe5ea6b3796106)), closes [#2761](https://github.com/theholocron/holocron/issues/2761), references [#2748](https://github.com/theholocron/holocron/issues/2748)
* **cli:** ✨ install the Council plugin with setup council ([#2780](https://github.com/theholocron/holocron/issues/2780)) ([33c951f](https://github.com/theholocron/holocron/commit/33c951f558220f9780586e31b938d8d2684134fc)), closes [#2775](https://github.com/theholocron/holocron/issues/2775)
* **sentinel:** the board and the feed read the required checks with no aggregate ([#2768](https://github.com/theholocron/holocron/issues/2768)) ([936af95](https://github.com/theholocron/holocron/commit/936af95af6b2f21e13f9764ef2635793606cc3a7)), closes [#2757](https://github.com/theholocron/holocron/issues/2757), references [#prs](https://github.com/theholocron/holocron/issues/prs) [#2748](https://github.com/theholocron/holocron/issues/2748) [#2757](https://github.com/theholocron/holocron/issues/2757) [#prs](https://github.com/theholocron/holocron/issues/prs) [#2757](https://github.com/theholocron/holocron/issues/2757)

### Documentation

* **agents:** 📚️ 📝 move the long Architecture entries out of AGENTS.md ([#2772](https://github.com/theholocron/holocron/issues/2772)) ([a06874e](https://github.com/theholocron/holocron/commit/a06874e82275511097fc2a52b9cbde580de51df1)), closes [#2771](https://github.com/theholocron/holocron/issues/2771)

### Chores

* **sentinel:** 🔧 stop the shadow aggregate for repos without one ([#2776](https://github.com/theholocron/holocron/issues/2776)) ([50d83ad](https://github.com/theholocron/holocron/commit/50d83adf186f075a57d2c78af920d9e3d0fb0d61)), closes [#2758](https://github.com/theholocron/holocron/issues/2758) [#2748](https://github.com/theholocron/holocron/issues/2748)

## [5.0.0-alpha.577](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.576...v5.0.0-alpha.577) (2026-12-01)

### Features

* **cli:** ✨ show a spinner on every command that takes a moment ([#2769](https://github.com/theholocron/holocron/issues/2769)) ([12c2ba7](https://github.com/theholocron/holocron/commit/12c2ba7f9e40495896137ddcb749e04a89d9ae85)), references [#2763](https://github.com/theholocron/holocron/issues/2763)

### Documentation

* **decisions:** 📝 record twelve architectural decisions as ADR-0020 to ADR-0031 ([#2767](https://github.com/theholocron/holocron/issues/2767)) ([40ffc93](https://github.com/theholocron/holocron/commit/40ffc9392f9dc5661c6408aa3c817e0f38cafad0)), closes [#2766](https://github.com/theholocron/holocron/issues/2766)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2770](https://github.com/theholocron/holocron/issues/2770)) ([5618ef3](https://github.com/theholocron/holocron/commit/5618ef3f59b9a45b89d05a4ecac6485db2b16b67))

## [5.0.0-alpha.576](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.575...v5.0.0-alpha.576) (2026-12-01)

### Features

* **cli:** ✨ close work reads the required checks when there is no aggregate ([#2760](https://github.com/theholocron/holocron/issues/2760)) ([0af212a](https://github.com/theholocron/holocron/commit/0af212a980c57f93eedf1d6e0755de4b3e7f1a70)), closes [#2755](https://github.com/theholocron/holocron/issues/2755), references [#2748](https://github.com/theholocron/holocron/issues/2748)
* **cli:** ✨ offer the real run right after a person's own --dry-run ([#2765](https://github.com/theholocron/holocron/issues/2765)) ([25c2e84](https://github.com/theholocron/holocron/commit/25c2e848ec12d6896de335ec2fd1104f77abfb94)), closes [#2762](https://github.com/theholocron/holocron/issues/2762)
* **cli:** the board reads the required checks when there is no aggregate ([#2764](https://github.com/theholocron/holocron/issues/2764)) ([57f1f36](https://github.com/theholocron/holocron/commit/57f1f36b14caef63e9f7878cb30d2aed77298138)), closes [#2755](https://github.com/theholocron/holocron/issues/2755) [#2756](https://github.com/theholocron/holocron/issues/2756), references [#2748](https://github.com/theholocron/holocron/issues/2748)

## [5.0.0-alpha.575](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.574...v5.0.0-alpha.575) (2026-12-01)

### Features

* **astromech:** ✨ a verdict for a commit's required checks ([#2759](https://github.com/theholocron/holocron/issues/2759)) ([95df5b5](https://github.com/theholocron/holocron/commit/95df5b5eb859a7bf3c6afb0a6556dea14feb8bbd)), closes [#2754](https://github.com/theholocron/holocron/issues/2754), references [#2748](https://github.com/theholocron/holocron/issues/2748)

### Chores

* **config:** 🔧 ⚙️ 🎨 set icon and colour on the issue views ([#2753](https://github.com/theholocron/holocron/issues/2753)) ([df3be92](https://github.com/theholocron/holocron/commit/df3be92c52546809a8f7db0f2e6bee3694555df9)), references [#2733](https://github.com/theholocron/holocron/issues/2733)

## [5.0.0-alpha.574](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.573...v5.0.0-alpha.574) (2026-12-01)

### Features

* **config:** ✨ ⚙️ declare the No Project and No Milestone issue views ([#2751](https://github.com/theholocron/holocron/issues/2751)) ([0a86034](https://github.com/theholocron/holocron/commit/0a860346cc375fb28517ec272b19c7d1b5218d25)), references [#2733](https://github.com/theholocron/holocron/issues/2733)

### Bug Fixes

* **cli:** 🐛 doctor repo ends a view row with its link and lists the settings ([#2750](https://github.com/theholocron/holocron/issues/2750)) ([ed5ff73](https://github.com/theholocron/holocron/commit/ed5ff738d3f274a53f4531d185550483334fa4d1)), references [#2733](https://github.com/theholocron/holocron/issues/2733)

### Documentation

* **specs:** spec for reading green checks without an aggregate ([#2749](https://github.com/theholocron/holocron/issues/2749)) ([560fe3b](https://github.com/theholocron/holocron/commit/560fe3b40d4643e586dddb69182a11905e5e04d8)), references [#2748](https://github.com/theholocron/holocron/issues/2748)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2752](https://github.com/theholocron/holocron/issues/2752)) ([0408cd2](https://github.com/theholocron/holocron/commit/0408cd29844b79833a3b5ce07424a99f3d93d019))

## [5.0.0-alpha.573](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.572...v5.0.0-alpha.573) (2026-11-30)

### Features

* **secrets:** ✨ sync and check the Vercel tokens of the Sentinel Environments ([#2746](https://github.com/theholocron/holocron/issues/2746)) ([2a47b7d](https://github.com/theholocron/holocron/commit/2a47b7da2a6c23f15f15b0cba3f78fc92e32efcb)), closes [#2745](https://github.com/theholocron/holocron/issues/2745), references [#2059](https://github.com/theholocron/holocron/issues/2059)

## [5.0.0-alpha.572](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.571...v5.0.0-alpha.572) (2026-11-30)

### Features

* **cli:** ✨ 🔭 carry the issue-view filters in the project board templates ([#2744](https://github.com/theholocron/holocron/issues/2744)) ([92ba85d](https://github.com/theholocron/holocron/commit/92ba85d321c46a01d53420fc8187d0a9b5838df5)), references [#2743](https://github.com/theholocron/holocron/issues/2743)
* **cli:** ✨ issue views as code (repo.views) ([#2739](https://github.com/theholocron/holocron/issues/2739)) ([838891c](https://github.com/theholocron/holocron/commit/838891c90cdf29fc8cc0987552b3115485cb547b)), references [#2733](https://github.com/theholocron/holocron/issues/2733)

### Documentation

* **specs:** 📝 issue views as code ([#2734](https://github.com/theholocron/holocron/issues/2734)) ([230c945](https://github.com/theholocron/holocron/commit/230c94500a28aa615122f4b9a2a0c3e8a7fcb8f1)), references [#2733](https://github.com/theholocron/holocron/issues/2733)

### Chores

* **config:** 🔧 ⚙️ keep only the shared secrets that are shared on purpose ([#2740](https://github.com/theholocron/holocron/issues/2740)) ([a1b2fc9](https://github.com/theholocron/holocron/commit/a1b2fc9137a76ee2d35c393fe6de9eccbe781fe8)), references [#2059](https://github.com/theholocron/holocron/issues/2059) [#2059](https://github.com/theholocron/holocron/issues/2059)
* **config:** 🔧 ⚙️ list four hand-held secrets in doctor.manualSecrets ([#2742](https://github.com/theholocron/holocron/issues/2742)) ([d14ed8d](https://github.com/theholocron/holocron/commit/d14ed8dc1df09b630949c57125d70aade51c5b7d)), references [#2059](https://github.com/theholocron/holocron/issues/2059)
* **specs:** 🔧 🔄 sync spec discussions ([#2747](https://github.com/theholocron/holocron/issues/2747)) ([ae4c17a](https://github.com/theholocron/holocron/commit/ae4c17a88058390ec5516aaf53e2ea012b9e0f88))

## [5.0.0-alpha.571](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.570...v5.0.0-alpha.571) (2026-11-30)

### Bug Fixes

* **doctor:** 🐛 ci-only tokens are optional on local and dev ([#2738](https://github.com/theholocron/holocron/issues/2738)) ([b6c813a](https://github.com/theholocron/holocron/commit/b6c813a6d659fa6b610ef06948b2db377c6543a1)), closes [#2737](https://github.com/theholocron/holocron/issues/2737), references [#2059](https://github.com/theholocron/holocron/issues/2059)

## [5.0.0-alpha.570](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.569...v5.0.0-alpha.570) (2026-11-30)

### Bug Fixes

* **vercel:** 🐛 verify a project-scoped token by listing projects ([#2736](https://github.com/theholocron/holocron/issues/2736)) ([f0ed1dd](https://github.com/theholocron/holocron/commit/f0ed1dda15e5eeddac4ff80b0ad269f78a7c897a)), closes [#2735](https://github.com/theholocron/holocron/issues/2735), references [#2059](https://github.com/theholocron/holocron/issues/2059)

### Documentation

* **agents:** 📚️ 📝 production Sentinel is no longer down ([#1100](https://github.com/theholocron/holocron/issues/1100) is closed) ([#2732](https://github.com/theholocron/holocron/issues/2732)) ([60068e2](https://github.com/theholocron/holocron/commit/60068e287e1d2bec8c8e6ecc1775b3961e0a2108))

## [5.0.0-alpha.569](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.568...v5.0.0-alpha.569) (2026-11-30)

### Features

* **cli:** ✨ rotate tokens names the old token's id ([#2728](https://github.com/theholocron/holocron/issues/2728)) ([372a513](https://github.com/theholocron/holocron/commit/372a513925042dd2962e71c942f7d764d1416323)), references [#2717](https://github.com/theholocron/holocron/issues/2717)

### Bug Fixes

* **cli:** 🐛 an allowed name never excuses the agent layer sharing another layer's value ([#2729](https://github.com/theholocron/holocron/issues/2729)) ([b61c95c](https://github.com/theholocron/holocron/commit/b61c95c1b08044c1f8041856e7ee565bd472482e)), references [#2711](https://github.com/theholocron/holocron/issues/2711) [#2059](https://github.com/theholocron/holocron/issues/2059) [#2059](https://github.com/theholocron/holocron/issues/2059)

### Chores

* **cli:** 🔧 setup turns GitHub Discussions off ([#2731](https://github.com/theholocron/holocron/issues/2731)) ([4ae2dac](https://github.com/theholocron/holocron/commit/4ae2dacf77e4d6fdfb42d446f0f7c53ab77d708c)), closes [#2730](https://github.com/theholocron/holocron/issues/2730)

## [5.0.0-alpha.568](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.567...v5.0.0-alpha.568) (2026-11-30)

### Features

* **doppler:** ✨ make and revoke a service token through the API ([#2727](https://github.com/theholocron/holocron/issues/2727)) ([a8c4922](https://github.com/theholocron/holocron/commit/a8c49220bc2982f103c512d26968ff7b880964a9)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

### Chores

* **deps:** 🔗 ⬆️ raise the client peer floors the token commands need ([#2726](https://github.com/theholocron/holocron/issues/2726)) ([b918b88](https://github.com/theholocron/holocron/commit/b918b8845d9e7328e3f32b6e83e9dd872f7ebe38)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [5.0.0-alpha.567](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.566...v5.0.0-alpha.567) (2026-11-30)

### Features

* **cli:** ✨ an agent layer: its own Environment, never synced, and compared by --shared ([#2718](https://github.com/theholocron/holocron/issues/2718)) ([e80e5f2](https://github.com/theholocron/holocron/commit/e80e5f2933a4a7c2c7e6a251a28a0310e27469dc)), references [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711)
* **cli:** ✨ holocron doctor agent: a private token file, a narrow account, the tokens left to make ([#2720](https://github.com/theholocron/holocron/issues/2720)) ([1a9785f](https://github.com/theholocron/holocron/commit/1a9785f0a20c33790dd6c046818e63cfc2df832d)), references [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711)
* **cli:** ✨ holocron start agent: an agent's program with its own credentials and no token ([#2719](https://github.com/theholocron/holocron/issues/2719)) ([506c115](https://github.com/theholocron/holocron/commit/506c11579278ebed625b2884b803a820b1b5584e)), references [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711)
* **cli:** ✨ setup takes the agent's token into a private file, and Claude is refused the folder ([#2721](https://github.com/theholocron/holocron/issues/2721)) ([a6f457b](https://github.com/theholocron/holocron/commit/a6f457b33be78bc032833a5a55aa0160abd170e5)), references [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711) [#2711](https://github.com/theholocron/holocron/issues/2711)

## [5.0.0-alpha.566](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.565...v5.0.0-alpha.566) (2026-11-30)

### Features

* **cli:** ✨ provider <name> revoke deletes a token through the provider's API ([#2716](https://github.com/theholocron/holocron/issues/2716)) ([37be089](https://github.com/theholocron/holocron/commit/37be08922b27c1135f364827feb6454356432e37)), references [#2682](https://github.com/theholocron/holocron/issues/2682)
* **cli:** ✨ rotate tokens replaces the tokens doctor tokens reports as due ([#2723](https://github.com/theholocron/holocron/issues/2723)) ([f08f4ee](https://github.com/theholocron/holocron/commit/f08f4ee5ccc0f2803bfccdc619cbab4b62badaf0)), references [#2717](https://github.com/theholocron/holocron/issues/2717)

### Documentation

* **specs:** 📚️ a local-only agent layer, read by a launcher that never hands over the token ([#2713](https://github.com/theholocron/holocron/issues/2713)) ([7123f03](https://github.com/theholocron/holocron/commit/7123f0308cf9becb759352df8b1a48ac6cc6fa4b)), references [#2711](https://github.com/theholocron/holocron/issues/2711)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2714](https://github.com/theholocron/holocron/issues/2714)) ([bfd191a](https://github.com/theholocron/holocron/commit/bfd191a5d7287c56da63b18dc88dc9a831989a57))
* **specs:** 🔧 🔄 sync spec discussions ([#2725](https://github.com/theholocron/holocron/issues/2725)) ([2a5e1e5](https://github.com/theholocron/holocron/commit/2a5e1e518730fa9ba1934dd6b3075b2ebb9f2576))

## [5.0.0-alpha.565](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.564...v5.0.0-alpha.565) (2026-11-30)

### Features

* **axiom:** ✨ token minting through POST /v2/tokens ([#2708](https://github.com/theholocron/holocron/issues/2708)) ([6883d41](https://github.com/theholocron/holocron/commit/6883d41e6808b578aef7e9e16b84aea6ec39dce9)), references [#2682](https://github.com/theholocron/holocron/issues/2682) [#2682](https://github.com/theholocron/holocron/issues/2682)

### Documentation

* **specs:** 📚️ the preview instance and new instance specs are accepted, with what was built ([#2712](https://github.com/theholocron/holocron/issues/2712)) ([85c6c4e](https://github.com/theholocron/holocron/commit/85c6c4ed02b1a6d24284f2edf4502103898becfc)), references [#2203](https://github.com/theholocron/holocron/issues/2203) [#2679](https://github.com/theholocron/holocron/issues/2679) [#2203](https://github.com/theholocron/holocron/issues/2203) [#2679](https://github.com/theholocron/holocron/issues/2679)

## [5.0.0-alpha.564](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.563...v5.0.0-alpha.564) (2026-11-29)

### Features

* **plugins:** ✨ whoami for codecov and turbo ([#2710](https://github.com/theholocron/holocron/issues/2710)) ([2ad1559](https://github.com/theholocron/holocron/commit/2ad1559ea807d7d84afe60deda9e7c6e67c867be)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [5.0.0-alpha.563](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.562...v5.0.0-alpha.563) (2026-11-29)

### Bug Fixes

* **neon:** 🐛 load without a projectId so provider neon whoami and token run with no Neon block ([#2707](https://github.com/theholocron/holocron/issues/2707)) ([26a8c77](https://github.com/theholocron/holocron/commit/26a8c774086dfc82b194359f38c7fb94d7a15c3b)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [5.0.0-alpha.562](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.561...v5.0.0-alpha.562) (2026-11-29)

### Features

* **cli:** ✨ holocron new instance: one command makes a whole instance ([#2705](https://github.com/theholocron/holocron/issues/2705)) ([3989d9e](https://github.com/theholocron/holocron/commit/3989d9ed33bb3fde221deecfa2e164c9b851be91)), references [#2703](https://github.com/theholocron/holocron/issues/2703) [#2704](https://github.com/theholocron/holocron/issues/2704) [#2679](https://github.com/theholocron/holocron/issues/2679)

### Bug Fixes

* **sentinel:** 🐛 recognize the Apps' new logins as well as the old ones ([#2706](https://github.com/theholocron/holocron/issues/2706)) ([53725f5](https://github.com/theholocron/holocron/commit/53725f5cef6c28dd58b59caf2595e8ac8aac7518)), references [#2679](https://github.com/theholocron/holocron/issues/2679)

## [5.0.0-alpha.561](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.560...v5.0.0-alpha.561) (2026-11-29)

### Features

* **cli:** ✨ provider <name> token makes a token through the provider's API ([#2694](https://github.com/theholocron/holocron/issues/2694)) ([3b51234](https://github.com/theholocron/holocron/commit/3b51234efcb907dc4ac4fd1ade4eccd35fbc257c)), references [#2682](https://github.com/theholocron/holocron/issues/2682)
* **cli:** ✨ the read seams of new instance: load the config, read an Environment, read back ([#2703](https://github.com/theholocron/holocron/issues/2703)) ([c6a637a](https://github.com/theholocron/holocron/commit/c6a637a336f6c960cbb7e7e0d1bd391f1eba9a01)), references [#2679](https://github.com/theholocron/holocron/issues/2679)
* **cli:** ✨ the write seams of new instance: project, App, hand-off, sync, deploy and the question ([#2704](https://github.com/theholocron/holocron/issues/2704)) ([d36f939](https://github.com/theholocron/holocron/commit/d36f939e474db6c7418a61933f2900a2121a6201)), references [#2679](https://github.com/theholocron/holocron/issues/2679)
* **neon:** ✨ whoami and token minting ([#2696](https://github.com/theholocron/holocron/issues/2696)) ([dcbc51f](https://github.com/theholocron/holocron/commit/dcbc51fae4aa7492b6ad29c6c4037883bc530179)), references [#2682](https://github.com/theholocron/holocron/issues/2682)
* **plugins:** ✨ whoami for every plugin with a verifyToken ([#2695](https://github.com/theholocron/holocron/issues/2695)) ([ed7cb9d](https://github.com/theholocron/holocron/commit/ed7cb9d3e7581adb74b47ff0514ac50938fa8b39)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

### Bug Fixes

* **cli:** 🐛 provider finds workspace providers and Vercel reads its team from the environment ([#2691](https://github.com/theholocron/holocron/issues/2691)) ([9e33984](https://github.com/theholocron/holocron/commit/9e339847152dd678c5aadbd296a127c8ff4a0123)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

## [5.0.0-alpha.560](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.559...v5.0.0-alpha.560) (2026-11-29)

### Features

* **cli:** ✨ one hand-off for many secrets, and the GitHub App's credentials join it ([#2702](https://github.com/theholocron/holocron/issues/2702)) ([6977ad1](https://github.com/theholocron/holocron/commit/6977ad17f0c04db524cc8b76278a111ff6f5bb9f)), references [#2679](https://github.com/theholocron/holocron/issues/2679)

## [5.0.0-alpha.559](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.558...v5.0.0-alpha.559) (2026-11-29)

### Features

* **cli:** ✨ an instance declares where its secrets come from, and which tokens are a person's ([#2693](https://github.com/theholocron/holocron/issues/2693)) ([17e3414](https://github.com/theholocron/holocron/commit/17e3414c6261b080bf6b5be694e850b1b49cbd4c)), references [#2679](https://github.com/theholocron/holocron/issues/2679)
* **cli:** ✨ the steps that make an instance, over seams ([#2699](https://github.com/theholocron/holocron/issues/2699)) ([a2a9797](https://github.com/theholocron/holocron/commit/a2a9797204398d6a36fccd37a7d514b91b51f207)), references [#2679](https://github.com/theholocron/holocron/issues/2679)

### Documentation

* **specs:** 📚️ one command makes a whole instance and names only the tokens to create ([#2692](https://github.com/theholocron/holocron/issues/2692)) ([d490dc3](https://github.com/theholocron/holocron/commit/d490dc3943ceb97a20340ffaa499d988167b8347)), references [#2679](https://github.com/theholocron/holocron/issues/2679)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2701](https://github.com/theholocron/holocron/issues/2701)) ([a692c21](https://github.com/theholocron/holocron/commit/a692c2120484e89aa17a5bcdfbca8b62217c61ee))

### CI

* **sentinel:** 👷 🔐 the preview deploy holds its own Vercel token in a sentinel-preview Environment ([#2690](https://github.com/theholocron/holocron/issues/2690)) ([774f4ac](https://github.com/theholocron/holocron/commit/774f4acb5b883b838687bd36cf997ddc82bbad75)), references [#2203](https://github.com/theholocron/holocron/issues/2203)

## [5.0.0-alpha.558](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.557...v5.0.0-alpha.558) (2026-11-29)

### Features

* **cli:** ✨ new api-token makes a token through the provider's own API ([#2686](https://github.com/theholocron/holocron/issues/2686)) ([383ceb7](https://github.com/theholocron/holocron/commit/383ceb7947692d11e5065fe279ecfbe8a269a1a7)), references [#2682](https://github.com/theholocron/holocron/issues/2682)
* **cli:** ✨ provider whoami for Vercel and Cloudflare tokens ([#2685](https://github.com/theholocron/holocron/issues/2685)) ([e596baf](https://github.com/theholocron/holocron/commit/e596baffe37b943ea6781f9b4cc4e1de2f0b73c3)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

### Documentation

* **specs:** 📚️ 📝 token minting and provider whoami ([#2684](https://github.com/theholocron/holocron/issues/2684)) ([9a645a7](https://github.com/theholocron/holocron/commit/9a645a7d852749a5541d56d773663fb986a54fa4)), references [#2682](https://github.com/theholocron/holocron/issues/2682)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2688](https://github.com/theholocron/holocron/issues/2688)) ([2573e2a](https://github.com/theholocron/holocron/commit/2573e2a018529e83d6c7e5d58d468dcade4ba17c))

## [5.0.0-alpha.557](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.556...v5.0.0-alpha.557) (2026-11-29)

### Features

* **sentinel:** ✨ an instance serves the repositories whose default branch it names ([#2683](https://github.com/theholocron/holocron/issues/2683)) ([53d7433](https://github.com/theholocron/holocron/commit/53d743399d57e2e8da5bc11707ac2cbe7b00dbb1)), references [#2203](https://github.com/theholocron/holocron/issues/2203) [#2203](https://github.com/theholocron/holocron/issues/2203)

## [5.0.0-alpha.556](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.555...v5.0.0-alpha.556) (2026-11-29)

### Bug Fixes

* **sentinel:** 🐛 the instance whose App holds the repo's installation runs the crons ([#2681](https://github.com/theholocron/holocron/issues/2681)) ([87e7d41](https://github.com/theholocron/holocron/commit/87e7d41c3dcac01364f36923075fd8446562de5a)), references [#2203](https://github.com/theholocron/holocron/issues/2203)

## [5.0.0-alpha.555](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.554...v5.0.0-alpha.555) (2026-11-29)

### Bug Fixes

* **cli:** 🐛 setup makes the preview instance's project with no framework preset ([#2680](https://github.com/theholocron/holocron/issues/2680)) ([1a5e4f5](https://github.com/theholocron/holocron/commit/1a5e4f513a38f7aa43f525caac1d518fb6cf2bde)), references [#2203](https://github.com/theholocron/holocron/issues/2203)

## [5.0.0-alpha.554](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.553...v5.0.0-alpha.554) (2026-11-29)

### Bug Fixes

* **sentinel:** 🐛 the preview instance logs as preview and recognises its own App ([#2678](https://github.com/theholocron/holocron/issues/2678)) ([43d6a0b](https://github.com/theholocron/holocron/commit/43d6a0bc49ed26f80494fc60504a23330dcb9e70)), references [#2203](https://github.com/theholocron/holocron/issues/2203)

## [5.0.0-alpha.553](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.552...v5.0.0-alpha.553) (2026-11-29)

### Features

* **cli:** ✨ declare GitHub Environments in repo.environments, with reviewers ([#2675](https://github.com/theholocron/holocron/issues/2675)) ([596abff](https://github.com/theholocron/holocron/commit/596abffb78ac8b0d9b6e2373a3b6993af1434d80)), closes [#2674](https://github.com/theholocron/holocron/issues/2674), references [#2203](https://github.com/theholocron/holocron/issues/2203)

### Bug Fixes

* **cli:** 🐛 setup makes only the Environments a repo declares ([#2676](https://github.com/theholocron/holocron/issues/2676)) ([97afdaa](https://github.com/theholocron/holocron/commit/97afdaa51aa9ac9fc0f4a3977f462ab08d15de52)), references [#2674](https://github.com/theholocron/holocron/issues/2674)

### CI

* **sentinel:** 👷 deploy alpha to the preview instance, and main to production behind an approval ([#2673](https://github.com/theholocron/holocron/issues/2673)) ([11826a9](https://github.com/theholocron/holocron/commit/11826a945c99c75b4a5a4c2670858aecfa6c1394)), closes [#2665](https://github.com/theholocron/holocron/issues/2665), references [#2203](https://github.com/theholocron/holocron/issues/2203)

## [5.0.0-alpha.552](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.551...v5.0.0-alpha.552) (2026-11-28)

### Features

* **cli:** ✨ a preview secrets layer, so --env preview reads its own Environment ([#2668](https://github.com/theholocron/holocron/issues/2668)) ([ff5e43a](https://github.com/theholocron/holocron/commit/ff5e43a128aef64e8ae3cb01a8817db6911ae820)), closes [#2662](https://github.com/theholocron/holocron/issues/2662), references [#2203](https://github.com/theholocron/holocron/issues/2203)
* **cli:** ✨ an app declares a preview instance that deploy and sync address ([#2670](https://github.com/theholocron/holocron/issues/2670)) ([0f574b9](https://github.com/theholocron/holocron/commit/0f574b9b1378020bbf28a165b9eca3efefc8c7c3)), closes [#2663](https://github.com/theholocron/holocron/issues/2663), references [#2203](https://github.com/theholocron/holocron/issues/2203)
* **cli:** ✨ setup makes the preview instance's project and domain, and its GitHub App is declared ([#2672](https://github.com/theholocron/holocron/issues/2672)) ([8e56446](https://github.com/theholocron/holocron/commit/8e5644643911521fbe3a1afe92d95d4ba9d6c5b9)), closes [#2664](https://github.com/theholocron/holocron/issues/2664), references [#2203](https://github.com/theholocron/holocron/issues/2203)

### Documentation

* **specs:** 📚️ production deploys from main behind an approval, in the preview instance spec ([#2667](https://github.com/theholocron/holocron/issues/2667)) ([7fd9f28](https://github.com/theholocron/holocron/commit/7fd9f28367067d75ce3d2bb385d5b8d39f74809e)), references [#2659](https://github.com/theholocron/holocron/issues/2659)

## [5.0.0-alpha.551](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.550...v5.0.0-alpha.551) (2026-11-28)

### Bug Fixes

* 🐛 never turn a thrown value into text for a Sentinel response ([#2671](https://github.com/theholocron/holocron/issues/2671)) ([bca47f9](https://github.com/theholocron/holocron/commit/bca47f921b048d5f8b03d61d65fdef033eb31dc6))

## [5.0.0-alpha.550](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.549...v5.0.0-alpha.550) (2026-11-28)

### Bug Fixes

* 🐛 close the CodeQL alerts that outlived [#2654](https://github.com/theholocron/holocron/issues/2654) ([#2666](https://github.com/theholocron/holocron/issues/2666)) ([ae398d5](https://github.com/theholocron/holocron/commit/ae398d500e1621749308974659689f31b4da14a4)), references [#2651](https://github.com/theholocron/holocron/issues/2651)

## [5.0.0-alpha.549](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.548...v5.0.0-alpha.549) (2026-11-28)

### Bug Fixes

* 🐛 close the open CodeQL alerts ([#2654](https://github.com/theholocron/holocron/issues/2654)) ([d3a4090](https://github.com/theholocron/holocron/commit/d3a40901d05078fd53d8deb29e454d201e76488f)), references [#2651](https://github.com/theholocron/holocron/issues/2651)

### Documentation

* **specs:** 📚️ a separate preview Sentinel instance deployed from alpha ([#2660](https://github.com/theholocron/holocron/issues/2660)) ([c95bf13](https://github.com/theholocron/holocron/commit/c95bf13a1a88d761352e39cd206735ca45c1e723)), references [#2659](https://github.com/theholocron/holocron/issues/2659) [#2203](https://github.com/theholocron/holocron/issues/2203)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2661](https://github.com/theholocron/holocron/issues/2661)) ([aa08f2a](https://github.com/theholocron/holocron/commit/aa08f2aab7e0ea5dc054de9fd42cdcc19a84bf7a))

## [5.0.0-alpha.548](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.547...v5.0.0-alpha.548) (2026-11-28)

### Features

* **sentinel:** ✨ 🚀 dispatch sync-specs, reconcile-projects and check-tokens from cron ([#2656](https://github.com/theholocron/holocron/issues/2656)) ([4d1044f](https://github.com/theholocron/holocron/commit/4d1044f8d5fef7e176b5bde44cf69db6f2153430)), references [#2655](https://github.com/theholocron/holocron/issues/2655)

### Bug Fixes

* **cli:** 🐛 deploy stage waits for npm's alpha tags to agree before pinning ([#2658](https://github.com/theholocron/holocron/issues/2658)) ([363bc69](https://github.com/theholocron/holocron/commit/363bc69cf999db39b9a5a17dbd873f3c7683287b)), closes [#2657](https://github.com/theholocron/holocron/issues/2657), references [#2203](https://github.com/theholocron/holocron/issues/2203)

## [5.0.0-alpha.547](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.546...v5.0.0-alpha.547) (2026-11-28)

### Bug Fixes

* 🐛 run the docs build by its script name, build-docs ([#2652](https://github.com/theholocron/holocron/issues/2652)) ([c81144d](https://github.com/theholocron/holocron/commit/c81144d42c5b59442f8df611b9563177f221d13e)), references [#2651](https://github.com/theholocron/holocron/issues/2651)

### Documentation

* **specs:** 📚️ say bypass entry, not actor, in the ci spec ([#2653](https://github.com/theholocron/holocron/issues/2653)) ([cc27e59](https://github.com/theholocron/holocron/commit/cc27e59806e52ceb4c90cb43670472c5b71bac6b)), references [#2651](https://github.com/theholocron/holocron/issues/2651)

## [5.0.0-alpha.546](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.545...v5.0.0-alpha.546) (2026-11-27)

### Bug Fixes

* 🐛 take the Sentry release and the channel from a v tag, not a deployed one ([#2650](https://github.com/theholocron/holocron/issues/2650)) ([da32924](https://github.com/theholocron/holocron/commit/da32924cc2ae225cb250d5d1707848ca93334bb8)), references [#2330](https://github.com/theholocron/holocron/issues/2330) [#2330](https://github.com/theholocron/holocron/issues/2330)

## [5.0.0-alpha.545](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.544...v5.0.0-alpha.545) (2026-11-27)

### Refactoring

* ♻️ merge the Sentinel repository variables into SENTINEL_REPO ([#2649](https://github.com/theholocron/holocron/issues/2649)) ([56dcbf7](https://github.com/theholocron/holocron/commit/56dcbf7e66bf45951c2059d8d2df99748992435f)), references [#2609](https://github.com/theholocron/holocron/issues/2609)

### CI

* 👷 require each check on its own and drop the ci aggregate (DO NOT MERGE YET) ([#2648](https://github.com/theholocron/holocron/issues/2648)) ([a72ccc7](https://github.com/theholocron/holocron/commit/a72ccc738e35366021433b3c25af999b720bbb9f)), closes [#2636](https://github.com/theholocron/holocron/issues/2636), references [#2647](https://github.com/theholocron/holocron/issues/2647) [#2636](https://github.com/theholocron/holocron/issues/2636) [#2426](https://github.com/theholocron/holocron/issues/2426)

## [5.0.0-alpha.544](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.543...v5.0.0-alpha.544) (2026-11-27)

### Features

* ✨ write the required checks down and drop the ci aggregate ([#2647](https://github.com/theholocron/holocron/issues/2647)) ([c2590b0](https://github.com/theholocron/holocron/commit/c2590b052605c7bec3d8b04da1748d9d3be6bb2a)), references [#2426](https://github.com/theholocron/holocron/issues/2426) [#2636](https://github.com/theholocron/holocron/issues/2636) [#2636](https://github.com/theholocron/holocron/issues/2636)

## [5.0.0-alpha.543](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.542...v5.0.0-alpha.543) (2026-11-26)

### Features

* **sentinel:** ✨ list the config tree in one request through the git trees API ([#2581](https://github.com/theholocron/holocron/issues/2581)) ([9d6c0c2](https://github.com/theholocron/holocron/commit/9d6c0c292c0914d4aa487a69b6e52e77a82c837e)), references [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426)

### Bug Fixes

* 🐛 make the release notes work with semantic-release 26 ([#2641](https://github.com/theholocron/holocron/issues/2641)) ([6afb215](https://github.com/theholocron/holocron/commit/6afb21528705ce56feefa32b39fb5fd2e0618a48)), references [#2426](https://github.com/theholocron/holocron/issues/2426)
* **sentinel:** 🐛 keep a quota reserve for the checks that gate a merge ([#2622](https://github.com/theholocron/holocron/issues/2622)) ([ab391eb](https://github.com/theholocron/holocron/commit/ab391ebe2839b00a3bea03f58c61ab29a0cc9b27)), references [#2426](https://github.com/theholocron/holocron/issues/2426)

### Chores

* **deps:** bump @sentry/node from 10.75.2 to 11.16.0 ([#2626](https://github.com/theholocron/holocron/issues/2626)) ([b67e86e](https://github.com/theholocron/holocron/commit/b67e86efe70c319fa46692b047259fca5e2835f6))
* **deps:** bump posthog-node from 5.52.5 to 6.0.5 ([#2625](https://github.com/theholocron/holocron/issues/2625)) ([92d4cd1](https://github.com/theholocron/holocron/commit/92d4cd1e92d9accb1d646264b40990e9f93d2575))
* **deps:** bump semantic-release from 25.0.9 to 26.0.1 ([#2624](https://github.com/theholocron/holocron/issues/2624)) ([5d80d67](https://github.com/theholocron/holocron/commit/5d80d677fde849468738b942df9c128140c0ab2a))

### CI

* 👷 pass Node 26 to the release job's setup ([#2638](https://github.com/theholocron/holocron/issues/2638)) ([eebbdf6](https://github.com/theholocron/holocron/commit/eebbdf6df9481ebd2525cf9516e8192d97926059)), references [#2637](https://github.com/theholocron/holocron/issues/2637) [#2426](https://github.com/theholocron/holocron/issues/2426)
* 👷 run CI on Node 26 for semantic-release 26 ([#2637](https://github.com/theholocron/holocron/issues/2637)) ([c6c039c](https://github.com/theholocron/holocron/commit/c6c039ced66bc325dd96fa339ead140f4f34eb1f)), references [#2624](https://github.com/theholocron/holocron/issues/2624) [#2426](https://github.com/theholocron/holocron/issues/2426)

## [5.0.0-alpha.542](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.541...v5.0.0-alpha.542) (2026-11-26)

### Bug Fixes

* **cli:** 🐛 new secret --target file names sync <app> for a workspace app ([#2634](https://github.com/theholocron/holocron/issues/2634)) ([28a12d6](https://github.com/theholocron/holocron/commit/28a12d6d2e3d8c67f44f4865e8a86ab0c5f6446e)), closes [#2629](https://github.com/theholocron/holocron/issues/2629)

### Chores

* **deps:** bump the all-dependencies group across 1 directory with 15 updates ([#2623](https://github.com/theholocron/holocron/issues/2623)) ([77fad9e](https://github.com/theholocron/holocron/commit/77fad9e6c6e57d72cb514f1f80261ed543d4a702))

## [5.0.0-alpha.541](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.540...v5.0.0-alpha.541) (2026-11-26)

### Features

* **sentinel:** ✨ start scheduled workflows from a Vercel cron ([#2618](https://github.com/theholocron/holocron/issues/2618)) ([a16c275](https://github.com/theholocron/holocron/commit/a16c275a8ef30b43187cd86775e75a805dc3dd04)), closes [#2609](https://github.com/theholocron/holocron/issues/2609)

### Documentation

* **specs:** 📝 start scheduled workflows from Sentinel ([#2616](https://github.com/theholocron/holocron/issues/2616)) ([2dbba8c](https://github.com/theholocron/holocron/commit/2dbba8cbb584e4a77c26f7afe2d2adf1e947a9bf)), closes [#2609](https://github.com/theholocron/holocron/issues/2609)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2635](https://github.com/theholocron/holocron/issues/2635)) ([16d876e](https://github.com/theholocron/holocron/commit/16d876e6a2fa6bbab53f1573546835f5f96a9feb))

## [5.0.0-alpha.540](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.539...v5.0.0-alpha.540) (2026-11-26)

### Features

* **cli:** ✨ new secret --target file makes a secret and hands it to a vault by file ([#2631](https://github.com/theholocron/holocron/issues/2631)) ([896bf93](https://github.com/theholocron/holocron/commit/896bf93274e4ffdae0f74b83d97a5ce8d5b831c3)), closes [#2629](https://github.com/theholocron/holocron/issues/2629)

### Documentation

* **specs:** 📚️ 📝 rotate a generated secret with new secret --target file ([#2630](https://github.com/theholocron/holocron/issues/2630)) ([41d422c](https://github.com/theholocron/holocron/commit/41d422c79df9434b0d6875773d58e21a63ce5774)), closes [#2629](https://github.com/theholocron/holocron/issues/2629)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2633](https://github.com/theholocron/holocron/issues/2633)) ([32441fa](https://github.com/theholocron/holocron/commit/32441fafe65f599c7f2b2c88ca1da88664f9508e))

## [5.0.0-alpha.539](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.538...v5.0.0-alpha.539) (2026-11-26)

### Features

* **cli:** ✨ deploy an app by name with --env ([#2612](https://github.com/theholocron/holocron/issues/2612)) ([ffd0447](https://github.com/theholocron/holocron/commit/ffd04479563d01c5b27b871a99c231c6dceec3db)), closes [#2608](https://github.com/theholocron/holocron/issues/2608)
* **cli:** ✨ sync an app's secrets by name with --env ([#2613](https://github.com/theholocron/holocron/issues/2613)) ([3ec931e](https://github.com/theholocron/holocron/commit/3ec931e48a6e950e2766ad0f102f32dc8fb2723b)), closes [#2608](https://github.com/theholocron/holocron/issues/2608)
* **env-utils:** ✨ add preview to the standard environments ([#2620](https://github.com/theholocron/holocron/issues/2620)) ([e81c217](https://github.com/theholocron/holocron/commit/e81c217d5adfbd6643e79c849e170ac21bc929e4)), closes [#2608](https://github.com/theholocron/holocron/issues/2608)

### Bug Fixes

* **cloudflare:** 🐛 find a relay destination by name and masked URL ([#2615](https://github.com/theholocron/holocron/issues/2615)) ([c9fcbb8](https://github.com/theholocron/holocron/commit/c9fcbb8fd2ebc8dba06279f439d81c84fcf732d4)), closes [#2609](https://github.com/theholocron/holocron/issues/2609)

### Documentation

* **specs:** 📝 deploy and sync an app by name ([#2611](https://github.com/theholocron/holocron/issues/2611)) ([5c9435f](https://github.com/theholocron/holocron/commit/5c9435f6c1022dc325aa7e60ba8c0cfc94203e45)), closes [#2608](https://github.com/theholocron/holocron/issues/2608)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2628](https://github.com/theholocron/holocron/issues/2628)) ([ff9bca4](https://github.com/theholocron/holocron/commit/ff9bca488a1f00fed3753243c1bcdaa6a8dc19f8))

## [5.0.0-alpha.538](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.537...v5.0.0-alpha.538) (2026-11-25)

### Chores

* **deps:** bump the all-actions group across 4 directories with 6 updates ([#2627](https://github.com/theholocron/holocron/issues/2627)) ([327ca6f](https://github.com/theholocron/holocron/commit/327ca6ff5a880ce527dac374e995620cb58f428a))

## [5.0.0-alpha.537](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.536...v5.0.0-alpha.537) (2026-11-24)

### Features

* **cli:** ✨ new, update and close incident ([#2604](https://github.com/theholocron/holocron/issues/2604)) ([9a7dbb3](https://github.com/theholocron/holocron/commit/9a7dbb3e473948ec2f19389d69620990828b7975)), closes [#2591](https://github.com/theholocron/holocron/issues/2591)
* **monitoring:** ✨ Monitoring.openIncident, updateIncident and resolveIncident ([#2603](https://github.com/theholocron/holocron/issues/2603)) ([0255246](https://github.com/theholocron/holocron/commit/025524634035fdde5b5532b15adc4e854fcb06d8)), closes [#2591](https://github.com/theholocron/holocron/issues/2591)

### Documentation

* **specs:** 📝 answer the incidents spec's read-only key question ([#2596](https://github.com/theholocron/holocron/issues/2596)) ([966c7fd](https://github.com/theholocron/holocron/commit/966c7fd20f3398f0070e4e9ee82f70f879d99d99)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)
* **specs:** 📝 draft opening status page incidents from a command or a trigger ([#2600](https://github.com/theholocron/holocron/issues/2600)) ([502b4e9](https://github.com/theholocron/holocron/commit/502b4e9dcc81a6c4ba476c026656b41fe7a9e6bd)), closes [#2591](https://github.com/theholocron/holocron/issues/2591)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2601](https://github.com/theholocron/holocron/issues/2601)) ([d039b5c](https://github.com/theholocron/holocron/commit/d039b5cb81e64f1cc8bdebf9d3235d1dce53cb65))

## [5.0.0-alpha.536](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.535...v5.0.0-alpha.536) (2026-11-24)

### Features

* **checkly:** ✨ declare the ci layer for the Checkly key and add a token probe ([#2595](https://github.com/theholocron/holocron/issues/2595)) ([f7926fe](https://github.com/theholocron/holocron/commit/f7926fefe58b5db574721f4a955b2d5cc5685620)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)

### Documentation

* **specs:** 📚️ 📝 accept the incidents-to-Discord spec and record what ran ([#2594](https://github.com/theholocron/holocron/issues/2594)) ([eda4886](https://github.com/theholocron/holocron/commit/eda48861e1b81e01e8bc018859c7d802b87d80b6)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)

## [5.0.0-alpha.535](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.534...v5.0.0-alpha.535) (2026-11-24)

### Features

* **ci:** ✨ run sync-incidents every ten minutes ([#2592](https://github.com/theholocron/holocron/issues/2592)) ([daf670b](https://github.com/theholocron/holocron/commit/daf670bc44524a04fc918025726df749f6e0e291)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)

## [5.0.0-alpha.534](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.533...v5.0.0-alpha.534) (2026-11-24)

### Features

* **notifications:** ✨ [#incidents](https://github.com/theholocron/holocron/issues/incidents) forum reactions and bot-only new posts ([#2588](https://github.com/theholocron/holocron/issues/2588)) ([6d77d6e](https://github.com/theholocron/holocron/commit/6d77d6e20755ea02e110fd800d3c29772d1c181b)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)

## [5.0.0-alpha.533](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.532...v5.0.0-alpha.533) (2026-11-24)

### Bug Fixes

* **sentinel:** 🐛 put the provider's answer in the PR feed's failure reason ([#2587](https://github.com/theholocron/holocron/issues/2587)) ([2912f8e](https://github.com/theholocron/holocron/commit/2912f8ea00947c33f0ca4dffb0b19f4031cb5b7e)), closes [#1738](https://github.com/theholocron/holocron/issues/1738)

## [5.0.0-alpha.532](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.531...v5.0.0-alpha.532) (2026-11-23)

### Features

* **notifications:** ✨ declare the [#incidents](https://github.com/theholocron/holocron/issues/incidents) forum for the status page incident feed ([#2586](https://github.com/theholocron/holocron/issues/2586)) ([afb3077](https://github.com/theholocron/holocron/commit/afb307789e1a2b2f3253bc22ac2fdcee2d771596)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)

## [5.0.0-alpha.531](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.530...v5.0.0-alpha.531) (2026-11-23)

### Features

* **cli:** ✨ group doctor github-app rows under an app heading with a subheading per environment ([#2585](https://github.com/theholocron/holocron/issues/2585)) ([04286af](https://github.com/theholocron/holocron/commit/04286af3ac7fc0648164d0139095f7a3ba0b39b0))

## [5.0.0-alpha.530](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.529...v5.0.0-alpha.530) (2026-11-23)

### Bug Fixes

* **sentinel:** 🐛 answer the webhook first and run the work after the response ([#2584](https://github.com/theholocron/holocron/issues/2584)) ([742d68a](https://github.com/theholocron/holocron/commit/742d68aad850eb350224ef813a555f8f62689824))

## [5.0.0-alpha.529](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.528...v5.0.0-alpha.529) (2026-11-23)

### Bug Fixes

* **cli:** 🐛 call the doctor github-app installation row status and say active or suspended ([#2583](https://github.com/theholocron/holocron/issues/2583)) ([af3150b](https://github.com/theholocron/holocron/commit/af3150b077d847db6ee02e7482cfe2419fcec156)), closes [#1100](https://github.com/theholocron/holocron/issues/1100)

## [5.0.0-alpha.528](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.527...v5.0.0-alpha.528) (2026-11-23)

### Features

* **cli:** ✨ show whether each GitHub App installation is suspended in doctor github-app ([#2582](https://github.com/theholocron/holocron/issues/2582)) ([b66d8f5](https://github.com/theholocron/holocron/commit/b66d8f5d480c028628be9187ca748d247927e41d)), closes [#1100](https://github.com/theholocron/holocron/issues/1100)
* **sentinel:** ✨ count GitHub calls per delivery and keep config reads for 5 minutes ([#2579](https://github.com/theholocron/holocron/issues/2579)) ([cb27f11](https://github.com/theholocron/holocron/commit/cb27f1158b2fe53082297fead0632dd210987eba)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)

## [5.0.0-alpha.527](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.526...v5.0.0-alpha.527) (2026-11-23)

### Features

* **cli:** ✨ suspend the development GitHub App's installations while holocron dev is not running ([#2580](https://github.com/theholocron/holocron/issues/2580)) ([95dce76](https://github.com/theholocron/holocron/commit/95dce76ac140b9991e688a0c472b4445946d92b5)), closes [#1100](https://github.com/theholocron/holocron/issues/1100)

## [5.0.0-alpha.526](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.525...v5.0.0-alpha.526) (2026-11-23)

### Bug Fixes

* **sentinel:** 🐛 share one config read per repo and ref ([#2578](https://github.com/theholocron/holocron/issues/2578)) ([7209d2c](https://github.com/theholocron/holocron/commit/7209d2c9d2c1a09677ab3ad6423fa46e8ca90a8e)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)

## [5.0.0-alpha.525](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.524...v5.0.0-alpha.525) (2026-11-23)

### Bug Fixes

* **sentinel:** 🐛 keep the ci aggregate's GitHub reads cheap in a burst of finished checks ([#2577](https://github.com/theholocron/holocron/issues/2577)) ([8493277](https://github.com/theholocron/holocron/commit/8493277757269c6683f4adde0d466b82baf37ba2)), closes [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426)

## [5.0.0-alpha.524](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.523...v5.0.0-alpha.524) (2026-11-23)

### Features

* **cli:** ✨ render and plan the status page incident feed ([#2573](https://github.com/theholocron/holocron/issues/2573)) ([377d253](https://github.com/theholocron/holocron/commit/377d253148248713dde450758ee130a26e40b154)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)
* **monitoring:** ✨ list status page incidents through the Checkly provider ([#2571](https://github.com/theholocron/holocron/issues/2571)) ([5f88cae](https://github.com/theholocron/holocron/commit/5f88cae066b3da14b8d138076ec518c9e92890d4)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)
* **notifications:** ✨ declare a status page incident feed in the layout ([#2572](https://github.com/theholocron/holocron/issues/2572)) ([715d36d](https://github.com/theholocron/holocron/commit/715d36d3cc704411e46d6bbe6b7b0af3e17548c7)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)

### Documentation

* **monitoring:** 📝 revise the incident mirror spec: polling only, plan and decisions ([#2541](https://github.com/theholocron/holocron/issues/2541)) ([70d1f21](https://github.com/theholocron/holocron/commit/70d1f2185b38f269a060242091b0871b9dcc694f)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)

## [5.0.0-alpha.523](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.522...v5.0.0-alpha.523) (2026-11-23)

### Features

* **cli:** ✨ carry Effort and the dates through issue export, import and sync ([#2568](https://github.com/theholocron/holocron/issues/2568)) ([d9aab56](https://github.com/theholocron/holocron/commit/d9aab5611f7c81e45e295a788f71ed782a54e776)), closes [#2496](https://github.com/theholocron/holocron/issues/2496)

## [5.0.0-alpha.522](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.521...v5.0.0-alpha.522) (2026-11-23)

### Features

* **cli:** ✨ pin the required ci check to Sentinel's app ([#2566](https://github.com/theholocron/holocron/issues/2566)) ([fcf9ec8](https://github.com/theholocron/holocron/commit/fcf9ec8ecf699b6ff269894de7615adaff2fa8f2)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)

### Documentation

* **specs:** 📚️ accept the organization issue Types spec after the real run ([#2567](https://github.com/theholocron/holocron/issues/2567)) ([7da469e](https://github.com/theholocron/holocron/commit/7da469ed6cfdc5daac421234884d85647b7041b6)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)

## [5.0.0-alpha.521](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.520...v5.0.0-alpha.521) (2026-11-23)

### Features

* **astromech:** ✨ a ci.aggregate setting says who posts the ci check ([#2558](https://github.com/theholocron/holocron/issues/2558)) ([7265634](https://github.com/theholocron/holocron/commit/726563487a1e1593905d5c1f895413a843f331db)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)
* **astromech:** ✨ evaluate the ci aggregate in a pure function ([#2545](https://github.com/theholocron/holocron/issues/2545)) ([66dd4da](https://github.com/theholocron/holocron/commit/66dd4da8722281cdad25f0fe24c2ee3930d4e5d4)), closes [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426)
* **cli:** ✨ doctor ci --shadow compares Sentinel's shadow with the Actions aggregate ([#2557](https://github.com/theholocron/holocron/issues/2557)) ([b49ede2](https://github.com/theholocron/holocron/commit/b49ede2a4b4d8d2695ed4c5459e6ae82370ed151)), closes [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426)
* **cli:** ✨ holocron reconcile ci posts the ci aggregate from the state it reads ([#2555](https://github.com/theholocron/holocron/issues/2555)) ([dfeff83](https://github.com/theholocron/holocron/commit/dfeff83520414a6e99706d40e47be7eb6dc84e85)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)
* **cli:** ✨ holocron redeliver webhooks and a deliveries row in doctor github-app ([#2560](https://github.com/theholocron/holocron/issues/2560)) ([2c644f9](https://github.com/theholocron/holocron/commit/2c644f98f51a6f29849970572c3d069c9611d1ce)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)
* **sentinel:** ✨ post the ci aggregate in shadow under its own name ([#2556](https://github.com/theholocron/holocron/issues/2556)) ([75f7c87](https://github.com/theholocron/holocron/commit/75f7c879fa1a350a0abcf99652aef472eb4806b7)), closes [#2426](https://github.com/theholocron/holocron/issues/2426) [#2426](https://github.com/theholocron/holocron/issues/2426)
* **sentinel:** ✨ post the real ci check when the head's setting is sentinel ([#2561](https://github.com/theholocron/holocron/issues/2561)) ([1f6efbc](https://github.com/theholocron/holocron/commit/1f6efbcc53b42edbf81b2657b1d4cca931a1a431)), closes [#prs](https://github.com/theholocron/holocron/issues/prs) [#2426](https://github.com/theholocron/holocron/issues/2426)

### Documentation

* **specs:** 📚️ record the decisions on the ci aggregate spec's open questions ([#2546](https://github.com/theholocron/holocron/issues/2546)) ([f9edf83](https://github.com/theholocron/holocron/commit/f9edf83a04708b87a85a641e6f3212a515a2c252)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)

## [5.0.0-alpha.520](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.519...v5.0.0-alpha.520) (2026-11-23)

### Bug Fixes

* **cli:** 🐛 keep ensureIssueTypes out of the CLI barrel ([#2563](https://github.com/theholocron/holocron/issues/2563)) ([7519a9e](https://github.com/theholocron/holocron/commit/7519a9ed4e74319a0f3a8cd8956270ec21755454)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)

## [5.0.0-alpha.519](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.518...v5.0.0-alpha.519) (2026-11-23)

### Features

* **cli:** ✨ apply the declared issue Types to the organization ([#2548](https://github.com/theholocron/holocron/issues/2548)) ([f6f3271](https://github.com/theholocron/holocron/commit/f6f3271d8dfb851d2d7f665e8fab98cb8d00fd17)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)
* **cli:** ✨ declare the organization's issue Types and open the kind ([#2544](https://github.com/theholocron/holocron/issues/2544)) ([04d7061](https://github.com/theholocron/holocron/commit/04d7061e17f35b52c3abdde01a354c00d308e368)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)
* **cli:** ✨ doctor repo compares the declared issue Types ([#2550](https://github.com/theholocron/holocron/issues/2550)) ([1581680](https://github.com/theholocron/holocron/commit/15816804be33c5971cc5d8f4b3db18910fa52cbe)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)
* **cli:** ✨ retire the epic label now that Epic is a Type ([#2553](https://github.com/theholocron/holocron/issues/2553)) ([a63a61f](https://github.com/theholocron/holocron/commit/a63a61f65df05eb8b245569139d5f8a182df58fc)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)
* **cli:** ✨ setup makes the declared issue Types ([#2549](https://github.com/theholocron/holocron/issues/2549)) ([a11c42a](https://github.com/theholocron/holocron/commit/a11c42a211ef7788494154026450e5dfd6605f58)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)
* **config:** ✨ ⚙️ declare the organization's five issue Types ([#2551](https://github.com/theholocron/holocron/issues/2551)) ([934f6d2](https://github.com/theholocron/holocron/commit/934f6d2b259c2853eb766dbde0f708e0aac4ae58)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)
* **github:** ✨ read and write the organization's issue Types ([#2547](https://github.com/theholocron/holocron/issues/2547)) ([1ff702f](https://github.com/theholocron/holocron/commit/1ff702fd5d91066f7af2795ab3d83edf25ef1c7c)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)
* **skills:** ✨ say how to choose an issue Type ([#2552](https://github.com/theholocron/holocron/issues/2552)) ([aa736e7](https://github.com/theholocron/holocron/commit/aa736e795ed0342466f51a61503cd9348f8adce7)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)

### Documentation

* **sentinel:** 📝 spec for posting the ci aggregate from Sentinel ([#2542](https://github.com/theholocron/holocron/issues/2542)) ([ea48162](https://github.com/theholocron/holocron/commit/ea48162cb67497ef9830989f1521de9f2e9b09db)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)
* **specs:** 📚️ record final answers on issue Types token, setup and menu ([#2543](https://github.com/theholocron/holocron/issues/2543)) ([ced58fb](https://github.com/theholocron/holocron/commit/ced58fb48a34c498490e0dbfcc3f49a621d91da9)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)

## [5.0.0-alpha.518](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.517...v5.0.0-alpha.518) (2026-11-22)

### Chores

* **deps:** bump @tsconfig/node-lts from 24.0.1 to 26.0.1 ([#2395](https://github.com/theholocron/holocron/issues/2395)) ([557fb61](https://github.com/theholocron/holocron/commit/557fb6181cf332f8532ce5f6ffa7660623df2a59))

## [5.0.0-alpha.517](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.516...v5.0.0-alpha.517) (2026-11-22)

### Documentation

* **comlink:** 📝 name the prod layer and the full sync command ([#2540](https://github.com/theholocron/holocron/issues/2540)) ([d1a80b4](https://github.com/theholocron/holocron/commit/d1a80b4e8008583ef5ac2d965aa71ddc58341723)), closes [#1791](https://github.com/theholocron/holocron/issues/1791)

### Chores

* **deps:** bump typescript from 5.9.3 to 6.0.3 ([#2393](https://github.com/theholocron/holocron/issues/2393)) ([7510fca](https://github.com/theholocron/holocron/commit/7510fca64c44e23b10c1c0009dc0f1ba3c86a774))

## [5.0.0-alpha.516](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.515...v5.0.0-alpha.516) (2026-11-21)

### Features

* **notifications:** ✨ make the GitHub webhook for the Dependabot source in setup ([#2538](https://github.com/theholocron/holocron/issues/2538)) ([ca95baa](https://github.com/theholocron/holocron/commit/ca95baa6486c6976f222b78bb0092bb629a10d77))

## [5.0.0-alpha.515](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.514...v5.0.0-alpha.515) (2026-11-21)

### Features

* **notifications:** ✨ doctor reads a relay source back through the plugin it names ([#2534](https://github.com/theholocron/holocron/issues/2534)) ([c5ac124](https://github.com/theholocron/holocron/commit/c5ac1243ea593446ab9e323512ae58d78e17318a)), closes [#2523](https://github.com/theholocron/holocron/issues/2523)
* **notifications:** ✨ relay Sentinel's failed Vercel builds to [#alerts](https://github.com/theholocron/holocron/issues/alerts) ([#2536](https://github.com/theholocron/holocron/issues/2536)) ([6d72afa](https://github.com/theholocron/holocron/commit/6d72afac0d5930ed68ec0b8e53ade96392ec4d13)), closes [#2525](https://github.com/theholocron/holocron/issues/2525)
* **notifications:** ✨ setup loads the plugin a relay source names ([#2533](https://github.com/theholocron/holocron/issues/2533)) ([d273073](https://github.com/theholocron/holocron/commit/d273073ed07b9fe7afabe0c458322d0ec577a429)), closes [#2522](https://github.com/theholocron/holocron/issues/2522)
* **vercel:** ✨ declare the webhook permission of the Vercel token ([#2535](https://github.com/theholocron/holocron/issues/2535)) ([199be97](https://github.com/theholocron/holocron/commit/199be978183f5f9dda7b02eed28fccd02cbfcd3b)), closes [#2524](https://github.com/theholocron/holocron/issues/2524)

## [5.0.0-alpha.514](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.513...v5.0.0-alpha.514) (2026-11-21)

### Features

* **comlink:** relay Dependabot alert webhooks ([#2530](https://github.com/theholocron/holocron/issues/2530)) ([8e85bbc](https://github.com/theholocron/holocron/commit/8e85bbc109e4d37d35f76506cc8168c6a7955635)), closes [#1666](https://github.com/theholocron/holocron/issues/1666) [#2483](https://github.com/theholocron/holocron/issues/2483)
* **notifications:** ✨ a relay source can name its provider in the layout ([#2532](https://github.com/theholocron/holocron/issues/2532)) ([f26cfc5](https://github.com/theholocron/holocron/commit/f26cfc52743f47d32660234c29c166afaba9f484)), closes [#2522](https://github.com/theholocron/holocron/issues/2522) [#2523](https://github.com/theholocron/holocron/issues/2523) [#2521](https://github.com/theholocron/holocron/issues/2521)

## [5.0.0-alpha.513](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.512...v5.0.0-alpha.513) (2026-11-20)

### Bug Fixes

* **notifications:** 🐛 deploy the relay Worker before making a vendor webhook that tests its URL ([#2528](https://github.com/theholocron/holocron/issues/2528)) ([a46aa0f](https://github.com/theholocron/holocron/commit/a46aa0f7b0ab7d2eb0407e32dfaf703af15b584f)), closes [#2527](https://github.com/theholocron/holocron/issues/2527)

### Documentation

* **notifications:** 📚️ 📝 spec: a relay source can name its own provider ([#2526](https://github.com/theholocron/holocron/issues/2526)) ([000613e](https://github.com/theholocron/holocron/commit/000613e8bd3f0d5d54d352272a7893f640b9713d)), closes [#2519](https://github.com/theholocron/holocron/issues/2519)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2529](https://github.com/theholocron/holocron/issues/2529)) ([a1dc7f3](https://github.com/theholocron/holocron/commit/a1dc7f3ab596c2a5adabf3757faf93733821a18f))

## [5.0.0-alpha.512](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.511...v5.0.0-alpha.512) (2026-11-20)

### Features

* **notifications:** ✨ carry Cloudflare's alerts into [#alerts](https://github.com/theholocron/holocron/issues/alerts) through the Comlink relay ([#2518](https://github.com/theholocron/holocron/issues/2518)) ([9db220a](https://github.com/theholocron/holocron/commit/9db220a313604be36d65cfd791fa3b5b2f8f6f5f)), closes [#2465](https://github.com/theholocron/holocron/issues/2465)

## [5.0.0-alpha.511](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.510...v5.0.0-alpha.511) (2026-11-20)

### Features

* **cloudflare:** ✨ make the Cloudflare notification webhook for a relay source ([#2472](https://github.com/theholocron/holocron/issues/2472)) ([4bf1bb8](https://github.com/theholocron/holocron/commit/4bf1bb8f928c48c70d733f5fa39f04ad7c1b73ba)), closes [#1666](https://github.com/theholocron/holocron/issues/1666) [#2465](https://github.com/theholocron/holocron/issues/2465)

## [5.0.0-alpha.510](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.509...v5.0.0-alpha.510) (2026-11-20)

### Features

* **vercel:** ✨ make the Vercel webhook for a relay source ([#2470](https://github.com/theholocron/holocron/issues/2470)) ([9bcee98](https://github.com/theholocron/holocron/commit/9bcee98757049726f6cd75842e0aa2bfb795d894))

## [5.0.0-alpha.509](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.508...v5.0.0-alpha.509) (2026-11-20)

### Features

* **clerk:** ✨ report the manual Comlink relay source step as a todo ([#2471](https://github.com/theholocron/holocron/issues/2471)) ([a91be52](https://github.com/theholocron/holocron/commit/a91be52128249a6672fcd990a2cb9d4a25be3720)), closes [#1666](https://github.com/theholocron/holocron/issues/1666) [#2465](https://github.com/theholocron/holocron/issues/2465)
* **comlink:** ✨ add a Vercel deployment webhook source ([#2461](https://github.com/theholocron/holocron/issues/2461)) ([8496e94](https://github.com/theholocron/holocron/commit/8496e94da712f4ef28345461a010ca0670146bb1)), closes [#1666](https://github.com/theholocron/holocron/issues/1666)
* **comlink:** 📡 add the Doppler webhook source ([#2463](https://github.com/theholocron/holocron/issues/2463)) ([1cf6940](https://github.com/theholocron/holocron/commit/1cf694090283d854899ca11ef1d523520025c553)), closes [#1666](https://github.com/theholocron/holocron/issues/1666)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2517](https://github.com/theholocron/holocron/issues/2517)) ([9e4e7e3](https://github.com/theholocron/holocron/commit/9e4e7e3756f538f499ab49a8bf828937cc5a9fb3))

## [5.0.0-alpha.508](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.507...v5.0.0-alpha.508) (2026-11-20)

### Features

* **comlink:** ✨ relay Clerk webhooks (Svix signatures) ([#2464](https://github.com/theholocron/holocron/issues/2464)) ([5937ff7](https://github.com/theholocron/holocron/commit/5937ff71f26113b49365c15893159c4ebfb3b661)), closes [#1666](https://github.com/theholocron/holocron/issues/1666)

### Documentation

* **specs:** 📝 declare the organization's issue Types and create them ([#2515](https://github.com/theholocron/holocron/issues/2515)) ([32aeed4](https://github.com/theholocron/holocron/commit/32aeed447395883a0ee149d6d33be739f9161973)), closes [#2512](https://github.com/theholocron/holocron/issues/2512)

## [5.0.0-alpha.507](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.506...v5.0.0-alpha.507) (2026-11-20)

### Features

* **cli:** ✨ let update issue close as not planned ([#2508](https://github.com/theholocron/holocron/issues/2508)) ([f445e78](https://github.com/theholocron/holocron/commit/f445e781b95a355401d41995b3a7b1094240a0b0)), closes [#2504](https://github.com/theholocron/holocron/issues/2504)
* **comlink:** 📡 add a Cloudflare notifications source ([#2462](https://github.com/theholocron/holocron/issues/2462)) ([fcad513](https://github.com/theholocron/holocron/commit/fcad51385116397880ec6b99bc4e2e037042e10a)), closes [#1666](https://github.com/theholocron/holocron/issues/1666)
* **doppler:** ✨ make the Doppler webhook for a Comlink relay source ([#2469](https://github.com/theholocron/holocron/issues/2469)) ([f284131](https://github.com/theholocron/holocron/commit/f2841319615330165e792c2f0cd51b59ecb109b0)), closes [#1666](https://github.com/theholocron/holocron/issues/1666)
* **notifications:** ✨ automate the vendor side of Comlink relay sources ([#2468](https://github.com/theholocron/holocron/issues/2468)) ([2d5706e](https://github.com/theholocron/holocron/commit/2d5706efbe8a1571d4bdde023a324d561a247f82)), closes [#2465](https://github.com/theholocron/holocron/issues/2465) [#1666](https://github.com/theholocron/holocron/issues/1666) [#2465](https://github.com/theholocron/holocron/issues/2465)

### Bug Fixes

* **cli:** 🏷️ map the github and linear title scopes to area:plugins ([#2513](https://github.com/theholocron/holocron/issues/2513)) ([4b5e763](https://github.com/theholocron/holocron/commit/4b5e763000fd232641a6374ae282acbfa998be6e)), closes [#2510](https://github.com/theholocron/holocron/issues/2510)
* **cli:** 🐛 start work mirrors the issue's assignee and boards and links Refs with # ([#2509](https://github.com/theholocron/holocron/issues/2509)) ([25ca486](https://github.com/theholocron/holocron/commit/25ca486f490fd10c3ac0300d21f2a59cd90f8d0b)), closes [#N](https://github.com/theholocron/holocron/issues/N) [#2503](https://github.com/theholocron/holocron/issues/2503)

### Documentation

* **github:** 📚️ 📝 document the org permissions the issue-types backfill needs ([#2514](https://github.com/theholocron/holocron/issues/2514)) ([4aba474](https://github.com/theholocron/holocron/commit/4aba474aed01399dbd3e1158b7243f6eec47afb3)), closes [#2430](https://github.com/theholocron/holocron/issues/2430) [#2511](https://github.com/theholocron/holocron/issues/2511)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2516](https://github.com/theholocron/holocron/issues/2516)) ([a1c2827](https://github.com/theholocron/holocron/commit/a1c2827ce8e2ee3620b7b00e83db6d6d801aef3f))

## [5.0.0-alpha.506](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.505...v5.0.0-alpha.506) (2026-11-20)

### Features

* **github:** ✨ configure the backfill kind labels and repositories ([#2505](https://github.com/theholocron/holocron/issues/2505)) ([d8cf820](https://github.com/theholocron/holocron/commit/d8cf8208286cec9160d56ec3196dfadb901ff017))

### Bug Fixes

* **github:** 🐛 map the other kind labels to Task in the type backfill ([#2501](https://github.com/theholocron/holocron/issues/2501)) ([6f59d3e](https://github.com/theholocron/holocron/commit/6f59d3ee692d108646a1e37cbcd60a88a5dc2969)), closes [#2494](https://github.com/theholocron/holocron/issues/2494)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2507](https://github.com/theholocron/holocron/issues/2507)) ([a548f9c](https://github.com/theholocron/holocron/commit/a548f9c77820d2ca02cba55bd2c96c9d4491c986))

## [5.0.0-alpha.505](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.504...v5.0.0-alpha.505) (2026-11-20)

### Features

* **setup:** ✨ remove generated callers whose task is no longer configured ([#2490](https://github.com/theholocron/holocron/issues/2490)) ([4c87065](https://github.com/theholocron/holocron/commit/4c870652abfff877182c042ce1ccc04279669be6)), closes [#2466](https://github.com/theholocron/holocron/issues/2466)

## [5.0.0-alpha.504](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.503...v5.0.0-alpha.504) (2026-11-20)

### Features

* **cli:** carry the issue kind on IssueRecord so migrate and sync keep it ([#2491](https://github.com/theholocron/holocron/issues/2491)) ([3a758db](https://github.com/theholocron/holocron/commit/3a758dbeacac95d58af49cc9f1ca07d39d53160c)), closes [#2485](https://github.com/theholocron/holocron/issues/2485) [#2485](https://github.com/theholocron/holocron/issues/2485)
* **skills:** ✨ add work-effort skill for choosing --effort on new work and new issue ([#2488](https://github.com/theholocron/holocron/issues/2488)) ([0d48207](https://github.com/theholocron/holocron/commit/0d482070644860b76df3988e3931b9eca0420120)), closes [#2486](https://github.com/theholocron/holocron/issues/2486)

### Bug Fixes

* **github:** 🐛 make the issue-types report about items, and a refused field read a failure ([#2493](https://github.com/theholocron/holocron/issues/2493)) ([31614c8](https://github.com/theholocron/holocron/commit/31614c81f0e3d2894e9170398f5bf4e36aecd810)), closes [#2492](https://github.com/theholocron/holocron/issues/2492)

### Documentation

* **specs:** 📚️ record final answers to the area labels and work commands specs ([#2497](https://github.com/theholocron/holocron/issues/2497)) ([47b9fa8](https://github.com/theholocron/holocron/commit/47b9fa80c6d4218342069bbdea771f757a8256ca)), closes [#2429](https://github.com/theholocron/holocron/issues/2429) [#2430](https://github.com/theholocron/holocron/issues/2430)

### Chores

* **cli:** 🔧 add the epic label to the canonical labels setup syncs ([#2489](https://github.com/theholocron/holocron/issues/2489)) ([eba3526](https://github.com/theholocron/holocron/commit/eba3526c58c18c4ca9cfb6d638a87547c3338a44)), closes [#2484](https://github.com/theholocron/holocron/issues/2484)
* **specs:** 🔧 🔄 sync spec discussions ([#2498](https://github.com/theholocron/holocron/issues/2498)) ([4d2145f](https://github.com/theholocron/holocron/commit/4d2145f77138f6f8a9c503858dcc6867f20c7dcb))

## [5.0.0-alpha.503](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.502...v5.0.0-alpha.503) (2026-11-20)

### Features

* **cli:** ✨ declare area labels, make them in setup and check them in doctor repo ([#2473](https://github.com/theholocron/holocron/issues/2473)) ([54c9998](https://github.com/theholocron/holocron/commit/54c99984a0bc815a19ceda4cd6adf823aebf7f8b)), closes [#2430](https://github.com/theholocron/holocron/issues/2430)
* **github:** ✨ add probe github issue-types, the dry-run-first backfill of Type and area labels ([#2475](https://github.com/theholocron/holocron/issues/2475)) ([e321003](https://github.com/theholocron/holocron/commit/e32100354104f2be5b119e0bbd7ecd4ab4d257a6)), closes [#2430](https://github.com/theholocron/holocron/issues/2430)
* **sentinel:** ✨ add area-labels action for pull requests and issues ([#2474](https://github.com/theholocron/holocron/issues/2474)) ([ebd1e2e](https://github.com/theholocron/holocron/commit/ebd1e2e24e92f30c9222a6111c6213fb1bc9db47)), closes [#2430](https://github.com/theholocron/holocron/issues/2430)

## [5.0.0-alpha.502](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.501...v5.0.0-alpha.502) (2026-11-20)

### Features

* **cli:** ✨ add update work to keep issue, pull request and board in step ([#2454](https://github.com/theholocron/holocron/issues/2454)) ([1b6b93d](https://github.com/theholocron/holocron/commit/1b6b93d8b3f7f653848fe97f662d2446877e18f8)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)
* **issues:** ✨ new issue and update issue carry every issue field ([#2446](https://github.com/theholocron/holocron/issues/2446)) ([b62c17a](https://github.com/theholocron/holocron/commit/b62c17ab9d9a0525e97f0155d13cc410b83e25f3)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)
* **source:** add pull request create, update and mark-ready methods ([#2445](https://github.com/theholocron/holocron/issues/2445)) ([a67612b](https://github.com/theholocron/holocron/commit/a67612b0dab0ab95b8415425c05a6e58d66e4518)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)
* **sync:** 🧹 remove generated thin callers whose task is no longer configured ([#2460](https://github.com/theholocron/holocron/issues/2460)) ([f8badae](https://github.com/theholocron/holocron/commit/f8badae90c10947f1104531dc27298afbdc0b87d)), closes [#2338](https://github.com/theholocron/holocron/issues/2338) [#2332](https://github.com/theholocron/holocron/issues/2332) [#2338](https://github.com/theholocron/holocron/issues/2338)
* **work:** ✨ add close work: ready the pull request, clean up, abandon ([#2457](https://github.com/theholocron/holocron/issues/2457)) ([a8525f0](https://github.com/theholocron/holocron/commit/a8525f08671dd887a3e60fe7b843bd23850e9dba)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)
* **work:** ✨ add new work, an issue with every field and a spec stub ([#2451](https://github.com/theholocron/holocron/issues/2451)) ([a3af403](https://github.com/theholocron/holocron/commit/a3af40342dc980626ff4eb47da964697b58c1c63)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)
* **work:** ✨ add start work with branch, worktree, first commit and draft PR ([#2448](https://github.com/theholocron/holocron/issues/2448)) ([36d7aae](https://github.com/theholocron/holocron/commit/36d7aae17ab25de4fcb89de22a7cef475d2d8855)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)

### Documentation

* 🌐 record Cloudflare as the registrar for theholocron.dev ([#2458](https://github.com/theholocron/holocron/issues/2458)) ([b4639c2](https://github.com/theholocron/holocron/commit/b4639c2df97ac05ceb395936d210caa41f90c8ba)), closes [#1571](https://github.com/theholocron/holocron/issues/1571)

## [5.0.0-alpha.501](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.500...v5.0.0-alpha.501) (2026-11-20)

### Bug Fixes

* **ci:** 🐛 install a pinned gitleaks so the required scan runs ([#2453](https://github.com/theholocron/holocron/issues/2453)) ([1be1844](https://github.com/theholocron/holocron/commit/1be1844e70465f878fa5d2633bc26f70547f3419)), closes [#2452](https://github.com/theholocron/holocron/issues/2452)

## [5.0.0-alpha.500](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.499...v5.0.0-alpha.500) (2026-11-20)

### Features

* **notifications:** ✨ use server emoji on the prs forum tags ([#2450](https://github.com/theholocron/holocron/issues/2450)) ([da33372](https://github.com/theholocron/holocron/commit/da33372ae1829bbec6481c6156c11aa2b2b86dfd)), closes [#2412](https://github.com/theholocron/holocron/issues/2412)

## [5.0.0-alpha.499](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.498...v5.0.0-alpha.499) (2026-11-20)

### Features

* **notifications:** ✨ 😀 replace a server emoji whose picture changed in setup notifications ([#2443](https://github.com/theholocron/holocron/issues/2443)) ([f1d1b3d](https://github.com/theholocron/holocron/commit/f1d1b3df3398c06f033fb443bb91a8bb8bcf3395)), closes [#2412](https://github.com/theholocron/holocron/issues/2412)

## [5.0.0-alpha.498](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.497...v5.0.0-alpha.498) (2026-11-19)

### Features

* **notifications:** ✨ 🎨 add the seven 16px-only git icons as server emoji ([#2441](https://github.com/theholocron/holocron/issues/2441)) ([49454af](https://github.com/theholocron/holocron/commit/49454af83788a95853d3ce81a593ee893c5948b6)), closes [#2412](https://github.com/theholocron/holocron/issues/2412)

### Documentation

* **specs:** 📚️ 📝 record the work-commands decisions and area labels ([#2440](https://github.com/theholocron/holocron/issues/2440)) ([7f653e9](https://github.com/theholocron/holocron/commit/7f653e9e7c82f9e7aeb1872fb249dcce11cde40e))
* **specs:** 📝 record the maintainer's answers in the area labels spec ([#2439](https://github.com/theholocron/holocron/issues/2439)) ([c5275fb](https://github.com/theholocron/holocron/commit/c5275fb11f6906e2931dcb5c76e28da9934582e1))

## [5.0.0-alpha.497](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.496...v5.0.0-alpha.497) (2026-11-19)

### Features

* **notifications:** ✨ 🎨 colour the developer emoji and keep their SVG sources ([#2438](https://github.com/theholocron/holocron/issues/2438)) ([e827361](https://github.com/theholocron/holocron/commit/e82736136100c00d03b2a19fdf96eb527daf2909)), closes [#2412](https://github.com/theholocron/holocron/issues/2412)

### Documentation

* **specs:** 📚️ 📝 work commands for the life of one piece of work ([#2433](https://github.com/theholocron/holocron/issues/2433)) ([e48f2e9](https://github.com/theholocron/holocron/commit/e48f2e980d8165f40f1a0c9f6a55c848df170ae7)), closes [#2429](https://github.com/theholocron/holocron/issues/2429)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2436](https://github.com/theholocron/holocron/issues/2436)) ([c72f12c](https://github.com/theholocron/holocron/commit/c72f12c4759b25fabc26a94bb22998a38f39d772))
* **specs:** 🔧 🔄 sync spec discussions ([#2437](https://github.com/theholocron/holocron/issues/2437)) ([1db06d0](https://github.com/theholocron/holocron/commit/1db06d0a4e4f0da8270a8523b571f91a079d3bb6))

## [5.0.0-alpha.496](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.495...v5.0.0-alpha.496) (2026-11-19)

### Bug Fixes

* **notifications:** 🐛 restore the emoji PNGs the editorconfig auto-fix corrupted ([#2434](https://github.com/theholocron/holocron/issues/2434)) ([37b55a9](https://github.com/theholocron/holocron/commit/37b55a9c5ed54a66113d5e1c372ca42d2fdca5e9))

### Documentation

* **specs:** 📚️ 📝 design the area labels, issue Type and label backfill ([#2432](https://github.com/theholocron/holocron/issues/2432)) ([fb2866b](https://github.com/theholocron/holocron/commit/fb2866b998ac399f0cf982c321eb6ed1b3e0cf20)), closes [#2430](https://github.com/theholocron/holocron/issues/2430)
* **specs:** 📚️ 📝 draft the spec for mirroring status page incidents to Discord ([#2428](https://github.com/theholocron/holocron/issues/2428)) ([7c919c6](https://github.com/theholocron/holocron/commit/7c919c6846d6b8720ec6f8f6b57536c751fe9b8e)), closes [#2366](https://github.com/theholocron/holocron/issues/2366)
* **specs:** 📚️ 📝 draft the spec for Sentinel posting the ci aggregate check ([#2427](https://github.com/theholocron/holocron/issues/2427)) ([cd4b1a5](https://github.com/theholocron/holocron/commit/cd4b1a544e4af8dd5f851b612617f56c1f15e593)), closes [#2426](https://github.com/theholocron/holocron/issues/2426)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2435](https://github.com/theholocron/holocron/issues/2435)) ([ca6078a](https://github.com/theholocron/holocron/commit/ca6078a33888aa96b90df7350c7c5d2dfbed6700))

## [5.0.0-alpha.495](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.494...v5.0.0-alpha.495) (2026-11-19)

### Features

* **notifications:** 🎨 add the Octicons git icons as server emoji ([#2425](https://github.com/theholocron/holocron/issues/2425)) ([94b49b7](https://github.com/theholocron/holocron/commit/94b49b7677af69429ab99f17927955233e8ec3d6)), closes [#2412](https://github.com/theholocron/holocron/issues/2412) [#2412](https://github.com/theholocron/holocron/issues/2412)

## [5.0.0-alpha.494](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.493...v5.0.0-alpha.494) (2026-11-19)

### Bug Fixes

* **lint:** 🐛 leave binary images out of the editorconfig check ([#2431](https://github.com/theholocron/holocron/issues/2431)) ([68fc29d](https://github.com/theholocron/holocron/commit/68fc29d3c239e2bbcf9a4d1bf42486cf1a55de24))

## [5.0.0-alpha.493](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.492...v5.0.0-alpha.493) (2026-11-19)

### Bug Fixes

* **deploy:** 🐛 🔁 retry a Vercel deployment that fails npm install right after a release ([#2423](https://github.com/theholocron/holocron/issues/2423)) ([385b9d9](https://github.com/theholocron/holocron/commit/385b9d9995833f3d29a72d5c19cf8e3afa02d750)), closes [#2406](https://github.com/theholocron/holocron/issues/2406)

### Documentation

* **specs:** 📚️ 📝 archive the affected root dependencies spec with its answers ([#2424](https://github.com/theholocron/holocron/issues/2424)) ([6f71c31](https://github.com/theholocron/holocron/commit/6f71c317615387801063bf3e48b1772454253308)), closes [#2407](https://github.com/theholocron/holocron/issues/2407)
* **specs:** 📚️ 📝 archive the board status automation spec ([#2420](https://github.com/theholocron/holocron/issues/2420)) ([0f0c853](https://github.com/theholocron/holocron/commit/0f0c8538f1878848e143333422eeb89da969b8db))

### Chores

* **ci:** 🔧 👷 link the root's workspace packages so a change does not select every package ([#2422](https://github.com/theholocron/holocron/issues/2422)) ([4a20156](https://github.com/theholocron/holocron/commit/4a20156faabd477a94a561e735ceabf05cdf9760)), closes [#2407](https://github.com/theholocron/holocron/issues/2407) [#1202](https://github.com/theholocron/holocron/issues/1202)

## [5.0.0-alpha.492](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.491...v5.0.0-alpha.492) (2026-11-18)

### Bug Fixes

* **github:** 🐛 read board items' pull requests in a second step, and say each GraphQL error once ([#2416](https://github.com/theholocron/holocron/issues/2416)) ([2d9031a](https://github.com/theholocron/holocron/commit/2d9031aadf3acad50816e1e981fbc9153d2c5e3c)), closes [#2388](https://github.com/theholocron/holocron/issues/2388)

### Documentation

* **specs:** 📚️ 📝 archive the Sentinel CI runner spec ([#2413](https://github.com/theholocron/holocron/issues/2413)) ([7f4cc85](https://github.com/theholocron/holocron/commit/7f4cc857dfe5b7046b138b9315c3fe2b26f56aef)), closes [#769](https://github.com/theholocron/holocron/issues/769)
* **specs:** 📚️ 📝 archive the Sentinel deploy architecture spec ([#2415](https://github.com/theholocron/holocron/issues/2415)) ([7ffc605](https://github.com/theholocron/holocron/commit/7ffc605da6bf626d8c4d247b0754cd51033bd5ce)), closes [#945](https://github.com/theholocron/holocron/issues/945)
* **specs:** 📚️ 📝 archive the Sentinel enforcement spec ([#2414](https://github.com/theholocron/holocron/issues/2414)) ([bddb4fa](https://github.com/theholocron/holocron/commit/bddb4fa6adb12975f2c3ea3cac0ba09ce395260c)), closes [#769](https://github.com/theholocron/holocron/issues/769)
* **specs:** 📝 spec how the root's dependencies make every package affected ([#2417](https://github.com/theholocron/holocron/issues/2417)) ([e7d1410](https://github.com/theholocron/holocron/commit/e7d141042e91cd7c47965bd4182334119e177137)), closes [#2407](https://github.com/theholocron/holocron/issues/2407) [#1202](https://github.com/theholocron/holocron/issues/1202)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2418](https://github.com/theholocron/holocron/issues/2418)) ([008af91](https://github.com/theholocron/holocron/commit/008af917efe460191095c46189440ca208f637c2))

## [5.0.0-alpha.491](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.490...v5.0.0-alpha.491) (2026-11-18)

### Features

* **notifications:** 🎨 custom server emoji for a forum's default and starter reactions ([#2409](https://github.com/theholocron/holocron/issues/2409)) ([285da03](https://github.com/theholocron/holocron/commit/285da0319ae75ce8bb16ac118cd15501f5ad0088)), closes [#2035](https://github.com/theholocron/holocron/issues/2035)

### Documentation

* **specs:** 📚️ 📝 settle the Sentinel check names spec as accepted ([#2411](https://github.com/theholocron/holocron/issues/2411)) ([1d1dd79](https://github.com/theholocron/holocron/commit/1d1dd79dcf9b0f7dfde9abc1489caa335143978e)), closes [#2036](https://github.com/theholocron/holocron/issues/2036)
* **specs:** 📝 decide the open questions of the flat task vocabulary spec ([#2410](https://github.com/theholocron/holocron/issues/2410)) ([1f600b6](https://github.com/theholocron/holocron/commit/1f600b62787f64d7b0de650e6faa8bab0b15155d)), closes [#1262](https://github.com/theholocron/holocron/issues/1262) [#1478](https://github.com/theholocron/holocron/issues/1478)

## [5.0.0-alpha.490](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.489...v5.0.0-alpha.490) (2026-11-18)

### Features

* **cli:** ✨ reconcile project sets In Progress and In Review from the pull request ([#2404](https://github.com/theholocron/holocron/issues/2404)) ([cfc46d6](https://github.com/theholocron/holocron/commit/cfc46d68169cf1314fb38234f5f8fb1b41e11c4f)), closes [#2388](https://github.com/theholocron/holocron/issues/2388)
* **sentinel:** ✨ board status follows the pull request ([#2405](https://github.com/theholocron/holocron/issues/2405)) ([72a7cd7](https://github.com/theholocron/holocron/commit/72a7cd7f6dd6745aeb6eaabdee4b2ee0cf420ca5)), closes [#2388](https://github.com/theholocron/holocron/issues/2388)

### Documentation

* **specs:** 📝 decide eight open questions of the affected-ci spec ([#2408](https://github.com/theholocron/holocron/issues/2408)) ([2fad79c](https://github.com/theholocron/holocron/commit/2fad79c68cb8c8a2c0d66139489641960830c7fd)), closes [#1202](https://github.com/theholocron/holocron/issues/1202) [#2407](https://github.com/theholocron/holocron/issues/2407)

## [5.0.0-alpha.489](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.488...v5.0.0-alpha.489) (2026-11-18)

### Features

* **ci:** ✨ 🚀 republish what npm lacks for an existing tag from a manual release run ([#2398](https://github.com/theholocron/holocron/issues/2398)) ([1702225](https://github.com/theholocron/holocron/commit/170222571dccf17f1abeb356d0b9cee6e17554ee)), closes [#1387](https://github.com/theholocron/holocron/issues/1387)

### Documentation

* **agents:** 📚️ 📋️ add the board status rules to the org agent contract ([#2403](https://github.com/theholocron/holocron/issues/2403)) ([6532119](https://github.com/theholocron/holocron/commit/6532119fa95c0497a2d725235230dd05ff22d07f)), closes [#2388](https://github.com/theholocron/holocron/issues/2388)

## [5.0.0-alpha.488](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.487...v5.0.0-alpha.488) (2026-11-18)

### Features

* **cli:** ✨ 📋️ holocron project status sets an issue's board status by its key ([#2402](https://github.com/theholocron/holocron/issues/2402)) ([77c4753](https://github.com/theholocron/holocron/commit/77c47535f7e04a5d584d9d758728fb17ad852fc7)), closes [#2388](https://github.com/theholocron/holocron/issues/2388)
* **cli:** ✨ add the review status category and planPullRequestStatus ([#2400](https://github.com/theholocron/holocron/issues/2400)) ([9bba57a](https://github.com/theholocron/holocron/commit/9bba57afa05b26cc922cab4b4079404e46c9093d)), closes [#2388](https://github.com/theholocron/holocron/issues/2388)

### Documentation

* **specs:** 📝 decide three open questions of the ideas vault spec ([#2389](https://github.com/theholocron/holocron/issues/2389)) ([3f005f9](https://github.com/theholocron/holocron/commit/3f005f972d569c2c73c96484af2288728d5b8821)), closes [#1994](https://github.com/theholocron/holocron/issues/1994)
* **specs:** 📝 spec an In Review status and board statuses that follow the pull request ([#2396](https://github.com/theholocron/holocron/issues/2396)) ([aca1308](https://github.com/theholocron/holocron/commit/aca130855623bd858c475c25e77ff912d7db10b8)), closes [#2388](https://github.com/theholocron/holocron/issues/2388)

### Chores

* **deps:** bump the all-actions group across 3 directories with 3 updates ([#2399](https://github.com/theholocron/holocron/issues/2399)) ([4f73202](https://github.com/theholocron/holocron/commit/4f73202ba3490549a38049def21f7a6b2979df28))
* **specs:** 🔧 🔄 sync spec discussions ([#2401](https://github.com/theholocron/holocron/issues/2401)) ([957f2a7](https://github.com/theholocron/holocron/commit/957f2a76fd78281eff436e9c4bd96971e77c94f7))

## [5.0.0-alpha.487](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.486...v5.0.0-alpha.487) (2026-11-18)

### Bug Fixes

* **cli:** 🐛 🚀 publish package keeps going after a failure and retries a sigstore 409 ([#2386](https://github.com/theholocron/holocron/issues/2386)) ([17d514a](https://github.com/theholocron/holocron/commit/17d514aea271704e9f211ae97ab6b13ce6b25812)), closes [#1387](https://github.com/theholocron/holocron/issues/1387)

### Documentation

* **specs:** 📚️ 📝 settle the observability adapters spec, waiting on its first consumer ([#2390](https://github.com/theholocron/holocron/issues/2390)) ([1450bde](https://github.com/theholocron/holocron/commit/1450bde75220d21181c3a7b307a051f81d0bff33)), closes [#637](https://github.com/theholocron/holocron/issues/637)
* **specs:** 📚️ 📝 settle the private directory spec, three questions answered ([#2387](https://github.com/theholocron/holocron/issues/2387)) ([715b6ef](https://github.com/theholocron/holocron/commit/715b6efcd8f9d3611502eadcc01f153b3212222d)), closes [#2078](https://github.com/theholocron/holocron/issues/2078)
* **specs:** 📚️ 📝 settle the specs whose work shipped and whose questions are answered ([#2385](https://github.com/theholocron/holocron/issues/2385)) ([e39d38e](https://github.com/theholocron/holocron/commit/e39d38e7e0ef831e947673a00fe8abe9e7fb4e09)), closes [#1110](https://github.com/theholocron/holocron/issues/1110) [#1458](https://github.com/theholocron/holocron/issues/1458) [#1599](https://github.com/theholocron/holocron/issues/1599) [#1533](https://github.com/theholocron/holocron/issues/1533) [#2149](https://github.com/theholocron/holocron/issues/2149) [#1595](https://github.com/theholocron/holocron/issues/1595) [#2352](https://github.com/theholocron/holocron/issues/2352) [#2365](https://github.com/theholocron/holocron/issues/2365) [#2322](https://github.com/theholocron/holocron/issues/2322) [#493](https://github.com/theholocron/holocron/issues/493) [#2189](https://github.com/theholocron/holocron/issues/2189)
* **specs:** 📦 archive the kyber spec, its rollout shipped ([#2384](https://github.com/theholocron/holocron/issues/2384)) ([401beee](https://github.com/theholocron/holocron/commit/401beee5addc6935b5a2605824313bfab27380ef)), closes [#1727](https://github.com/theholocron/holocron/issues/1727)

### Chores

* **deps:** bump editorconfig from 3.0.2 to 4.0.1 ([#2394](https://github.com/theholocron/holocron/issues/2394)) ([21bb799](https://github.com/theholocron/holocron/commit/21bb799d321d3db0aca47d6e41230229647e6700))
* **deps:** bump googleapis from 188.0.0 to 190.0.0 ([#2392](https://github.com/theholocron/holocron/issues/2392)) ([a22665c](https://github.com/theholocron/holocron/commit/a22665c24bed590fa5d12c1bf5b7999aacbeb9f4))
* **deps:** bump the all-dependencies group with 7 updates ([#2391](https://github.com/theholocron/holocron/issues/2391)) ([b43a921](https://github.com/theholocron/holocron/commit/b43a921aa8241448d0280d82746e36b8a7c5dcaf))

## [5.0.0-alpha.486](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.485...v5.0.0-alpha.486) (2026-11-18)

### Features

* **cli:** ✨ 🩺 doctor monitoring names a check that no config declares ([#2380](https://github.com/theholocron/holocron/issues/2380)) ([a2bcb22](https://github.com/theholocron/holocron/commit/a2bcb2264322fae9493e61573361353dd0b87861)), closes [#2365](https://github.com/theholocron/holocron/issues/2365)

## [5.0.0-alpha.485](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.484...v5.0.0-alpha.485) (2026-11-18)

### Bug Fixes

* **monitoring:** 🐛 use a JPEG for the Checkly logo, which does not take WebP ([#2381](https://github.com/theholocron/holocron/issues/2381)) ([4e98ba9](https://github.com/theholocron/holocron/commit/4e98ba94154bf0c00ad6d5245964273f3b40c71e))

### Documentation

* **specs:** 📚️ 📝 archive the monitoring spec, its work shipped ([#2382](https://github.com/theholocron/holocron/issues/2382)) ([edf4361](https://github.com/theholocron/holocron/commit/edf4361379746812a467cb8df0d3017b4250d5a2)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)

## [5.0.0-alpha.484](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.483...v5.0.0-alpha.484) (2026-11-18)

### Features

* **bruno:** 🧭 open requests loads each layer you name, so each environment uses its own secret ([#2378](https://github.com/theholocron/holocron/issues/2378)) ([3bd3f19](https://github.com/theholocron/holocron/commit/3bd3f199f9dab80fd9a93f0eab5d02f6f17b4cc4)), closes [#2322](https://github.com/theholocron/holocron/issues/2322) [#2377](https://github.com/theholocron/holocron/issues/2377) [#2377](https://github.com/theholocron/holocron/issues/2377)
* **cli:** 🩺 doctor workers, check the declared Workers and deployment projects ([#2370](https://github.com/theholocron/holocron/issues/2370)) ([ba80c34](https://github.com/theholocron/holocron/commit/ba80c3411c6fb9a2990a7de2acf9239ec2a260ad)), closes [#1563](https://github.com/theholocron/holocron/issues/1563) [#1563](https://github.com/theholocron/holocron/issues/1563)

### Documentation

* **specs:** 📚️ 📝 doctor monitoring names a check that no config declares ([#2376](https://github.com/theholocron/holocron/issues/2376)) ([fe1fb19](https://github.com/theholocron/holocron/commit/fe1fb19ffee3ac59d21ee5b12251b406df6437bc)), closes [#2365](https://github.com/theholocron/holocron/issues/2365)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2379](https://github.com/theholocron/holocron/issues/2379)) ([7551e26](https://github.com/theholocron/holocron/commit/7551e265fb0908b2578c60f750d53e85ae89bed3))

## [5.0.0-alpha.483](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.482...v5.0.0-alpha.483) (2026-11-18)

### Features

* **cli:** 🩺 doctor errors, check the Sentry org, projects and alert rules ([#2369](https://github.com/theholocron/holocron/issues/2369)) ([beb7c4b](https://github.com/theholocron/holocron/commit/beb7c4b517071b1a0907d0b014d2ce0ccf17e51e))
* **monitoring:** ✨ declare the logo, favicon and link of the dashboard and status page ([#2375](https://github.com/theholocron/holocron/issues/2375)) ([2546fe7](https://github.com/theholocron/holocron/commit/2546fe707c3fc14956580c86481e23ba7fca7b2e))

## [5.0.0-alpha.482](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.481...v5.0.0-alpha.482) (2026-11-18)

### Features

* **bruno:** ✨ fill a request collection's secrets from the layer's 1Password Environment ([#2351](https://github.com/theholocron/holocron/issues/2351)) ([3cb3eee](https://github.com/theholocron/holocron/commit/3cb3eeeebcb788c92768baf76075c299a1f92767)), closes [#2322](https://github.com/theholocron/holocron/issues/2322) [#2322](https://github.com/theholocron/holocron/issues/2322)

## [5.0.0-alpha.481](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.480...v5.0.0-alpha.481) (2026-11-18)

### Features

* **cli:** 🩺 doctor wiki, check the Fern site, domain and published pages ([#2368](https://github.com/theholocron/holocron/issues/2368)) ([dae04fc](https://github.com/theholocron/holocron/commit/dae04fcd336320c3d538d1ad70fa8a0ca6fa8339)), closes [#1560](https://github.com/theholocron/holocron/issues/1560) [#1560](https://github.com/theholocron/holocron/issues/1560)

### Refactoring

* **monitoring:** ♻️ move the monitoring declaration to .holocron/monitoring.ts ([#2373](https://github.com/theholocron/holocron/issues/2373)) ([6751ac0](https://github.com/theholocron/holocron/commit/6751ac091be699d434fe85c074e6a2fcaa7f390c)), closes [#2372](https://github.com/theholocron/holocron/issues/2372)

## [5.0.0-alpha.480](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.479...v5.0.0-alpha.480) (2026-11-18)

### Features

* **monitoring:** ✨ declare a logo, a favicon and a link on a dashboard and a status page ([#2374](https://github.com/theholocron/holocron/issues/2374)) ([7170ddf](https://github.com/theholocron/holocron/commit/7170ddf798d9667306d243e512975e8ede5d0ed8)), closes [#2355](https://github.com/theholocron/holocron/issues/2355)

## [5.0.0-alpha.479](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.478...v5.0.0-alpha.479) (2026-11-18)

### Features

* **monitoring:** ✨ 📈 ping a heartbeat from the scheduled workflows ([#2363](https://github.com/theholocron/holocron/issues/2363)) ([1d43fa3](https://github.com/theholocron/holocron/commit/1d43fa35f4269c1872acbdefb599f3b4e20cb7bd)), closes [#2359](https://github.com/theholocron/holocron/issues/2359) [#2302](https://github.com/theholocron/holocron/issues/2302)

## [5.0.0-alpha.478](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.477...v5.0.0-alpha.478) (2026-11-18)

### Features

* **cli:** ✨ holocron new issue: take a body file, assignees and report what a tracker drops ([#2362](https://github.com/theholocron/holocron/issues/2362)) ([7f01645](https://github.com/theholocron/holocron/commit/7f016458a9320de7b59b869ebfccd096a086097d)), closes [#2358](https://github.com/theholocron/holocron/issues/2358)

### Bug Fixes

* **logs:** 🐛 doctor logs probes the token with the CLI's dataset and reads a 403 as not visible ([#2360](https://github.com/theholocron/holocron/issues/2360)) ([63083c1](https://github.com/theholocron/holocron/commit/63083c13dedf094bc1edf576dc917af79e056631)), closes [#2357](https://github.com/theholocron/holocron/issues/2357)

### Documentation

* **specs:** 📚️ 📝 settle the Bruno, monitoring and Sentinel roles specs ([#2361](https://github.com/theholocron/holocron/issues/2361)) ([b20ab02](https://github.com/theholocron/holocron/commit/b20ab02e1dd74eb7ec20dc475f1e6808d19a1b3d)), closes [#2302](https://github.com/theholocron/holocron/issues/2302) [#2276](https://github.com/theholocron/holocron/issues/2276) [#2263](https://github.com/theholocron/holocron/issues/2263)

### Chores

* add in domains ([#2367](https://github.com/theholocron/holocron/issues/2367)) ([c8a3f17](https://github.com/theholocron/holocron/commit/c8a3f17082f503dcf8a3e69023d641c78f84ac5f))

## [5.0.0-alpha.477](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.476...v5.0.0-alpha.477) (2026-11-18)

### Features

* **dns:** ✨ holocron new domain: take a DNS record, make it, keep it in .holocron ([#2347](https://github.com/theholocron/holocron/issues/2347)) ([16e42a5](https://github.com/theholocron/holocron/commit/16e42a59e225fb6bf440daef334d811da4c72eca)), closes [#2352](https://github.com/theholocron/holocron/issues/2352)

## [5.0.0-alpha.476](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.475...v5.0.0-alpha.476) (2026-11-18)

### Bug Fixes

* **deploy:** 🐛 🔒️ tag a deploy in its own step, so the deploy script holds no write token ([#2353](https://github.com/theholocron/holocron/issues/2353)) ([a8e5445](https://github.com/theholocron/holocron/commit/a8e5445181882bad2f030ea6a31a7cdd8435c407)), closes [#2330](https://github.com/theholocron/holocron/issues/2330)

## [5.0.0-alpha.475](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.474...v5.0.0-alpha.475) (2026-11-18)

### Bug Fixes

* **monitoring:** 🐛 send a status page update again without theme colours when the plan refuses CSS ([#2349](https://github.com/theholocron/holocron/issues/2349)) ([5368e0c](https://github.com/theholocron/holocron/commit/5368e0cd8b884a2a15ae7a09ef24ddc52a275a06)), closes [#2348](https://github.com/theholocron/holocron/issues/2348)
* **monitoring:** 🐛 use the repo description for the dashboard ([#2350](https://github.com/theholocron/holocron/issues/2350)) ([b3de418](https://github.com/theholocron/holocron/commit/b3de4185b3aecd2edee86869ccf3ad447578ae7a)), closes [#2339](https://github.com/theholocron/holocron/issues/2339)

### Documentation

* **specs:** 📚️ 📝 holocron new domain, a DNS record taken, made and kept ([#2354](https://github.com/theholocron/holocron/issues/2354)) ([8994ac0](https://github.com/theholocron/holocron/commit/8994ac03c2a609f354f0b289eb4f890942a656aa)), closes [#2352](https://github.com/theholocron/holocron/issues/2352)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2356](https://github.com/theholocron/holocron/issues/2356)) ([18d4b3a](https://github.com/theholocron/holocron/commit/18d4b3ac9323f95de51566aa240f922333854719))

## [5.0.0-alpha.474](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.473...v5.0.0-alpha.474) (2026-11-18)

### Features

* **cli:** ✨ add doctor releases to find a release tag npm never received ([#2333](https://github.com/theholocron/holocron/issues/2333)) ([58af070](https://github.com/theholocron/holocron/commit/58af070514a1bb3d0f9690c29e054da092787337)), closes [#2329](https://github.com/theholocron/holocron/issues/2329) [#2329](https://github.com/theholocron/holocron/issues/2329)

## [5.0.0-alpha.473](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.472...v5.0.0-alpha.473) (2026-11-18)

### Features

* **monitoring:** ✨ declare a status page's footer, policy links and support link ([#2345](https://github.com/theholocron/holocron/issues/2345)) ([7183e87](https://github.com/theholocron/holocron/commit/7183e87038b3d66f2633503a93ccb6bcb0f1c193)), closes [#2344](https://github.com/theholocron/holocron/issues/2344)

### Bug Fixes

* **monitoring:** 🐛 read an empty assertion property from Checkly as none ([#2343](https://github.com/theholocron/holocron/issues/2343)) ([1bc78f2](https://github.com/theholocron/holocron/commit/1bc78f23fa0c4a308404e1be8ac2bbfb914147ef)), closes [#2342](https://github.com/theholocron/holocron/issues/2342)

## [5.0.0-alpha.472](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.471...v5.0.0-alpha.472) (2026-11-18)

### Bug Fixes

* **deploy:** 🐛 let a later release recover a missed deploy ([#2334](https://github.com/theholocron/holocron/issues/2334)) ([63b470e](https://github.com/theholocron/holocron/commit/63b470ef39a03c21872c5f3a8d241514bbbdf1b7)), closes [#2330](https://github.com/theholocron/holocron/issues/2330)
* **monitoring:** 🐛 declare the dashboard's description and domain in the root config ([#2340](https://github.com/theholocron/holocron/issues/2340)) ([5173305](https://github.com/theholocron/holocron/commit/5173305b62bffa877bc4756fdd3ae6ff41378dff)), closes [#2339](https://github.com/theholocron/holocron/issues/2339)
* **sentinel:** 🐛 answer GitHub's ping as handled ([#2341](https://github.com/theholocron/holocron/issues/2341)) ([4c312e6](https://github.com/theholocron/holocron/commit/4c312e6ae49554e116022d3df5e26ea917c1b913))

## [5.0.0-alpha.471](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.470...v5.0.0-alpha.471) (2026-11-18)

### Bug Fixes

* **setup:** 🐛 call the DSN push 'set secret', not 'new secret' ([#2336](https://github.com/theholocron/holocron/issues/2336)) ([9a50d6e](https://github.com/theholocron/holocron/commit/9a50d6e422d887a6a73cfbf49afe2cafef51c968))

### Documentation

* **monitoring:** 📚️ 📝 a status page is served at <slug>.checkly-status-page.com ([#2337](https://github.com/theholocron/holocron/issues/2337)) ([1ce4b11](https://github.com/theholocron/holocron/commit/1ce4b11d683a0bf729271e44e74ce559724375f5))

## [5.0.0-alpha.470](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.469...v5.0.0-alpha.470) (2026-11-18)

### Features

* **monitoring:** ✨ add an automation option to a status page, for plans without it ([#2325](https://github.com/theholocron/holocron/issues/2325)) ([d0e2f07](https://github.com/theholocron/holocron/commit/d0e2f07f720edd1a7697302db8232876cc25815c)), closes [#2324](https://github.com/theholocron/holocron/issues/2324) [#2324](https://github.com/theholocron/holocron/issues/2324)

### Bug Fixes

* **bruno:** 🐛 sign the request body Bruno sends, not an empty .raw ([#2327](https://github.com/theholocron/holocron/issues/2327)) ([e213163](https://github.com/theholocron/holocron/commit/e213163f1341859dcce89a1d012aa4466fd95a60))

### Documentation

* **bruno:** 📝 spec for filling a collection's secrets from 1Password ([#2323](https://github.com/theholocron/holocron/issues/2323)) ([ab86f72](https://github.com/theholocron/holocron/commit/ab86f72579169086f5579b468575dc7a2725bb83)), closes [#2322](https://github.com/theholocron/holocron/issues/2322)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2326](https://github.com/theholocron/holocron/issues/2326)) ([cbe9b0d](https://github.com/theholocron/holocron/commit/cbe9b0d24177b10ee09c41d2f1d9053094389428))

## [5.0.0-alpha.469](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.468...v5.0.0-alpha.469) (2026-11-17)

### Bug Fixes

* **bruno:** 🐛 read the signing secret from the environment, not from runtime variables ([#2321](https://github.com/theholocron/holocron/issues/2321)) ([4ccdb02](https://github.com/theholocron/holocron/commit/4ccdb02eedca06d933d01826accac96fabb47f30))

## [5.0.0-alpha.468](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.467...v5.0.0-alpha.468) (2026-11-17)

### Bug Fixes

* **monitoring:** 🐛 declare a public dashboard and no custom domain for Checkly's free plan ([#2319](https://github.com/theholocron/holocron/issues/2319)) ([ae9a548](https://github.com/theholocron/holocron/commit/ae9a5484cf15ec0156026d48d5bca4b6ff298e2a)), closes [#2318](https://github.com/theholocron/holocron/issues/2318) [#2318](https://github.com/theholocron/holocron/issues/2318)

## [5.0.0-alpha.467](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.466...v5.0.0-alpha.467) (2026-11-17)

### Features

* **sentinel:** add Sentry error tracking ([#2316](https://github.com/theholocron/holocron/issues/2316)) ([c630103](https://github.com/theholocron/holocron/commit/c63010357d07f5dafa360441e03d7f8c317da394)), closes [#1045](https://github.com/theholocron/holocron/issues/1045) [#1045](https://github.com/theholocron/holocron/issues/1045)

## [5.0.0-alpha.466](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.465...v5.0.0-alpha.466) (2026-11-17)

### Features

* **eslint-config:** ✨ type-aware rules, and fix this repo to pass them ([#2313](https://github.com/theholocron/holocron/issues/2313)) ([bfaa45a](https://github.com/theholocron/holocron/commit/bfaa45af3bffadb3398d8fa5af3ce5cd29d40a95)), closes [#851](https://github.com/theholocron/holocron/issues/851) [#851](https://github.com/theholocron/holocron/issues/851) [#1021](https://github.com/theholocron/holocron/issues/1021)

### Bug Fixes

* **cli:** 🐛 show the provider's message when a setup step fails ([#2315](https://github.com/theholocron/holocron/issues/2315)) ([b05cdbb](https://github.com/theholocron/holocron/commit/b05cdbbb6b124935a016c99847b9ded62535dd7e)), closes [#2314](https://github.com/theholocron/holocron/issues/2314)

## [5.0.0-alpha.465](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.464...v5.0.0-alpha.465) (2026-11-17)

### Features

* **bruno:** ✨ give each collection the repo's version as its info.version ([#2311](https://github.com/theholocron/holocron/issues/2311)) ([c408886](https://github.com/theholocron/holocron/commit/c408886dc2813ce3f0b1dcef62a7474c63dd05a2)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)

## [5.0.0-alpha.464](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.463...v5.0.0-alpha.464) (2026-11-17)

### Features

* **monitoring:** ✨ 💓 heartbeats, with the ping URL handed to the 1Password import file ([#2308](https://github.com/theholocron/holocron/issues/2308)) ([9b532b0](https://github.com/theholocron/holocron/commit/9b532b06bd092989a50997c08a8e4f9636e91c3e)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)
* **monitoring:** ✨ 📊 declare and check a private Checkly dashboard ([#2306](https://github.com/theholocron/holocron/issues/2306)) ([40f3b2d](https://github.com/theholocron/holocron/commit/40f3b2d224d28910b0c45a4440c9d3c692c08348)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)
* **monitoring:** ✨ 📟️ declare a status page, its components and rules, and its domain record ([#2307](https://github.com/theholocron/holocron/issues/2307)) ([36cdf41](https://github.com/theholocron/holocron/commit/36cdf41f78d5aec5973b8deca709a4998d8ab1d7)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)
* **monitoring:** ✨ tag checks, and declare Comlink's and the docs site's ([#2305](https://github.com/theholocron/holocron/issues/2305)) ([e451d08](https://github.com/theholocron/holocron/commit/e451d083a12b51c238a0985b2def972dce847f58)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)

### Documentation

* **bruno:** 📚️ 📝 name the Comlink mock server the way Bruno lists it ([#2310](https://github.com/theholocron/holocron/issues/2310)) ([b74633e](https://github.com/theholocron/holocron/commit/b74633e7d852ee329a75376e3224bb7e34d9a02f)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)
* **specs:** 📚 spec monitoring tags, dashboard, status page and heartbeats ([#2303](https://github.com/theholocron/holocron/issues/2303)) ([c720a97](https://github.com/theholocron/holocron/commit/c720a97e7766f3b89418cfe56a12974d96a1d6cf)), closes [#2302](https://github.com/theholocron/holocron/issues/2302)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2312](https://github.com/theholocron/holocron/issues/2312)) ([80c3e90](https://github.com/theholocron/holocron/commit/80c3e90fd104451d0f7f93834ee0f9f6652fe62b))

## [5.0.0-alpha.463](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.462...v5.0.0-alpha.463) (2026-11-17)

### Features

* **ci:** ✨ delete a PR's Vercel previews when it closes ([#2304](https://github.com/theholocron/holocron/issues/2304)) ([965bd62](https://github.com/theholocron/holocron/commit/965bd6205c14a693cd0773263c8ec6ac53ad1b8c)), closes [#1021](https://github.com/theholocron/holocron/issues/1021)

## [5.0.0-alpha.462](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.461...v5.0.0-alpha.462) (2026-11-17)

### Features

* **cli:** ✨ sync the Bruno workspace docs with .bruno/README.md ([#2298](https://github.com/theholocron/holocron/issues/2298)) ([6d95a75](https://github.com/theholocron/holocron/commit/6d95a7532001fc56c52eef7a8c082bee9d4a05b8)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)

### Bug Fixes

* **bruno:** 🐛 keep the workspace file's own settings when a collection is added ([#2296](https://github.com/theholocron/holocron/issues/2296)) ([8dc96ff](https://github.com/theholocron/holocron/commit/8dc96ff7805571856e47b609b772c2f14b385ab1)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)

### Chores

* add in docs to bruno ([#2294](https://github.com/theholocron/holocron/issues/2294)) ([dc4f145](https://github.com/theholocron/holocron/commit/dc4f145daf2c2fb3c2cd5f02d09b689752557feb))

## [5.0.0-alpha.461](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.460...v5.0.0-alpha.461) (2026-11-17)

### Features

* **cli:** ✨ decide every command option for the interactive menu, and fail on drift ([#2301](https://github.com/theholocron/holocron/issues/2301)) ([5652d8b](https://github.com/theholocron/holocron/commit/5652d8b4a1510874f1057706349804373859daf4)), closes [#1052](https://github.com/theholocron/holocron/issues/1052)

## [5.0.0-alpha.460](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.459...v5.0.0-alpha.460) (2026-11-17)

### Bug Fixes

* **hooks:** 🪝 make the generated commit and push hooks work in a linked worktree ([#2299](https://github.com/theholocron/holocron/issues/2299)) ([131e902](https://github.com/theholocron/holocron/commit/131e9029105c49bd0eae00ef1bc450a12b803409)), closes [#1104](https://github.com/theholocron/holocron/issues/1104)

### Chores

* **astromech:** 🧹 let alex pass Postman ([#2300](https://github.com/theholocron/holocron/issues/2300)) ([a5a6cdb](https://github.com/theholocron/holocron/commit/a5a6cdbfea07c0930cab30a6470500a556109b53))

## [5.0.0-alpha.459](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.458...v5.0.0-alpha.459) (2026-11-17)

### Features

* **comlink:** ✨ add a Bruno mock server for Comlink's Discord webhook ([#2293](https://github.com/theholocron/holocron/issues/2293)) ([e148729](https://github.com/theholocron/holocron/commit/e1487295f50a44c3cf72fb6c37a5ef2b9786edee)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)

## [5.0.0-alpha.458](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.457...v5.0.0-alpha.458) (2026-11-17)

### Refactoring

* **datapad:** ♻️ load layered configs from content, so Sentinel stops merging them itself ([#2292](https://github.com/theholocron/holocron/issues/2292)) ([9074533](https://github.com/theholocron/holocron/commit/9074533dceb68679a16ef1371bc46717b436ab72)), closes [#1040](https://github.com/theholocron/holocron/issues/1040) [#1040](https://github.com/theholocron/holocron/issues/1040)

## [5.0.0-alpha.457](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.456...v5.0.0-alpha.457) (2026-11-17)

### Refactoring

* **comlink:** ♻️ keep the request files beside the worker ([#2291](https://github.com/theholocron/holocron/issues/2291)) ([453d47b](https://github.com/theholocron/holocron/commit/453d47b1be2773c1f5f370bf72629413852a4530)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)

## [5.0.0-alpha.456](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.455...v5.0.0-alpha.456) (2026-11-17)

### Features

* **cli:** ✨ keep a Bruno workspace equal to the request files ([#2281](https://github.com/theholocron/holocron/issues/2281)) ([d17d9e9](https://github.com/theholocron/holocron/commit/d17d9e9c28018fd9d5e17ef4b71ac2fc8daf373f)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)
* **cli:** ✨ sync the Bruno workspace back to the request files ([#2286](https://github.com/theholocron/holocron/issues/2286)) ([6d76d2d](https://github.com/theholocron/holocron/commit/6d76d2de587ccda638fae01c7569eb07c5fa331b)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)

### Refactoring

* **sentinel:** ♻️ keep the request files beside the API they exercise ([#2285](https://github.com/theholocron/holocron/issues/2285)) ([5ad6465](https://github.com/theholocron/holocron/commit/5ad64656e7f58923f2361d7d17d6140bca9f8843)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)

### Documentation

* **specs:** 📝 add the Bruno workspace spec ([#2278](https://github.com/theholocron/holocron/issues/2278)) ([83aecf0](https://github.com/theholocron/holocron/commit/83aecf01b21c4cedc04974c330582b7f711f361d)), closes [#2276](https://github.com/theholocron/holocron/issues/2276)

### Chores

* **ci:** 🧹 remove the check-dispatched reusable ([#2275](https://github.com/theholocron/holocron/issues/2275)) ([fb98569](https://github.com/theholocron/holocron/commit/fb98569adba720f4f3b905d3f85f0c30b313adf1)), closes [#2265](https://github.com/theholocron/holocron/issues/2265) [#2263](https://github.com/theholocron/holocron/issues/2263)
* **ci:** rename the sync-secrets job ([#2282](https://github.com/theholocron/holocron/issues/2282)) ([ee8d636](https://github.com/theholocron/holocron/commit/ee8d63642d9964f08a1322d05c941072b9a1865a)), closes [#2280](https://github.com/theholocron/holocron/issues/2280) [#2263](https://github.com/theholocron/holocron/issues/2263)
* **dco:** 🧹 require Sentinel's DCO check, stop writing .github/dco.yml ([#2290](https://github.com/theholocron/holocron/issues/2290)) ([0bd79f8](https://github.com/theholocron/holocron/commit/0bd79f835c5b56a24acaf07f381d2d9eb33a54e6)), closes [#1044](https://github.com/theholocron/holocron/issues/1044)
* **release:** 🧹 collapse the repeated 5.0.0-alpha.453 sections of the changelog ([#2274](https://github.com/theholocron/holocron/issues/2274)) ([c02d6b3](https://github.com/theholocron/holocron/commit/c02d6b3808ff386f9f5a638922855ab34c06d676))
* **sentinel:** 🔒 stop copying Sentinel's Axiom values to org Actions secrets and variables ([#2280](https://github.com/theholocron/holocron/issues/2280)) ([e0d4620](https://github.com/theholocron/holocron/commit/e0d462022ed5cd6901e647109e1ffb6bfcaabc7d)), closes [#2263](https://github.com/theholocron/holocron/issues/2263)
* **sentinel:** 🔒 stop requesting the Actions permission ([#2277](https://github.com/theholocron/holocron/issues/2277)) ([d419890](https://github.com/theholocron/holocron/commit/d419890169e7954c9e8ecc4f8a3a1f13d1c3f8eb)), closes [#2265](https://github.com/theholocron/holocron/issues/2265) [#2263](https://github.com/theholocron/holocron/issues/2263)
* **setup:** 🧹 stop writing .alexrc.json and .alexignore ([#2288](https://github.com/theholocron/holocron/issues/2288)) ([8178f25](https://github.com/theholocron/holocron/commit/8178f25aa56c7b01a43ade377012880202f304e4)), closes [#831](https://github.com/theholocron/holocron/issues/831)
* **specs:** 🔧 🔄 sync spec discussions ([#2279](https://github.com/theholocron/holocron/issues/2279)) ([018a46a](https://github.com/theholocron/holocron/commit/018a46ac8f686e0d4b175fe051dd161e1b011d6f))

## [5.0.0-alpha.455](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.454...v5.0.0-alpha.455) (2026-11-17)

### Refactoring

* **ci:** ♻️ run five checks from Sentinel and drop their Actions workflows ([#2273](https://github.com/theholocron/holocron/issues/2273)) ([1414804](https://github.com/theholocron/holocron/commit/141480482e93a641c9a1f6bfc9ebbe6eb4475354)), closes [#2096](https://github.com/theholocron/holocron/issues/2096) [#2263](https://github.com/theholocron/holocron/issues/2263)

## [5.0.0-alpha.454](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.453...v5.0.0-alpha.454) (2026-11-17)

### Refactoring

* **sentinel:** ♻️ post checks under bare task ids and match the flat validate ids ([#2272](https://github.com/theholocron/holocron/issues/2272)) ([c433c76](https://github.com/theholocron/holocron/commit/c433c764c476395f002e7b025120a25730f82a65)), closes [#2263](https://github.com/theholocron/holocron/issues/2263) [#2096](https://github.com/theholocron/holocron/issues/2096)

## [5.0.0-alpha.453](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.452...v5.0.0-alpha.453) (2026-11-16)

### Features

* **bruno:** ✨ write one Bruno JSON file per collection, environments inside ([#2259](https://github.com/theholocron/holocron/issues/2259)) ([50b7ade](https://github.com/theholocron/holocron/commit/50b7ade7d4e7ae517fe97086492fb943a196b674))
* **cli:** ⏰ run sync issues on a schedule and keep assignees across trackers ([#2252](https://github.com/theholocron/holocron/issues/2252)) ([6050db9](https://github.com/theholocron/holocron/commit/6050db9351aad3d6decfca3df17883d1fdbb030b)), closes [#2251](https://github.com/theholocron/holocron/issues/2251) [#2251](https://github.com/theholocron/holocron/issues/2251) [#1859](https://github.com/theholocron/holocron/issues/1859) [#alerts](https://github.com/theholocron/holocron/issues/alerts) [#2251](https://github.com/theholocron/holocron/issues/2251) [#1859](https://github.com/theholocron/holocron/issues/1859)
* **codecov:** ✨ check a repository's flags and components against its config ([#2237](https://github.com/theholocron/holocron/issues/2237)) ([ca187e1](https://github.com/theholocron/holocron/commit/ca187e1f425ae949623ce8810961440701972bc7)), closes [#2167](https://github.com/theholocron/holocron/issues/2167) [#2147](https://github.com/theholocron/holocron/issues/2147)
* **codecov:** ✨ let probe codecov repo read an Environment ([#2244](https://github.com/theholocron/holocron/issues/2244)) ([26b1c78](https://github.com/theholocron/holocron/commit/26b1c78dc574df1351f247e93e5ba74311eed3f0)), closes [#2167](https://github.com/theholocron/holocron/issues/2167) [#2147](https://github.com/theholocron/holocron/issues/2147)
* **codecov:** ✨ switch this repo's coverage upload to the plugin command ([#2243](https://github.com/theholocron/holocron/issues/2243)) ([c3b8346](https://github.com/theholocron/holocron/commit/c3b83462164f14a8e8d4e2a9feed4e00afa214bd)), closes [#2238](https://github.com/theholocron/holocron/issues/2238) [#2147](https://github.com/theholocron/holocron/issues/2147)
* **codecov:** ✨ upload coverage through the plugin ([#2242](https://github.com/theholocron/holocron/issues/2242)) ([630ba40](https://github.com/theholocron/holocron/commit/630ba40d385dd2b6bc78c60e7a2a1f76891b4fd0)), closes [#2238](https://github.com/theholocron/holocron/issues/2238) [#2147](https://github.com/theholocron/holocron/issues/2147)
* **github:** ✨ write the issue Priority field from sync issues and migrate ([#2254](https://github.com/theholocron/holocron/issues/2254)) ([0547def](https://github.com/theholocron/holocron/commit/0547defb4d437ee51fdcf007c02b695f0e50bdb5)), closes [#2253](https://github.com/theholocron/holocron/issues/2253) [#2253](https://github.com/theholocron/holocron/issues/2253) [#2253](https://github.com/theholocron/holocron/issues/2253) [#1859](https://github.com/theholocron/holocron/issues/1859)
* **sentinel:** ✨ add dev and prod environments to the requests ([#2270](https://github.com/theholocron/holocron/issues/2270)) ([566e524](https://github.com/theholocron/holocron/commit/566e524c4af69783ab18433dc65f8668debe3936))
* **setup:** ✨ keep the dcg PreToolUse hook in .claude/settings.json, opt in with agent options ([#2257](https://github.com/theholocron/holocron/issues/2257)) ([19eea89](https://github.com/theholocron/holocron/commit/19eea89581c60f5f52e4233b45169d22bdbac2eb)), closes [#374](https://github.com/theholocron/holocron/issues/374) [#374](https://github.com/theholocron/holocron/issues/374)
* **vercel:** ✨ check the Vercel token in doctor tokens ([#2245](https://github.com/theholocron/holocron/issues/2245)) ([e4f226a](https://github.com/theholocron/holocron/commit/e4f226a862ea1ff79fbf42846554ff748266e02d)), closes [#2155](https://github.com/theholocron/holocron/issues/2155) [#2147](https://github.com/theholocron/holocron/issues/2147)

### Bug Fixes

* **cli:** 🐛 export each app's requests into its own .export folder ([#2260](https://github.com/theholocron/holocron/issues/2260)) ([e6922a7](https://github.com/theholocron/holocron/commit/e6922a73883b32c23b94476c2e5037b7e37f1d10))
* **cli:** 🐛 give each app's collection only the environments beside it ([#2268](https://github.com/theholocron/holocron/issues/2268)) ([42df021](https://github.com/theholocron/holocron/commit/42df021923854532f83ed38adfe34b472fcb9efc))

### Refactoring

* **codecov:** ♻️ read the Codecov status contexts from the plugin ([#2246](https://github.com/theholocron/holocron/issues/2246)) ([5820b43](https://github.com/theholocron/holocron/commit/5820b431885149d1ad95e2c5fcc6f89222c9c622)), closes [#2238](https://github.com/theholocron/holocron/issues/2238) [#2147](https://github.com/theholocron/holocron/issues/2147)
* **codecov:** ♻️ write codecov.yml from the plugin ([#2247](https://github.com/theholocron/holocron/issues/2247)) ([d718ac8](https://github.com/theholocron/holocron/commit/d718ac8611bfdbd633cdf91a37c7c40cadb06764)), closes [#2238](https://github.com/theholocron/holocron/issues/2238) [#2147](https://github.com/theholocron/holocron/issues/2147)
* **presets:** 🔧 make the docs preset declare the Codecov provider ([#2250](https://github.com/theholocron/holocron/issues/2250)) ([b6568ca](https://github.com/theholocron/holocron/commit/b6568caddf6200dea57c589e015c5748f2166799)), closes [#2248](https://github.com/theholocron/holocron/issues/2248) [#2238](https://github.com/theholocron/holocron/issues/2238) [#2147](https://github.com/theholocron/holocron/issues/2147)
* **sentinel:** ♻️ stop posting the eslint, actionlint and typecheck checks ([#2265](https://github.com/theholocron/holocron/issues/2265)) ([5af0996](https://github.com/theholocron/holocron/commit/5af0996f2ce3b56fee0bc5b9caa4e2307731aa08)), closes [#2263](https://github.com/theholocron/holocron/issues/2263) [#2096](https://github.com/theholocron/holocron/issues/2096)

### Documentation

* **specs:** 📦 archive the Codecov and Turbo plugin specs ([#2249](https://github.com/theholocron/holocron/issues/2249)) ([162ebea](https://github.com/theholocron/holocron/commit/162ebea53cd42073397a85616f7367ed2e208985)), closes [#2167](https://github.com/theholocron/holocron/issues/2167) [#2168](https://github.com/theholocron/holocron/issues/2168) [#2238](https://github.com/theholocron/holocron/issues/2238)
* **specs:** 📝 propose what Sentinel runs and what GitHub Actions runs ([#2264](https://github.com/theholocron/holocron/issues/2264)) ([49da52e](https://github.com/theholocron/holocron/commit/49da52e32211fa9cc66e56e2d2a8d30ab20f2a11)), closes [#2263](https://github.com/theholocron/holocron/issues/2263) [#2096](https://github.com/theholocron/holocron/issues/2096)

### Chores

* **release:** 5.0.0-alpha.453 [skip ci] ([30771f8](https://github.com/theholocron/holocron/commit/30771f8fce077672e4299c246a55302eaa9194f1))
* **release:** 5.0.0-alpha.453 [skip ci] ([805bc57](https://github.com/theholocron/holocron/commit/805bc5775c371d7abdbade27a3ab5ee46d5f3cbb))
* **release:** 5.0.0-alpha.453 [skip ci] ([6bc6e17](https://github.com/theholocron/holocron/commit/6bc6e17588b4d19cd8ddc0a26e83d37c5bdac7fd))
* **release:** 5.0.0-alpha.453 [skip ci] ([167a496](https://github.com/theholocron/holocron/commit/167a496170873a9984883a2aeabbf4317a38f4aa))
* **release:** 5.0.0-alpha.453 [skip ci] ([871c658](https://github.com/theholocron/holocron/commit/871c658d74b31f1fc7a88fd927bd23647a92ecf8))
* **release:** 5.0.0-alpha.453 [skip ci] ([ec494c6](https://github.com/theholocron/holocron/commit/ec494c60d0f53ad47d26cd107b7f7f366f688701))
* **release:** 5.0.0-alpha.453 [skip ci] ([d0196d6](https://github.com/theholocron/holocron/commit/d0196d67e769353b88cc4ee9ca8c8b157c3e37f1))
* **release:** 5.0.0-alpha.453 [skip ci] ([fec71df](https://github.com/theholocron/holocron/commit/fec71df3251d7b236fa5b4cd3884e22f9d7564bb))
* **release:** 5.0.0-alpha.453 [skip ci] ([409ef79](https://github.com/theholocron/holocron/commit/409ef79de4ab0c62e3efc53c1f65d843805658a0))
* **release:** 5.0.0-alpha.453 [skip ci] ([ab89426](https://github.com/theholocron/holocron/commit/ab89426693430ce4e74da1ad7dd8ee1019e60420))
* **release:** 5.0.0-alpha.453 [skip ci] ([9aaef79](https://github.com/theholocron/holocron/commit/9aaef7919b55a6a3513f63ff71d04a0084ecbd5d))
* **release:** 5.0.0-alpha.453 [skip ci] ([2cf77c3](https://github.com/theholocron/holocron/commit/2cf77c39131d79dbdd9e26626bdb338ab5e0fc42))
* **release:** 5.0.0-alpha.453 [skip ci] ([5ce7605](https://github.com/theholocron/holocron/commit/5ce7605d296aa51bf4a216fd093d227f802c3ea4))
* **release:** 5.0.0-alpha.453 [skip ci] ([758ed5b](https://github.com/theholocron/holocron/commit/758ed5bdfaf878160279f8e139575f650298cb90))
* **release:** 5.0.0-alpha.453 [skip ci] ([9fb090a](https://github.com/theholocron/holocron/commit/9fb090a89e80b521a3994b6c5de5e5b79a45a565))
* **release:** 5.0.0-alpha.453 [skip ci] ([a1b5800](https://github.com/theholocron/holocron/commit/a1b5800ba2bd7bfe30efdaab1330fad679a7b460))
* **release:** 5.0.0-alpha.453 [skip ci] ([2895bde](https://github.com/theholocron/holocron/commit/2895bde5355922f10fef836c8ed0c223976a56af))
* **release:** 5.0.0-alpha.453 [skip ci] ([78ee703](https://github.com/theholocron/holocron/commit/78ee7032afd7e40cc2c81e077ac5ec8be494685e))
* **release:** 5.0.0-alpha.453 [skip ci] ([246e48b](https://github.com/theholocron/holocron/commit/246e48beb4f7c01f39c942bf29f5dcf8c2664516))
* **release:** 5.0.0-alpha.453 [skip ci] ([13899b8](https://github.com/theholocron/holocron/commit/13899b8cb2243992d30e3a517b0c564117585081))
* **release:** 5.0.0-alpha.453 [skip ci] ([7126a2c](https://github.com/theholocron/holocron/commit/7126a2c51c9995cd9004d78b676f8b1a439fa8f4))
* **release:** 5.0.0-alpha.453 [skip ci] ([3c2e9fe](https://github.com/theholocron/holocron/commit/3c2e9fe32ed27231ecc270018d9be4e19dcc7ef4))
* **release:** 5.0.0-alpha.453 [skip ci] ([fc753ca](https://github.com/theholocron/holocron/commit/fc753ca40fcc1c5fc3794315c1fac2b24127d654))
* **specs:** 🔧 🔄 sync spec discussions ([#2255](https://github.com/theholocron/holocron/issues/2255)) ([f0fe383](https://github.com/theholocron/holocron/commit/f0fe383eb2dea31ad5a4ed8b84baccfb07777524))
* **specs:** 🔧 🔄 sync spec discussions ([#2256](https://github.com/theholocron/holocron/issues/2256)) ([4972c18](https://github.com/theholocron/holocron/commit/4972c18ff0f43dfcc825f2862997f2853da6d0ce))
* **specs:** 🔧 🔄 sync spec discussions ([#2258](https://github.com/theholocron/holocron/issues/2258)) ([5943901](https://github.com/theholocron/holocron/commit/59439014452382cbad3c61c7c1fb8d8798b56c39))
* **specs:** 🔧 🔄 sync spec discussions ([#2266](https://github.com/theholocron/holocron/issues/2266)) ([95e4fbb](https://github.com/theholocron/holocron/commit/95e4fbbcb0b955ca6c6d0f1635870e003cb0fd85))

## [5.0.0-alpha.452](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.451...v5.0.0-alpha.452) (2026-11-16)

### Bug Fixes

* **cloudflare:** 🔧 check a token on the organization's own zone, not the account's first five ([#2241](https://github.com/theholocron/holocron/issues/2241)) ([8a5aa6c](https://github.com/theholocron/holocron/commit/8a5aa6c0f2c2a7a80736a874c5d4df929f0cccba))

### Documentation

* **specs:** 📝 draft moving the Codecov upload, statuses and config into the plugin ([#2239](https://github.com/theholocron/holocron/issues/2239)) ([c913595](https://github.com/theholocron/holocron/commit/c913595ce4e9a44a6a6a2c5cb89eb0d4c60f87c4)), closes [#2238](https://github.com/theholocron/holocron/issues/2238) [#2147](https://github.com/theholocron/holocron/issues/2147)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2240](https://github.com/theholocron/holocron/issues/2240)) ([3e42996](https://github.com/theholocron/holocron/commit/3e4299687019d6b77ef0f63c65f271a3c4d4de1b))

## [5.0.0-alpha.451](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.450...v5.0.0-alpha.451) (2026-11-16)

### Chores

* **deps:** bump the all-dependencies group across 1 directory with 17 updates ([#2236](https://github.com/theholocron/holocron/issues/2236)) ([c370cdb](https://github.com/theholocron/holocron/commit/c370cdbafa9bfdc5c7e2ffad83b3165dda35d8a2))

## [5.0.0-alpha.450](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.449...v5.0.0-alpha.450) (2026-11-16)

### Features

* **config:** 🔌 wire Codecov and Turbo as this repo's coverage and cache providers ([#2235](https://github.com/theholocron/holocron/issues/2235)) ([316ba93](https://github.com/theholocron/holocron/commit/316ba93539cd90bac0473bab2cda60a172cdad50)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2167](https://github.com/theholocron/holocron/issues/2167) [#2168](https://github.com/theholocron/holocron/issues/2168)

### Chores

* **deps:** bump @semantic-release/changelog from 6.0.3 to 7.0.0 ([#2231](https://github.com/theholocron/holocron/issues/2231)) ([eb7625f](https://github.com/theholocron/holocron/commit/eb7625f65b10d86d14afa9828aa0fdaed633c73a))
* **deps:** bump @sentry/node from 10.75.2 to 11.12.0 ([#2233](https://github.com/theholocron/holocron/issues/2233)) ([bc3e897](https://github.com/theholocron/holocron/commit/bc3e8970762ae54e6ebe6645b6b15f14e3a007c6))
* **deps:** bump the all-actions group across 2 directories with 2 updates ([#2232](https://github.com/theholocron/holocron/issues/2232)) ([a3aa094](https://github.com/theholocron/holocron/commit/a3aa094eaf31d9f3ee957ae838be06da93288255))

## [5.0.0-alpha.449](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.448...v5.0.0-alpha.449) (2026-11-16)

### Features

* **turbo:** ✨ add the cache capability, a Turbo client and plugin with a token probe ([#2227](https://github.com/theholocron/holocron/issues/2227)) ([6c41043](https://github.com/theholocron/holocron/commit/6c41043b9797839561715cb8b65b3c70fb6fec88)), closes [#2168](https://github.com/theholocron/holocron/issues/2168)

## [5.0.0-alpha.448](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.447...v5.0.0-alpha.448) (2026-11-15)

### Features

* **codecov:** ✨ add the coverage capability and a Codecov plugin with a token probe ([#2228](https://github.com/theholocron/holocron/issues/2228)) ([ed5c8ff](https://github.com/theholocron/holocron/commit/ed5c8ff03da8d07e3c2badb3bdc2f81e9cf64ee7)), closes [#2167](https://github.com/theholocron/holocron/issues/2167)

## [5.0.0-alpha.447](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.446...v5.0.0-alpha.447) (2026-11-15)

### Bug Fixes

* **github:** 🔐 say which token and permission a refused property write lacked ([#2229](https://github.com/theholocron/holocron/issues/2229)) ([029672e](https://github.com/theholocron/holocron/commit/029672e70341108a48db10338bf20203e02c19f0))

## [5.0.0-alpha.446](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.445...v5.0.0-alpha.446) (2026-11-15)

### Features

* **cli:** ✨ probe each doctor tokens layer with its Environment's own plain values ([#2221](https://github.com/theholocron/holocron/issues/2221)) ([e1820e6](https://github.com/theholocron/holocron/commit/e1820e66d6146607d60dd9e7a0304597077de2b3)), closes [#2219](https://github.com/theholocron/holocron/issues/2219)

### Bug Fixes

* **axiom:** 🐛 verify the token against its own dataset, not a made-up one ([#2225](https://github.com/theholocron/holocron/issues/2225)) ([5ed82a8](https://github.com/theholocron/holocron/commit/5ed82a85655388207f47b7c967cc23d26bb23355)), closes [#2223](https://github.com/theholocron/holocron/issues/2223)
* **ci:** 🔐 limit the daily check-tokens run to the ci layer its service account can read ([#2224](https://github.com/theholocron/holocron/issues/2224)) ([a9e72ea](https://github.com/theholocron/holocron/commit/a9e72eadcd5623952139723ba264adb45132c38e)), closes [#2222](https://github.com/theholocron/holocron/issues/2222)

### Documentation

* **specs:** 📝 draft Codecov and Turbo as plugins and which capability they sit under ([#2220](https://github.com/theholocron/holocron/issues/2220)) ([9621eb5](https://github.com/theholocron/holocron/commit/9621eb5de189b9c09bd3099f1e3ccb739bb766e6)), closes [#2167](https://github.com/theholocron/holocron/issues/2167) [#2168](https://github.com/theholocron/holocron/issues/2168)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2226](https://github.com/theholocron/holocron/issues/2226)) ([b312853](https://github.com/theholocron/holocron/commit/b312853e7fde89f8af4ddd77d23a10536e19e932))

## [5.0.0-alpha.445](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.444...v5.0.0-alpha.445) (2026-11-15)

### Bug Fixes

* **ci:** 🔐 give the daily check-tokens run the 1Password CLI ([#2218](https://github.com/theholocron/holocron/issues/2218)) ([ae36f04](https://github.com/theholocron/holocron/commit/ae36f045abfd451b16a0b1a76c32897281a6ff63)), closes [#2216](https://github.com/theholocron/holocron/issues/2216)

### Documentation

* **ci:** 📝 make the doctor-tokens service account read the ci Environment only ([#2217](https://github.com/theholocron/holocron/issues/2217)) ([6f1de5c](https://github.com/theholocron/holocron/commit/6f1de5c1139d159131095fea47cf9420b04a5398)), closes [#2147](https://github.com/theholocron/holocron/issues/2147)

## [5.0.0-alpha.444](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.443...v5.0.0-alpha.444) (2026-11-15)

### Features

* **cli:** ✨ read a probe's plugin values from the --environment it checks the token of ([#2215](https://github.com/theholocron/holocron/issues/2215)) ([537e462](https://github.com/theholocron/holocron/commit/537e462f5cd9378a71a51ca829d20a5194b037e1)), closes [#2214](https://github.com/theholocron/holocron/issues/2214)

## [5.0.0-alpha.443](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.442...v5.0.0-alpha.443) (2026-11-15)

### Bug Fixes

* **config:** 🔧 sync HOLOCRON_USER_SYNC_TOKEN to the repository for the daily token check ([#2213](https://github.com/theholocron/holocron/issues/2213)) ([ee60059](https://github.com/theholocron/holocron/commit/ee600595664b01ced508f16fe344a01970dd41c5)), closes [#2210](https://github.com/theholocron/holocron/issues/2210)
* **kyber:** 🐛 report a plugin's own missing dependency instead of 'no plugin resolves here' ([#2211](https://github.com/theholocron/holocron/issues/2211)) ([712591d](https://github.com/theholocron/holocron/commit/712591da933ab92a127b4bac974c3674292e11b9))

## [5.0.0-alpha.442](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.441...v5.0.0-alpha.442) (2026-11-15)

### Features

* **cli:** ✨ add --package to publish package to bootstrap or register one package ([#2207](https://github.com/theholocron/holocron/issues/2207)) ([eaed5c5](https://github.com/theholocron/holocron/commit/eaed5c550183a808f4ec4544d9cd2bd47ac319e2))
* **cli:** ✨ add a Bruno tooling provider to the root config for export requests ([#2204](https://github.com/theholocron/holocron/issues/2204)) ([642cc5c](https://github.com/theholocron/holocron/commit/642cc5c2463b57978b03cf87c3a41a2be8e49cfd)), closes [#2172](https://github.com/theholocron/holocron/issues/2172)
* **cli:** ✨ list the full path of every file export requests writes ([#2205](https://github.com/theholocron/holocron/issues/2205)) ([7a36729](https://github.com/theholocron/holocron/commit/7a367292cf226d46140e2eca797e2503ab67fb74))

### Bug Fixes

* **ci:** 🐛 hand the Axiom dataset to the scheduled doctor-tokens run ([#2209](https://github.com/theholocron/holocron/issues/2209)) ([3845e7f](https://github.com/theholocron/holocron/commit/3845e7fdd2bb01d7ee619851715e1768264c600f)), closes [#2147](https://github.com/theholocron/holocron/issues/2147)
* **github:** 🐛 stop the token probe judging public reads and the org token's Administration wrongly ([#2208](https://github.com/theholocron/holocron/issues/2208)) ([662fe70](https://github.com/theholocron/holocron/commit/662fe707a4c4a2fdc7141a4fccf83fd065a07fa9)), closes [#2147](https://github.com/theholocron/holocron/issues/2147)

### Documentation

* **cli:** 📚 print the --sync-trust command in publish --initial's next steps ([#2206](https://github.com/theholocron/holocron/issues/2206)) ([22641bb](https://github.com/theholocron/holocron/commit/22641bb31d19cba6bc3fbf7ea0d435490f965167))

### Chores

* **ci:** 🔧 rename the 1Password service account token to HOLOCRON_OP_SERVICE_ACCOUNT_TOKEN ([#2202](https://github.com/theholocron/holocron/issues/2202)) ([0b5f2aa](https://github.com/theholocron/holocron/commit/0b5f2aa467c5ff3d8bbdb151771d297723657ce3)), closes [#2147](https://github.com/theholocron/holocron/issues/2147)

## [5.0.0-alpha.441](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.440...v5.0.0-alpha.441) (2026-11-15)

### Features

* **cli:** ✨ add doctor tokens to check every layer's tokens against their declaration ([#2195](https://github.com/theholocron/holocron/issues/2195)) ([e646b3b](https://github.com/theholocron/holocron/commit/e646b3b9c1198426fe67738fa672b71b51841d33)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2156](https://github.com/theholocron/holocron/issues/2156)

## [5.0.0-alpha.440](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.439...v5.0.0-alpha.440) (2026-11-14)

### Features

* **cli:** ✨ add holocron sync tooling to push a tooling provider without a full setup ([#2199](https://github.com/theholocron/holocron/issues/2199)) ([e448c27](https://github.com/theholocron/holocron/commit/e448c278e9623d49b055f3d7d85fed56b811886e))

## [5.0.0-alpha.439](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.438...v5.0.0-alpha.439) (2026-11-14)

### Features

* **postman:** ✨ export the request collections as collection schema 3.0 YAML ([#2197](https://github.com/theholocron/holocron/issues/2197)) ([f366963](https://github.com/theholocron/holocron/commit/f366963b2ae4a56457d74d9a6dc28d44bcd5a3bc)), closes [#2189](https://github.com/theholocron/holocron/issues/2189)

## [5.0.0-alpha.438](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.437...v5.0.0-alpha.438) (2026-11-14)

### Features

* **bruno:** ✨ add the Bruno plugin, which exports the request collections as OpenCollection YAML ([#2191](https://github.com/theholocron/holocron/issues/2191)) ([0efa785](https://github.com/theholocron/holocron/commit/0efa78503bab0e2be02ab30e7448c008f715f0f5)), closes [#2189](https://github.com/theholocron/holocron/issues/2189)
* **cli:** ✨ export the request collections to each tooling provider's format ([#2190](https://github.com/theholocron/holocron/issues/2190)) ([01eb10f](https://github.com/theholocron/holocron/commit/01eb10fe96adeeab5d8732af094c0de83c470ad0)), closes [#2189](https://github.com/theholocron/holocron/issues/2189)

### Documentation

* **specs:** 📚 supersede the doctor variable-owners spec ([#2193](https://github.com/theholocron/holocron/issues/2193)) ([2b6164d](https://github.com/theholocron/holocron/commit/2b6164d9fabae92455f037518836e0f2dbf4fe52)), closes [#2136](https://github.com/theholocron/holocron/issues/2136) [#2192](https://github.com/theholocron/holocron/issues/2192)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2201](https://github.com/theholocron/holocron/issues/2201)) ([25b806c](https://github.com/theholocron/holocron/commit/25b806cd6c259fa2d7b9db0ec4e10eb6ecc67dd6))

## [5.0.0-alpha.437](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.436...v5.0.0-alpha.437) (2026-11-14)

### Features

* **sentry:** ✨ add probe sentry token and declare what each Sentry token needs ([#2162](https://github.com/theholocron/holocron/issues/2162)) ([b699fb1](https://github.com/theholocron/holocron/commit/b699fb1a3730bbf68fa9c051827621050101292a)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2152](https://github.com/theholocron/holocron/issues/2152)

## [5.0.0-alpha.436](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.435...v5.0.0-alpha.436) (2026-11-14)

### Features

* **discord:** ✨ add probe discord token and declare the bot token's layers and permissions ([#2164](https://github.com/theholocron/holocron/issues/2164)) ([d14c150](https://github.com/theholocron/holocron/commit/d14c150305c8f34e2e1e7e65c5b7dfa4c413d44e)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2154](https://github.com/theholocron/holocron/issues/2154)

### Documentation

* **requests:** 📚 request collections for Sentinel and Comlink, pushed through the tooling provider ([#2188](https://github.com/theholocron/holocron/issues/2188)) ([f6f7b0f](https://github.com/theholocron/holocron/commit/f6f7b0f790b7a17a54cd0ddbd7f96ff4a83b1359)), closes [#2172](https://github.com/theholocron/holocron/issues/2172) [#2172](https://github.com/theholocron/holocron/issues/2172)

## [5.0.0-alpha.435](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.434...v5.0.0-alpha.435) (2026-11-14)

### Features

* **axiom:** ✨ add probe axiom token with per-layer permissions and reachable datasets ([#2166](https://github.com/theholocron/holocron/issues/2166)) ([e6963be](https://github.com/theholocron/holocron/commit/e6963be070260fe54fde53603e9162f194a4b052)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2153](https://github.com/theholocron/holocron/issues/2153)
* **github:** ✨ add probe github token and declare each GitHub token's permissions ([#2165](https://github.com/theholocron/holocron/issues/2165)) ([76b7415](https://github.com/theholocron/holocron/commit/76b741597004d1c52ddcfc4bcbfb5dc9344ef34c)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2151](https://github.com/theholocron/holocron/issues/2151)

### Bug Fixes

* **cli:** 🐛 show dev variables as variables and drop the extra rows from doctor secrets ([#2184](https://github.com/theholocron/holocron/issues/2184)) ([071d194](https://github.com/theholocron/holocron/commit/071d194562170bb40f093033e172b45c4c9127f8)), closes [#2183](https://github.com/theholocron/holocron/issues/2183)

## [5.0.0-alpha.434](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.433...v5.0.0-alpha.434) (2026-11-14)

### Features

* **cli:** ✨ report token age and expiry for rotation, starting with Cloudflare ([#2161](https://github.com/theholocron/holocron/issues/2161)) ([533f885](https://github.com/theholocron/holocron/commit/533f8850a3f7faafd41124339e717b59dbdba66c)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2157](https://github.com/theholocron/holocron/issues/2157)
* **postman:** ✨ make the workspace and push hand-written collections ([#2181](https://github.com/theholocron/holocron/issues/2181)) ([756a33e](https://github.com/theholocron/holocron/commit/756a33e606385f48cf62d3dd6e8b19eb7f8748dd)), closes [#2180](https://github.com/theholocron/holocron/issues/2180) [#2180](https://github.com/theholocron/holocron/issues/2180)

### Bug Fixes

* **cli:** 🐛 end doctor secrets with a count of the table, not of the rows ([#2187](https://github.com/theholocron/holocron/issues/2187)) ([23c6a33](https://github.com/theholocron/holocron/commit/23c6a3380a70030a50d6db00aed5f10cd9493797)), closes [#2186](https://github.com/theholocron/holocron/issues/2186)

### Chores

* **config:** 🔧 list the dev layer's hand-set names in doctor.manualSecrets ([#2185](https://github.com/theholocron/holocron/issues/2185)) ([7e97653](https://github.com/theholocron/holocron/commit/7e976535ff48b39e9dc434aa038ab339f9b68f08)), closes [#2183](https://github.com/theholocron/holocron/issues/2183)

## [5.0.0-alpha.433](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.432...v5.0.0-alpha.433) (2026-11-14)

### Features

* **cli:** ✨ probe every declared token an Environment holds with --environment ([#2182](https://github.com/theholocron/holocron/issues/2182)) ([8aaf16d](https://github.com/theholocron/holocron/commit/8aaf16dffac818cef9000c56ff34c89d22cc793e)), closes [#2147](https://github.com/theholocron/holocron/issues/2147)

### Documentation

* **specs:** move the doctor secrets matrix spec out of .notes and accept it (Refs [#2136](https://github.com/theholocron/holocron/issues/2136)) ([#2177](https://github.com/theholocron/holocron/issues/2177)) ([cac6a33](https://github.com/theholocron/holocron/commit/cac6a334e6fec3daa3f2c428b464817ab70117ba))

## [5.0.0-alpha.432](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.431...v5.0.0-alpha.432) (2026-11-14)

### Bug Fixes

* **cli:** 🐛 count only a block's own kind as extra in doctor secrets ([#2179](https://github.com/theholocron/holocron/issues/2179)) ([365081c](https://github.com/theholocron/holocron/commit/365081cfa361233d8f6d9bcc092197160535c56e)), closes [#2178](https://github.com/theholocron/holocron/issues/2178)

## [5.0.0-alpha.431](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.430...v5.0.0-alpha.431) (2026-11-14)

### Refactoring

* **postman:** 🏷️ name the plugin's token HOLOCRON_POSTMAN_TOKEN ([#2176](https://github.com/theholocron/holocron/issues/2176)) ([dde8478](https://github.com/theholocron/holocron/commit/dde847813c82ac79ebe4f5d17b06ad7dd49f07b0)), closes [#2175](https://github.com/theholocron/holocron/issues/2175)

## [5.0.0-alpha.430](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.429...v5.0.0-alpha.430) (2026-11-14)

### Features

* **cli:** doctor secrets prints a matrix of where every secret lives ([#2141](https://github.com/theholocron/holocron/issues/2141)) ([5719432](https://github.com/theholocron/holocron/commit/571943274c6d4f52578784690d3c9d84cbccfbaa)), closes [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136)
* **cli:** sync secrets takes --env, doctor secrets takes an --env list ([#2139](https://github.com/theholocron/holocron/issues/2139)) ([6784c03](https://github.com/theholocron/holocron/commit/6784c03f43cfe56fa6ba19a1bcb60201df3468a6)), closes [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136)

### Bug Fixes

* **ci:** count only the newest run of each check in the ci aggregate ([#2173](https://github.com/theholocron/holocron/issues/2173)) ([e732f5f](https://github.com/theholocron/holocron/commit/e732f5fa0e9604fa5423230cb267e492e57fec8d)), closes [#2171](https://github.com/theholocron/holocron/issues/2171)

### Refactoring

* **cli:** ♻️ doctor secrets takes over doctor credentials ([#2143](https://github.com/theholocron/holocron/issues/2143)) ([1c23956](https://github.com/theholocron/holocron/commit/1c239565d36192d88fbf4ca9e5ad05ffd5df5d6c)), closes [#2136](https://github.com/theholocron/holocron/issues/2136)
* **cli:** doctor secrets --shared replaces doctor shared-values ([#2145](https://github.com/theholocron/holocron/issues/2145)) ([19fdf30](https://github.com/theholocron/holocron/commit/19fdf3099f42430155c5b5cfead34f5ff294c08f)), closes [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136)
* **cli:** doctor secrets --verify replaces doctor tokens ([#2144](https://github.com/theholocron/holocron/issues/2144)) ([df635d0](https://github.com/theholocron/holocron/commit/df635d0e165323b6fab3eb092fa2cedc8a576342)), closes [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136)

### Chores

* **cli:** remove doctor variable-owners, its role is --name and extra ([#2146](https://github.com/theholocron/holocron/issues/2146)) ([481ae39](https://github.com/theholocron/holocron/commit/481ae3944ef6270a35dab6c12a643b1ee549c435)), closes [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136)
* **deps:** bump astro ([#2174](https://github.com/theholocron/holocron/issues/2174)) ([edee617](https://github.com/theholocron/holocron/commit/edee6177dffaa272503120afe6e086136a844ffc))

## [5.0.0-alpha.429](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.428...v5.0.0-alpha.429) (2026-11-14)

### Features

* **cli:** ✨ add token probes for Fern and Vercel ([#2163](https://github.com/theholocron/holocron/issues/2163)) ([ded8273](https://github.com/theholocron/holocron/commit/ded82730d031e8c91ad13dfaf20c192b9bca67c3)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2149](https://github.com/theholocron/holocron/issues/2149) [#2155](https://github.com/theholocron/holocron/issues/2155)

## [5.0.0-alpha.428](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.427...v5.0.0-alpha.428) (2026-11-14)

### Features

* **cli:** ✨ declare each token's layers and permissions in one typed place ([#2159](https://github.com/theholocron/holocron/issues/2159)) ([afd49ca](https://github.com/theholocron/holocron/commit/afd49ca8912ebb4c518ea314c36d20e60a099b5f)), closes [#2147](https://github.com/theholocron/holocron/issues/2147) [#2149](https://github.com/theholocron/holocron/issues/2149)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2170](https://github.com/theholocron/holocron/issues/2170)) ([edb5436](https://github.com/theholocron/holocron/commit/edb5436eee0ca7c60b63db49a5c4696f52cb6cb6))

## [5.0.0-alpha.427](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.426...v5.0.0-alpha.427) (2026-11-13)

### Features

* **cli:** ✨ group the cloudflare token probe by what a layer should and should not have ([#2148](https://github.com/theholocron/holocron/issues/2148)) ([0b98730](https://github.com/theholocron/holocron/commit/0b98730f3cad5b6516e0344b98e2188a4b906ddc)), closes [#2147](https://github.com/theholocron/holocron/issues/2147)

## [5.0.0-alpha.426](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.425...v5.0.0-alpha.426) (2026-11-13)

### Features

* **cli:** ✨ add probe cloudflare token and say what each Cloudflare token needs ([#2140](https://github.com/theholocron/holocron/issues/2140)) ([d414475](https://github.com/theholocron/holocron/commit/d414475314c13cea19cc1f25c3c4c832a049702f)), closes [#2059](https://github.com/theholocron/holocron/issues/2059) [#2147](https://github.com/theholocron/holocron/issues/2147)

### Documentation

* **specs:** 📝 draft the doctor secrets matrix and --env spec ([#2137](https://github.com/theholocron/holocron/issues/2137)) ([db336cc](https://github.com/theholocron/holocron/commit/db336cccd4d9a4ec0e103a7213e577ec92242f93)), closes [#2136](https://github.com/theholocron/holocron/issues/2136) [#2136](https://github.com/theholocron/holocron/issues/2136)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2138](https://github.com/theholocron/holocron/issues/2138)) ([e9778a9](https://github.com/theholocron/holocron/commit/e9778a91c23e3cb2ad431e2ce0046d1468c352c2))

## [5.0.0-alpha.425](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.424...v5.0.0-alpha.425) (2026-11-13)

### Features

* **cli:** ✨ add new issue to file an issue from the CLI ([#2135](https://github.com/theholocron/holocron/issues/2135)) ([2a5ca40](https://github.com/theholocron/holocron/commit/2a5ca40f112d9ae236a8f2ba1a496022855a8059)), closes [#2134](https://github.com/theholocron/holocron/issues/2134) [#2082](https://github.com/theholocron/holocron/issues/2082) [#2134](https://github.com/theholocron/holocron/issues/2134)

## [5.0.0-alpha.424](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.423...v5.0.0-alpha.424) (2026-11-12)

### Bug Fixes

* **notifications:** write the HOLOCRON_NOTIFY_* org secrets for named readers only ([#2132](https://github.com/theholocron/holocron/issues/2132)) ([beb678b](https://github.com/theholocron/holocron/commit/beb678b619922a9af3cdfda4f487c57a7167f97a)), closes [#2131](https://github.com/theholocron/holocron/issues/2131)

### Chores

* **deps:** bump the all-actions group across 4 directories with 4 updates ([#2133](https://github.com/theholocron/holocron/issues/2133)) ([a4fceb3](https://github.com/theholocron/holocron/commit/a4fceb3771fea77201e9b59e7514a902e5a21043))

## [5.0.0-alpha.423](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.422...v5.0.0-alpha.423) (2026-11-12)

### Refactoring

* **cli:** ♻️ add check, export and resolve ([#2117](https://github.com/theholocron/holocron/issues/2117)) ([81b3ea3](https://github.com/theholocron/holocron/commit/81b3ea34f3bb1300a7744c17088bc1864612fef8)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ add close, move, reconcile, link and show ([#2121](https://github.com/theholocron/holocron/issues/2121)) ([0b69d6a](https://github.com/theholocron/holocron/commit/0b69d6a5755fd7ecbb534015f5188b8751066f22)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ add install and update, and sweep the old names ([#2122](https://github.com/theholocron/holocron/issues/2122)) ([0ea4071](https://github.com/theholocron/holocron/commit/0ea40712fe111cd96ef8b27fbc095d096c264f81)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ add list and remove, and list skills ([#2116](https://github.com/theholocron/holocron/issues/2116)) ([0a22ed6](https://github.com/theholocron/holocron/commit/0a22ed66fdbc38d3c7961d7c5e3b40da84dc294c)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ add publish bump-versions, package and tag ([#2120](https://github.com/theholocron/holocron/issues/2120)) ([4ed311d](https://github.com/theholocron/holocron/commit/4ed311d746eec70d64e3ed1b6a6632e501bc794e)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ add setup, upgrade, cleanup and apply ([#2119](https://github.com/theholocron/holocron/issues/2119)) ([b2d3e38](https://github.com/theholocron/holocron/commit/b2d3e381494b5c5a4a6e83068040c01b101da58a)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ move every sync under sync ([#2118](https://github.com/theholocron/holocron/issues/2118)) ([1c82425](https://github.com/theholocron/holocron/commit/1c8242582c347523204c011d264a6b23f3bf1855)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)
* **cli:** ♻️ move the create commands under new ([#2115](https://github.com/theholocron/holocron/issues/2115)) ([817960b](https://github.com/theholocron/holocron/commit/817960bf35a685248934d560c781ead4b2855154)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)

### Documentation

* **specs:** 📝 move the settled secrets specs out of .notes and accept them ([#2127](https://github.com/theholocron/holocron/issues/2127)) ([5a22112](https://github.com/theholocron/holocron/commit/5a2211296993a2a302250594b14f168c29a4cfba)), closes [#2061](https://github.com/theholocron/holocron/issues/2061) [#2062](https://github.com/theholocron/holocron/issues/2062) [#2063](https://github.com/theholocron/holocron/issues/2063) [#2069](https://github.com/theholocron/holocron/issues/2069) [#2076](https://github.com/theholocron/holocron/issues/2076) [#2089](https://github.com/theholocron/holocron/issues/2089) [#1817](https://github.com/theholocron/holocron/issues/1817)

### Chores

* **deps:** bump posthog-node ([#2126](https://github.com/theholocron/holocron/issues/2126)) ([f661e59](https://github.com/theholocron/holocron/commit/f661e591faf6b8ad6f528d8adaaf2caa4f3c30eb))
* **deps:** bump the all-actions group with 7 updates ([#2100](https://github.com/theholocron/holocron/issues/2100)) ([4c3beff](https://github.com/theholocron/holocron/commit/4c3beff946b2128fba3f36aa551a99021527f3b9))

## [5.0.0-alpha.422](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.421...v5.0.0-alpha.422) (2026-11-12)

### Bug Fixes

* **doctor:** make the GitHub release token optional for doctor credentials ([#2111](https://github.com/theholocron/holocron/issues/2111)) ([6896236](https://github.com/theholocron/holocron/commit/68962361e363cbb32bf889f0b28300f3e8cb3a7a)), closes [#2059](https://github.com/theholocron/holocron/issues/2059)

## [5.0.0-alpha.421](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.420...v5.0.0-alpha.421) (2026-11-12)

### Bug Fixes

* **secrets:** refuse a secrets sync for an environment with no repo.secrets.sync entry ([#2105](https://github.com/theholocron/holocron/issues/2105)) ([26bb984](https://github.com/theholocron/holocron/commit/26bb9842f479673c6ffce1df81f877c17b241bcc)), closes [#2104](https://github.com/theholocron/holocron/issues/2104)

## [5.0.0-alpha.420](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.419...v5.0.0-alpha.420) (2026-11-12)

### Features

* **doctor:** doctor shared-values finds secrets sharing a value between layers ([#2093](https://github.com/theholocron/holocron/issues/2093)) ([683456a](https://github.com/theholocron/holocron/commit/683456a7c6a421ccf04d6bb1edbdb2dd51c62632)), closes [#2089](https://github.com/theholocron/holocron/issues/2089)

### Chores

* **deps:** bump @sentry/node from 10.75.2 to 11.11.0 ([#2099](https://github.com/theholocron/holocron/issues/2099)) ([573b27d](https://github.com/theholocron/holocron/commit/573b27d3065664555b35d3998d18d4fe605576f3))
* **deps:** bump posthog-node ([#2098](https://github.com/theholocron/holocron/issues/2098)) ([18afc04](https://github.com/theholocron/holocron/commit/18afc04ae34669b8d698ded95d99c2808dff904d))
* **specs:** 🔧 🔄 sync spec discussions ([#2102](https://github.com/theholocron/holocron/issues/2102)) ([318962d](https://github.com/theholocron/holocron/commit/318962d81306d5476c4edd98939e634001d18306))
* **specs:** 🔧 🔄 sync spec discussions ([#2107](https://github.com/theholocron/holocron/issues/2107)) ([ba6380a](https://github.com/theholocron/holocron/commit/ba6380a26f45bb433647187f22e00e36a0ee1acb))

## [5.0.0-alpha.419](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.418...v5.0.0-alpha.419) (2026-11-11)

### Features

* **secrets:** name who can read an org secret when the sync writes it ([#2095](https://github.com/theholocron/holocron/issues/2095)) ([abe8825](https://github.com/theholocron/holocron/commit/abe88255ac61fd3edc41b47b9b9e4c97cfcacca2)), closes [#2062](https://github.com/theholocron/holocron/issues/2062)

## [5.0.0-alpha.418](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.417...v5.0.0-alpha.418) (2026-11-11)

### Bug Fixes

* **1password:** 🔒 export-environment writes to .holocron/.private ([#2090](https://github.com/theholocron/holocron/issues/2090)) ([3e81cef](https://github.com/theholocron/holocron/commit/3e81cef88cf2dc382ddb74b8b6396da4d237e0d6)), closes [#2076](https://github.com/theholocron/holocron/issues/2076)

### Documentation

* **cli:** 📝 accept the verb-first command spec, supersede SPEC-0040 ([#2088](https://github.com/theholocron/holocron/issues/2088)) ([aba55b9](https://github.com/theholocron/holocron/commit/aba55b9fb0779dd49a69d025ebec2de921163df4)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)

## [5.0.0-alpha.417](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.416...v5.0.0-alpha.417) (2026-11-11)

### Features

* **secrets:** 🔒 a git-ignored .holocron/.private directory for secrets ([#2081](https://github.com/theholocron/holocron/issues/2081)) ([90eae69](https://github.com/theholocron/holocron/commit/90eae69cf276b5c97ec50272784c5083a006c091)), closes [#2078](https://github.com/theholocron/holocron/issues/2078) [#2078](https://github.com/theholocron/holocron/issues/2078)

### Documentation

* **cli:** 📝 spec the verb-first command grammar ([#2083](https://github.com/theholocron/holocron/issues/2083)) ([47ef513](https://github.com/theholocron/holocron/commit/47ef513034bdb654242e6da6fb6054e04a88c26d)), closes [#2082](https://github.com/theholocron/holocron/issues/2082)

### Chores

* **credentials:** remove the old-name fallback now the Environments are renamed ([#2085](https://github.com/theholocron/holocron/issues/2085)) ([b0044e3](https://github.com/theholocron/holocron/commit/b0044e37000897896cc6c412d36c51396848fa76)), closes [#2080](https://github.com/theholocron/holocron/issues/2080)
* **secrets:** stop syncing the Lighthouse token ([#2084](https://github.com/theholocron/holocron/issues/2084)) ([01059b9](https://github.com/theholocron/holocron/commit/01059b953af374eab03a0e8ddbb656056c57a8c3)), closes [#2058](https://github.com/theholocron/holocron/issues/2058)
* **specs:** 🔧 🔄 sync spec discussions ([#2086](https://github.com/theholocron/holocron/issues/2086)) ([2909e95](https://github.com/theholocron/holocron/commit/2909e95ff63ff3c8f2d3a3c8426c6c88bc0b37c3))
* **specs:** 🔧 🔄 sync spec discussions ([#2087](https://github.com/theholocron/holocron/issues/2087)) ([cd246d5](https://github.com/theholocron/holocron/commit/cd246d5e5a65c80f5639baba24469c889075e70d))

## [5.0.0-alpha.416](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.415...v5.0.0-alpha.416) (2026-11-11)

### Features

* **1password:** 🔑 a probe that exports one Environment to a .credentials file ([#2077](https://github.com/theholocron/holocron/issues/2077)) ([29cb8ea](https://github.com/theholocron/holocron/commit/29cb8ea74499b94eca52b70af437cb15223f1944)), closes [#2076](https://github.com/theholocron/holocron/issues/2076)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2079](https://github.com/theholocron/holocron/issues/2079)) ([1acd9e7](https://github.com/theholocron/holocron/commit/1acd9e7a01c82378ca5f06baae4aaff4e9f12037))

## [5.0.0-alpha.415](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.414...v5.0.0-alpha.415) (2026-11-11)

### Features

* **config:** 🔑 name a layer, not a 1Password Environment, in the config ([#2072](https://github.com/theholocron/holocron/issues/2072)) ([78614d7](https://github.com/theholocron/holocron/commit/78614d7edf7bf95ac1781f124623174aca144397)), closes [#2069](https://github.com/theholocron/holocron/issues/2069)

### Documentation

* **sentinel:** 📝 use measure:docs and measure:bundle in the check-names spec ([#2074](https://github.com/theholocron/holocron/issues/2074)) ([f063ae9](https://github.com/theholocron/holocron/commit/f063ae93f9d43487e46bad76a5b89a2d12843662)), closes [#2036](https://github.com/theholocron/holocron/issues/2036) [#2070](https://github.com/theholocron/holocron/issues/2070)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2075](https://github.com/theholocron/holocron/issues/2075)) ([08cf20b](https://github.com/theholocron/holocron/commit/08cf20b7d352433878a9d0b1a9112f144717dab3))

## [5.0.0-alpha.414](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.413...v5.0.0-alpha.414) (2026-11-11)

### Refactoring

* **ci:** make measure a suite: measure:docs and measure:bundle ([#2071](https://github.com/theholocron/holocron/issues/2071)) ([89d7323](https://github.com/theholocron/holocron/commit/89d732320d7b84cce48096f98820e0a4a5a11581)), closes [#2070](https://github.com/theholocron/holocron/issues/2070) [#2070](https://github.com/theholocron/holocron/issues/2070)

## [5.0.0-alpha.413](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.412...v5.0.0-alpha.413) (2026-11-11)

### Refactoring

* **sentinel:** ♻️ name checks sentinel:<task id> / <Action> with a removable prefix ([#2037](https://github.com/theholocron/holocron/issues/2037)) ([f3e8251](https://github.com/theholocron/holocron/commit/f3e82513fe08c99bb15cb4b0df08a4043ac329e7)), closes [#2036](https://github.com/theholocron/holocron/issues/2036) [#2036](https://github.com/theholocron/holocron/issues/2036) [#2036](https://github.com/theholocron/holocron/issues/2036)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2073](https://github.com/theholocron/holocron/issues/2073)) ([e3ed27d](https://github.com/theholocron/holocron/commit/e3ed27dac2e5a0e0a8ee40428826367a768529fe))

## [5.0.0-alpha.412](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.411...v5.0.0-alpha.412) (2026-11-11)

### Features

* **credentials:** derive the 1Password Environment name from repo and layer ([#2064](https://github.com/theholocron/holocron/issues/2064)) ([fd80507](https://github.com/theholocron/holocron/commit/fd805074f12f6e409cac3675781170858b23613c)), closes [#2063](https://github.com/theholocron/holocron/issues/2063)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#2068](https://github.com/theholocron/holocron/issues/2068)) ([b6a7ff5](https://github.com/theholocron/holocron/commit/b6a7ff5c082b2a867b6634955a7235c80022b0cd))

## [5.0.0-alpha.411](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.410...v5.0.0-alpha.411) (2026-11-11)

### Features

* **secrets:** 🔒 send only an explicit list of keys to a deployment ([#2065](https://github.com/theholocron/holocron/issues/2065)) ([aaa8e9f](https://github.com/theholocron/holocron/commit/aaa8e9f4f4efafebc81b9bb673f7840494015866)), closes [#2061](https://github.com/theholocron/holocron/issues/2061)

### Chores

* **ci:** 🔑 read the Sentinel App id from an organization variable ([#2060](https://github.com/theholocron/holocron/issues/2060)) ([cbc8d36](https://github.com/theholocron/holocron/commit/cbc8d369b3ed25b8ef74a850cb67da67d7f54965)), closes [#2058](https://github.com/theholocron/holocron/issues/2058)
* **config:** 🔑 list the local and CI copies of org tokens as shared variables ([#2057](https://github.com/theholocron/holocron/issues/2057)) ([047e342](https://github.com/theholocron/holocron/commit/047e3429967f7ac4f4ae8e3521aadad43993c333)), closes [#2041](https://github.com/theholocron/holocron/issues/2041)
* **specs:** 🔧 🔄 sync spec discussions ([#2066](https://github.com/theholocron/holocron/issues/2066)) ([38d257e](https://github.com/theholocron/holocron/commit/38d257eb27a32aff40b429cccd82e1f4d642f162))

## [5.0.0-alpha.410](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.409...v5.0.0-alpha.410) (2026-11-10)

### Bug Fixes

* **cli:** 🩺 read GitHub names in doctor variable-owners with the credential chain ([#2056](https://github.com/theholocron/holocron/issues/2056)) ([5091242](https://github.com/theholocron/holocron/commit/5091242d1b5ce9bdcacd05c8cc2bc1afa06ac5be)), closes [#2041](https://github.com/theholocron/holocron/issues/2041)

## [5.0.0-alpha.409](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.408...v5.0.0-alpha.409) (2026-11-10)

### Features

* **cli:** 🩺 add doctor variable-owners to flag a variable in two places ([#2051](https://github.com/theholocron/holocron/issues/2051)) ([c8dff7f](https://github.com/theholocron/holocron/commit/c8dff7f0ab3027d4bd8b55b94cea7dd4439bc276)), closes [#2041](https://github.com/theholocron/holocron/issues/2041) [#1672](https://github.com/theholocron/holocron/issues/1672) [#2041](https://github.com/theholocron/holocron/issues/2041)

### Documentation

* **specs:** 📚 move the [#prs](https://github.com/theholocron/holocron/issues/prs) feed spec to the wiki as accepted ([#2053](https://github.com/theholocron/holocron/issues/2053)) ([dde0d92](https://github.com/theholocron/holocron/commit/dde0d926aaa0e4173dfa02ec7e0c7608a7d38060)), closes [#1738](https://github.com/theholocron/holocron/issues/1738) [#1738](https://github.com/theholocron/holocron/issues/1738)

### Chores

* **secrets:** 🔑 read the Turbo and Sentry org tokens by HOLOCRON_ name ([#2054](https://github.com/theholocron/holocron/issues/2054)) ([a86c0a1](https://github.com/theholocron/holocron/commit/a86c0a181ff2f8d3e2e5210b9c28f4704f2abf4b)), closes [#1711](https://github.com/theholocron/holocron/issues/1711)
* **specs:** 🔧 🔄 sync spec discussions ([#2055](https://github.com/theholocron/holocron/issues/2055)) ([37b2d33](https://github.com/theholocron/holocron/commit/37b2d3371ffee7f094514460defad9c73bafa7a0))

## [5.0.0-alpha.408](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.407...v5.0.0-alpha.408) (2026-11-10)

### Bug Fixes

* **pkg-utils:** 🐛 read ** and ! workspace patterns and package.json workspaces ([#2050](https://github.com/theholocron/holocron/issues/2050)) ([df2ae93](https://github.com/theholocron/holocron/commit/df2ae930a8af766a3587a9d86b19147c885699af)), closes [#2049](https://github.com/theholocron/holocron/issues/2049)

## [5.0.0-alpha.407](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.406...v5.0.0-alpha.407) (2026-11-10)

### Features

* **cli:** ✨ add notifications dedupe to clear a forum's duplicate posts ([#2048](https://github.com/theholocron/holocron/issues/2048)) ([9598d53](https://github.com/theholocron/holocron/commit/9598d53830d39c232c7d50d16ecdd13ab8258c15)), closes [#2032](https://github.com/theholocron/holocron/issues/2032)

## [5.0.0-alpha.406](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.405...v5.0.0-alpha.406) (2026-11-10)

### Features

* **observability:** ✨ 🌐 add browser and edge adapters for Sentry and PostHog ([#2040](https://github.com/theholocron/holocron/issues/2040)) ([cf46b57](https://github.com/theholocron/holocron/commit/cf46b57d05d82da47d038439cab6ff15a24b49dc)), closes [#637](https://github.com/theholocron/holocron/issues/637) [#633](https://github.com/theholocron/holocron/issues/633)
* **observability:** ✨ 📱 add React Native adapters for Sentry and PostHog ([#2042](https://github.com/theholocron/holocron/issues/2042)) ([dfe28a6](https://github.com/theholocron/holocron/commit/dfe28a6b88cf3e8dd8d86edcb697e0d520ef3a91)), closes [#637](https://github.com/theholocron/holocron/issues/637) [#633](https://github.com/theholocron/holocron/issues/633) [#637](https://github.com/theholocron/holocron/issues/637)

### Documentation

* **council:** 📚 say overlapping runs converge on one issue, with the limits ([#2047](https://github.com/theholocron/holocron/issues/2047)) ([aedf6e4](https://github.com/theholocron/holocron/commit/aedf6e4d31c1abbb49d7d0a0217ba7690a0352b1)), closes [#2016](https://github.com/theholocron/holocron/issues/2016)

## [5.0.0-alpha.405](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.404...v5.0.0-alpha.405) (2026-11-10)

### Features

* **sentry:** ✨ push NEXT_PUBLIC_SENTRY_DSN only in a Next.js repo ([#2046](https://github.com/theholocron/holocron/issues/2046)) ([8f4ee8d](https://github.com/theholocron/holocron/commit/8f4ee8dd90d7d964936ee9f8c26653d4d5764ef0)), closes [#1711](https://github.com/theholocron/holocron/issues/1711)

## [5.0.0-alpha.404](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.403...v5.0.0-alpha.404) (2026-11-10)

### Bug Fixes

* **ideas:** 🔀 make overlapping ideas sync runs converge on one issue ([#2045](https://github.com/theholocron/holocron/issues/2045)) ([6db8069](https://github.com/theholocron/holocron/commit/6db806921bcd42eb903bbc0d90252396f0e903ee)), closes [#1994](https://github.com/theholocron/holocron/issues/1994)

## [5.0.0-alpha.403](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.402...v5.0.0-alpha.403) (2026-11-10)

### Bug Fixes

* **council:** 🐚 expand ~ and run the CLI through the login shell so one setup works on every Mac ([#2034](https://github.com/theholocron/holocron/issues/2034)) ([9b22e61](https://github.com/theholocron/holocron/commit/9b22e61c97e3094ac620a55fcc927763285b7303)), closes [#2016](https://github.com/theholocron/holocron/issues/2016)
* **sentinel:** 🐛 read the forum again before de-duplicating the PR feed posts ([#2032](https://github.com/theholocron/holocron/issues/2032)) ([0607922](https://github.com/theholocron/holocron/commit/060792287d4077dbbdb03132f22ea3e981f2e3dd))

### Documentation

* **env:** 📚 write down the one-owner-per-variable rule and fix stale Sentinel names ([#2039](https://github.com/theholocron/holocron/issues/2039)) ([fb0cda8](https://github.com/theholocron/holocron/commit/fb0cda84032d4c5e8c164b356f0146f897a39632)), closes [#1672](https://github.com/theholocron/holocron/issues/1672)

### Chores

* **secrets:** 🔑 rename the Sentinel App org secrets to SENTINEL_GITHUB_APP_* ([#2043](https://github.com/theholocron/holocron/issues/2043)) ([883b925](https://github.com/theholocron/holocron/commit/883b9253c861e2b0d77f7261d1fb7ba1d924ed9e)), closes [#1672](https://github.com/theholocron/holocron/issues/1672)

## [5.0.0-alpha.402](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.401...v5.0.0-alpha.402) (2026-11-10)

### Features

* **notifications:** ✨ 🔀 give the prs forum a default reaction and starter reactions ([#2033](https://github.com/theholocron/holocron/issues/2033)) ([d0b11a0](https://github.com/theholocron/holocron/commit/d0b11a0d74b94dfd4461a8d1ebeced1d043711c9))

### Documentation

* 📚️ 📝 say sync-templates opens pull requests, as it has since [#2000](https://github.com/theholocron/holocron/issues/2000) ([#2031](https://github.com/theholocron/holocron/issues/2031)) ([c176c66](https://github.com/theholocron/holocron/commit/c176c668809d4d42eb8e60b276109f1709ab2814))

## [5.0.0-alpha.401](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.400...v5.0.0-alpha.401) (2026-11-10)

### Features

* **ideas:** 💡 declare the Obsidian ideas vault in holocron.config ([#2030](https://github.com/theholocron/holocron/issues/2030)) ([b00154e](https://github.com/theholocron/holocron/commit/b00154e3ae19c02a86e7e29157ab60cc77a810f2)), closes [#2022](https://github.com/theholocron/holocron/issues/2022) [#1994](https://github.com/theholocron/holocron/issues/1994)

### Documentation

* **comlink:** 📝 say HOLOCRON_SENTRY_COMLINK_TOKEN is not a Worker secret ([#2029](https://github.com/theholocron/holocron/issues/2029)) ([3e41aa9](https://github.com/theholocron/holocron/commit/3e41aa9f8cef5be4546d9ad123e57f1464e33277))

## [5.0.0-alpha.400](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.399...v5.0.0-alpha.400) (2026-11-10)

### Features

* **ideas:** 🗂️ add a vault option to the Obsidian provider ([#2028](https://github.com/theholocron/holocron/issues/2028)) ([bb3ec7c](https://github.com/theholocron/holocron/commit/bb3ec7c1f169dae2b854a60331c1ff35e84d5ff9))

## [5.0.0-alpha.399](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.398...v5.0.0-alpha.399) (2026-11-10)

### Features

* **ideas:** 🔎 find a filed note with Issues.search text, not the last 100 issues ([#2027](https://github.com/theholocron/holocron/issues/2027)) ([75e9ced](https://github.com/theholocron/holocron/commit/75e9ceda249770b75dd2f3d0fb18e651aeb855d4))

## [5.0.0-alpha.398](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.397...v5.0.0-alpha.398) (2026-11-10)

### Features

* **ideas:** 📝 add ideas promote to write a draft spec from a filed idea ([#2026](https://github.com/theholocron/holocron/issues/2026)) ([95cd096](https://github.com/theholocron/holocron/commit/95cd096b9471922a97d373a71bd7d0ecdd25135c)), closes [#2017](https://github.com/theholocron/holocron/issues/2017) [#1994](https://github.com/theholocron/holocron/issues/1994)

## [5.0.0-alpha.397](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.396...v5.0.0-alpha.397) (2026-11-10)

### Features

* **ideas:** 🧩 add Council, the Obsidian plugin that files an idea and sets its status ([#2019](https://github.com/theholocron/holocron/issues/2019)) ([50adb16](https://github.com/theholocron/holocron/commit/50adb1695ce2bfb41edb7dda1ecd198bfe9cb429)), closes [#2016](https://github.com/theholocron/holocron/issues/2016)

## [5.0.0-alpha.396](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.395...v5.0.0-alpha.396) (2026-11-09)

### Features

* **ideas:** 🧠 add the ideas capability and an Obsidian provider ([#2024](https://github.com/theholocron/holocron/issues/2024)) ([400ad2d](https://github.com/theholocron/holocron/commit/400ad2d2f8fa3721cd2d13326a1cae4ec133f103)), closes [#2022](https://github.com/theholocron/holocron/issues/2022) [#1994](https://github.com/theholocron/holocron/issues/1994)

### Documentation

* **ideas:** 💡 spec the ideas capability, an Obsidian provider and the Council plugin ([#2023](https://github.com/theholocron/holocron/issues/2023)) ([b0ef860](https://github.com/theholocron/holocron/commit/b0ef8601b20076960268ffaec0deded6369144bf)), closes [#1994](https://github.com/theholocron/holocron/issues/1994) [#2022](https://github.com/theholocron/holocron/issues/2022)

### Chores

* 🔧 add more apps ([#2025](https://github.com/theholocron/holocron/issues/2025)) ([aeadab7](https://github.com/theholocron/holocron/commit/aeadab7cc58c73c9d53b63f18dc52ae38e88028e))

## [5.0.0-alpha.395](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.394...v5.0.0-alpha.395) (2026-11-09)

### Features

* **ideas:** 💡 add holocron ideas sync (part 1 of the ideas vault) ([#2004](https://github.com/theholocron/holocron/issues/2004)) ([99e4cd0](https://github.com/theholocron/holocron/commit/99e4cd0e3c12571451bfd34eb8071255ce6b71e5)), closes [#1994](https://github.com/theholocron/holocron/issues/1994)
* **issues:** 🔎 let Issues.search filter by text ([#2006](https://github.com/theholocron/holocron/issues/2006)) ([ba0c983](https://github.com/theholocron/holocron/commit/ba0c983f68ebff04649b81b093f38ce2def2e84e)), closes [#2005](https://github.com/theholocron/holocron/issues/2005)

### Bug Fixes

* **cli:** 🐛 pin deploy stage's [@theholocron](https://github.com/theholocron) alpha deps to npm's alpha tag ([#2012](https://github.com/theholocron/holocron/issues/2012)) ([f7c3f3e](https://github.com/theholocron/holocron/commit/f7c3f3e36683136d2ada7a880b10d6a120060f16)), closes [#2010](https://github.com/theholocron/holocron/issues/2010)
* **cli:** 🐛 run the CLI from source with a text-import preload (start:source) ([#2013](https://github.com/theholocron/holocron/issues/2013)) ([784627a](https://github.com/theholocron/holocron/commit/784627a4caecf546be42a2e9da1cb4aa507315b5)), closes [#2007](https://github.com/theholocron/holocron/issues/2007)

## [5.0.0-alpha.394](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.393...v5.0.0-alpha.394) (2026-11-09)

### Refactoring

* **cli:** ♻️ group src/ by concern: auth/, cli/, issues-provider/, probes/, load-config/ ([#2001](https://github.com/theholocron/holocron/issues/2001)) ([862cc22](https://github.com/theholocron/holocron/commit/862cc220f2e1d585e88ac10c6db2cbd3df94e627)), closes [#1747](https://github.com/theholocron/holocron/issues/1747)

### Documentation

* **ideas:** 💡 correct the property editor claim and skip template folders in the ideas spec ([#2003](https://github.com/theholocron/holocron/issues/2003)) ([6f0ae72](https://github.com/theholocron/holocron/commit/6f0ae72b3dd96dbffa218af035ffb8e64de70c8f)), closes [#1994](https://github.com/theholocron/holocron/issues/1994)

## [5.0.0-alpha.393](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.392...v5.0.0-alpha.393) (2026-11-09)

### Features

* **cli:** 🔑 add --force to publish --sync-trust, to replace a Trusted Publisher entry npm expired ([#1988](https://github.com/theholocron/holocron/issues/1988)) ([64219f9](https://github.com/theholocron/holocron/commit/64219f91db059401b97cfced551a62be34ab3609)), closes [#689](https://github.com/theholocron/holocron/issues/689)

### Bug Fixes

* **astromech:** 🐛 run the deploy script on release, not the renamed delivery.deploy ([#1998](https://github.com/theholocron/holocron/issues/1998)) ([62060dd](https://github.com/theholocron/holocron/commit/62060dd3c8dd435188908f4edebd1461c958ad79))

### Chores

* remove media dir ([#1999](https://github.com/theholocron/holocron/issues/1999)) ([1331c85](https://github.com/theholocron/holocron/commit/1331c85581231a4b7df62629a5f6fe886cfa932d))

## [5.0.0-alpha.392](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.391...v5.0.0-alpha.392) (2026-11-09)

### Bug Fixes

* **cli:** 🐛 stage an .npmrc and the required peers in the Sentinel deploy payload ([#1993](https://github.com/theholocron/holocron/issues/1993)) ([1b0708c](https://github.com/theholocron/holocron/commit/1b0708cb84d98c783e507e1a7cee5251a5327440)), closes [#1990](https://github.com/theholocron/holocron/issues/1990) [#1991](https://github.com/theholocron/holocron/issues/1991)

## [5.0.0-alpha.391](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.390...v5.0.0-alpha.391) (2026-11-09)

### Bug Fixes

* **vercel:** 🐛 send the vercel.json installCommand with a deployment made from files ([#1991](https://github.com/theholocron/holocron/issues/1991)) ([cea7f0d](https://github.com/theholocron/holocron/commit/cea7f0d2f2e09990f51b558b5f0baef63d312af2))

### Documentation

* **ideas:** 💡 spec an ideas vault as an inbox in front of the issue ([#1995](https://github.com/theholocron/holocron/issues/1995)) ([42989ad](https://github.com/theholocron/holocron/commit/42989adfe7ba2619d87b3b95dbde528c1eb95430)), closes [#1994](https://github.com/theholocron/holocron/issues/1994)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#1996](https://github.com/theholocron/holocron/issues/1996)) ([8bdf66a](https://github.com/theholocron/holocron/commit/8bdf66a3ba968f51467aee2e23c9531572e4b252))

## [5.0.0-alpha.390](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.389...v5.0.0-alpha.390) (2026-11-09)

### Bug Fixes

* **sentinel:** 🐛 install the Vercel payload with --legacy-peer-deps, so the deployment builds ([#1990](https://github.com/theholocron/holocron/issues/1990)) ([5c5ecef](https://github.com/theholocron/holocron/commit/5c5ecef7cc20004dc1c01abeb8edf2433e37ccf0))

## [5.0.0-alpha.389](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.388...v5.0.0-alpha.389) (2026-11-09)

### Features

* **env:** 🏷️ sync the Lighthouse CI token as HOLOCRON_LIGHTHOUSE_TOKEN ([#1986](https://github.com/theholocron/holocron/issues/1986)) ([06b7e36](https://github.com/theholocron/holocron/commit/06b7e3683a7334455ec28672314a4be21bba5606)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)

### Bug Fixes

* **cli:** 🩹 publish the ./presets subpath so holocron.config.ts can import it from a packed copy ([#1987](https://github.com/theholocron/holocron/issues/1987)) ([9c34af8](https://github.com/theholocron/holocron/commit/9c34af8ea7f122eeeb8442472866a813aa178fe6))

### Chores

* **ci:** 🔥 remove the dead super-linter and Storybook secrets ([#1985](https://github.com/theholocron/holocron/issues/1985)) ([9521564](https://github.com/theholocron/holocron/commit/9521564c1bca3d8af2555c17a812cab0012cacec)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)

## [5.0.0-alpha.388](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.387...v5.0.0-alpha.388) (2026-11-09)

### Features

* **env:** 🏷️ read the synced organization secrets by their HOLOCRON_ name first ([#1983](https://github.com/theholocron/holocron/issues/1983)) ([404e648](https://github.com/theholocron/holocron/commit/404e64864bd93cb8aa432852f8c893e8debdf7bc)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)
* **env:** 🏷️ sync the AXIOM_ORG organization variable as HOLOCRON_AXIOM_ORG ([#1984](https://github.com/theholocron/holocron/issues/1984)) ([f972caa](https://github.com/theholocron/holocron/commit/f972caa826bda1e40ddce7bed4ec8ac68b4efe17)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)

### Chores

* **env:** 🏷️ list only RELEASE_GROUP as deferred ([#1980](https://github.com/theholocron/holocron/issues/1980)) ([f2f1249](https://github.com/theholocron/holocron/commit/f2f12494bd7015865ccbf5f37c053eb156e4678f)), closes [#1864](https://github.com/theholocron/holocron/issues/1864) [#1979](https://github.com/theholocron/holocron/issues/1979)

## [5.0.0-alpha.387](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.386...v5.0.0-alpha.387) (2026-11-08)

### Features

* **cli:** ✨ add holocron doctor logs to check the Axiom datasets exist ([#1981](https://github.com/theholocron/holocron/issues/1981)) ([d20a512](https://github.com/theholocron/holocron/commit/d20a5122becb2a1ac104588498896f6d042a8925)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)
* **env:** 🏷️ read HOLOCRON_AXIOM_ORG before AXIOM_ORG ([#1977](https://github.com/theholocron/holocron/issues/1977)) ([c63ead8](https://github.com/theholocron/holocron/commit/c63ead87803c908aa346cf458bf6fcb781f4eeba)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)
* **env:** 🏷️ read the synced organization variables by their HOLOCRON_ name first ([#1982](https://github.com/theholocron/holocron/issues/1982)) ([c1cc656](https://github.com/theholocron/holocron/commit/c1cc656b46c023fe3cf06ff34571c84dd049879e)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)

## [5.0.0-alpha.386](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.385...v5.0.0-alpha.386) (2026-11-08)

### Features

* **env:** 🏷️ read HOLOCRON_ENVIRONMENT before ENVIRONMENT ([#1971](https://github.com/theholocron/holocron/issues/1971)) ([34c7660](https://github.com/theholocron/holocron/commit/34c76602a4e6cef2036d6d703862a8bc93b2f2d1)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)
* **sentinel:** 🏷️ read SENTINEL_GITHUB_APP_ID and SENTINEL_GITHUB_APP_PRIVATE_KEY ([#1978](https://github.com/theholocron/holocron/issues/1978)) ([633d8ca](https://github.com/theholocron/holocron/commit/633d8ca14989207211766273974efee9017f312c)), closes [#1864](https://github.com/theholocron/holocron/issues/1864)

## [5.0.0-alpha.385](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.384...v5.0.0-alpha.385) (2026-11-08)

### Chores

* **deps:** bump @napi-rs/keyring from 1.3.0 to 2.1.2 ([#1975](https://github.com/theholocron/holocron/issues/1975)) ([6eb696a](https://github.com/theholocron/holocron/commit/6eb696a4caa2332907dfe4999073444b75c7e7f1))
* **deps:** bump @sentry/node from 10.75.2 to 11.10.0 ([#1976](https://github.com/theholocron/holocron/issues/1976)) ([c70a59e](https://github.com/theholocron/holocron/commit/c70a59ec329945d29786590f0aab96ec52fcaa4d))
* **deps:** bump dotenv from 17.4.2 to 18.0.9 ([#1974](https://github.com/theholocron/holocron/issues/1974)) ([9257b67](https://github.com/theholocron/holocron/commit/9257b674b462d0462fc7dc12ff9a51a2100e7c6c))
* **deps:** bump lint-staged from 16.4.0 to 17.6.0 ([#1973](https://github.com/theholocron/holocron/issues/1973)) ([fcf59c2](https://github.com/theholocron/holocron/commit/fcf59c2f0cedffd2c346335fa172f961e16b55c5))

## [5.0.0-alpha.384](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.383...v5.0.0-alpha.384) (2026-11-08)

### Bug Fixes

* **repo:** 🏷️ label Dependabot pull requests dependencies only, so repo setup stays clean ([#1970](https://github.com/theholocron/holocron/issues/1970)) ([3476002](https://github.com/theholocron/holocron/commit/3476002a6b908639a4b5ed6c03e4a4a243ea2af7)), closes [#1967](https://github.com/theholocron/holocron/issues/1967)

### Chores

* **deps:** bump vite from 8.3.5 to 8.3.6 in the all-dependencies group ([#1972](https://github.com/theholocron/holocron/issues/1972)) ([02b67f4](https://github.com/theholocron/holocron/commit/02b67f49bf4b16b06c1b1e5261faa0d6cb5b3a18))

## [5.0.0-alpha.383](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.382...v5.0.0-alpha.383) (2026-11-08)

### Bug Fixes

* **sentinel:** 🐛 resolve stale review threads on the dev instance too ([#1969](https://github.com/theholocron/holocron/issues/1969)) ([de04dc0](https://github.com/theholocron/holocron/commit/de04dc082fe57c8354e511acd217bbf3b05b3242)), closes [#1968](https://github.com/theholocron/holocron/issues/1968)

## [5.0.0-alpha.382](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.381...v5.0.0-alpha.382) (2026-11-08)

### Features

* **migrate:** ✨ show a progress spinner with a counter for migrate and sync issues ([#1966](https://github.com/theholocron/holocron/issues/1966)) ([75d2fd1](https://github.com/theholocron/holocron/commit/75d2fd1d07e5820a511a1639f62fed4635be178d)), closes [#1965](https://github.com/theholocron/holocron/issues/1965)
* **tsdown-config:** ✨ let a package set its own bundle-size limit ([#1961](https://github.com/theholocron/holocron/issues/1961)) ([5f0dcd6](https://github.com/theholocron/holocron/commit/5f0dcd6a589607289a57325d1d2041898f6c36b2)), closes [holocron#762](https://github.com/theholocron/holocron/issues/762) [holocron#922](https://github.com/theholocron/holocron/issues/922) [#1950](https://github.com/theholocron/holocron/issues/1950)

### Bug Fixes

* **sentinel:** 🐛 limit auto-fix commits to lines the pull request added ([#1962](https://github.com/theholocron/holocron/issues/1962)) ([d48c8d1](https://github.com/theholocron/holocron/commit/d48c8d1fdc06543b6467762be6c0a7d2caa4fb01)), closes [#1949](https://github.com/theholocron/holocron/issues/1949) [#1950](https://github.com/theholocron/holocron/issues/1950)
* **sentinel:** 🐛 post only what is new in the error review ([#1964](https://github.com/theholocron/holocron/issues/1964)) ([9eb98c3](https://github.com/theholocron/holocron/commit/9eb98c309a811608c2712b9fc6f0700dafaa8089)), closes [#1949](https://github.com/theholocron/holocron/issues/1949) [#1950](https://github.com/theholocron/holocron/issues/1950)

## [5.0.0-alpha.381](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.380...v5.0.0-alpha.381) (2026-11-08)

### Features

* **migrate:** ✨ cap how many issues are read, from the first- or last-created end ([#1960](https://github.com/theholocron/holocron/issues/1960)) ([c0ad9fa](https://github.com/theholocron/holocron/commit/c0ad9fae287b7a5105fd33c721a0dda98c7ba216)), closes [#1959](https://github.com/theholocron/holocron/issues/1959)

## [5.0.0-alpha.380](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.379...v5.0.0-alpha.380) (2026-11-08)

### Bug Fixes

* **cli:** 🐛 check the callers a package config generates in generated check ([#1949](https://github.com/theholocron/holocron/issues/1949)) ([63b4dd9](https://github.com/theholocron/holocron/commit/63b4dd939a5ae608edf9940e11e8638201cf9cc6)), closes [#1947](https://github.com/theholocron/holocron/issues/1947) [#1947](https://github.com/theholocron/holocron/issues/1947)

## [5.0.0-alpha.379](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.378...v5.0.0-alpha.379) (2026-11-08)

### Bug Fixes

* **sentinel:** 🐛 ignore MD037 only inside an MDX comment, not in all .mdx text ([#1956](https://github.com/theholocron/holocron/issues/1956)) ([b753cd3](https://github.com/theholocron/holocron/commit/b753cd31f024b9b95dc62faae3f8fe2398a9cd09)), closes [#1950](https://github.com/theholocron/holocron/issues/1950)

## [5.0.0-alpha.378](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.377...v5.0.0-alpha.378) (2026-11-08)

### Bug Fixes

* **github:** 🐛 export a board's issues a few at a time, and explain GitHub's secondary limit ([#1958](https://github.com/theholocron/holocron/issues/1958)) ([6eac58a](https://github.com/theholocron/holocron/commit/6eac58a80d747f0f038730467a8c370a9fb8c5a6)), closes [#1957](https://github.com/theholocron/holocron/issues/1957)
* **sentinel:** 🐛 do not flag cache-mode in the actionlint check, which GitHub accepts ([#1955](https://github.com/theholocron/holocron/issues/1955)) ([b183b2b](https://github.com/theholocron/holocron/commit/b183b2bcb7c17f52f71a06c0d9c4fbf8b9c8daff)), closes [#1954](https://github.com/theholocron/holocron/issues/1954)
* **sentinel:** 🐛 stop auto-fixers that keep undoing each other ([#1953](https://github.com/theholocron/holocron/issues/1953)) ([d03f60b](https://github.com/theholocron/holocron/commit/d03f60b527532d89f66f07fb6f13d91be41d3dbb)), closes [#1949](https://github.com/theholocron/holocron/issues/1949) [#1950](https://github.com/theholocron/holocron/issues/1950)

## [5.0.0-alpha.377](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.376...v5.0.0-alpha.377) (2026-11-08)

### Bug Fixes

* **migrate:** 🔑 keep the credentials providers so a token held in 1Password is found ([#1952](https://github.com/theholocron/holocron/issues/1952)) ([0f33237](https://github.com/theholocron/holocron/commit/0f33237955dac541c3c80911e5f8be45a6b6710d)), closes [#1951](https://github.com/theholocron/holocron/issues/1951)

### Documentation

* **linear:** 📝 say Read and Write were enough for setup, as confirmed on a real team ([#1948](https://github.com/theholocron/holocron/issues/1948)) ([fc11aae](https://github.com/theholocron/holocron/commit/fc11aae4b8ffcd85954c1585e1fb318b3a12b16b)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)

## [5.0.0-alpha.376](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.375...v5.0.0-alpha.376) (2026-11-08)

### Bug Fixes

* **linear:** 🐛 read a team's auto-close state by its id, which Linear's Team has ([#1945](https://github.com/theholocron/holocron/issues/1945)) ([a64cb93](https://github.com/theholocron/holocron/commit/a64cb935a5067b9907b34b0f6da638a434edba07)), closes [#1944](https://github.com/theholocron/holocron/issues/1944)

### Documentation

* **linear:** 📝 add the HOLO trial file for provider setup and doctor ([#1946](https://github.com/theholocron/holocron/issues/1946)) ([67127a1](https://github.com/theholocron/holocron/commit/67127a126e32d9190de24a10ebbc7177fb7ebc40)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)

### Chores

* **deps:** bump the all-actions group with 4 updates ([#1920](https://github.com/theholocron/holocron/issues/1920)) ([c2f2fec](https://github.com/theholocron/holocron/commit/c2f2feca06584b0af0c7bf01c975b1694ae57d63))

## [5.0.0-alpha.375](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.374...v5.0.0-alpha.375) (2026-11-08)

### Features

* **issues:** sync issues between trackers, one direction at a time ([#1934](https://github.com/theholocron/holocron/issues/1934)) ([512d402](https://github.com/theholocron/holocron/commit/512d4028e12287be76b7a5d2945117429c519999)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)

### Documentation

* **sentinel:** 📝 say why a preview deploy stops (undeclared externals, Vercel 402) ([#1942](https://github.com/theholocron/holocron/issues/1942)) ([2d66acd](https://github.com/theholocron/holocron/commit/2d66acdc9bdcd769a0f96b74c000dd175402bf75)), closes [#1929](https://github.com/theholocron/holocron/issues/1929)

## [5.0.0-alpha.374](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.373...v5.0.0-alpha.374) (2026-11-08)

### Bug Fixes

* **kyber:** 🐛 keep the first plugin built for a provider several capabilities name ([#1941](https://github.com/theholocron/holocron/issues/1941)) ([8eaf359](https://github.com/theholocron/holocron/commit/8eaf35999aa011043930343c9a6fca2d8053f356))

## [5.0.0-alpha.373](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.372...v5.0.0-alpha.373) (2026-11-08)

### Features

* **cli:** 🔌 run a provider's setup and doctor without a config entry ([#1938](https://github.com/theholocron/holocron/issues/1938)) ([8e2c5d7](https://github.com/theholocron/holocron/commit/8e2c5d7a3c979b2d5fa1a5287962a04f1667cce2)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)
* **linear:** apply and compare git automation rules, validate issue templates ([#1930](https://github.com/theholocron/holocron/issues/1930)) ([becf6ed](https://github.com/theholocron/holocron/commit/becf6ed6bd9561714f6e9c46dd4fc50c3126c871)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)
* **migrate:** put a migrated board's issues on a GitHub board ([#1933](https://github.com/theholocron/holocron/issues/1933)) ([78dcb40](https://github.com/theholocron/holocron/commit/78dcb405c9fb15b04450cdd7e0d99c84643c854d)), closes [#1860](https://github.com/theholocron/holocron/issues/1860)

### Bug Fixes

* **ci:** 🔧 name Sentinel's preview script deploy:preview and guard against the hyphen spelling ([#1932](https://github.com/theholocron/holocron/issues/1932)) ([142f31f](https://github.com/theholocron/holocron/commit/142f31fe2a86ef31258e44d9596a49d9cac885fe)), closes [#1929](https://github.com/theholocron/holocron/issues/1929)
* **kyber:** start the CLI runner's hang clock when node runs, not at the spawn ([#1931](https://github.com/theholocron/holocron/issues/1931)) ([986a02f](https://github.com/theholocron/holocron/commit/986a02ff9dc6082498fc6e904541fb0c7ea112fd)), closes [#1902](https://github.com/theholocron/holocron/issues/1902)
* **sentinel:** 📦 declare kyber and json-utils so deploy stage can stage the bundle ([#1939](https://github.com/theholocron/holocron/issues/1939)) ([587aa23](https://github.com/theholocron/holocron/commit/587aa23bc274b951545ef56c0ae7ebee39a53a13)), closes [#1929](https://github.com/theholocron/holocron/issues/1929)

### Documentation

* file the issue and spec in the issues provider's tracker ([#1935](https://github.com/theholocron/holocron/issues/1935)) ([6ae1860](https://github.com/theholocron/holocron/commit/6ae1860a187fc9daf0e0ad962edff878b17f8512)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)
* **linear:** 📝 say what permissions the Linear key needs, as a table ([#1936](https://github.com/theholocron/holocron/issues/1936)) ([c9102c6](https://github.com/theholocron/holocron/commit/c9102c6b4ca6d01cdacf26a3d14c1b5fd4cffc36)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)

## [5.0.0-alpha.372](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.371...v5.0.0-alpha.372) (2026-11-08)

### Bug Fixes

* **plugins:** 🔇 hide link previews in the pull-request feed forum ([#1926](https://github.com/theholocron/holocron/issues/1926)) ([b417ab4](https://github.com/theholocron/holocron/commit/b417ab4c407f6dc995f6f1e052d17aabc35b7e7c)), closes [#1738](https://github.com/theholocron/holocron/issues/1738)

## [5.0.0-alpha.371](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.370...v5.0.0-alpha.371) (2026-11-08)

### Features

* **env:** 🏷️ read the Holocron-owned variables as HOLOCRON_<NAME> first ([#1911](https://github.com/theholocron/holocron/issues/1911)) ([683311c](https://github.com/theholocron/holocron/commit/683311cb5e9b59dc8821b9b9a43fa1bef32a1c32)), closes [#1864](https://github.com/theholocron/holocron/issues/1864) [#1727](https://github.com/theholocron/holocron/issues/1727)

### Bug Fixes

* **1password:** 🐛 list an Environment's variable names when the vault is an Environment ([#1928](https://github.com/theholocron/holocron/issues/1928)) ([97e0c99](https://github.com/theholocron/holocron/commit/97e0c99f0358f6e9da9a5360b470d56aee68d93c)), closes [#1863](https://github.com/theholocron/holocron/issues/1863)
* **vitest-config:** 🐛 give process-spawning tests a budget that survives a loaded machine ([#1924](https://github.com/theholocron/holocron/issues/1924)) ([c868060](https://github.com/theholocron/holocron/commit/c86806095b9c4011ce82500f66c1cc32e9e115b2)), closes [#1903](https://github.com/theholocron/holocron/issues/1903)

### Documentation

* **env:** 📚 list every environment variable by group and map the workflows onto the prefixed names ([#1913](https://github.com/theholocron/holocron/issues/1913)) ([e6e4902](https://github.com/theholocron/holocron/commit/e6e490263753d1397b26e7ae59824f8e4c2aaebd)), closes [#1864](https://github.com/theholocron/holocron/issues/1864) [#1864](https://github.com/theholocron/holocron/issues/1864) [#1727](https://github.com/theholocron/holocron/issues/1727)
* **sentinel:** 📝 say which Environment holocron dev passes to the app ([#1927](https://github.com/theholocron/holocron/issues/1927)) ([bbabb99](https://github.com/theholocron/holocron/commit/bbabb994f270a062a745c9ee97425b4b96521124)), closes [#prs](https://github.com/theholocron/holocron/issues/prs)

## [5.0.0-alpha.370](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.369...v5.0.0-alpha.370) (2026-11-07)

### Features

* **cli:** ✨ add holocron provider and Linear setup and doctor ([#1916](https://github.com/theholocron/holocron/issues/1916)) ([2005e2f](https://github.com/theholocron/holocron/commit/2005e2f5e65bd99a4759a188632b914958529350)), closes [#1859](https://github.com/theholocron/holocron/issues/1859)
* **plugins:** ✨ add a Linear plugin and `holocron migrate` between trackers ([#1857](https://github.com/theholocron/holocron/issues/1857)) ([9996268](https://github.com/theholocron/holocron/commit/9996268d92a5cb2b05bc3432f524ebef49088e79)), closes [#1856](https://github.com/theholocron/holocron/issues/1856) [#1856](https://github.com/theholocron/holocron/issues/1856)

### Chores

* **deps:** bump @semantic-release/git from 10.0.1 to 11.0.1 ([#1921](https://github.com/theholocron/holocron/issues/1921)) ([a448298](https://github.com/theholocron/holocron/commit/a448298d5c3d0d9679e4be7c898eadd67a50980c))
* **deps:** bump ora from 9.4.1 to 10.0.0 ([#1923](https://github.com/theholocron/holocron/issues/1923)) ([036565a](https://github.com/theholocron/holocron/commit/036565ae639df4a7ee19c8de8c825c2c5468b5aa))
* **deps:** bump the all-dependencies group with 7 updates ([#1919](https://github.com/theholocron/holocron/issues/1919)) ([eb958cf](https://github.com/theholocron/holocron/commit/eb958cfb3595d63d90bb46640f5e44e856e0702b))

## [5.0.0-alpha.369](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.368...v5.0.0-alpha.369) (2026-11-07)

### Features

* **sentinel:** ✨ [#prs](https://github.com/theholocron/holocron/issues/prs) post titled repo#N: title, with the description and no Sourcery ([#1918](https://github.com/theholocron/holocron/issues/1918)) ([8c8b1a6](https://github.com/theholocron/holocron/commit/8c8b1a66f7ee688a0d9c3777437deacb1f957a46))

## [5.0.0-alpha.368](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.367...v5.0.0-alpha.368) (2026-11-07)

### Features

* **env:** 🏷️ share one HOLOCRON prefix and a prefix option on resolveValue ([#1909](https://github.com/theholocron/holocron/issues/1909)) ([9cae3f1](https://github.com/theholocron/holocron/commit/9cae3f18025987d44ba3c3d81a36c2da7d9aa053)), closes [#1864](https://github.com/theholocron/holocron/issues/1864) [#1727](https://github.com/theholocron/holocron/issues/1727)

### Bug Fixes

* **sentinel:** 🖼️ skip svg and tiff pictures in the config fetch, document the skip ([#1914](https://github.com/theholocron/holocron/issues/1914)) ([f423564](https://github.com/theholocron/holocron/commit/f423564cf1c7bf037f518a0a5f0a81f64fc31533)), closes [#1906](https://github.com/theholocron/holocron/issues/1906)

## [5.0.0-alpha.367](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.366...v5.0.0-alpha.367) (2026-11-07)

### Bug Fixes

* **secrets:** 🔑 skip GitHub-invalid secret names instead of a bare 422 ([#1908](https://github.com/theholocron/holocron/issues/1908)) ([b15c6f2](https://github.com/theholocron/holocron/commit/b15c6f2cb14ab2c738d733f0413f6d6533edba73)), closes [#1907](https://github.com/theholocron/holocron/issues/1907)

## [5.0.0-alpha.366](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.365...v5.0.0-alpha.366) (2026-11-07)

### Features

* **auth:** ✨ a token can carry its own check, and the Discord bot token does ([#1905](https://github.com/theholocron/holocron/issues/1905)) ([c8bb003](https://github.com/theholocron/holocron/commit/c8bb003247d3ca484df607a6deefc3d8e5f34bb6))

### Bug Fixes

* **sentinel:** 🖼️ leave pictures out of the config directory fetch ([#1906](https://github.com/theholocron/holocron/issues/1906)) ([1927c55](https://github.com/theholocron/holocron/commit/1927c55524c851fdbca0b01830a8704fd4afb093))

## [5.0.0-alpha.365](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.364...v5.0.0-alpha.365) (2026-11-07)

### Bug Fixes

* **axiom:** 🔑 verify an API token that cannot read the user ([#1904](https://github.com/theholocron/holocron/issues/1904)) ([cfcc4a4](https://github.com/theholocron/holocron/commit/cfcc4a4edd42c8c028ebe84c26ee399ef34cc9fd))

## [5.0.0-alpha.364](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.363...v5.0.0-alpha.364) (2026-11-07)

### Bug Fixes

* **doctor:** 🔍 doctor tokens finds a token where the plugins do ([#1899](https://github.com/theholocron/holocron/issues/1899)) ([bae635b](https://github.com/theholocron/holocron/commit/bae635be140d49ecf9b9ce007325ce79b3557830))

### Refactoring

* **astromech:** ♻️ one source for the release branches and prerelease channel ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1894](https://github.com/theholocron/holocron/issues/1894)) ([1d1be70](https://github.com/theholocron/holocron/commit/1d1be707daf2a838f2b5a3094bc352e687427730))
* **config:** ♻️ one source for the org slug and .github coordinates ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1897](https://github.com/theholocron/holocron/issues/1897)) ([2e767a5](https://github.com/theholocron/holocron/commit/2e767a531c5465a58bcfab47d24e452e153afe3f))

### Documentation

* **specs:** 📝 add labels and issue templates to the provider setup spec ([#1901](https://github.com/theholocron/holocron/issues/1901)) ([5b26567](https://github.com/theholocron/holocron/commit/5b265673b2f32d6091dc839ddec2163f7bc051d2))

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#1896](https://github.com/theholocron/holocron/issues/1896)) ([0c28235](https://github.com/theholocron/holocron/commit/0c282356a19d6147fb656f40b75bf31af83f975f))

## [5.0.0-alpha.363](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.362...v5.0.0-alpha.363) (2026-11-07)

### Features

* **repo:** ✨ doctor flags capabilities the org property lacks, `repo properties apply` adds them ([#1873](https://github.com/theholocron/holocron/issues/1873)) ([d359f55](https://github.com/theholocron/holocron/commit/d359f559709b32544bccb28a8d832e555f066f7e)), closes [#1862](https://github.com/theholocron/holocron/issues/1862) [#1862](https://github.com/theholocron/holocron/issues/1862)

### Bug Fixes

* **sentinel:** 🔁 read SENTINEL_AXIOM_DATASET first, then AXIOM_DATASET ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1882](https://github.com/theholocron/holocron/issues/1882)) ([4c9c7a5](https://github.com/theholocron/holocron/commit/4c9c7a55d05426565ee612bb3a0933029abae8e4))

### Refactoring

* **config:** ♻️ one default domain in the presets and sync-wiki ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1889](https://github.com/theholocron/holocron/issues/1889)) ([dc43f36](https://github.com/theholocron/holocron/commit/dc43f363ef0679eee780e41b32b4ea792850ed37)), closes [#1884](https://github.com/theholocron/holocron/issues/1884)
* **kyber:** 🔒 read env through env-utils/lookup in kyber and observability ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1891](https://github.com/theholocron/holocron/issues/1891)) ([ac58fb8](https://github.com/theholocron/holocron/commit/ac58fb879998a5504890ebf049c5d7b1d82ec1e7)), closes [#1890](https://github.com/theholocron/holocron/issues/1890)

## [5.0.0-alpha.362](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.361...v5.0.0-alpha.362) (2026-11-07)

### Bug Fixes

* **config:** 🔑 read the Holocron 1Password Environment from Sentinel and Comlink ([#1881](https://github.com/theholocron/holocron/issues/1881)) ([3727476](https://github.com/theholocron/holocron/commit/3727476e02680c3a0956e2c881e8fc64022df40d)), closes [#1678](https://github.com/theholocron/holocron/issues/1678)

### Chores

* **ci:** 🔧 use per-service Axiom dataset variables ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1875](https://github.com/theholocron/holocron/issues/1875)) ([b264d43](https://github.com/theholocron/holocron/commit/b264d43bea3c0b3138dd40375dac3ce8ce7575ff))

## [5.0.0-alpha.361](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.360...v5.0.0-alpha.361) (2026-11-07)

### Features

* **config:** 🌐 spell the org's domain once, in .holocron/org.ts ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1878](https://github.com/theholocron/holocron/issues/1878)) ([390ffe2](https://github.com/theholocron/holocron/commit/390ffe26a29d3a6c92f3ed82ca8a2476268e8263))

### Bug Fixes

* **cli:** 🔍 show the provider's own message when tunnel up or dev fails ([#1880](https://github.com/theholocron/holocron/issues/1880)) ([8d23d2e](https://github.com/theholocron/holocron/commit/8d23d2e0186cb19feb108b0aae334122e022e5ac)), closes [#1678](https://github.com/theholocron/holocron/issues/1678)
* **sentinel:** 🔑 list the organization Projects permission in the App manifest ([#1879](https://github.com/theholocron/holocron/issues/1879)) ([4e97e55](https://github.com/theholocron/holocron/commit/4e97e55d6443af2a10bb0d30aac71432f9a51b02)), closes [#1744](https://github.com/theholocron/holocron/issues/1744)

### Refactoring

* **logging:** ♻️ one Axiom dataset per service, split by the env tag ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1870](https://github.com/theholocron/holocron/issues/1870)) ([7e238d8](https://github.com/theholocron/holocron/commit/7e238d8bbd5b50e8ae70d2b3670f86a88cc4a266)), closes [#1865](https://github.com/theholocron/holocron/issues/1865)

### Chores

* **env:** 🔒 read env through env-utils lookup, enable noProcessEnv ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1872](https://github.com/theholocron/holocron/issues/1872)) ([25ba866](https://github.com/theholocron/holocron/commit/25ba8667d1054686edb17ce3ceea0c82f8236ac7))

## [5.0.0-alpha.360](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.359...v5.0.0-alpha.360) (2026-11-07)

### Features

* **doctor:** 🩺 holocron doctor github-app checks an App against its manifest ([#1854](https://github.com/theholocron/holocron/issues/1854)) ([81247cf](https://github.com/theholocron/holocron/commit/81247cf307d27d0f9c780a009b155a934de88fc7)), closes [#1851](https://github.com/theholocron/holocron/issues/1851) [#1851](https://github.com/theholocron/holocron/issues/1851)

### Bug Fixes

* **ci:** 🔧 pass the Vercel team id to monitoring run-resolved ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1867](https://github.com/theholocron/holocron/issues/1867)) ([faa6751](https://github.com/theholocron/holocron/commit/faa675173a57f851641ce8f913efde6fb2b775f1))

### Refactoring

* **config:** ♻️ derive Sentinel and Comlink hostnames from the one domain ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1869](https://github.com/theholocron/holocron/issues/1869)) ([b76daf5](https://github.com/theholocron/holocron/commit/b76daf5727d37c0427b88c2066f79234b7aadb2c))

### Documentation

* **specs:** 📝 propose provider setup, Linear automation and one-way issue syncs ([#1861](https://github.com/theholocron/holocron/issues/1861)) ([d5f6a0b](https://github.com/theholocron/holocron/commit/d5f6a0b01bb7d823c71e540e3b8c63eeb5d560e0)), closes [#1859](https://github.com/theholocron/holocron/issues/1859) [#1860](https://github.com/theholocron/holocron/issues/1860)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#1876](https://github.com/theholocron/holocron/issues/1876)) ([8e4a5b9](https://github.com/theholocron/holocron/commit/8e4a5b954f86566c628d986605946f129b78e6f7))

## [5.0.0-alpha.359](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.358...v5.0.0-alpha.359) (2026-11-07)

### Features

* **doctor:** 🔑 doctor notifications checks the bot's server permissions and prints the invite link ([#1855](https://github.com/theholocron/holocron/issues/1855)) ([19fada6](https://github.com/theholocron/holocron/commit/19fada66f31fc905aa69cacadcb10fbb2a075d0a)), closes [#1853](https://github.com/theholocron/holocron/issues/1853) [#1853](https://github.com/theholocron/holocron/issues/1853)

### Bug Fixes

* **notifications:** 🐛 ask for Add Reactions when a forum has starter reactions ([#1852](https://github.com/theholocron/holocron/issues/1852)) ([a6ecb55](https://github.com/theholocron/holocron/commit/a6ecb5572c1fb6a4060f945b3df0b5b06dc3eb8b)), closes [#1822](https://github.com/theholocron/holocron/issues/1822) [#1822](https://github.com/theholocron/holocron/issues/1822)

## [5.0.0-alpha.358](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.357...v5.0.0-alpha.358) (2026-11-07)

### Features

* **notifications:** ⚙️ feeds.prs in the layout, setup and doctor ([#1842](https://github.com/theholocron/holocron/issues/1842)) ([f242101](https://github.com/theholocron/holocron/commit/f2421018030bd7c7386665b0bfa6c50dac9223d1)), closes [#prs](https://github.com/theholocron/holocron/issues/prs) [#1834](https://github.com/theholocron/holocron/issues/1834)
* **notifications:** 🧵 append, edit and de-duplicate posts in a forum thread ([#1841](https://github.com/theholocron/holocron/issues/1841)) ([750baaa](https://github.com/theholocron/holocron/commit/750baaa1fbf29a240a97d65f71a91fae3d2034a6)), closes [#1832](https://github.com/theholocron/holocron/issues/1832)
* **sentinel:** 📡 post a thread per pull request to the [#prs](https://github.com/theholocron/holocron/issues/prs) forum ([#1843](https://github.com/theholocron/holocron/issues/1843)) ([1b7a51e](https://github.com/theholocron/holocron/commit/1b7a51e4ba396e6d4778c867a715c77adf696cdb)), closes [#1833](https://github.com/theholocron/holocron/issues/1833)
* **sentinel:** 🧱 render a pull request's thread: summary, tag and CI message ([#1840](https://github.com/theholocron/holocron/issues/1840)) ([4459a74](https://github.com/theholocron/holocron/commit/4459a74d0d1b9f2bc4abb8882683cb976f7648a4)), closes [#prs](https://github.com/theholocron/holocron/issues/prs) [#1831](https://github.com/theholocron/holocron/issues/1831)

### Documentation

* **sentinel:** 📝 document the [#prs](https://github.com/theholocron/holocron/issues/prs) forum feed and subscribe the App to its events ([#1844](https://github.com/theholocron/holocron/issues/1844)) ([bdafc02](https://github.com/theholocron/holocron/commit/bdafc02e35ab8f5bf9f4cf86d38ee734347529d7)), closes [#1835](https://github.com/theholocron/holocron/issues/1835)
* **specs:** 📝 a thread per pull request in the [#prs](https://github.com/theholocron/holocron/issues/prs) spec ([#1830](https://github.com/theholocron/holocron/issues/1830)) ([c8053e7](https://github.com/theholocron/holocron/commit/c8053e7ff968475026efbf3c71630a8331da8507)), closes [#1738](https://github.com/theholocron/holocron/issues/1738)

## [5.0.0-alpha.357](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.356...v5.0.0-alpha.357) (2026-11-07)

### Refactoring

* **config:** ♻️ one home for the Sentry org slug ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1848](https://github.com/theholocron/holocron/issues/1848)) ([9c4a3d9](https://github.com/theholocron/holocron/commit/9c4a3d9be51c1d9db11c92e8ccff8264062f60b1))

## [5.0.0-alpha.356](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.355...v5.0.0-alpha.356) (2026-11-07)

### Bug Fixes

* **cli:** 🔧 read the Axiom dataset as AXIOM_DATASET through the credential chain ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1839](https://github.com/theholocron/holocron/issues/1839)) ([facf22c](https://github.com/theholocron/holocron/commit/facf22c406beff60a473ea3fa726ca4bfe273c70)), closes [#1838](https://github.com/theholocron/holocron/issues/1838)
* **config:** 🔧 sync the Pages project and PostHog token variables ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1847](https://github.com/theholocron/holocron/issues/1847)) ([6bafa8c](https://github.com/theholocron/holocron/commit/6bafa8c880a6e438cae3fa890ee1f80d2cfcf9fe))

### Refactoring

* **cli:** 🔐 read monitoring and vite-config env through the credential chain ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1850](https://github.com/theholocron/holocron/issues/1850)) ([7827537](https://github.com/theholocron/holocron/commit/78275378426988c94235a1d323133409081f1e68)), closes [#1849](https://github.com/theholocron/holocron/issues/1849)

### Documentation

* **dagobah:** 📝 describe the manifest flow and process supervisor in the metadata ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1845](https://github.com/theholocron/holocron/issues/1845)) ([d6b1334](https://github.com/theholocron/holocron/commit/d6b13345b9c59fd11392883f63dfc73c5317ba98))

## [5.0.0-alpha.355](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.354...v5.0.0-alpha.355) (2026-11-07)

### Features

* **config:** 🗂️ share the root org area with app configs ([#1829](https://github.com/theholocron/holocron/issues/1829)) ([#1836](https://github.com/theholocron/holocron/issues/1836)) ([9b581be](https://github.com/theholocron/holocron/commit/9b581be3e4c5df90b0e533521b2b1045e8b0d5c0))

## [5.0.0-alpha.354](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.353...v5.0.0-alpha.354) (2026-11-06)

### Features

* **config:** ☁️ read the Cloudflare account id through the credential chain ([#1827](https://github.com/theholocron/holocron/issues/1827)) ([#1828](https://github.com/theholocron/holocron/issues/1828)) ([61c1133](https://github.com/theholocron/holocron/commit/61c11332bc2e188aea85445afc9577715fd4b75c))
* **notifications:** ✨ default and starter reactions for forum channels ([#1825](https://github.com/theholocron/holocron/issues/1825)) ([e0571e3](https://github.com/theholocron/holocron/commit/e0571e30502c1dddf58d105771bca68496a67bd7)), closes [#1822](https://github.com/theholocron/holocron/issues/1822)

## [5.0.0-alpha.353](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.352...v5.0.0-alpha.353) (2026-11-06)

### Features

* **cli:** ✨ add an org area to .holocron that fills provider options ([#1820](https://github.com/theholocron/holocron/issues/1820)) ([#1823](https://github.com/theholocron/holocron/issues/1823)) ([621ebbb](https://github.com/theholocron/holocron/commit/621ebbb065a916461e29505bef9cd065eb303c50))

### Refactoring

* **plugins:** ♻️ read the environment through env-utils ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1821](https://github.com/theholocron/holocron/issues/1821)) ([5be91d5](https://github.com/theholocron/holocron/commit/5be91d57cc3d861de0d5ad31f72ef19d42fbf054))

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#1819](https://github.com/theholocron/holocron/issues/1819)) ([b579ffc](https://github.com/theholocron/holocron/commit/b579ffc44dc20cfd8a9698b7b4c9438ad16ebcb8))

## [5.0.0-alpha.352](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.351...v5.0.0-alpha.352) (2026-11-06)

### Features

* **cli:** ✨ sync GitHub variables from a 1Password Environment ([#1817](https://github.com/theholocron/holocron/issues/1817)) ([#1818](https://github.com/theholocron/holocron/issues/1818)) ([5176943](https://github.com/theholocron/holocron/commit/5176943456c81a7d8d2f36cbf51ec9305353497b))

## [5.0.0-alpha.351](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.350...v5.0.0-alpha.351) (2026-11-06)

### Refactoring

* **cli:** ♻️ keep the *.md module type beside its only importer ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1815](https://github.com/theholocron/holocron/issues/1815)) ([f75dcd4](https://github.com/theholocron/holocron/commit/f75dcd4e9a6edaf8ae38f90a51154492e3812b73))
* **cli:** ♻️ turn the token-docs test into a docs tokens probe ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1816](https://github.com/theholocron/holocron/issues/1816)) ([dab2d9d](https://github.com/theholocron/holocron/commit/dab2d9d9c1a7c3676d22ec149dc0ae0110344c83))

## [5.0.0-alpha.350](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.349...v5.0.0-alpha.350) (2026-11-06)

### Refactoring

* **cli:** ♻️ move dco.yml to astromech and org.md to .holocron ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1813](https://github.com/theholocron/holocron/issues/1813)) ([668cb31](https://github.com/theholocron/holocron/commit/668cb3160cdd66d9c8fac7ee4754e263a34823ae))

## [5.0.0-alpha.349](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.348...v5.0.0-alpha.349) (2026-11-06)

### Features

* **datapad:** 📂 load area files from a .holocron/ directory ([#1796](https://github.com/theholocron/holocron/issues/1796)) ([09380e1](https://github.com/theholocron/holocron/commit/09380e13b64c39ebf8159365e2457d1a1c68d9cf)), closes [#1783](https://github.com/theholocron/holocron/issues/1783) [#1783](https://github.com/theholocron/holocron/issues/1783)
* **sentinel:** 🛰️ fetch the .holocron/ tree when validating a config ([#1798](https://github.com/theholocron/holocron/issues/1798)) ([0af73e9](https://github.com/theholocron/holocron/commit/0af73e961f2640935818fb7ef7a58d47a26b2378)), closes [#1785](https://github.com/theholocron/holocron/issues/1785) [#1785](https://github.com/theholocron/holocron/issues/1785) [#1785](https://github.com/theholocron/holocron/issues/1785) [#1785](https://github.com/theholocron/holocron/issues/1785)

### Refactoring

* **config:** 🗂️ move RULES.md and the webhook avatar into .holocron/ ([#1801](https://github.com/theholocron/holocron/issues/1801)) ([1b3321e](https://github.com/theholocron/holocron/commit/1b3321e1e14abaa32b696830c0424d9256ba5d76)), closes [#1788](https://github.com/theholocron/holocron/issues/1788) [#1788](https://github.com/theholocron/holocron/issues/1788) [#1788](https://github.com/theholocron/holocron/issues/1788) [#1788](https://github.com/theholocron/holocron/issues/1788)
* **config:** 🗂️ move the Discord server layout into .holocron/notifications.ts ([#1799](https://github.com/theholocron/holocron/issues/1799)) ([48b0f59](https://github.com/theholocron/holocron/commit/48b0f59b8d0febcd74e397e4aa726d950a32a8b2)), closes [#1786](https://github.com/theholocron/holocron/issues/1786) [#1786](https://github.com/theholocron/holocron/issues/1786) [#1786](https://github.com/theholocron/holocron/issues/1786)
* **config:** 🗂️ move the repo block into .holocron/repo.ts ([#1800](https://github.com/theholocron/holocron/issues/1800)) ([fd12f65](https://github.com/theholocron/holocron/commit/fd12f6540b265ea4d765f56caa2098ed35bbcbc5)), closes [#1787](https://github.com/theholocron/holocron/issues/1787) [#1787](https://github.com/theholocron/holocron/issues/1787) [#1787](https://github.com/theholocron/holocron/issues/1787)

### Documentation

* **config:** 🗂️ move the .holocron/ spec to specifications as accepted and document the shipped shape ([#1802](https://github.com/theholocron/holocron/issues/1802)) ([c1d218c](https://github.com/theholocron/holocron/commit/c1d218c5915bd2223310061c6f9615e49ebc7526)), closes [#1789](https://github.com/theholocron/holocron/issues/1789) [#1789](https://github.com/theholocron/holocron/issues/1789) [#1789](https://github.com/theholocron/holocron/issues/1789)

### Chores

* **setup:** 🔧 install the gh-stack extension in setup.sh ([#1812](https://github.com/theholocron/holocron/issues/1812)) ([d4ffd78](https://github.com/theholocron/holocron/commit/d4ffd78cff76ccd0f094d690025adc73dfae449a))

## [5.0.0-alpha.348](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.347...v5.0.0-alpha.348) (2026-11-06)

### Refactoring

* **cli:** ♻️ inline the http-client re-export, drop plugin/rest-client ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1809](https://github.com/theholocron/holocron/issues/1809)) ([f826494](https://github.com/theholocron/holocron/commit/f8264940de0d5dec84d45064dafb34d96b2292ac))

## [5.0.0-alpha.347](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.346...v5.0.0-alpha.347) (2026-11-06)

### Bug Fixes

* **cli:** 🔑 restore a PEM whose line breaks became spaces in secrets sync ([#1808](https://github.com/theholocron/holocron/issues/1808)) ([2d71d59](https://github.com/theholocron/holocron/commit/2d71d599b306d1897eaa9ab06751e6251a0b9220)), closes [#1744](https://github.com/theholocron/holocron/issues/1744)

### Refactoring

* **kyber:** ♻️ move HTTP checks, connection probe and major-tag mover to kyber ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1805](https://github.com/theholocron/holocron/issues/1805)) ([5b15112](https://github.com/theholocron/holocron/commit/5b15112ac543d435adaa35fc79b15b94fae391b4))

## [5.0.0-alpha.346](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.345...v5.0.0-alpha.346) (2026-11-06)

### Features

* **kyber:** ✨ add a plugin system under /plugins ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1803](https://github.com/theholocron/holocron/issues/1803)) ([9f00d23](https://github.com/theholocron/holocron/commit/9f00d238dc1a045fea4386ba7ced2d34c9e5f3c8))

### Refactoring

* **astromech:** ♻️ move generic Node upgrade to astromech/upgrade ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1794](https://github.com/theholocron/holocron/issues/1794)) ([05cd347](https://github.com/theholocron/holocron/commit/05cd347c5f9b38a83436d2fdec9c5db14c934d9c))

## [5.0.0-alpha.345](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.344...v5.0.0-alpha.345) (2026-11-06)

### Refactoring

* **dagobah:** ♻️ move the GitHub App manifest flow into dagobah ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1792](https://github.com/theholocron/holocron/issues/1792)) ([5fbb3be](https://github.com/theholocron/holocron/commit/5fbb3be407c635988eaa72700a683b058c2e4cf0))

## [5.0.0-alpha.344](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.343...v5.0.0-alpha.344) (2026-11-06)

### Bug Fixes

* **ci:** 🐛 👷 🏷️ name the real thin-caller generator in generated workflow headers ([#1795](https://github.com/theholocron/holocron/issues/1795)) ([cf6993f](https://github.com/theholocron/holocron/commit/cf6993f10d687802413f8a10357d60858f0ab1fb)), closes [#1106](https://github.com/theholocron/holocron/issues/1106)

### Refactoring

* **kyber:** ♻️ extract the command registry into kyber /menu ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1793](https://github.com/theholocron/holocron/issues/1793)) ([a61916b](https://github.com/theholocron/holocron/commit/a61916bb6199c4d14c090f796b263b6361629f1e))

### Documentation

* **specs:** 📚️ 🗂️ record the three .holocron decisions and move the spec to proposed ([#1790](https://github.com/theholocron/holocron/issues/1790)) ([5cb47d2](https://github.com/theholocron/holocron/commit/5cb47d237eabd29051fd31004189125ab8e19591)), closes [#1747](https://github.com/theholocron/holocron/issues/1747)

## [5.0.0-alpha.343](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.342...v5.0.0-alpha.343) (2026-11-06)

### Refactoring

* **dagobah:** ♻️ move the process supervisor out of the CLI ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1777](https://github.com/theholocron/holocron/issues/1777)) ([5cee21e](https://github.com/theholocron/holocron/commit/5cee21e4fd98448a8083458f0d4195ef770cee8c))
* **http-client:** ♻️ remove deprecated token resolver, now in kyber/secrets ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1780](https://github.com/theholocron/holocron/issues/1780)) ([19896c3](https://github.com/theholocron/holocron/commit/19896c3e0642c6acc6202804e4d12aefd3e3094e))
* **kyber:** ♻️ move finishCredentialsFile to /secrets ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1778](https://github.com/theholocron/holocron/issues/1778)) ([6205519](https://github.com/theholocron/holocron/commit/62055190052c48542e2d38e85bdd09f631c23149))
* **kyber:** ♻️ move the check-rows renderer into kyber/ui ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1779](https://github.com/theholocron/holocron/issues/1779)) ([e825d24](https://github.com/theholocron/holocron/commit/e825d246c2d00633251511b898f2d025cde3bb4f))

### Documentation

* 📝 drop stale refs to folders moved into kyber ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1776](https://github.com/theholocron/holocron/issues/1776)) ([0b83022](https://github.com/theholocron/holocron/commit/0b83022f441513d65c9dfd422bfa8a0a38fc8499))
* **specs:** spec for the .holocron directory ([#1775](https://github.com/theholocron/holocron/issues/1775)) ([7a6157f](https://github.com/theholocron/holocron/commit/7a6157fde3179625a694faf440f714ac92647e18)), closes [#1747](https://github.com/theholocron/holocron/issues/1747)

### Chores

* 📋 declare the v5 board and generate its hourly reconcile workflow ([#1770](https://github.com/theholocron/holocron/issues/1770)) ([04942c3](https://github.com/theholocron/holocron/commit/04942c388c890a4d2b621d7a32157b5dae66de4a)), closes [#1744](https://github.com/theholocron/holocron/issues/1744)
* **specs:** 🔧 🔄 sync spec discussions ([#1782](https://github.com/theholocron/holocron/issues/1782)) ([8d3257d](https://github.com/theholocron/holocron/commit/8d3257d45e0ddb731094db0486cdf64ac112b99a))

## [5.0.0-alpha.342](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.341...v5.0.0-alpha.342) (2026-11-06)

### Features

* **kyber:** ✨ add observability subpath for logger and telemetry wiring ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1773](https://github.com/theholocron/holocron/issues/1773)) ([2d17ad5](https://github.com/theholocron/holocron/commit/2d17ad5e98052fe0a2a5baa2b88b12e2cc7b2e29))

### Refactoring

* **kyber:** ♻️ move the retry notice into /ui as createRetryNotice ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1771](https://github.com/theholocron/holocron/issues/1771)) ([10d129d](https://github.com/theholocron/holocron/commit/10d129d6fa386597bbc57d40416da1e2ee999b62))

## [5.0.0-alpha.341](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.340...v5.0.0-alpha.341) (2026-11-06)

### Features

* **cli:** 🌿 add a config-system factory to kyber and build holocron's config on it ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1765](https://github.com/theholocron/holocron/issues/1765)) ([5f97312](https://github.com/theholocron/holocron/commit/5f97312919a32b5d322cd2cff324ee25570261e8))
* **cli:** 🌿 add error text cleaning and a default progress listener to kyber's /ui ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1751](https://github.com/theholocron/holocron/issues/1751)) ([95e4f4a](https://github.com/theholocron/holocron/commit/95e4f4a85347b20f2a27b42da622b710fe695820))
* **cli:** 🌿 add the token resolver to kyber's /secrets and deprecate http-client's copy ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1762](https://github.com/theholocron/holocron/issues/1762)) ([711d9cd](https://github.com/theholocron/holocron/commit/711d9cd3979f9d28b01f48de0b5c08e6d2caec7e))
* **cli:** 🌿 move the interactive menu engine into kyber's /menu ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1767](https://github.com/theholocron/holocron/issues/1767)) ([b77f39b](https://github.com/theholocron/holocron/commit/b77f39bb59006e49111f7c4e29199cf84643a1f6))

### Bug Fixes

* **cli:** 🐛 name the release caller in publish --initial's Trusted Publisher steps ([#1760](https://github.com/theholocron/holocron/issues/1760)) ([3640e4c](https://github.com/theholocron/holocron/commit/3640e4ce84bd14725ac20c9bab09ea161a672f11))

### Refactoring

* **cli:** ♻️ 🧹 call kyber's update check from cli.ts and drop the one-call wrapper ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1749](https://github.com/theholocron/holocron/issues/1749)) ([e6d6b52](https://github.com/theholocron/holocron/commit/e6d6b52e35583ddeabd07fc3371224bce9c62ef9))
* **cli:** 🧹 build the token resolvers on kyber's instead of http-client's ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1763](https://github.com/theholocron/holocron/issues/1763)) ([22591ff](https://github.com/theholocron/holocron/commit/22591ff9ca7a155b823812dd2ab85599a82c6d2b))
* **cli:** 🧹 delete cli/src/testing in favour of kyber's /testing ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1766](https://github.com/theholocron/holocron/issues/1766)) ([bfb9e65](https://github.com/theholocron/holocron/commit/bfb9e655a1eeaf708317df1346df87f5d2eaefaf))
* **cli:** 🧹 delete the CLI's ui directory ([#1754](https://github.com/theholocron/holocron/issues/1754)) ([352117c](https://github.com/theholocron/holocron/commit/352117c03fc99405367ddcfa4ad11a8bcd6273c1)), closes [#1727](https://github.com/theholocron/holocron/issues/1727) [#1727](https://github.com/theholocron/holocron/issues/1727)
* **cli:** 🧹 import the token helpers and test require from kyber, not the CLI ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1758](https://github.com/theholocron/holocron/issues/1758)) ([0af9af3](https://github.com/theholocron/holocron/commit/0af9af3f64603634b100f188734dbfee98925892))
* **cli:** 🧹 remove the env, cli-support and auth folders ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1768](https://github.com/theholocron/holocron/issues/1768)) ([8e4615f](https://github.com/theholocron/holocron/commit/8e4615ffee6e012dab651dfdf258dc9b3261efe9))

## [5.0.0-alpha.340](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.339...v5.0.0-alpha.340) (2026-11-05)

### Features

* **cli:** add doctor project and project move ([#1759](https://github.com/theholocron/holocron/issues/1759)) ([9ea9423](https://github.com/theholocron/holocron/commit/9ea9423079e430e629924c5666aeaa639ad69950)), closes [#1744](https://github.com/theholocron/holocron/issues/1744) [#1744](https://github.com/theholocron/holocron/issues/1744)
* **cli:** add project reconcile and its hourly workflow ([#1757](https://github.com/theholocron/holocron/issues/1757)) ([19c3f90](https://github.com/theholocron/holocron/commit/19c3f90ba611db15887b5e10a707a0e175bac78c)), closes [#1744](https://github.com/theholocron/holocron/issues/1744) [#1744](https://github.com/theholocron/holocron/issues/1744)
* **cli:** project list, create, close and setup commands ([#1761](https://github.com/theholocron/holocron/issues/1761)) ([1761828](https://github.com/theholocron/holocron/commit/176182851a6d7e7e88332bf928d24e002e7111b7))
* **github:** add the projects capability for Projects v2 boards ([#1755](https://github.com/theholocron/holocron/issues/1755)) ([6f05088](https://github.com/theholocron/holocron/commit/6f050883778798347f911657c4a75ac62a1c3a67)), closes [#1744](https://github.com/theholocron/holocron/issues/1744) [#1744](https://github.com/theholocron/holocron/issues/1744)

## [5.0.0-alpha.339](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.338...v5.0.0-alpha.339) (2026-11-05)

### Features

* **cli:** 📋 add a projects capability and the board template schema ([#1750](https://github.com/theholocron/holocron/issues/1750)) ([f2d06c2](https://github.com/theholocron/holocron/commit/f2d06c23a63817ec0ff2b5e179baff4c9a97809d)), closes [#1744](https://github.com/theholocron/holocron/issues/1744)

### Documentation

* **specs:** 🧩 project management as a neutral capability; templates are files ([#1746](https://github.com/theholocron/holocron/issues/1746)) ([646c877](https://github.com/theholocron/holocron/commit/646c877f116aae1c2ba6eda4eb0f73ddc3c8b549)), closes [#1744](https://github.com/theholocron/holocron/issues/1744) [#alerts](https://github.com/theholocron/holocron/issues/alerts)

## [5.0.0-alpha.338](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.337...v5.0.0-alpha.338) (2026-11-05)

### Features

* **cli:** 📦 publish dagobah and kyber as ordinary dependencies of the CLI ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1748](https://github.com/theholocron/holocron/issues/1748)) ([8d5b285](https://github.com/theholocron/holocron/commit/8d5b2856d8b21fb51da96f7c7923ee27be92f14f))

## [5.0.0-alpha.337](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.336...v5.0.0-alpha.337) (2026-11-05)

### Features

* **cli:** 🌿 add @theholocron/kyber and move the terminal output helpers into its /ui ([#1731](https://github.com/theholocron/holocron/issues/1731)) ([3fad716](https://github.com/theholocron/holocron/commit/3fad716ad77efc7f24a9760d9ba305d0faf3c450)), closes [#1727](https://github.com/theholocron/holocron/issues/1727) [#1727](https://github.com/theholocron/holocron/issues/1727)
* **cli:** 🌿 move the CLI test harness into kyber's /testing ([#1740](https://github.com/theholocron/holocron/issues/1740)) ([eab64bc](https://github.com/theholocron/holocron/commit/eab64bc578d271e04e20cd4b59b4f8f83fe7ffec)), closes [#1727](https://github.com/theholocron/holocron/issues/1727) [#1727](https://github.com/theholocron/holocron/issues/1727) [#1727](https://github.com/theholocron/holocron/issues/1727)
* **cli:** 🌿 move the global flags helpers into kyber's /flags ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1741](https://github.com/theholocron/holocron/issues/1741)) ([efadaea](https://github.com/theholocron/holocron/commit/efadaea88cf5c25a2dedbb2c127c1dab1c30b5e1))
* **cli:** 🌿 move the keyring, credential store and --token parsing into /secrets ([#1735](https://github.com/theholocron/holocron/issues/1735)) ([415c98b](https://github.com/theholocron/holocron/commit/415c98ba71a4f0226af33c525de087ed4814e91e)), closes [#1727](https://github.com/theholocron/holocron/issues/1727) [#1727](https://github.com/theholocron/holocron/issues/1727)
* **cli:** 🌿 move the menu and the option prompts into kyber's /prompts ([#1736](https://github.com/theholocron/holocron/issues/1736)) ([5651908](https://github.com/theholocron/holocron/commit/5651908abafe58491081612ba8dff5a2fa3222e3)), closes [#1727](https://github.com/theholocron/holocron/issues/1727) [#1727](https://github.com/theholocron/holocron/issues/1727)
* **cli:** 🌿 move the token file helpers into kyber's /secrets ([#1733](https://github.com/theholocron/holocron/issues/1733)) ([290021a](https://github.com/theholocron/holocron/commit/290021a004fa4b6620bbdf284e1bf0e9fc47c639)), closes [#1727](https://github.com/theholocron/holocron/issues/1727) [#1727](https://github.com/theholocron/holocron/issues/1727)
* **cli:** 🌿 move the update notifier into kyber's /notifier ([#1732](https://github.com/theholocron/holocron/issues/1732)) ([794e626](https://github.com/theholocron/holocron/commit/794e626bf08f818f4190253071cefc5622fb834c)), closes [#1727](https://github.com/theholocron/holocron/issues/1727)

### Documentation

* **cli:** 📝 document @theholocron/kyber on the docs site ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1742](https://github.com/theholocron/holocron/issues/1742)) ([dd7f50f](https://github.com/theholocron/holocron/commit/dd7f50f2fa019436222696666c3e573f7f9de851))
* **specs:** 📚️ 📋️ declare the project board as code, with value-safe field changes ([#1745](https://github.com/theholocron/holocron/issues/1745)) ([281b897](https://github.com/theholocron/holocron/commit/281b8971c5fae0a6509bfac22ab828682d3c53e1)), closes [#1744](https://github.com/theholocron/holocron/issues/1744) [#493](https://github.com/theholocron/holocron/issues/493)

### Chores

* **specs:** 🔄 sync spec discussions ([#1743](https://github.com/theholocron/holocron/issues/1743)) ([9ff068e](https://github.com/theholocron/holocron/commit/9ff068eacb4f77dc3024e690ecf95d2ca9001bf3))

## [5.0.0-alpha.336](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.335...v5.0.0-alpha.336) (2026-11-05)

### Features

* **comlink:** ✨ 📡 relay the holocron Sentry project to [#errors](https://github.com/theholocron/holocron/issues/errors) ([#1737](https://github.com/theholocron/holocron/issues/1737)) ([a5ee3d7](https://github.com/theholocron/holocron/commit/a5ee3d79f22249ef01289a3578f1931a9dd81722)), closes [#1580](https://github.com/theholocron/holocron/issues/1580)

### Documentation

* **specs:** 📚️ 📝 spec a [#prs](https://github.com/theholocron/holocron/issues/prs) channel that shows which pull requests need handling ([#1739](https://github.com/theholocron/holocron/issues/1739)) ([2c6c1a1](https://github.com/theholocron/holocron/commit/2c6c1a10e4859633ae25b4bf83d0adc5b4ea523f)), closes [#1738](https://github.com/theholocron/holocron/issues/1738)

## [5.0.0-alpha.335](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.334...v5.0.0-alpha.335) (2026-11-05)

### Chores

* **deps:** bump the all-dependencies group across 1 directory with 24 updates ([#1707](https://github.com/theholocron/holocron/issues/1707)) ([cea9385](https://github.com/theholocron/holocron/commit/cea938521228ef1ad0bf72e2e4650e47e0e5f606))

## [5.0.0-alpha.334](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.333...v5.0.0-alpha.334) (2026-11-05)

### Chores

* **deps:** bump the all-actions group with 21 updates ([#1706](https://github.com/theholocron/holocron/issues/1706)) ([3340e3f](https://github.com/theholocron/holocron/commit/3340e3f71279b750ccd7fe49dc0d335c7a067c41))

## [5.0.0-alpha.333](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.332...v5.0.0-alpha.333) (2026-11-05)

### Bug Fixes

* **repo:** 🐛 report a stale install in setup.sh doctor, and fix run-check on Node 25 ([#1730](https://github.com/theholocron/holocron/issues/1730)) ([24ce7cb](https://github.com/theholocron/holocron/commit/24ce7cbb9eed49b00731e3f74931c87240f985e9)), closes [#1717](https://github.com/theholocron/holocron/issues/1717)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#1729](https://github.com/theholocron/holocron/issues/1729)) ([9c7d27e](https://github.com/theholocron/holocron/commit/9c7d27efec2e421adc5a0c91e9dd84b7918ecfb7))

## [5.0.0-alpha.332](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.331...v5.0.0-alpha.332) (2026-11-05)

### Bug Fixes

* **astromech:** 🐛 name each failed job in the `holocron run ci` summary ([#1725](https://github.com/theholocron/holocron/issues/1725)) ([94b44ee](https://github.com/theholocron/holocron/commit/94b44ee665c7ddd040848d96521fc8a3e14dae6f)), closes [#1717](https://github.com/theholocron/holocron/issues/1717)
* **dagobah:** 🐛 read an unquoted multi-line PEM value in loadDevEnv ([#1724](https://github.com/theholocron/holocron/issues/1724)) ([1a45319](https://github.com/theholocron/holocron/commit/1a453193734402e27d5ece6159a8094c83ea91a1)), closes [#1716](https://github.com/theholocron/holocron/issues/1716) [#1713](https://github.com/theholocron/holocron/issues/1713)

### Documentation

* **cli:** 📝 spec @theholocron/kyber, the reusable parts of the CLI ([#1727](https://github.com/theholocron/holocron/issues/1727)) ([#1728](https://github.com/theholocron/holocron/issues/1728)) ([1a2cd30](https://github.com/theholocron/holocron/commit/1a2cd30fdf100f0237586aa486f14a3e01c2df67))

## [5.0.0-alpha.331](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.330...v5.0.0-alpha.331) (2026-11-05)

### Bug Fixes

* **cli:** 🐛 ship tsx as a dependency, since holocron dev serve imports it at run time ([#1718](https://github.com/theholocron/holocron/issues/1718)) ([#1723](https://github.com/theholocron/holocron/issues/1723)) ([3c44843](https://github.com/theholocron/holocron/commit/3c44843a00921231d2ed6fca3d63ff00e682df41))

### Documentation

* **cli:** 📝 describe dagobah and dev.serve in the agent instructions ([#1722](https://github.com/theholocron/holocron/issues/1722)) ([f3ab4c5](https://github.com/theholocron/holocron/commit/f3ab4c542d46b92f27007eb95da1dfd5294f16b7)), closes [#1714](https://github.com/theholocron/holocron/issues/1714)

## [5.0.0-alpha.330](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.329...v5.0.0-alpha.330) (2026-11-05)

### Features

* **cli:** 🌿 add @theholocron/dagobah, the local dev server Sentinel's serve script uses ([#1715](https://github.com/theholocron/holocron/issues/1715)) ([41a8e21](https://github.com/theholocron/holocron/commit/41a8e2193ef825b2200c60c24ba0ad44805d72d4)), closes [#1714](https://github.com/theholocron/holocron/issues/1714) [#1714](https://github.com/theholocron/holocron/issues/1714) [#1714](https://github.com/theholocron/holocron/issues/1714) [#1714](https://github.com/theholocron/holocron/issues/1714)
* **cli:** 🌿 holocron dev serves a handler itself, from dev.serve ([#1719](https://github.com/theholocron/holocron/issues/1719)) ([9f6f536](https://github.com/theholocron/holocron/commit/9f6f536b435c0d7dd1f16b02cf9b2ed8438715eb)), closes [#1718](https://github.com/theholocron/holocron/issues/1718) [#1718](https://github.com/theholocron/holocron/issues/1718) [#1718](https://github.com/theholocron/holocron/issues/1718) [#1718](https://github.com/theholocron/holocron/issues/1718) [#1718](https://github.com/theholocron/holocron/issues/1718) [#1718](https://github.com/theholocron/holocron/issues/1718)

## [5.0.0-alpha.329](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.328...v5.0.0-alpha.329) (2026-11-05)

### Bug Fixes

* **1password:** 🐛 read an unquoted multi-line PEM value from the dotenv output ([#1713](https://github.com/theholocron/holocron/issues/1713)) ([#1716](https://github.com/theholocron/holocron/issues/1716)) ([9af2b44](https://github.com/theholocron/holocron/commit/9af2b4427d583039f2cbb3071cc330935b0daae5))

## [5.0.0-alpha.328](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.327...v5.0.0-alpha.328) (2026-11-04)

### Refactoring

* **cli:** 🚚 move Sentinel's deploy staging scripts into `holocron deploy stage` ([#1701](https://github.com/theholocron/holocron/issues/1701)) ([f8d2ea2](https://github.com/theholocron/holocron/commit/f8d2ea28cac52342f729650854c2ea6a79eb8870)), closes [#1700](https://github.com/theholocron/holocron/issues/1700) [#1700](https://github.com/theholocron/holocron/issues/1700) [#1700](https://github.com/theholocron/holocron/issues/1700) [#1700](https://github.com/theholocron/holocron/issues/1700)

### Documentation

* **sentinel:** 📚️ 📝 say the dev instance logs to the same dataset, filtered by env ([#1712](https://github.com/theholocron/holocron/issues/1712)) ([4e34dd4](https://github.com/theholocron/holocron/commit/4e34dd4c21d54e38e8e7b3781009a373a08b2685)), closes [#1694](https://github.com/theholocron/holocron/issues/1694)

## [5.0.0-alpha.327](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.326...v5.0.0-alpha.327) (2026-11-04)

### Features

* **cli:** 🔑 secrets sync follows repo.secrets.sync and skips blank values ([#1702](https://github.com/theholocron/holocron/issues/1702)) ([#1703](https://github.com/theholocron/holocron/issues/1703)) ([904932b](https://github.com/theholocron/holocron/commit/904932bce16ebfe2a598176faf381e2bdc3eff98))
* **repo:** 🧰 add .humans with a Brewfile and one setup script for a fresh clone ([#1704](https://github.com/theholocron/holocron/issues/1704)) ([#1705](https://github.com/theholocron/holocron/issues/1705)) ([43d0158](https://github.com/theholocron/holocron/commit/43d0158982a0ce11ed5baa5b7052447a060187a4))

### Chores

* **deps:** bump @astrojs/react from 6.0.6 to 7.1.2 ([#1709](https://github.com/theholocron/holocron/issues/1709)) ([51f74cf](https://github.com/theholocron/holocron/commit/51f74cff280619ca2be01a52793dc1c3bbc6b7c0))
* **deps:** bump eslint-package-json from 0.3.0 to 3.0.0 ([#1708](https://github.com/theholocron/holocron/issues/1708)) ([a285f93](https://github.com/theholocron/holocron/commit/a285f93cdbdbd14b0ceda2cb0fb686d1f2042d9f))

## [5.0.0-alpha.326](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.325...v5.0.0-alpha.326) (2026-11-04)

### Features

* **cli:** ⚙️ read holocron dev's settings from a dev block in holocron.config ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1690](https://github.com/theholocron/holocron/issues/1690)) ([344b778](https://github.com/theholocron/holocron/commit/344b778283f886195bd6244f1da6761654b5ad9a))
* **cli:** 🧪 add holocron dev to run an app behind its tunnel with its vault secrets ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1687](https://github.com/theholocron/holocron/issues/1687)) ([f2de0d7](https://github.com/theholocron/holocron/commit/f2de0d7621528be45bf19845535f01863021f8db))
* **cli:** 🚇 add tunnel up for a stable public hostname to a local port ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1680](https://github.com/theholocron/holocron/issues/1680)) ([910006b](https://github.com/theholocron/holocron/commit/910006bfba98dad48161fa84f0f7366e3eb013a3))
* **cloudflare:** 🚇 add a tunnels capability for a stable dev webhook address ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1679](https://github.com/theholocron/holocron/issues/1679)) ([f555bfd](https://github.com/theholocron/holocron/commit/f555bfd2de4f1e250b5f8ceebc0dc2dfd063876a))
* **env-utils:** 🌍 one definition of the environment names and of CI detection ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1696](https://github.com/theholocron/holocron/issues/1696)) ([ffb77bf](https://github.com/theholocron/holocron/commit/ffb77bffafcc44cb4a049ee25f71c3dc3dc550e9))
* **observability:** 🏷️ tag log lines local, dev, ci, stage or prod in one dataset ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1694](https://github.com/theholocron/holocron/issues/1694)) ([a8b2aee](https://github.com/theholocron/holocron/commit/a8b2aee9e72e76502e614306809c4b0f7dfb6a74))
* **sentinel:** 🧪 add pnpm dev to run the handler locally behind a tunnel ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1686](https://github.com/theholocron/holocron/issues/1686)) ([7c24bd0](https://github.com/theholocron/holocron/commit/7c24bd0e5887d5822cf2d62938c349fcebe55372)), closes [#1100](https://github.com/theholocron/holocron/issues/1100)

### Documentation

* **publish:** 📝 the npm trusted publisher is the calling workflow, ci.release.yml ([#1699](https://github.com/theholocron/holocron/issues/1699)) ([d10c466](https://github.com/theholocron/holocron/commit/d10c4669ed43ed9bdcaf842d4f6408c30df54c40))

### Chores

* **sentinel:** 🚇 add the tunnels provider to Sentinel's config ([#1678](https://github.com/theholocron/holocron/issues/1678)) ([#1685](https://github.com/theholocron/holocron/issues/1685)) ([8d7ebfb](https://github.com/theholocron/holocron/commit/8d7ebfba3836521d70e9db50e61b33550f4d2721))

## [5.0.0-alpha.325](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.324...v5.0.0-alpha.325) (2026-11-04)

### Bug Fixes

* **sentinel:** 🐛 read the autoFix opt-out from the format task, and its alias ([#1698](https://github.com/theholocron/holocron/issues/1698)) ([1bed1cc](https://github.com/theholocron/holocron/commit/1bed1ccc864bcd8deb183220cde89eed05621ee4)), closes [#1697](https://github.com/theholocron/holocron/issues/1697)

## [5.0.0-alpha.324](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.323...v5.0.0-alpha.324) (2026-11-04)

### Features

* **cli:** 📋 add auth export --blank and --vendor-names to build a whole environment's file ([#1695](https://github.com/theholocron/holocron/issues/1695)) ([c953854](https://github.com/theholocron/holocron/commit/c953854cccf76e0da865a2b654d43c4c0d695df9)), closes [#1606](https://github.com/theholocron/holocron/issues/1606)

### Documentation

* **astromech:** 📝 fix prose left wrong by the flat task vocabulary ([#1691](https://github.com/theholocron/holocron/issues/1691)) ([3c19211](https://github.com/theholocron/holocron/commit/3c19211f7033f8e71b9bb18ede5913109994b9c6))

## [5.0.0-alpha.323](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.322...v5.0.0-alpha.323) (2026-11-04)

### Features

* **cli:** 🔎 probe tasks names reads LEGACY_NAMES, finds bare and reserved names, fails by default ([#1688](https://github.com/theholocron/holocron/issues/1688)) ([e87f2b1](https://github.com/theholocron/holocron/commit/e87f2b15c733d4da69d4a0918c86c9e4222492f5)), closes [#1612](https://github.com/theholocron/holocron/issues/1612)
* **cli:** 🩺 doctor ci checks a repo against the flat task vocabulary ([#1692](https://github.com/theholocron/holocron/issues/1692)) ([ba632b9](https://github.com/theholocron/holocron/commit/ba632b954381eacc027fa7f72dcf1084a85fa779)), closes [#1689](https://github.com/theholocron/holocron/issues/1689)

## [5.0.0-alpha.322](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.321...v5.0.0-alpha.322) (2026-11-04)

### Features

* **cli:** 🪄 create a GitHub App from a manifest with github-app create ([#1674](https://github.com/theholocron/holocron/issues/1674)) ([#1677](https://github.com/theholocron/holocron/issues/1677)) ([35771ee](https://github.com/theholocron/holocron/commit/35771ee3d406ed5f151393b43e63aa46397441c6))

### Bug Fixes

* **cli:** 📋 copy just the value for a single auth export --only token ([#1681](https://github.com/theholocron/holocron/issues/1681)) ([#1684](https://github.com/theholocron/holocron/issues/1684)) ([031e71e](https://github.com/theholocron/holocron/commit/031e71e3c9cb347d315112b3e0e597a8b2feb808))

## [5.0.0-alpha.321](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.320...v5.0.0-alpha.321) (2026-11-04)

### Features

* **cli:** 📋 add auth export --only to get one token out of the keyring ([#1681](https://github.com/theholocron/holocron/issues/1681)) ([#1682](https://github.com/theholocron/holocron/issues/1682)) ([efe669f](https://github.com/theholocron/holocron/commit/efe669fd51c097bad8d434d173bebf6c81dddcc2))

### Refactoring

* **astromech:** ✂️ split repoValidation into validate:specs and validate:docs ([#1676](https://github.com/theholocron/holocron/issues/1676)) ([e820ba9](https://github.com/theholocron/holocron/commit/e820ba95dc67ecf1f427ac64297a60c76fb9bdd7)), closes [#1622](https://github.com/theholocron/holocron/issues/1622)

## [5.0.0-alpha.320](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.319...v5.0.0-alpha.320) (2026-11-03)

### Features

* **sentinel:** 🔐 keep Sentinel's and Comlink's secrets in 1Password ([#1671](https://github.com/theholocron/holocron/issues/1671)) ([#1673](https://github.com/theholocron/holocron/issues/1673)) ([229e398](https://github.com/theholocron/holocron/commit/229e398e2fc334dd81a98d44421a1e8c9c5e30d2))

### Refactoring

* **ci:** ✂️ split formatting into lint:editorconfig, lint:markdown and a format action ([#1675](https://github.com/theholocron/holocron/issues/1675)) ([9aaee79](https://github.com/theholocron/holocron/commit/9aaee792c72115fe4047ef78e1dcf672a0914932)), closes [#1621](https://github.com/theholocron/holocron/issues/1621)

## [5.0.0-alpha.319](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.318...v5.0.0-alpha.319) (2026-11-03)

### Refactoring

* **ci:** 🏷️ workflow, job and file names are the task id; replace the grouping guard ([#1668](https://github.com/theholocron/holocron/issues/1668)) ([bedd951](https://github.com/theholocron/holocron/commit/bedd95108518ae50ad204d84bc4436f7cc887cca)), closes [#1620](https://github.com/theholocron/holocron/issues/1620)

## [5.0.0-alpha.318](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.317...v5.0.0-alpha.318) (2026-11-03)

### Features

* **comlink:** 📡 name the Sentry project from the webhook and document relaying more ([#1665](https://github.com/theholocron/holocron/issues/1665)) ([#1667](https://github.com/theholocron/holocron/issues/1667)) ([8035a44](https://github.com/theholocron/holocron/commit/8035a44168d5333fd328fd5acf1522c91b8df4a1)), closes [#1580](https://github.com/theholocron/holocron/issues/1580)

## [5.0.0-alpha.317](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.316...v5.0.0-alpha.317) (2026-11-03)

### Refactoring

* **env-utils:** 🧹 import the side-effect-free /lookup subpath ([#1640](https://github.com/theholocron/holocron/issues/1640)) ([#1670](https://github.com/theholocron/holocron/issues/1670)) ([c356c71](https://github.com/theholocron/holocron/commit/c356c71b02bb10aacf56976fb4113a8b69ef06b5))

## [5.0.0-alpha.316](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.315...v5.0.0-alpha.316) (2026-11-03)

### Features

* **specs:** 🔗 link a plain id in the normal sync once its file is on the default branch ([#1663](https://github.com/theholocron/holocron/issues/1663)) ([#1664](https://github.com/theholocron/holocron/issues/1664)) ([899cce4](https://github.com/theholocron/holocron/commit/899cce442ad72b3da9dde5b2ed2188867fafa985))

## [5.0.0-alpha.315](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.314...v5.0.0-alpha.315) (2026-11-03)

### Features

* **configs:** 🧩 presets speak the flat ids ([#1662](https://github.com/theholocron/holocron/issues/1662)) ([f951745](https://github.com/theholocron/holocron/commit/f951745c281d73c7db5d20acc47ab812595854c1)), closes [#1625](https://github.com/theholocron/holocron/issues/1625)
* **specs:** 🏷️ drop the New spec / New ADR prefix from forum post titles ([#1657](https://github.com/theholocron/holocron/issues/1657)) ([#1659](https://github.com/theholocron/holocron/issues/1659)) ([989f1e4](https://github.com/theholocron/holocron/commit/989f1e4e120b138358e24306386be73a800f8aec))
* **specs:** 🔗 link the SPEC / ADR id on a forum post to its file ([#1658](https://github.com/theholocron/holocron/issues/1658)) ([#1660](https://github.com/theholocron/holocron/issues/1660)) ([0b2e76c](https://github.com/theholocron/holocron/commit/0b2e76c6eaa171af8c28ab7347c103568ab262ca))

### Refactoring

* **astromech:** ♻️ generate turbo.json and package scripts from the flat ids ([#1641](https://github.com/theholocron/holocron/issues/1641)) ([683f9ed](https://github.com/theholocron/holocron/commit/683f9ede1506288ad9d1a2a581814b9a36bbb3c3)), closes [#1616](https://github.com/theholocron/holocron/issues/1616) [#1616](https://github.com/theholocron/holocron/issues/1616) [#1616](https://github.com/theholocron/holocron/issues/1616) [#1616](https://github.com/theholocron/holocron/issues/1616)
* **ci:** 🗂️ group ci/ sources by suite and generate flat reusables ([#1661](https://github.com/theholocron/holocron/issues/1661)) ([b79d9d9](https://github.com/theholocron/holocron/commit/b79d9d9bc3d30c7104c1da03c036f7518d3e7c55)), closes [#1619](https://github.com/theholocron/holocron/issues/1619)
* **repo:** ♻️ rename scripts and tasks across this monorepo to the flat ids ([#1646](https://github.com/theholocron/holocron/issues/1646)) ([62f97fe](https://github.com/theholocron/holocron/commit/62f97feec78ebf614e18ffff53eebaa030cfd220)), closes [#1617](https://github.com/theholocron/holocron/issues/1617) [#1617](https://github.com/theholocron/holocron/issues/1617)

## [5.0.0-alpha.314](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.313...v5.0.0-alpha.314) (2026-11-03)

### Features

* **checkly:** 🩺 alert-channel settings and per-check routing ([#1599](https://github.com/theholocron/holocron/issues/1599)) ([#1647](https://github.com/theholocron/holocron/issues/1647)) ([8c25fc9](https://github.com/theholocron/holocron/commit/8c25fc96353af0244a51973454b8a1cf87604b83))

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#1651](https://github.com/theholocron/holocron/issues/1651)) ([2616f04](https://github.com/theholocron/holocron/commit/2616f045ed7f7369383c899bddca2551bfbe55a9))

## [5.0.0-alpha.313](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.312...v5.0.0-alpha.313) (2026-11-03)

### Features

* **notifications:** 🖼️ take { url, image } pictures for channel webhooks ([#1596](https://github.com/theholocron/holocron/issues/1596)) ([#1648](https://github.com/theholocron/holocron/issues/1648)) ([41c2af1](https://github.com/theholocron/holocron/commit/41c2af1a53b2bcf67b6404026ea8024e794b5711))
* **specs:** 🔕 withdraw a forum post when its pull request closes unmerged ([#1653](https://github.com/theholocron/holocron/issues/1653)) ([#1655](https://github.com/theholocron/holocron/issues/1655)) ([3eea355](https://github.com/theholocron/holocron/commit/3eea355c800692092b567df387cf4d5421b4903b))
* **specs:** 🔧 add specs sync --refresh-origin to repair the PR line on posts ([#1652](https://github.com/theholocron/holocron/issues/1652)) ([#1654](https://github.com/theholocron/holocron/issues/1654)) ([0d22bbe](https://github.com/theholocron/holocron/commit/0d22bbed2e61d243a95ac72a5948ceff0f344e3e)), closes [#1601](https://github.com/theholocron/holocron/issues/1601)

## [5.0.0-alpha.312](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.311...v5.0.0-alpha.312) (2026-11-03)

### Features

* **notifications:** 🔄 Sentinel-hosted role sync ([#1595](https://github.com/theholocron/holocron/issues/1595)) ([#1649](https://github.com/theholocron/holocron/issues/1649)) ([336962e](https://github.com/theholocron/holocron/commit/336962e758e4343dd8c5b507a797325441a13ee0))
* **specs:** 📬 post to the forum while the pull request is still open ([#1600](https://github.com/theholocron/holocron/issues/1600)) ([#1645](https://github.com/theholocron/holocron/issues/1645)) ([b0c3ec3](https://github.com/theholocron/holocron/commit/b0c3ec3243f97efa21be44766ac5399f0794da68))

### Bug Fixes

* **notifications:** 🛡️ harden the avatar loader: follow redirects safely, cap the download ([#1597](https://github.com/theholocron/holocron/issues/1597)) ([#1644](https://github.com/theholocron/holocron/issues/1644)) ([966edd9](https://github.com/theholocron/holocron/commit/966edd967c91374d268a49740de5366bbb4d7b49))
* **specs:** 🔖 name no pull request on a forum post for specs added in bulk ([#1601](https://github.com/theholocron/holocron/issues/1601)) ([#1642](https://github.com/theholocron/holocron/issues/1642)) ([1609d7d](https://github.com/theholocron/holocron/commit/1609d7d82e8c5450b62f169dbbfbbda903bbc138))

## [5.0.0-alpha.311](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.310...v5.0.0-alpha.311) (2026-11-03)

### Features

* **cli:** 🩺 print one doctor credentials row per variable ([#1643](https://github.com/theholocron/holocron/issues/1643)) ([c6b676a](https://github.com/theholocron/holocron/commit/c6b676ab2ea566a10dafd792695618074c222c5d)), closes [#1606](https://github.com/theholocron/holocron/issues/1606)

## [5.0.0-alpha.310](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.309...v5.0.0-alpha.310) (2026-11-03)

### Features

* **auth:** 🪶 a token a plugin only falls back to is optional for doctor credentials ([#1639](https://github.com/theholocron/holocron/issues/1639)) ([88fa5d1](https://github.com/theholocron/holocron/commit/88fa5d1a730e52825a919ec53d31fb90f2484be1))

## [5.0.0-alpha.309](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.308...v5.0.0-alpha.309) (2026-11-03)

### Bug Fixes

* **auth:** 🔎 auth export finds org-scoped tokens and lists each token on its own row ([#1606](https://github.com/theholocron/holocron/issues/1606)) ([#1638](https://github.com/theholocron/holocron/issues/1638)) ([80aff2d](https://github.com/theholocron/holocron/commit/80aff2d82f83f1b8e158bc1fe7bd5ffb9070771a))

### Refactoring

* **astromech:** 🏷️ flat verb-first task ids and suites in the registry, runner and config ([#1637](https://github.com/theholocron/holocron/issues/1637)) ([d56288d](https://github.com/theholocron/holocron/commit/d56288d8d5b5d4d52089048527d15f9782757c15)), closes [#1612](https://github.com/theholocron/holocron/issues/1612) [#1615](https://github.com/theholocron/holocron/issues/1615)

## [5.0.0-alpha.308](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.307...v5.0.0-alpha.308) (2026-11-03)

### Features

* **auth:** 🔒 auth export writes a private, short-lived .credentials file ([#1606](https://github.com/theholocron/holocron/issues/1606)) ([#1634](https://github.com/theholocron/holocron/issues/1634)) ([9b665fb](https://github.com/theholocron/holocron/commit/9b665fb4f0b802ea0f871e442b5dea5f8e3cbff1))

### Bug Fixes

* **setup:** 🧭 say how to fix a custom property value the org does not allow ([#1636](https://github.com/theholocron/holocron/issues/1636)) ([fa7c862](https://github.com/theholocron/holocron/commit/fa7c862c6e4298479a316ea05e60d1da7c363f87))

## [5.0.0-alpha.307](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.306...v5.0.0-alpha.307) (2026-11-03)

### Features

* **cli:** ✅ holocron probe tasks names and a stale-context ruleset comparison ([#1635](https://github.com/theholocron/holocron/issues/1635)) ([aadf3db](https://github.com/theholocron/holocron/commit/aadf3db9527bd1ec1d74621d45616db3adc0ffa5)), closes [#1618](https://github.com/theholocron/holocron/issues/1618)

## [5.0.0-alpha.306](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.305...v5.0.0-alpha.306) (2026-11-03)

### Features

* **ci:** ✅ one stable required check: the ci aggregate with a failing-job summary ([#1630](https://github.com/theholocron/holocron/issues/1630)) ([d35fbd1](https://github.com/theholocron/holocron/commit/d35fbd130defa08e1d09c4d6bc9a52a0fb68eba1)), closes [#1613](https://github.com/theholocron/holocron/issues/1613)

## [5.0.0-alpha.305](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.304...v5.0.0-alpha.305) (2026-11-03)

### Features

* **auth:** 📋 auth export puts the stored tokens on the clipboard as NAME=value ([#1606](https://github.com/theholocron/holocron/issues/1606)) ([#1633](https://github.com/theholocron/holocron/issues/1633)) ([c40c84c](https://github.com/theholocron/holocron/commit/c40c84c5fcb7e43daff9ae05dc037af372d2d80b))

## [5.0.0-alpha.304](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.303...v5.0.0-alpha.304) (2026-11-03)

### Features

* **config:** 🔐 read this repo's tokens from the Holocron 1Password Environment ([#1606](https://github.com/theholocron/holocron/issues/1606)) ([#1632](https://github.com/theholocron/holocron/issues/1632)) ([befdece](https://github.com/theholocron/holocron/commit/befdece6d55dac671ad880058e5695a1c6b9f8be))

## [5.0.0-alpha.303](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.302...v5.0.0-alpha.303) (2026-11-03)

### Features

* **doctor:** 🩺 doctor credentials checks the environment holds the tokens the plugins take ([#1606](https://github.com/theholocron/holocron/issues/1606)) ([#1631](https://github.com/theholocron/holocron/issues/1631)) ([884880b](https://github.com/theholocron/holocron/commit/884880b160edd69cc38f845a0da69322c4d3b05c))

## [5.0.0-alpha.302](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.301...v5.0.0-alpha.302) (2026-11-02)

### Features

* **auth:** 💬 auth set says which variable to add to the credentials environment ([#1606](https://github.com/theholocron/holocron/issues/1606)) ([#1629](https://github.com/theholocron/holocron/issues/1629)) ([b7fa115](https://github.com/theholocron/holocron/commit/b7fa1152e56590d6c4944ebcc64a63266ec99058))

### Bug Fixes

* **notifications:** 🔔 name the failing jobs in the failed-run post ([#1628](https://github.com/theholocron/holocron/issues/1628)) ([c8d2020](https://github.com/theholocron/holocron/commit/c8d2020a381df7eb436107f906618496add1ba6d)), closes [#1614](https://github.com/theholocron/holocron/issues/1614)

### Chores

* **specs:** 🔧 🔄 sync spec discussions ([#1626](https://github.com/theholocron/holocron/issues/1626)) ([28728d6](https://github.com/theholocron/holocron/commit/28728d699eb7da4f3c5634c7b1be236873f4bc92))

## [5.0.0-alpha.301](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.300...v5.0.0-alpha.301) (2026-11-02)

### Features

* **auth:** 🗝️ read the repo's .env as its own step in the token chain ([#1606](https://github.com/theholocron/holocron/issues/1606)) ([#1627](https://github.com/theholocron/holocron/issues/1627)) ([edb0bbb](https://github.com/theholocron/holocron/commit/edb0bbb377bb107034fc814778ee3258c75a2fa8))

## [5.0.0-alpha.300](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.299...v5.0.0-alpha.300) (2026-11-02)

### Features

* **auth:** 🔐 a credentials capability that reads tokens from a 1Password Environment ([#1606](https://github.com/theholocron/holocron/issues/1606)) ([#1611](https://github.com/theholocron/holocron/issues/1611)) ([7fa2757](https://github.com/theholocron/holocron/commit/7fa27572373cd5e84efca149de6f77b0c65176fa))

### Documentation

* **ci:** 📐 spec: a flat verb vocabulary for tasks, workflows and scripts ([#1610](https://github.com/theholocron/holocron/issues/1610)) ([05c6fa5](https://github.com/theholocron/holocron/commit/05c6fa570b4e915a1f50dc746d5afeefbe9ef8fa)), closes [#1262](https://github.com/theholocron/holocron/issues/1262) [#1262](https://github.com/theholocron/holocron/issues/1262)

## [5.0.0-alpha.299](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.298...v5.0.0-alpha.299) (2026-11-02)

### Bug Fixes

* **plugin-1password:** 🩹 make vault optional and read Environments by name ([#1607](https://github.com/theholocron/holocron/issues/1607)) ([#1609](https://github.com/theholocron/holocron/issues/1609)) ([f7f6113](https://github.com/theholocron/holocron/commit/f7f61135b73a0955d8ec943bebabc0656e56ccb3))

## [5.0.0-alpha.298](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.297...v5.0.0-alpha.298) (2026-11-02)

### Features

* **auth:** 🧠 read each stored token from the keyring once per process ([#1605](https://github.com/theholocron/holocron/issues/1605)) ([#1608](https://github.com/theholocron/holocron/issues/1608)) ([0bc46bd](https://github.com/theholocron/holocron/commit/0bc46bde736d630657f07c5e4a226a8436b7ee84))

## [5.0.0-alpha.297](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.296...v5.0.0-alpha.297) (2026-11-02)

### Features

* **cli:** 🔑 sync-wiki reads its token from the keyring too ([#1598](https://github.com/theholocron/holocron/issues/1598)) ([#1603](https://github.com/theholocron/holocron/issues/1603)) ([638ca2b](https://github.com/theholocron/holocron/commit/638ca2b6746429ce0244923888a31073256e9fa6))
* **notifications:** 🚀 post successful deploys and Preview Check results to [#deploys](https://github.com/theholocron/holocron/issues/deploys) ([#1578](https://github.com/theholocron/holocron/issues/1578)) ([#1604](https://github.com/theholocron/holocron/issues/1604)) ([11fdd0e](https://github.com/theholocron/holocron/commit/11fdd0eb286eac0aa2142c05e1ac02f71d29e23f))

## [5.0.0-alpha.296](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.295...v5.0.0-alpha.296) (2026-11-02)

### Features

* **cli:** 📚 move the org agent instructions into holocron and sync them into each repo ([#1593](https://github.com/theholocron/holocron/issues/1593)) ([812c64d](https://github.com/theholocron/holocron/commit/812c64d1755a1cd1496918dd256044d10ad353e3)), closes [#1217](https://github.com/theholocron/holocron/issues/1217)
* **notifications:** 🩺 doctor checks the Notifications workflow and the secrets it reads ([#1581](https://github.com/theholocron/holocron/issues/1581)) ([#1602](https://github.com/theholocron/holocron/issues/1602)) ([f9ebd6c](https://github.com/theholocron/holocron/commit/f9ebd6cdd409cb6d61d853e46fbc5c469e929688))

## [5.0.0-alpha.295](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.294...v5.0.0-alpha.295) (2026-11-02)

### Refactoring

* **release:** ♻️ move groupReleaseConfig into semantic-release-config ([#1558](https://github.com/theholocron/holocron/issues/1558)) ([f11b63c](https://github.com/theholocron/holocron/commit/f11b63c5558115426c4afb0c9e3d3574a1e071d6)), closes [#1246](https://github.com/theholocron/holocron/issues/1246) [#1592](https://github.com/theholocron/holocron/issues/1592) [#1576](https://github.com/theholocron/holocron/issues/1576)

### Chores

* **notifications:** 🔧 give welcome and rules a webhook so notifyCheck can post to them ([#1594](https://github.com/theholocron/holocron/issues/1594)) ([03d381f](https://github.com/theholocron/holocron/commit/03d381f0e540b8cd60350e31fbb832566c043fea)), closes [#1574](https://github.com/theholocron/holocron/issues/1574)

## [5.0.0-alpha.294](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.293...v5.0.0-alpha.294) (2026-11-02)

### Features

* **cli:** 🩺 doctor dns checks Sentinel's record, the docs domain and the mail records ([#1583](https://github.com/theholocron/holocron/issues/1583)) ([d878d47](https://github.com/theholocron/holocron/commit/d878d473ac882f71e87abacae22af4a570293b1d)), closes [#1568](https://github.com/theholocron/holocron/issues/1568)

### Documentation

* 🌐 inventory of the theholocron.dev names, records and who serves them ([#1584](https://github.com/theholocron/holocron/issues/1584)) ([d33e6de](https://github.com/theholocron/holocron/commit/d33e6de3b4a84f7d315284c4a8ce46a77a4bc039))
* **notifications:** 📚 document notify, the HOLOCRON_NOTIFY_* secrets, notifyCheck and the Notifications workflow ([#1592](https://github.com/theholocron/holocron/issues/1592)) ([fa1930d](https://github.com/theholocron/holocron/commit/fa1930db59ce6868466cf53b6599c7e40c7b21c3)), closes [#1576](https://github.com/theholocron/holocron/issues/1576)
* **notifications:** 📝 list what reaches Discord on its own ([#1159](https://github.com/theholocron/holocron/issues/1159)) ([#1588](https://github.com/theholocron/holocron/issues/1588)) ([70b6067](https://github.com/theholocron/holocron/commit/70b60679cb0d893fcce9501a9defef5dc75f8e1e))
* **specs:** 🧵 finish the move off GitHub Discussions ([#1589](https://github.com/theholocron/holocron/issues/1589)) ([ae23cf0](https://github.com/theholocron/holocron/commit/ae23cf0fe492a8051a985c39fb2f93bd591af3c0)), closes [#1535](https://github.com/theholocron/holocron/issues/1535)

### Chores

* **notifications:** 🧪 add rules and welcome to platform.notifyCheck ([#1590](https://github.com/theholocron/holocron/issues/1590)) ([80af39a](https://github.com/theholocron/holocron/commit/80af39a061deaa6089cf7f1b12342cb1a9ddfcbb)), closes [#1574](https://github.com/theholocron/holocron/issues/1574)
* **notifications:** 🧹 make the spec-post title wording agree with the code ([#1591](https://github.com/theholocron/holocron/issues/1591)) ([bdbaa36](https://github.com/theholocron/holocron/commit/bdbaa36ea9bebd35b195ee77c1c7fc38f902ac49)), closes [#1160](https://github.com/theholocron/holocron/issues/1160) [#ideas](https://github.com/theholocron/holocron/issues/ideas) [#1575](https://github.com/theholocron/holocron/issues/1575)

## [5.0.0-alpha.293](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.292...v5.0.0-alpha.293) (2026-11-02)

### Features

* **notifications:** 💅 format the doctor post in markdown and link its channels ([#1585](https://github.com/theholocron/holocron/issues/1585)) ([#1587](https://github.com/theholocron/holocron/issues/1587)) ([a7dea06](https://github.com/theholocron/holocron/commit/a7dea060e9b26a597bad523f64c9e36bc1145dbd))

## [5.0.0-alpha.292](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.291...v5.0.0-alpha.292) (2026-11-02)

### Features

* **notifications:** 📣 post the doctor result to Discord with --post ([#1585](https://github.com/theholocron/holocron/issues/1585)) ([#1586](https://github.com/theholocron/holocron/issues/1586)) ([fc11f9a](https://github.com/theholocron/holocron/commit/fc11f9a0e435cae2290e3bf2743b198bbea9ad3e))

## [5.0.0-alpha.291](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.290...v5.0.0-alpha.291) (2026-11-02)

### Features

* **docs:** 📚 measure every package export, not only the root ([#1531](https://github.com/theholocron/holocron/issues/1531)) ([#1555](https://github.com/theholocron/holocron/issues/1555)) ([ac983a2](https://github.com/theholocron/holocron/commit/ac983a26faaacba3bb8980dd8c98c8677c5ab649))
* **notifications:** 🔔 post failed runs and releases to Discord ([#1159](https://github.com/theholocron/holocron/issues/1159)) ([#1557](https://github.com/theholocron/holocron/issues/1557)) ([3fe0189](https://github.com/theholocron/holocron/commit/3fe0189911ca6c5b65fd96ca3fd17be44d079647)), closes [#alerts](https://github.com/theholocron/holocron/issues/alerts) [#deploys](https://github.com/theholocron/holocron/issues/deploys) [#releases](https://github.com/theholocron/holocron/issues/releases)

### Bug Fixes

* **specs:** 🔗 find a discussion post by its recorded address when its file moves ([#1554](https://github.com/theholocron/holocron/issues/1554)) ([16bc32c](https://github.com/theholocron/holocron/commit/16bc32ce9e6ede82b62e00a53b457a9864d078ac)), closes [#1535](https://github.com/theholocron/holocron/issues/1535)

### Documentation

* 📝 clear the alex inclusive-language hits across the markdown ([#1559](https://github.com/theholocron/holocron/issues/1559)) ([573580e](https://github.com/theholocron/holocron/commit/573580ee02d288ce5184d69ee8cc09acbdb95042)), closes [#1263](https://github.com/theholocron/holocron/issues/1263) [#868](https://github.com/theholocron/holocron/issues/868) [#1311](https://github.com/theholocron/holocron/issues/1311) [#1354](https://github.com/theholocron/holocron/issues/1354)
* **specs:** 📝 mark tech-specs-to-ideas superseded by the forum design ([#1553](https://github.com/theholocron/holocron/issues/1553)) ([d160248](https://github.com/theholocron/holocron/commit/d1602488a9f9b12a3ecb718ab86c5e43bdc59431))

### Chores

* **specs:** ⏪ put tech-specs-to-ideas back to proposed ([#1552](https://github.com/theholocron/holocron/issues/1552)) ([288b755](https://github.com/theholocron/holocron/commit/288b755a47d3e9f46272996fbb6ab4cb2001fa21)), closes [#1551](https://github.com/theholocron/holocron/issues/1551) [#1535](https://github.com/theholocron/holocron/issues/1535)
* **specs:** 📦 move the superseded specs-to-ideas spec out of .notes ([#1535](https://github.com/theholocron/holocron/issues/1535)) ([#1556](https://github.com/theholocron/holocron/issues/1556)) ([9b40457](https://github.com/theholocron/holocron/commit/9b4045792a1227ef130abde314c6d10f39ab3a94))
* **specs:** 🔧 🔄 sync spec discussions ([#1551](https://github.com/theholocron/holocron/issues/1551)) ([e73394a](https://github.com/theholocron/holocron/commit/e73394ad39ff40977112cbffff2224f40572dc09))

## [5.0.0-alpha.290](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.289...v5.0.0-alpha.290) (2026-11-02)

### Features

* **specs:** 🔒 close and lock the discussion of a finished document ([#1550](https://github.com/theholocron/holocron/issues/1550)) ([ab31a7c](https://github.com/theholocron/holocron/commit/ab31a7cca665e02d0f1a9c0aa5da81be8499941b)), closes [#1535](https://github.com/theholocron/holocron/issues/1535)

## [5.0.0-alpha.289](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.288...v5.0.0-alpha.289) (2026-11-02)

### Bug Fixes

* **cli:** 🚦 stop specs sync at the first rate limit ([#1549](https://github.com/theholocron/holocron/issues/1549)) ([39e2034](https://github.com/theholocron/holocron/commit/39e20346f1e529805586a5046e628bfd95f0e11a)), closes [#1535](https://github.com/theholocron/holocron/issues/1535)

### Chores

* **specs:** 🔄 link every spec and ADR to its discussion post ([#1548](https://github.com/theholocron/holocron/issues/1548)) ([6a200e8](https://github.com/theholocron/holocron/commit/6a200e8d4e9882ec263a067bd4b1040c6a499aa7))

## [5.0.0-alpha.288](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.287...v5.0.0-alpha.288) (2026-11-02)

### Features

* **cli:** 🔄 add holocron specs sync to keep a forum post per ADR and spec ([#1542](https://github.com/theholocron/holocron/issues/1542)) ([7b4c131](https://github.com/theholocron/holocron/commit/7b4c131f8e1070ee4fe959b7ec6809212bcf91a3)), closes [#1535](https://github.com/theholocron/holocron/issues/1535)
* **discord-client:** 🧵 add forum posts and threads to the bot client ([#1539](https://github.com/theholocron/holocron/issues/1539)) ([cbd4e0b](https://github.com/theholocron/holocron/commit/cbd4e0bb6c14a44fcc5c0a0ae6f7ed4dba594754)), closes [#1535](https://github.com/theholocron/holocron/issues/1535)
* **notifications:** 🗂️ declare a forum channel with status tags in the layout ([#1540](https://github.com/theholocron/holocron/issues/1540)) ([e452cb2](https://github.com/theholocron/holocron/commit/e452cb2c1ea07f57e51c2de95569aa4f9f4213ca)), closes [#ideas](https://github.com/theholocron/holocron/issues/ideas) [#1535](https://github.com/theholocron/holocron/issues/1535)
* **notifications:** 🧵 find, make and change a document's discussion post ([#1541](https://github.com/theholocron/holocron/issues/1541)) ([71314af](https://github.com/theholocron/holocron/commit/71314af4a0ab8dd5e99e6a3f0538683f25c0774c)), closes [#1535](https://github.com/theholocron/holocron/issues/1535)
* **specs:** 🔢 number the specs and open each discussion post with its id and pull request ([#1544](https://github.com/theholocron/holocron/issues/1544)) ([b3660a8](https://github.com/theholocron/holocron/commit/b3660a85bf1fa32a0ee75057912ffa7c8c514036)), closes [#1538](https://github.com/theholocron/holocron/issues/1538) [#1535](https://github.com/theholocron/holocron/issues/1535)

### Bug Fixes

* **notifications:** 🗂️ fix forum setup: welcome, onboarding, and the Manage Threads grant ([#1546](https://github.com/theholocron/holocron/issues/1546)) ([4846277](https://github.com/theholocron/holocron/commit/4846277f28f9418ab892fa236619a217ba2af8fe)), closes [#ideas](https://github.com/theholocron/holocron/issues/ideas) [#1535](https://github.com/theholocron/holocron/issues/1535)

### Documentation

* **specs:** 📝 propose a forum post for each ADR and spec, kept in step by a batch job ([#1538](https://github.com/theholocron/holocron/issues/1538)) ([6f535cc](https://github.com/theholocron/holocron/commit/6f535cc2c37ab3414ee78ae18bb05622c87aad12))

## [5.0.0-alpha.287](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.286...v5.0.0-alpha.287) (2026-11-01)

### Features

* **notifications:** 💡 post new and changed specs to [#ideas](https://github.com/theholocron/holocron/issues/ideas) ([#1537](https://github.com/theholocron/holocron/issues/1537)) ([6b6db10](https://github.com/theholocron/holocron/commit/6b6db10b36fe7565c5d31ee8cb619d3178185911))
* **notifications:** 📜 pin a channel message from a repo file, starting with RULES.md ([#1536](https://github.com/theholocron/holocron/issues/1536)) ([9f19d58](https://github.com/theholocron/holocron/commit/9f19d5883e02041455503535d4e26db6ee4c23a4))

## [5.0.0-alpha.286](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.285...v5.0.0-alpha.286) (2026-11-01)

### Features

* **platform:** ✨ release ci as a tag-only version group ([#1525](https://github.com/theholocron/holocron/issues/1525)) ([dc25fa6](https://github.com/theholocron/holocron/commit/dc25fa6e3c34deb847465625907cd99098e3d1c3)), closes [#1481](https://github.com/theholocron/holocron/issues/1481) [#1215](https://github.com/theholocron/holocron/issues/1215)

## [5.0.0-alpha.285](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.284...v5.0.0-alpha.285) (2026-11-01)

### Refactoring

* **astromech:** ♻️ move the ADR and spec check into the CLI as probe specs check ([#1527](https://github.com/theholocron/holocron/issues/1527)) ([fa30450](https://github.com/theholocron/holocron/commit/fa304500df8894bf1c76e87c986e4bc8e4ddddc4)), closes [#929](https://github.com/theholocron/holocron/issues/929) [#1522](https://github.com/theholocron/holocron/issues/1522)
* **sentinel:** ♻️ run the docs-presence check on the shared rules ([#1526](https://github.com/theholocron/holocron/issues/1526)) ([c2d8cec](https://github.com/theholocron/holocron/commit/c2d8cece9c79b8519749ddc5e9b98770d15929e5)), closes [#929](https://github.com/theholocron/holocron/issues/929)

## [5.0.0-alpha.284](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.283...v5.0.0-alpha.284) (2026-11-01)

### Refactoring

* **astromech:** ♻️ move the docs-presence rules into astromech/repo-validation ([#1524](https://github.com/theholocron/holocron/issues/1524)) ([59647d4](https://github.com/theholocron/holocron/commit/59647d430a52ffbf0bf22f474571e7c82882c102)), closes [#929](https://github.com/theholocron/holocron/issues/929)

## [5.0.0-alpha.283](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.282...v5.0.0-alpha.283) (2026-11-01)

### Refactoring

* **platform:** 📁 move the reusable workflows and actions into the ci package ([#1523](https://github.com/theholocron/holocron/issues/1523)) ([e77c435](https://github.com/theholocron/holocron/commit/e77c43587ebecb7963df195a8f00558dc75e503b)), closes [#1480](https://github.com/theholocron/holocron/issues/1480) [#1215](https://github.com/theholocron/holocron/issues/1215)

## [5.0.0-alpha.282](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.281...v5.0.0-alpha.282) (2026-11-01)

### Refactoring

* **cli:** ♻️ warn on a feat without docs, as holocron probe docs presence ([#1518](https://github.com/theholocron/holocron/issues/1518)) ([97c2420](https://github.com/theholocron/holocron/commit/97c2420487960c0a261720b9eb3fb4bfd2f0baa3)), closes [#1515](https://github.com/theholocron/holocron/issues/1515)

### Documentation

* 📝 trim the config, datapad and docs-theme pages the generated reference duplicates ([#1517](https://github.com/theholocron/holocron/issues/1517)) ([34007c4](https://github.com/theholocron/holocron/commit/34007c414446b400155800dd3c234bd5b280fdc6)), closes [#1512](https://github.com/theholocron/holocron/issues/1512)
* **clients:** 📝 trim the client pages the generated reference duplicates ([#1520](https://github.com/theholocron/holocron/issues/1520)) ([5645029](https://github.com/theholocron/holocron/commit/56450296a9ae723f71a2e447e0a987b9b417af48)), closes [#1512](https://github.com/theholocron/holocron/issues/1512)
* **notes:** 📝 mark the API docs spec accepted and move it to the wiki ([#1516](https://github.com/theholocron/holocron/issues/1516)) ([00816b8](https://github.com/theholocron/holocron/commit/00816b8e41053876fec09de48c8283c2b477e549)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)
* **plugins:** 📝 trim the plugin pages the generated reference duplicates ([#1519](https://github.com/theholocron/holocron/issues/1519)) ([2ddca97](https://github.com/theholocron/holocron/commit/2ddca97460005e2bce01a2e52ac4cf637f7d7882)), closes [#1512](https://github.com/theholocron/holocron/issues/1512)
* **utils:** 📝 trim the utils pages the generated reference duplicates ([#1521](https://github.com/theholocron/holocron/issues/1521)) ([5ff11f9](https://github.com/theholocron/holocron/commit/5ff11f9f5e8af1486d1bd096ef12d8b70af22dc7)), closes [#1512](https://github.com/theholocron/holocron/issues/1512)

## [5.0.0-alpha.281](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.280...v5.0.0-alpha.281) (2026-11-01)

### Features

* **astro-config:** ✨ add skipErrorChecking to apiReference ([#1510](https://github.com/theholocron/holocron/issues/1510)) ([9257051](https://github.com/theholocron/holocron/commit/9257051b2092ac7a90254793459dd68293e88aaf)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)

### Refactoring

* **astromech:** ♻️ one place that says where the hosted workflows live ([#1508](https://github.com/theholocron/holocron/issues/1508)) ([f39a587](https://github.com/theholocron/holocron/commit/f39a587a13a2ab4a6a51abc3dd2586d483413e14))

### Documentation

* 📝 generate the API reference for configs, plugins and the CLI packages ([#1509](https://github.com/theholocron/holocron/issues/1509)) ([e8717af](https://github.com/theholocron/holocron/commit/e8717af264cddc242bac29cb7d44359786b50c4a))
* **clients:** 📝 generate the API reference for every client package ([#1507](https://github.com/theholocron/holocron/issues/1507)) ([acf6db9](https://github.com/theholocron/holocron/commit/acf6db9394d28e3c7ef55f3221e062aaf1b18441))
* **utils:** 📝 generate the API reference for every utils package ([#1506](https://github.com/theholocron/holocron/issues/1506)) ([fcc26de](https://github.com/theholocron/holocron/commit/fcc26de73ea8d0b23482ad356cb4e5394131befd))

## [5.0.0-alpha.280](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.279...v5.0.0-alpha.280) (2026-11-01)

### Bug Fixes

* **cli:** 🐛 leave symbols from another package's dist out of docs coverage ([#1505](https://github.com/theholocron/holocron/issues/1505)) ([b53a661](https://github.com/theholocron/holocron/commit/b53a661a07dcf178ccb0b5f2edf80d22a5d60c65))

### Documentation

* **astromech:** 📝 say what a TaskDef holds in its doc comment ([#1504](https://github.com/theholocron/holocron/issues/1504)) ([dc7a679](https://github.com/theholocron/holocron/commit/dc7a679ecdbba1256448869f1afb5a9cd8ee27b4))
* **cli:** 📝 document the config, probe and datapad API with TSDoc ([#1500](https://github.com/theholocron/holocron/issues/1500)) ([28bc6f2](https://github.com/theholocron/holocron/commit/28bc6f23a5de5b02e13dafb615eee1b44f1273d6))

## [5.0.0-alpha.279](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.278...v5.0.0-alpha.279) (2026-11-01)

### Features

* **cli:** 🔍 probe ci refs: inventory .github and scan the org for references to it ([#1485](https://github.com/theholocron/holocron/issues/1485)) ([1270f20](https://github.com/theholocron/holocron/commit/1270f201edc42a35c5e569b326b046a3211f1125)), closes [#1473](https://github.com/theholocron/holocron/issues/1473) [#1215](https://github.com/theholocron/holocron/issues/1215)

### Documentation

* **cli:** 📝 document capabilities a-l with TSDoc ([#1498](https://github.com/theholocron/holocron/issues/1498)) ([5ef69a9](https://github.com/theholocron/holocron/commit/5ef69a95560a3b279f3cc0deaab6235b41cb7896))
* **plugin-github:** 📝 document the public API with TSDoc ([#1489](https://github.com/theholocron/holocron/issues/1489)) ([9136f6c](https://github.com/theholocron/holocron/commit/9136f6c522ddbef8bfc4ac1559ef3e4579a68c54))
* **plugins:** 📝 document the checkly, discord, cloudflare and postman plugins with TSDoc ([#1493](https://github.com/theholocron/holocron/issues/1493)) ([f35af04](https://github.com/theholocron/holocron/commit/f35af04ca3bac3190f0b2aa79e8eea9ac235928e))
* **plugins:** 📝 document the posthog, axiom, vercel and sentry plugins with TSDoc ([#1499](https://github.com/theholocron/holocron/issues/1499)) ([0895d02](https://github.com/theholocron/holocron/commit/0895d02db5b0c26e26d8024a6192580bd8cd9203))
* **plugins:** 📝 document the remaining plugins with TSDoc ([#1497](https://github.com/theholocron/holocron/issues/1497)) ([add1b57](https://github.com/theholocron/holocron/commit/add1b5723a308371dfd9d46987118e7828bbcbc2))

## [5.0.0-alpha.278](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.277...v5.0.0-alpha.278) (2026-10-31)

### Features

* **cli:** ✨ add repoValidation.docsCoverage to switch the docs gate ([#1483](https://github.com/theholocron/holocron/issues/1483)) ([038ee35](https://github.com/theholocron/holocron/commit/038ee35d64d7904061545ed50ad539e82442d5de)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)
* **cli:** ✨ upload doc-comment coverage to Codecov with probe --lcov ([#1482](https://github.com/theholocron/holocron/issues/1482)) ([0c99e8f](https://github.com/theholocron/holocron/commit/0c99e8fa606ec62036d72d339d2ac72b4761fe28)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)

### Documentation

* **array-utils:** 📝 generate the API reference from TSDoc ([#1374](https://github.com/theholocron/holocron/issues/1374)) ([13e2205](https://github.com/theholocron/holocron/commit/13e2205f3e4b2fdaeed21cc4d4fd4ef2462a1d49)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)
* **astromech:** 📝 document the codecov generator's package types ([#1488](https://github.com/theholocron/holocron/issues/1488)) ([549dae8](https://github.com/theholocron/holocron/commit/549dae88c8a63f4b9ac67cc9d067fe11834381e8)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)
* **astromech:** 📝 document the public API with TSDoc ([#1487](https://github.com/theholocron/holocron/issues/1487)) ([5101949](https://github.com/theholocron/holocron/commit/5101949448a675105e1a194a5bb7b2948b366e73)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)
* **cli:** 📝 document the presets and drop the holocron-config requirement ([#1471](https://github.com/theholocron/holocron/issues/1471)) ([260e98b](https://github.com/theholocron/holocron/commit/260e98b1f91475347276e1fdf1d5541eaedbe557)), closes [#1271](https://github.com/theholocron/holocron/issues/1271)
* **notes:** 📝 spec for API docs as a measured CI gate ([#1472](https://github.com/theholocron/holocron/issues/1472)) ([50859ff](https://github.com/theholocron/holocron/commit/50859ff093a0ab6dd406b00eec6b54cc1bf11b63)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)
* **platform:** 📝 spec for hosting workflows in holocron ([#1479](https://github.com/theholocron/holocron/issues/1479)) ([c121b12](https://github.com/theholocron/holocron/commit/c121b123724cf366f766f74eafc701cd848371c0)), closes [#1215](https://github.com/theholocron/holocron/issues/1215)

## [5.0.0-alpha.277](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.276...v5.0.0-alpha.277) (2026-10-31)

### Features

* **cli:** 🩺 doctor notifications checks the Comlink relay Worker ([#1461](https://github.com/theholocron/holocron/issues/1461)) ([fd6e814](https://github.com/theholocron/holocron/commit/fd6e8146cf659cb25bfda39bf0ea0ecb0aba75ec)), closes [#1458](https://github.com/theholocron/holocron/issues/1458) [#1162](https://github.com/theholocron/holocron/issues/1162)
* **cli:** 🩺 doctor notifications checks the error tracker's relay side ([#1462](https://github.com/theholocron/holocron/issues/1462)) ([deb9eba](https://github.com/theholocron/holocron/commit/deb9ebab5cb45a3a3650482a89737dd7f9ea272c)), closes [#1458](https://github.com/theholocron/holocron/issues/1458) [#1155](https://github.com/theholocron/holocron/issues/1155) [#1162](https://github.com/theholocron/holocron/issues/1162)

### Bug Fixes

* **cli:** 🐛 a plugin's missing token is a skip in every deep check ([#1468](https://github.com/theholocron/holocron/issues/1468)) ([6b1a5c2](https://github.com/theholocron/holocron/commit/6b1a5c2b40ceadbf452b1bd2b82e0984c33445a2)), closes [#1467](https://github.com/theholocron/holocron/issues/1467) [#1162](https://github.com/theholocron/holocron/issues/1162)

### Refactoring

* **pkg-utils:** ♻️ gather the pnpm-workspace readers ([#1466](https://github.com/theholocron/holocron/issues/1466)) ([49024cd](https://github.com/theholocron/holocron/commit/49024cdbe22625ea46f88b8071a32a398cd41c4b)), closes [#1240](https://github.com/theholocron/holocron/issues/1240) [#1240](https://github.com/theholocron/holocron/issues/1240)

### Documentation

* **cli:** 📚️ 📝 document the Checkly feed and relay steps of doctor notifications ([#1463](https://github.com/theholocron/holocron/issues/1463)) ([b22706a](https://github.com/theholocron/holocron/commit/b22706a21d0b787672bc7ab6a9b66e36da22ae54)), closes [#1458](https://github.com/theholocron/holocron/issues/1458) [#1162](https://github.com/theholocron/holocron/issues/1162)

## [5.0.0-alpha.276](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.275...v5.0.0-alpha.276) (2026-10-31)

### Features

* **cli:** 🩺 doctor notifications checks the Checkly feed into Discord ([#1460](https://github.com/theholocron/holocron/issues/1460)) ([794013d](https://github.com/theholocron/holocron/commit/794013d08be09e1638c883be0fe2c02a4386ddd5)), closes [#1458](https://github.com/theholocron/holocron/issues/1458) [#1162](https://github.com/theholocron/holocron/issues/1162)

### Refactoring

* **pkg-utils:** ♻️ move workspace discovery out of astromech ([#1464](https://github.com/theholocron/holocron/issues/1464)) ([83f5889](https://github.com/theholocron/holocron/commit/83f5889746285b5cc47b8b8465e03c0aead442e2)), closes [#1240](https://github.com/theholocron/holocron/issues/1240)

### Documentation

* **cli:** 📝 spec for the Checkly feed and Comlink relay doctor checks ([#1459](https://github.com/theholocron/holocron/issues/1459)) ([028bdf7](https://github.com/theholocron/holocron/commit/028bdf739920531bdaf85c0e5892075388822e03)), closes [#1458](https://github.com/theholocron/holocron/issues/1458)

## [5.0.0-alpha.275](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.274...v5.0.0-alpha.275) (2026-10-31)

### Features

* **cli:** 🩺 doctor repo — check the repository settings match the config ([#1456](https://github.com/theholocron/holocron/issues/1456)) ([c157fbb](https://github.com/theholocron/holocron/commit/c157fbb34483e63bbd5fcfdf677f1c84fbeeaaf4)), closes [#1454](https://github.com/theholocron/holocron/issues/1454) [#1162](https://github.com/theholocron/holocron/issues/1162)

## [5.0.0-alpha.274](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.273...v5.0.0-alpha.274) (2026-10-31)

### Features

* **cli:** 🩺 holocron doctor dns checks the DNS records the config makes setup write ([#1455](https://github.com/theholocron/holocron/issues/1455)) ([aac2939](https://github.com/theholocron/holocron/commit/aac2939bac8eedd02e1fe2f74668ee05a27039d0)), closes [#1451](https://github.com/theholocron/holocron/issues/1451) [#1162](https://github.com/theholocron/holocron/issues/1162)

## [5.0.0-alpha.273](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.272...v5.0.0-alpha.273) (2026-10-31)

### Features

* **cli:** 🩺 doctor monitoring checks the declared checks exist in the account ([#1453](https://github.com/theholocron/holocron/issues/1453)) ([ca0d336](https://github.com/theholocron/holocron/commit/ca0d33676b7952671f90ab05d03d835639856df0)), closes [#1452](https://github.com/theholocron/holocron/issues/1452) [#1162](https://github.com/theholocron/holocron/issues/1162)

## [5.0.0-alpha.272](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.271...v5.0.0-alpha.272) (2026-10-31)

### Features

* **cli:** 🔐 doctor secrets covers the keys secrets sync fills from a vault ([#1450](https://github.com/theholocron/holocron/issues/1450)) ([a7d8e12](https://github.com/theholocron/holocron/commit/a7d8e12108057ef2a105272e17538b7182816fcd)), closes [#1445](https://github.com/theholocron/holocron/issues/1445) [#1162](https://github.com/theholocron/holocron/issues/1162)

## [5.0.0-alpha.271](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.270...v5.0.0-alpha.271) (2026-10-31)

### Features

* **cli:** 🩺 every plugin lists the tokens doctor tokens checks ([#1447](https://github.com/theholocron/holocron/issues/1447)) ([512660e](https://github.com/theholocron/holocron/commit/512660e08a48f06f499d59c010222cc0d8eb0040)), closes [#1448](https://github.com/theholocron/holocron/issues/1448) [#1444](https://github.com/theholocron/holocron/issues/1444) [#1162](https://github.com/theholocron/holocron/issues/1162)

## [5.0.0-alpha.270](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.269...v5.0.0-alpha.270) (2026-10-31)

### Features

* **cli:** 🩺 holocron doctor environments checks the deployment environments exist ([#1448](https://github.com/theholocron/holocron/issues/1448)) ([bdcda8b](https://github.com/theholocron/holocron/commit/bdcda8bc664c06d1b1147e38787cc9714f6cc5e2))

## [5.0.0-alpha.269](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.268...v5.0.0-alpha.269) (2026-10-31)

### Features

* **cli:** ⏰ doctor tokens warns a week before a token expires ([#1449](https://github.com/theholocron/holocron/issues/1449)) ([8069eab](https://github.com/theholocron/holocron/commit/8069eab96c5a015440750d569965f1629f99008d))

## [5.0.0-alpha.268](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.267...v5.0.0-alpha.268) (2026-10-31)

### Features

* **cli:** 🩺 holocron doctor tokens checks each token a plugin takes is set and accepted ([#1441](https://github.com/theholocron/holocron/issues/1441)) ([07722f3](https://github.com/theholocron/holocron/commit/07722f342900257e181fc1739629554f5e4588cd)), closes [#1440](https://github.com/theholocron/holocron/issues/1440) [#1162](https://github.com/theholocron/holocron/issues/1162)

## [5.0.0-alpha.267](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.266...v5.0.0-alpha.267) (2026-10-31)

### Features

* **cli:** 🩺 holocron doctor secrets checks the secrets the config relies on exist ([#1439](https://github.com/theholocron/holocron/issues/1439)) ([4aaa95c](https://github.com/theholocron/holocron/commit/4aaa95c279fc5b9338701a796af4182e6651a5db))

## [5.0.0-alpha.266](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.265...v5.0.0-alpha.266) (2026-10-31)

### Features

* **cli:** 🩺 holocron doctor --all runs every deep check ([#1437](https://github.com/theholocron/holocron/issues/1437)) ([3146e05](https://github.com/theholocron/holocron/commit/3146e057cf01ed13af5a2c7381b39c817e86dc13))

### Documentation

* **cli:** 📝 give every command its own docs page ([#1432](https://github.com/theholocron/holocron/issues/1432)) ([2047b8a](https://github.com/theholocron/holocron/commit/2047b8a168db12883458a931760f2f4581345d4f))

## [5.0.0-alpha.265](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.264...v5.0.0-alpha.265) (2026-10-31)

### Features

* **cli:** 🩺 holocron doctor variables checks the declared Actions variables ([#1434](https://github.com/theholocron/holocron/issues/1434)) ([c0a89ce](https://github.com/theholocron/holocron/commit/c0a89ceeba4a9feedbe06f4ca7167e4f75998775))

## [5.0.0-alpha.264](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.263...v5.0.0-alpha.264) (2026-10-31)

### Features

* **cli:** 🔎 holocron secrets list shows which secrets exist at each scope ([#1430](https://github.com/theholocron/holocron/issues/1430)) ([790b1d1](https://github.com/theholocron/holocron/commit/790b1d12d48c904d4c95bf522c9ca7902e277b27))

## [5.0.0-alpha.263](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.262...v5.0.0-alpha.263) (2026-10-31)

### Refactoring

* **cli:** ♻️ share the doctor check rows and list the deep checks in a registry ([#1429](https://github.com/theholocron/holocron/issues/1429)) ([e528d99](https://github.com/theholocron/holocron/commit/e528d991d3d35189a90458add64a694057efcae4))

### Chores

* **docs:** 🔧 point the docs site at docs.theholocron.dev/holocron and license it MIT ([#1428](https://github.com/theholocron/holocron/issues/1428)) ([8a67eab](https://github.com/theholocron/holocron/commit/8a67eab5705f48386e264bfec6d2ec5f349972e6))

## [5.0.0-alpha.262](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.261...v5.0.0-alpha.262) (2026-10-31)

### Features

* **cli:** ✨ holocron repo cleanup branches ([#1426](https://github.com/theholocron/holocron/issues/1426)) ([5e0d57f](https://github.com/theholocron/holocron/commit/5e0d57f4f200d303446adab6170b080bb87710ee)), closes [#1417](https://github.com/theholocron/holocron/issues/1417)

### Bug Fixes

* **astromech:** 🐛 key the Turbo cache by workflow and job ([#1427](https://github.com/theholocron/holocron/issues/1427)) ([4ac5c4a](https://github.com/theholocron/holocron/commit/4ac5c4a56a2a9b0be92b76332af987b619f26ddf)), closes [#1202](https://github.com/theholocron/holocron/issues/1202)

### Documentation

* 📝 carry the per-repo agent rules into the monorepo groups ([#1425](https://github.com/theholocron/holocron/issues/1425)) ([77f60e1](https://github.com/theholocron/holocron/commit/77f60e19f321a76dddc23d4840a25855e2729fce)), closes [#1394](https://github.com/theholocron/holocron/issues/1394) [#1394](https://github.com/theholocron/holocron/issues/1394)
* 📝 move the archived docs repo's specs into docs/wiki/specifications ([#1423](https://github.com/theholocron/holocron/issues/1423)) ([fee5640](https://github.com/theholocron/holocron/commit/fee56407851b38c73dbaa6fe04c397d6d5484d65)), closes [#1393](https://github.com/theholocron/holocron/issues/1393)
* 📝 update stale references to the archived repos and the old packages/ layout ([#1424](https://github.com/theholocron/holocron/issues/1424)) ([9858306](https://github.com/theholocron/holocron/commit/9858306ee93ba9282ff15a8f238bfb92c7c32861)), closes [#1217](https://github.com/theholocron/holocron/issues/1217) [#1395](https://github.com/theholocron/holocron/issues/1395)
* **ci:** 📝 record per-package Codecov flags and the create-report step in the affected-CI spec ([#1422](https://github.com/theholocron/holocron/issues/1422)) ([d0699f6](https://github.com/theholocron/holocron/commit/d0699f655806ad5786e650040d021da9238337a3)), closes [#1250](https://github.com/theholocron/holocron/issues/1250)

## [5.0.0-alpha.261](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.260...v5.0.0-alpha.261) (2026-10-30)

### Refactoring

* **cli:** ♻️ generate the files repo setup writes without a provider and check them for drift ([#1419](https://github.com/theholocron/holocron/issues/1419)) ([fc3c294](https://github.com/theholocron/holocron/commit/fc3c294ffadbda73b5e4c59a58c5bb7e7930da63)), closes [#1399](https://github.com/theholocron/holocron/issues/1399) [#1405](https://github.com/theholocron/holocron/issues/1405) [#1405](https://github.com/theholocron/holocron/issues/1405)

## [5.0.0-alpha.260](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.259...v5.0.0-alpha.260) (2026-10-30)

### Bug Fixes

* **astromech:** 🐛 create the Codecov commit and report before uploading per flag ([#1418](https://github.com/theholocron/holocron/issues/1418)) ([15c59da](https://github.com/theholocron/holocron/commit/15c59daa3e40f280da388dd929eb650bbe6761ad)), closes [#1250](https://github.com/theholocron/holocron/issues/1250)

## [5.0.0-alpha.259](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.258...v5.0.0-alpha.259) (2026-10-30)

### Bug Fixes

* **cloudflare:** 🐛 retry a read that gets a transient 5xx so repo setup does not fail on one ([#1414](https://github.com/theholocron/holocron/issues/1414)) ([55123d5](https://github.com/theholocron/holocron/commit/55123d5facaa1258883c01aa39c92c9305a64797)), closes [#1398](https://github.com/theholocron/holocron/issues/1398) [#1398](https://github.com/theholocron/holocron/issues/1398)
* **github:** 🐛 say which custom property value GitHub refused on a 422 ([#1413](https://github.com/theholocron/holocron/issues/1413)) ([b1735be](https://github.com/theholocron/holocron/commit/b1735be046c75540a2c5ed897fb8acdc903b229c)), closes [#1397](https://github.com/theholocron/holocron/issues/1397)

## [5.0.0-alpha.258](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.257...v5.0.0-alpha.258) (2026-10-30)

### Bug Fixes

* **platform:** 🐛 name the dependency catalogs job so it reports the status the ruleset requires ([#1409](https://github.com/theholocron/holocron/issues/1409)) ([ace7e19](https://github.com/theholocron/holocron/commit/ace7e192b07fada1b1fb5c3ed4b7c10c2085afc2)), closes [#1406](https://github.com/theholocron/holocron/issues/1406)

## [5.0.0-alpha.257](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.256...v5.0.0-alpha.257) (2026-10-30)

### Features

* **astromech:** ✨ scope turbo inputs and global dependencies ([#1404](https://github.com/theholocron/holocron/issues/1404)) ([1508796](https://github.com/theholocron/holocron/commit/1508796e6203b85d1a7fdf30a3d556e5dbbee2b9))

### Bug Fixes

* **cli:** 🐛 keep Dependabot from raising the plugins' peer floors ([#1401](https://github.com/theholocron/holocron/issues/1401)) ([b4b4622](https://github.com/theholocron/holocron/commit/b4b4622314a2017b2a935aac991095ed4231bc48)), closes [IgnoreCondition#ignored_versions](https://github.com/theholocron/IgnoreCondition/issues/ignored_versions) [#1400](https://github.com/theholocron/holocron/issues/1400)
* **cli:** 🐛 make repo setup and repo sync write identical generated files ([#1403](https://github.com/theholocron/holocron/issues/1403)) ([1c31248](https://github.com/theholocron/holocron/commit/1c312486249497527aa04fe168b0b07fcc574ede)), closes [#1399](https://github.com/theholocron/holocron/issues/1399)

## [5.0.0-alpha.256](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.255...v5.0.0-alpha.256) (2026-10-30)

### Features

* **astromech:** ✨ add holocron run --affected and base resolution ([#1392](https://github.com/theholocron/holocron/issues/1392)) ([e297185](https://github.com/theholocron/holocron/commit/e297185514b34b8b9f4cbe9a633e861faf4d8d05)), closes [#1232](https://github.com/theholocron/holocron/issues/1232)
* **cli:** ✨ add holocron probe deps and enforce the dependency catalogs in CI ([#1388](https://github.com/theholocron/holocron/issues/1388)) ([420efb6](https://github.com/theholocron/holocron/commit/420efb6fb9d8ebf26fed62fb5d59725167a1bf71)), closes [#1380](https://github.com/theholocron/holocron/issues/1380)

### Chores

* **platform:** 🗂️ organize the pnpm catalogs by group and add a who-uses-what report ([#1384](https://github.com/theholocron/holocron/issues/1384)) ([49246a3](https://github.com/theholocron/holocron/commit/49246a3ea3652a6db9539f947fd73a93c7c5370c)), closes [#1380](https://github.com/theholocron/holocron/issues/1380)

## [5.0.0-alpha.255](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.254...v5.0.0-alpha.255) (2026-10-29)

### Refactoring

* **sentinel:** ♻️ retire the package-registry check and its registry-doc dependency ([#1381](https://github.com/theholocron/holocron/issues/1381)) ([8e51ff2](https://github.com/theholocron/holocron/commit/8e51ff2a8e2fadacd3961baa6df993693dbf97e1)), closes [#1227](https://github.com/theholocron/holocron/issues/1227)

## [5.0.0-alpha.254](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.253...v5.0.0-alpha.254) (2026-10-29)

### Bug Fixes

* **astromech:** 🐛 set cache-mode on thin callers with low-trust triggers ([#1382](https://github.com/theholocron/holocron/issues/1382)) ([b5a6c56](https://github.com/theholocron/holocron/commit/b5a6c566a9747e00de7cf79a7f3955d372eda525)), closes [#1242](https://github.com/theholocron/holocron/issues/1242)
* **cli:** 🐛 bump-versions --group no longer reports folders outside the group as broken ([#1379](https://github.com/theholocron/holocron/issues/1379)) ([d8ec9b9](https://github.com/theholocron/holocron/commit/d8ec9b99acd5d701c949503aee258ff4112e6895)), closes [#1276](https://github.com/theholocron/holocron/issues/1276)

### Documentation

* **notes:** 📝 spec affected-only CI with Turborepo and Codecov flags ([#1383](https://github.com/theholocron/holocron/issues/1383)) ([67b7dbf](https://github.com/theholocron/holocron/commit/67b7dbfbad5748f4f31bfbe585991856a5a2f068)), closes [#1202](https://github.com/theholocron/holocron/issues/1202) [#1232](https://github.com/theholocron/holocron/issues/1232) [#1250](https://github.com/theholocron/holocron/issues/1250)

## [5.0.0-alpha.253](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.252...v5.0.0-alpha.253) (2026-10-29)

### Features

* **astro-config:** ✨ add apiReference and a plugins option ([#1376](https://github.com/theholocron/holocron/issues/1376)) ([d926523](https://github.com/theholocron/holocron/commit/d926523ff19017620b6e6a9025f6058f970c707e)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)
* **astromech:** ✨ switch a task's sub-jobs off per repo ([#1369](https://github.com/theholocron/holocron/issues/1369)) ([c3188ce](https://github.com/theholocron/holocron/commit/c3188cecd124a37dc3f5e17eaf485787b667c2d6)), closes [#1227](https://github.com/theholocron/holocron/issues/1227) [#1368](https://github.com/theholocron/holocron/issues/1368)
* **cli:** ✨ add holocron probe docs coverage and a Docs coverage check ([#1373](https://github.com/theholocron/holocron/issues/1373)) ([cdf6d1b](https://github.com/theholocron/holocron/commit/cdf6d1bb408a32963b70c1305bd2766bad6d3c65)), closes [#1368](https://github.com/theholocron/holocron/issues/1368)

### Chores

* **cli:** ♻️ scaffold plugins the way the existing ones are built now ([#1378](https://github.com/theholocron/holocron/issues/1378)) ([b9063f4](https://github.com/theholocron/holocron/commit/b9063f4d9f26749a14e47e0d903a92d9921717e6)), closes [#1364](https://github.com/theholocron/holocron/issues/1364)
* **platform:** ♻️ build every package from one root tsdown config ([#1375](https://github.com/theholocron/holocron/issues/1375)) ([d8e7a7d](https://github.com/theholocron/holocron/commit/d8e7a7dc87c377eefb2c7e5f29cbaed74f912666)), closes [#1364](https://github.com/theholocron/holocron/issues/1364)
* **platform:** ♻️ call the tools directly from the package scripts ([#1371](https://github.com/theholocron/holocron/issues/1371)) ([fceea7f](https://github.com/theholocron/holocron/commit/fceea7fa72cb542242aec2b7237f45d5d9e2192a)), closes [#1364](https://github.com/theholocron/holocron/issues/1364)
* **platform:** ♻️ resolve the in-repo packages from the workspace ([#1370](https://github.com/theholocron/holocron/issues/1370)) ([26c62c2](https://github.com/theholocron/holocron/commit/26c62c2b32124177339fecc2fdf66f808c1981c3)), closes [#1292](https://github.com/theholocron/holocron/issues/1292) [#1367](https://github.com/theholocron/holocron/issues/1367) [#1364](https://github.com/theholocron/holocron/issues/1364)

## [5.0.0-alpha.252](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.251...v5.0.0-alpha.252) (2026-10-29)

### Features

* **astromech:** ✨ let the ungrouped release start from the branch tip ([#1366](https://github.com/theholocron/holocron/issues/1366)) ([b137b01](https://github.com/theholocron/holocron/commit/b137b0181fbfce8956cf6e0443a660303e0666ef)), closes [#1364](https://github.com/theholocron/holocron/issues/1364)

## [5.0.0-alpha.251](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.250...v5.0.0-alpha.251) (2026-10-29)

### Refactoring

* **cli:** ♻️ read the sync-readme packages table from the workspace ([#1363](https://github.com/theholocron/holocron/issues/1363)) ([a61db87](https://github.com/theholocron/holocron/commit/a61db87a05a193ec547c0a1d57fc52ccf5576dab)), closes [#1228](https://github.com/theholocron/holocron/issues/1228)

### Documentation

* 📝 move the holocron site pages onto local components ([#1362](https://github.com/theholocron/holocron/issues/1362)) ([5040da0](https://github.com/theholocron/holocron/commit/5040da0b4e37d5eb49bca24e78644f3488924129)), closes [#1227](https://github.com/theholocron/holocron/issues/1227) [#1234](https://github.com/theholocron/holocron/issues/1234)
* **agents:** 📝 point the repo map at the folders in this monorepo ([#1358](https://github.com/theholocron/holocron/issues/1358)) ([84cc3bc](https://github.com/theholocron/holocron/commit/84cc3bc6016c6a5277c964faa724780391f01c96)), closes [#1321](https://github.com/theholocron/holocron/issues/1321)
* **configs:** 📝 move the package pages into the docs site ([8a3122f](https://github.com/theholocron/holocron/commit/8a3122ffd21ac5ee40add30442902c77129815cc)), closes [#1210](https://github.com/theholocron/holocron/issues/1210)
* **notes:** 📝 put the docs theme in themes/docs-theme in the consolidation spec ([7b31ca2](https://github.com/theholocron/holocron/commit/7b31ca23879f88a6df7d1dfa76368c1ce76abdbe)), closes [#1212](https://github.com/theholocron/holocron/issues/1212)
* **notes:** 📝 refresh the platform and observability specs ([#1323](https://github.com/theholocron/holocron/issues/1323)) ([738a2e7](https://github.com/theholocron/holocron/commit/738a2e71688749b305256d7200ce890a569f333d)), closes [#672](https://github.com/theholocron/holocron/issues/672) [675-#679](https://github.com/theholocron/675-/issues/679) [#681](https://github.com/theholocron/holocron/issues/681) [#680](https://github.com/theholocron/holocron/issues/680) [#763](https://github.com/theholocron/holocron/issues/763) [#765](https://github.com/theholocron/holocron/issues/765) [#767](https://github.com/theholocron/holocron/issues/767) [#1271](https://github.com/theholocron/holocron/issues/1271) [#1272](https://github.com/theholocron/holocron/issues/1272) [#634](https://github.com/theholocron/holocron/issues/634) [#1207](https://github.com/theholocron/holocron/issues/1207) [#638](https://github.com/theholocron/holocron/issues/638) [#633](https://github.com/theholocron/holocron/issues/633) [#637](https://github.com/theholocron/holocron/issues/637) [#1321](https://github.com/theholocron/holocron/issues/1321)
* **notes:** 🗂️ merge configs/.notes into the root and move the settled specs ([#1322](https://github.com/theholocron/holocron/issues/1322)) ([dd4642a](https://github.com/theholocron/holocron/commit/dd4642af6fb981a947e06ae203600404eb905bc2)), closes [#1288](https://github.com/theholocron/holocron/issues/1288) [#1271](https://github.com/theholocron/holocron/issues/1271) [#1272](https://github.com/theholocron/holocron/issues/1272) [#1051](https://github.com/theholocron/holocron/issues/1051) [#940](https://github.com/theholocron/holocron/issues/940) [#945](https://github.com/theholocron/holocron/issues/945) [#1010](https://github.com/theholocron/holocron/issues/1010) [#1321](https://github.com/theholocron/holocron/issues/1321)
* **skills:** 📝 rewrite the scaffolding skills for the monorepo ([#1359](https://github.com/theholocron/holocron/issues/1359)) ([1ca2d4c](https://github.com/theholocron/holocron/commit/1ca2d4c5c0a8c89642c35f84a3b13200a72e0cf4)), closes [#1357](https://github.com/theholocron/holocron/issues/1357) [#1200](https://github.com/theholocron/holocron/issues/1200)
* **themes:** 📝 move the docs-theme page into the docs site ([a01c2f3](https://github.com/theholocron/holocron/commit/a01c2f3ad9c34395d7ff6195d01becf0eb02ae4e)), closes [#1212](https://github.com/theholocron/holocron/issues/1212)

### Chores

* **apps:** 🏷️ set the private apps to version 0.0.0 ([#1320](https://github.com/theholocron/holocron/issues/1320)) ([8e73fcf](https://github.com/theholocron/holocron/commit/8e73fcfc06a0423871121a7820b3d3bb38b6b4dd))
* **configs:** 🔒 update the lockfile after rebasing onto clients ([670b5da](https://github.com/theholocron/holocron/commit/670b5da101261e5c8f8e0bca831e9a34f1b996e7))
* **configs:** 🔧 adapt the imported packages to the workspace ([90faa5b](https://github.com/theholocron/holocron/commit/90faa5b1b8ec04b80baf14afc8ae1e549dc32478)), closes [#1210](https://github.com/theholocron/holocron/issues/1210)
* **configs:** 🔧 meet the stricter package.json rules where it is safe ([23bdc67](https://github.com/theholocron/holocron/commit/23bdc67499a20e22cb4ef12c9d7c2ff183d2e6e7))
* **configs:** 🗂️ regenerate codecov.yml grouped by folder ([2f70095](https://github.com/theholocron/holocron/commit/2f70095d751fc6b6bc8a74f4fb213709450a1d7c))
* **themes:** 🔧 adapt the imported package to the workspace ([2e7a534](https://github.com/theholocron/holocron/commit/2e7a534eb20daf3da2c9ba73eeef0d6c9e51fbad)), closes [#1212](https://github.com/theholocron/holocron/issues/1212)

## [5.0.0-alpha.250](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.249...v5.0.0-alpha.250) (2026-10-29)

### Bug Fixes

* **google-client:** 🐛 move googleapis and google-auth-library to current releases together ([#1295](https://github.com/theholocron/holocron/issues/1295)) ([97b5160](https://github.com/theholocron/holocron/commit/97b5160f97ed942ac5c2d442da08cb5adb1ead73)), closes [#1289](https://github.com/theholocron/holocron/issues/1289) [#1294](https://github.com/theholocron/holocron/issues/1294)

### Documentation

* **clients:** 📝 move the package pages into the docs site ([1ef9d41](https://github.com/theholocron/holocron/commit/1ef9d41be303615ddfdd62cc8faf4b615b298202)), closes [#1211](https://github.com/theholocron/holocron/issues/1211)

### Chores

* **astromech:** 🗂️ group codecov components by folder ([#1290](https://github.com/theholocron/holocron/issues/1290)) ([0e2c680](https://github.com/theholocron/holocron/commit/0e2c680426e7bd1852e42c3d4fe62df9a778fbf5))
* **clients:** 🔧 adapt the imported packages to the workspace ([00f5dc3](https://github.com/theholocron/holocron/commit/00f5dc3e4a9016af8922432bd6e9faeb961cce7b)), closes [#1211](https://github.com/theholocron/holocron/issues/1211)

## [5.0.0-alpha.249](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.248...v5.0.0-alpha.249) (2026-10-29)

### Documentation

* **utils:** 📝 move the package pages into the docs site ([dcdf180](https://github.com/theholocron/holocron/commit/dcdf18090c1998aa4ad8cb5d17de5dd129c746d2)), closes [#1209](https://github.com/theholocron/holocron/issues/1209)

### Chores

* **deps:** Bump @sentry/node from 10.75.2 to 11.9.0 ([#1244](https://github.com/theholocron/holocron/issues/1244)) ([6e13477](https://github.com/theholocron/holocron/commit/6e1347724d8187d6c923db6157327f7f54433935))
* **deps:** Bump happy-dom ([#1280](https://github.com/theholocron/holocron/issues/1280)) ([e61d2bd](https://github.com/theholocron/holocron/commit/e61d2bdf7706724e11086003f3f9472c362552cb))
* **deps:** Bump posthog-node ([#1248](https://github.com/theholocron/holocron/issues/1248)) ([74be439](https://github.com/theholocron/holocron/commit/74be4399109a424895ad483db867e2f5bcf2dcce))
* **utils:** 🔧 adapt the imported packages to the workspace ([b4a71e8](https://github.com/theholocron/holocron/commit/b4a71e89fcb8c0606ea9496c48f900faf2c9923e)), closes [#1209](https://github.com/theholocron/holocron/issues/1209)

## [5.0.0-alpha.248](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.247...v5.0.0-alpha.248) (2026-10-29)

### Bug Fixes

* **cli:** 🐛 re-register packages bound to another repo with --sync-trust ([#1274](https://github.com/theholocron/holocron/issues/1274)) ([e8aefeb](https://github.com/theholocron/holocron/commit/e8aefeb865acff7c3c379b89eebb08dcf75dad9b)), closes [#1221](https://github.com/theholocron/holocron/issues/1221)

## [5.0.0-alpha.247](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.246...v5.0.0-alpha.247) (2026-10-29)

### Chores

* **deps:** ⬆️ bump vitest to 5.0.5 and tsdown to 0.23.3 ([#1273](https://github.com/theholocron/holocron/issues/1273)) ([727c699](https://github.com/theholocron/holocron/commit/727c699300a4738ecd005dc6f6b3857b9cbcc176)), closes [#1225](https://github.com/theholocron/holocron/issues/1225)

## [5.0.0-alpha.246](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.245...v5.0.0-alpha.246) (2026-10-29)

### Features

* **cli:** ✨ export the holocron-config presets from the CLI ([#1272](https://github.com/theholocron/holocron/issues/1272)) ([f7332f2](https://github.com/theholocron/holocron/commit/f7332f2e93677ab2e41a3525b71025599db279e8)), closes [#1271](https://github.com/theholocron/holocron/issues/1271) [#1229](https://github.com/theholocron/holocron/issues/1229)

### Documentation

* **adr:** 📝 ADR-0016 MIT as the unified license ([#1269](https://github.com/theholocron/holocron/issues/1269)) ([f64328c](https://github.com/theholocron/holocron/commit/f64328cdb7096f150d76ed839886b3271cb41000)), closes [#1206](https://github.com/theholocron/holocron/issues/1206)

## [5.0.0-alpha.245](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.244...v5.0.0-alpha.245) (2026-10-29)

### Bug Fixes

* **astromech:** 🐛 load the wrapped release plugins the way semantic-release does ([#1261](https://github.com/theholocron/holocron/issues/1261)) ([b6ad3e5](https://github.com/theholocron/holocron/commit/b6ad3e551302a43ffa19f71678cb35e77407e142))

### Documentation

* **skills:** 📝 move the skill pages into the docs site ([52eea91](https://github.com/theholocron/holocron/commit/52eea916cec61ca5cec08b7d090720c35f2b6286)), closes [#1208](https://github.com/theholocron/holocron/issues/1208)

### Chores

* **skills:** 🔧 adapt the imported package to the workspace ([c2fd6b5](https://github.com/theholocron/holocron/commit/c2fd6b569e67e5abca8a8f208fe09bc52e9a9daa)), closes [#1208](https://github.com/theholocron/holocron/issues/1208)
* **skills:** 🔧 satisfy the package.json lint rules ([9d08d2a](https://github.com/theholocron/holocron/commit/9d08d2a00ffe02bb059452620bea9594bc98a8ac)), closes [#1208](https://github.com/theholocron/holocron/issues/1208)

## [5.0.0-alpha.244](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.243...v5.0.0-alpha.244) (2026-10-29)

### Bug Fixes

* **astromech:** 🐛 comment only on the PRs a release actually contains ([#1259](https://github.com/theholocron/holocron/issues/1259)) ([2bbffee](https://github.com/theholocron/holocron/commit/2bbffeec45381af1987737556dd931a7ed802412))

### Documentation

* **observability:** 📝 move the package docs into the docs site ([88adf03](https://github.com/theholocron/holocron/commit/88adf03ec2e1d7c0e4a950cca14358fa26139a35)), closes [#1207](https://github.com/theholocron/holocron/issues/1207)
* **observability:** 📝 use .mdx for the package pages like the rest of the docs ([20a7f88](https://github.com/theholocron/holocron/commit/20a7f88bf5d94edf5e2e65a884da897e3a6641b7)), closes [#1207](https://github.com/theholocron/holocron/issues/1207)

### Chores

* **observability:** 🔧 adapt the imported package to the workspace ([f97e601](https://github.com/theholocron/holocron/commit/f97e601ae2fccbc665bcb5d8315bbaabd8642c20)), closes [#1207](https://github.com/theholocron/holocron/issues/1207)

## [5.0.0-alpha.243](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.242...v5.0.0-alpha.243) (2026-10-28)

### Bug Fixes

* **release:** 🐛 stop prettier checking the generated CHANGELOG.md ([#1252](https://github.com/theholocron/holocron/issues/1252)) ([ccbdece](https://github.com/theholocron/holocron/commit/ccbdece50b813d8f2ab7e1f6cd5a0c721a19ec82)), closes [#1249](https://github.com/theholocron/holocron/issues/1249) [#1245](https://github.com/theholocron/holocron/issues/1245)

## [5.0.0-alpha.242](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.241...v5.0.0-alpha.242) (2026-10-28)

### Bug Fixes

* **release:** 🐛 pin the conventionalcommits preset to 9.3.1 so release notes list commits ([#1249](https://github.com/theholocron/holocron/issues/1249)) ([de22c86](https://github.com/theholocron/holocron/commit/de22c86250b11661d80aceb2c9691b32f77fe828)), closes [#1245](https://github.com/theholocron/holocron/issues/1245)

## [5.0.0-alpha.241](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.240...v5.0.0-alpha.241) (2026-10-28)

## [5.0.0-alpha.240](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.239...v5.0.0-alpha.240) (2026-10-28)

## [5.0.0-alpha.239](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.238...v5.0.0-alpha.239) (2026-10-28)

## [5.0.0-alpha.238](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.237...v5.0.0-alpha.238) (2026-10-28)

## [5.0.0-alpha.237](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.236...v5.0.0-alpha.237) (2026-10-28)

## [5.0.0-alpha.236](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.235...v5.0.0-alpha.236) (2026-10-28)

## [5.0.0-alpha.235](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.234...v5.0.0-alpha.235) (2026-10-28)

## [5.0.0-alpha.234](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.233...v5.0.0-alpha.234) (2026-10-28)

## [5.0.0-alpha.233](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.232...v5.0.0-alpha.233) (2026-10-28)

## [5.0.0-alpha.232](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.231...v5.0.0-alpha.232) (2026-10-28)

## [5.0.0-alpha.231](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.230...v5.0.0-alpha.231) (2026-10-28)

## [5.0.0-alpha.230](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.229...v5.0.0-alpha.230) (2026-10-27)

## [5.0.0-alpha.229](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.228...v5.0.0-alpha.229) (2026-10-27)

## [5.0.0-alpha.228](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.227...v5.0.0-alpha.228) (2026-10-27)

## [5.0.0-alpha.227](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.226...v5.0.0-alpha.227) (2026-10-27)

## [5.0.0-alpha.226](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.225...v5.0.0-alpha.226) (2026-10-27)

## [5.0.0-alpha.225](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.224...v5.0.0-alpha.225) (2026-10-27)

## [5.0.0-alpha.224](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.223...v5.0.0-alpha.224) (2026-10-27)

## [5.0.0-alpha.223](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.222...v5.0.0-alpha.223) (2026-10-27)

## [5.0.0-alpha.222](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.221...v5.0.0-alpha.222) (2026-10-27)

## [5.0.0-alpha.221](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.220...v5.0.0-alpha.221) (2026-10-27)

## [5.0.0-alpha.220](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.219...v5.0.0-alpha.220) (2026-10-27)

## [5.0.0-alpha.219](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.218...v5.0.0-alpha.219) (2026-10-27)

## [5.0.0-alpha.218](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.217...v5.0.0-alpha.218) (2026-10-27)

## [5.0.0-alpha.217](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.216...v5.0.0-alpha.217) (2026-10-27)

## [5.0.0-alpha.216](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.215...v5.0.0-alpha.216) (2026-10-26)

## [5.0.0-alpha.215](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.214...v5.0.0-alpha.215) (2026-10-26)

## [5.0.0-alpha.214](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.213...v5.0.0-alpha.214) (2026-10-26)

## [5.0.0-alpha.213](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.212...v5.0.0-alpha.213) (2026-10-26)

## [5.0.0-alpha.212](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.211...v5.0.0-alpha.212) (2026-10-26)

## [5.0.0-alpha.211](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.210...v5.0.0-alpha.211) (2026-10-26)

## [5.0.0-alpha.210](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.209...v5.0.0-alpha.210) (2026-10-26)

## [5.0.0-alpha.209](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.208...v5.0.0-alpha.209) (2026-10-26)

## [5.0.0-alpha.208](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.207...v5.0.0-alpha.208) (2026-10-26)

## [5.0.0-alpha.207](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.206...v5.0.0-alpha.207) (2026-10-26)

## [5.0.0-alpha.206](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.205...v5.0.0-alpha.206) (2026-10-26)

## [5.0.0-alpha.205](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.204...v5.0.0-alpha.205) (2026-10-26)

## [5.0.0-alpha.204](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.203...v5.0.0-alpha.204) (2026-10-26)

## [5.0.0-alpha.203](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.202...v5.0.0-alpha.203) (2026-10-25)

## [5.0.0-alpha.202](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.201...v5.0.0-alpha.202) (2026-10-25)

## [5.0.0-alpha.201](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.200...v5.0.0-alpha.201) (2026-10-25)

## [5.0.0-alpha.200](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.199...v5.0.0-alpha.200) (2026-10-25)

## [5.0.0-alpha.199](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.198...v5.0.0-alpha.199) (2026-10-24)

## [5.0.0-alpha.198](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.197...v5.0.0-alpha.198) (2026-10-24)

## [5.0.0-alpha.197](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.196...v5.0.0-alpha.197) (2026-10-24)

## [5.0.0-alpha.196](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.195...v5.0.0-alpha.196) (2026-10-24)

## [5.0.0-alpha.195](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.194...v5.0.0-alpha.195) (2026-10-24)

## [5.0.0-alpha.194](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.193...v5.0.0-alpha.194) (2026-10-24)

## [5.0.0-alpha.193](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.192...v5.0.0-alpha.193) (2026-10-24)

## [5.0.0-alpha.192](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.191...v5.0.0-alpha.192) (2026-10-24)

## [5.0.0-alpha.191](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.190...v5.0.0-alpha.191) (2026-10-24)

## [5.0.0-alpha.190](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.189...v5.0.0-alpha.190) (2026-10-23)

## [5.0.0-alpha.189](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.188...v5.0.0-alpha.189) (2026-10-23)

## [5.0.0-alpha.188](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.187...v5.0.0-alpha.188) (2026-10-23)

## [5.0.0-alpha.187](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.186...v5.0.0-alpha.187) (2026-10-23)

## [5.0.0-alpha.186](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.185...v5.0.0-alpha.186) (2026-10-23)

## [5.0.0-alpha.185](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.184...v5.0.0-alpha.185) (2026-10-23)

## [5.0.0-alpha.184](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.183...v5.0.0-alpha.184) (2026-10-22)

## [5.0.0-alpha.183](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.182...v5.0.0-alpha.183) (2026-10-22)

## [5.0.0-alpha.182](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.181...v5.0.0-alpha.182) (2026-10-22)

## [5.0.0-alpha.181](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.180...v5.0.0-alpha.181) (2026-10-22)

## [5.0.0-alpha.180](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.179...v5.0.0-alpha.180) (2026-10-22)

## [5.0.0-alpha.179](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.178...v5.0.0-alpha.179) (2026-10-22)

## [5.0.0-alpha.178](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.177...v5.0.0-alpha.178) (2026-10-22)

## [5.0.0-alpha.177](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.176...v5.0.0-alpha.177) (2026-10-22)

## [5.0.0-alpha.176](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.175...v5.0.0-alpha.176) (2026-10-22)

## [5.0.0-alpha.175](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.174...v5.0.0-alpha.175) (2026-10-22)

## [5.0.0-alpha.174](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.173...v5.0.0-alpha.174) (2026-10-22)

## [5.0.0-alpha.173](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.172...v5.0.0-alpha.173) (2026-10-21)

## [5.0.0-alpha.172](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.171...v5.0.0-alpha.172) (2026-10-21)

## [5.0.0-alpha.171](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.170...v5.0.0-alpha.171) (2026-10-21)

## [5.0.0-alpha.170](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.169...v5.0.0-alpha.170) (2026-10-20)

## [5.0.0-alpha.169](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.168...v5.0.0-alpha.169) (2026-10-20)

## [5.0.0-alpha.168](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.167...v5.0.0-alpha.168) (2026-10-20)

## [5.0.0-alpha.167](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.166...v5.0.0-alpha.167) (2026-10-20)

## [5.0.0-alpha.166](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.165...v5.0.0-alpha.166) (2026-10-20)

## [5.0.0-alpha.165](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.164...v5.0.0-alpha.165) (2026-10-20)

## [5.0.0-alpha.164](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.163...v5.0.0-alpha.164) (2026-10-20)

## [5.0.0-alpha.163](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.162...v5.0.0-alpha.163) (2026-10-20)

## [5.0.0-alpha.162](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.161...v5.0.0-alpha.162) (2026-10-19)

## [5.0.0-alpha.161](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.160...v5.0.0-alpha.161) (2026-10-19)

## [5.0.0-alpha.160](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.159...v5.0.0-alpha.160) (2026-10-19)

## [5.0.0-alpha.159](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.158...v5.0.0-alpha.159) (2026-10-17)

## [5.0.0-alpha.158](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.157...v5.0.0-alpha.158) (2026-10-17)

## [5.0.0-alpha.157](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.156...v5.0.0-alpha.157) (2026-10-17)

## [5.0.0-alpha.156](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.155...v5.0.0-alpha.156) (2026-10-17)

## [5.0.0-alpha.155](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.154...v5.0.0-alpha.155) (2026-10-17)

## [5.0.0-alpha.154](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.153...v5.0.0-alpha.154) (2026-10-17)

## [5.0.0-alpha.153](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.152...v5.0.0-alpha.153) (2026-10-16)

## [5.0.0-alpha.152](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.151...v5.0.0-alpha.152) (2026-10-16)

## [5.0.0-alpha.151](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.150...v5.0.0-alpha.151) (2026-10-16)

## [5.0.0-alpha.150](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.149...v5.0.0-alpha.150) (2026-10-16)

## [5.0.0-alpha.149](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.148...v5.0.0-alpha.149) (2026-10-15)

## [5.0.0-alpha.148](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.147...v5.0.0-alpha.148) (2026-10-15)

## [5.0.0-alpha.147](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.146...v5.0.0-alpha.147) (2026-10-15)

## [5.0.0-alpha.146](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.145...v5.0.0-alpha.146) (2026-10-14)

## [5.0.0-alpha.145](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.144...v5.0.0-alpha.145) (2026-10-14)

## [5.0.0-alpha.144](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.143...v5.0.0-alpha.144) (2026-10-13)

## [5.0.0-alpha.143](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.142...v5.0.0-alpha.143) (2026-10-13)

## [5.0.0-alpha.142](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.141...v5.0.0-alpha.142) (2026-10-13)

## [5.0.0-alpha.141](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.140...v5.0.0-alpha.141) (2026-10-13)

## [5.0.0-alpha.140](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.139...v5.0.0-alpha.140) (2026-10-13)

## [5.0.0-alpha.139](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.138...v5.0.0-alpha.139) (2026-10-13)

## [5.0.0-alpha.138](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.137...v5.0.0-alpha.138) (2026-10-13)

## [5.0.0-alpha.137](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.136...v5.0.0-alpha.137) (2026-10-13)

## [5.0.0-alpha.136](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.135...v5.0.0-alpha.136) (2026-10-13)

## [5.0.0-alpha.135](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.134...v5.0.0-alpha.135) (2026-10-13)

## [5.0.0-alpha.134](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.133...v5.0.0-alpha.134) (2026-10-13)

## [5.0.0-alpha.133](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.132...v5.0.0-alpha.133) (2026-10-12)

## [5.0.0-alpha.132](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.131...v5.0.0-alpha.132) (2026-10-12)

## [5.0.0-alpha.131](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.130...v5.0.0-alpha.131) (2026-10-10)

## [5.0.0-alpha.130](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.129...v5.0.0-alpha.130) (2026-10-10)

## [5.0.0-alpha.129](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.128...v5.0.0-alpha.129) (2026-10-10)

## [5.0.0-alpha.128](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.127...v5.0.0-alpha.128) (2026-10-09)

## [5.0.0-alpha.127](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.126...v5.0.0-alpha.127) (2026-10-08)

## [5.0.0-alpha.126](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.125...v5.0.0-alpha.126) (2026-10-08)

## [5.0.0-alpha.125](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.124...v5.0.0-alpha.125) (2026-10-08)

## [5.0.0-alpha.124](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.123...v5.0.0-alpha.124) (2026-10-08)

## [5.0.0-alpha.123](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.122...v5.0.0-alpha.123) (2026-10-08)

## [5.0.0-alpha.122](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.121...v5.0.0-alpha.122) (2026-10-08)

## [5.0.0-alpha.121](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.120...v5.0.0-alpha.121) (2026-10-07)

## [5.0.0-alpha.120](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.119...v5.0.0-alpha.120) (2026-10-07)

## [5.0.0-alpha.119](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.118...v5.0.0-alpha.119) (2026-10-07)

## [5.0.0-alpha.118](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.117...v5.0.0-alpha.118) (2026-10-07)

## [5.0.0-alpha.117](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.116...v5.0.0-alpha.117) (2026-10-07)

## [5.0.0-alpha.116](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.115...v5.0.0-alpha.116) (2026-10-07)

## [5.0.0-alpha.115](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.114...v5.0.0-alpha.115) (2026-10-07)

## [5.0.0-alpha.114](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.113...v5.0.0-alpha.114) (2026-10-06)

## [5.0.0-alpha.113](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.112...v5.0.0-alpha.113) (2026-10-06)

## [5.0.0-alpha.112](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.111...v5.0.0-alpha.112) (2026-10-06)

## [5.0.0-alpha.111](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.110...v5.0.0-alpha.111) (2026-10-06)

## [5.0.0-alpha.110](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.109...v5.0.0-alpha.110) (2026-10-06)

## [5.0.0-alpha.109](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.108...v5.0.0-alpha.109) (2026-10-05)

## [5.0.0-alpha.108](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.107...v5.0.0-alpha.108) (2026-10-05)

## [5.0.0-alpha.107](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.106...v5.0.0-alpha.107) (2026-10-05)

## [5.0.0-alpha.106](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.105...v5.0.0-alpha.106) (2026-10-05)

## [5.0.0-alpha.105](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.104...v5.0.0-alpha.105) (2026-10-03)

## [5.0.0-alpha.104](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.103...v5.0.0-alpha.104) (2026-10-03)

## [5.0.0-alpha.103](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.102...v5.0.0-alpha.103) (2026-10-03)

## [5.0.0-alpha.102](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.101...v5.0.0-alpha.102) (2026-10-03)

## [5.0.0-alpha.101](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.100...v5.0.0-alpha.101) (2026-10-02)

## [5.0.0-alpha.100](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.99...v5.0.0-alpha.100) (2026-10-02)

## [5.0.0-alpha.99](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.98...v5.0.0-alpha.99) (2026-10-02)

## [5.0.0-alpha.98](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.97...v5.0.0-alpha.98) (2026-10-02)

## [5.0.0-alpha.97](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.96...v5.0.0-alpha.97) (2026-10-02)

## [5.0.0-alpha.96](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.95...v5.0.0-alpha.96) (2026-10-02)

## [5.0.0-alpha.95](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.94...v5.0.0-alpha.95) (2026-10-01)

## [5.0.0-alpha.94](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.93...v5.0.0-alpha.94) (2026-10-01)

## [5.0.0-alpha.93](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.92...v5.0.0-alpha.93) (2026-10-01)

## [5.0.0-alpha.92](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.91...v5.0.0-alpha.92) (2026-10-01)

## [5.0.0-alpha.91](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.90...v5.0.0-alpha.91) (2026-10-01)

## [5.0.0-alpha.90](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.89...v5.0.0-alpha.90) (2026-10-01)

## [5.0.0-alpha.89](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.88...v5.0.0-alpha.89) (2026-10-01)

## [5.0.0-alpha.88](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.87...v5.0.0-alpha.88) (2026-09-30)

## [5.0.0-alpha.87](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.86...v5.0.0-alpha.87) (2026-09-30)

## [5.0.0-alpha.86](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.85...v5.0.0-alpha.86) (2026-09-30)

## [5.0.0-alpha.85](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.84...v5.0.0-alpha.85) (2026-09-30)

## [5.0.0-alpha.84](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.83...v5.0.0-alpha.84) (2026-09-30)

## [5.0.0-alpha.83](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.82...v5.0.0-alpha.83) (2026-09-30)

## [5.0.0-alpha.82](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.81...v5.0.0-alpha.82) (2026-09-30)

## [5.0.0-alpha.81](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.80...v5.0.0-alpha.81) (2026-09-29)

## [5.0.0-alpha.80](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.79...v5.0.0-alpha.80) (2026-09-29)

## [5.0.0-alpha.79](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.78...v5.0.0-alpha.79) (2026-09-29)

## [5.0.0-alpha.78](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.77...v5.0.0-alpha.78) (2026-09-29)

## [5.0.0-alpha.77](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.76...v5.0.0-alpha.77) (2026-09-28)

## [5.0.0-alpha.76](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.75...v5.0.0-alpha.76) (2026-09-27)

## [5.0.0-alpha.75](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.74...v5.0.0-alpha.75) (2026-09-27)

## [5.0.0-alpha.74](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.73...v5.0.0-alpha.74) (2026-09-26)

## [5.0.0-alpha.73](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.72...v5.0.0-alpha.73) (2026-09-26)

## [5.0.0-alpha.72](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.71...v5.0.0-alpha.72) (2026-09-26)

## [5.0.0-alpha.71](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.70...v5.0.0-alpha.71) (2026-09-26)

## [5.0.0-alpha.70](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.69...v5.0.0-alpha.70) (2026-09-26)

## [5.0.0-alpha.69](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.68...v5.0.0-alpha.69) (2026-09-26)

## [5.0.0-alpha.68](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.67...v5.0.0-alpha.68) (2026-09-26)

## [5.0.0-alpha.67](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.66...v5.0.0-alpha.67) (2026-09-26)

## [5.0.0-alpha.66](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.65...v5.0.0-alpha.66) (2026-09-26)

## [5.0.0-alpha.65](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.64...v5.0.0-alpha.65) (2026-09-26)

## [5.0.0-alpha.64](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.63...v5.0.0-alpha.64) (2026-09-26)

## [5.0.0-alpha.63](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.62...v5.0.0-alpha.63) (2026-09-25)

## [5.0.0-alpha.62](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.61...v5.0.0-alpha.62) (2026-09-25)

## [5.0.0-alpha.61](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.60...v5.0.0-alpha.61) (2026-09-25)

## [5.0.0-alpha.60](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.59...v5.0.0-alpha.60) (2026-09-25)

## [5.0.0-alpha.59](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.58...v5.0.0-alpha.59) (2026-09-25)

## [5.0.0-alpha.58](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.57...v5.0.0-alpha.58) (2026-09-25)

## [5.0.0-alpha.57](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.56...v5.0.0-alpha.57) (2026-09-24)

## [5.0.0-alpha.56](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.55...v5.0.0-alpha.56) (2026-09-24)

## [5.0.0-alpha.55](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.54...v5.0.0-alpha.55) (2026-09-24)

## [5.0.0-alpha.54](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.53...v5.0.0-alpha.54) (2026-09-24)

## [5.0.0-alpha.53](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.52...v5.0.0-alpha.53) (2026-09-23)

## [5.0.0-alpha.52](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.51...v5.0.0-alpha.52) (2026-09-23)

## [5.0.0-alpha.51](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.50...v5.0.0-alpha.51) (2026-09-23)

## [5.0.0-alpha.50](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.49...v5.0.0-alpha.50) (2026-09-23)

## [5.0.0-alpha.49](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.48...v5.0.0-alpha.49) (2026-09-23)

## [5.0.0-alpha.48](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.47...v5.0.0-alpha.48) (2026-09-22)

## [5.0.0-alpha.47](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.46...v5.0.0-alpha.47) (2026-09-22)

## [5.0.0-alpha.46](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.45...v5.0.0-alpha.46) (2026-09-22)

## [5.0.0-alpha.45](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.44...v5.0.0-alpha.45) (2026-09-22)

## [5.0.0-alpha.44](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.43...v5.0.0-alpha.44) (2026-09-22)

## [5.0.0-alpha.43](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.42...v5.0.0-alpha.43) (2026-09-22)

## [5.0.0-alpha.42](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.41...v5.0.0-alpha.42) (2026-09-22)

## [5.0.0-alpha.41](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.40...v5.0.0-alpha.41) (2026-09-21)

## [5.0.0-alpha.40](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.39...v5.0.0-alpha.40) (2026-09-21)

## [5.0.0-alpha.39](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.38...v5.0.0-alpha.39) (2026-09-21)

## [5.0.0-alpha.38](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.37...v5.0.0-alpha.38) (2026-09-21)

## [5.0.0-alpha.37](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.36...v5.0.0-alpha.37) (2026-09-21)

## [5.0.0-alpha.36](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.35...v5.0.0-alpha.36) (2026-09-21)

## [5.0.0-alpha.35](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.34...v5.0.0-alpha.35) (2026-09-21)

## [5.0.0-alpha.34](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.33...v5.0.0-alpha.34) (2026-09-21)

## [5.0.0-alpha.33](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.32...v5.0.0-alpha.33) (2026-09-21)

## [5.0.0-alpha.32](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.31...v5.0.0-alpha.32) (2026-09-21)

## [5.0.0-alpha.31](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.30...v5.0.0-alpha.31) (2026-09-20)

## [5.0.0-alpha.30](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.29...v5.0.0-alpha.30) (2026-09-20)

## [5.0.0-alpha.29](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.28...v5.0.0-alpha.29) (2026-09-20)

## [5.0.0-alpha.28](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.27...v5.0.0-alpha.28) (2026-09-20)

## [5.0.0-alpha.27](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.26...v5.0.0-alpha.27) (2026-09-17)

## [5.0.0-alpha.26](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.25...v5.0.0-alpha.26) (2026-09-17)

## [5.0.0-alpha.25](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.24...v5.0.0-alpha.25) (2026-09-17)

## [5.0.0-alpha.24](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.23...v5.0.0-alpha.24) (2026-09-17)

## [5.0.0-alpha.23](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.22...v5.0.0-alpha.23) (2026-09-17)

## [5.0.0-alpha.22](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.21...v5.0.0-alpha.22) (2026-09-17)

## [5.0.0-alpha.21](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.20...v5.0.0-alpha.21) (2026-09-17)

## [5.0.0-alpha.20](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.19...v5.0.0-alpha.20) (2026-09-17)

## [5.0.0-alpha.19](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.18...v5.0.0-alpha.19) (2026-09-16)

## [5.0.0-alpha.18](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.17...v5.0.0-alpha.18) (2026-09-16)

## [5.0.0-alpha.17](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.16...v5.0.0-alpha.17) (2026-09-16)

## [5.0.0-alpha.16](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.15...v5.0.0-alpha.16) (2026-09-16)

## [5.0.0-alpha.15](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.14...v5.0.0-alpha.15) (2026-09-16)

## [5.0.0-alpha.14](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.13...v5.0.0-alpha.14) (2026-09-16)

## [5.0.0-alpha.13](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.12...v5.0.0-alpha.13) (2026-09-16)

## [5.0.0-alpha.12](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.11...v5.0.0-alpha.12) (2026-09-16)

## [5.0.0-alpha.11](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.10...v5.0.0-alpha.11) (2026-09-16)

## [5.0.0-alpha.10](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.9...v5.0.0-alpha.10) (2026-09-16)

## [5.0.0-alpha.9](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.8...v5.0.0-alpha.9) (2026-09-15)

## [5.0.0-alpha.8](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.7...v5.0.0-alpha.8) (2026-09-15)

## [5.0.0-alpha.7](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.6...v5.0.0-alpha.7) (2026-09-15)

## [5.0.0-alpha.6](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.5...v5.0.0-alpha.6) (2026-09-15)

## [5.0.0-alpha.5](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.4...v5.0.0-alpha.5) (2026-09-15)

## [5.0.0-alpha.4](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.3...v5.0.0-alpha.4) (2026-09-15)

## [5.0.0-alpha.3](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.2...v5.0.0-alpha.3) (2026-09-15)

## [5.0.0-alpha.2](https://github.com/theholocron/holocron/compare/v5.0.0-alpha.1...v5.0.0-alpha.2) (2026-09-15)

## [5.0.0-alpha.1](https://github.com/theholocron/holocron/compare/v4.19.0...v5.0.0-alpha.1) (2026-09-15)

## [4.19.0](https://github.com/theholocron/holocron/compare/v4.18.3...v4.19.0) (2026-09-11)

## [4.18.3](https://github.com/theholocron/holocron/compare/v4.18.2...v4.18.3) (2026-09-11)

## [4.18.2](https://github.com/theholocron/holocron/compare/v4.18.1...v4.18.2) (2026-09-11)

## [4.18.1](https://github.com/theholocron/holocron/compare/v4.18.0...v4.18.1) (2026-09-11)

## [4.18.0](https://github.com/theholocron/holocron/compare/v4.17.2...v4.18.0) (2026-09-11)

## [4.17.2](https://github.com/theholocron/holocron/compare/v4.17.1...v4.17.2) (2026-09-11)

## [4.17.1](https://github.com/theholocron/holocron/compare/v4.17.0...v4.17.1) (2026-09-11)

## [4.17.0](https://github.com/theholocron/holocron/compare/v4.16.5...v4.17.0) (2026-09-11)

## [4.16.5](https://github.com/theholocron/holocron/compare/v4.16.4...v4.16.5) (2026-09-11)

## [4.16.4](https://github.com/theholocron/holocron/compare/v4.16.3...v4.16.4) (2026-09-11)

## [4.16.3](https://github.com/theholocron/holocron/compare/v4.16.2...v4.16.3) (2026-09-10)

## [4.16.2](https://github.com/theholocron/holocron/compare/v4.16.1...v4.16.2) (2026-09-10)

## [4.16.1](https://github.com/theholocron/holocron/compare/v4.16.0...v4.16.1) (2026-09-10)

## [4.16.0](https://github.com/theholocron/holocron/compare/v4.15.0...v4.16.0) (2026-09-10)

## [4.15.0](https://github.com/theholocron/holocron/compare/v4.14.1...v4.15.0) (2026-09-10)

## [4.14.1](https://github.com/theholocron/holocron/compare/v4.14.0...v4.14.1) (2026-09-10)

## [4.14.0](https://github.com/theholocron/holocron/compare/v4.13.0...v4.14.0) (2026-09-10)

## [4.13.0](https://github.com/theholocron/holocron/compare/v4.12.2...v4.13.0) (2026-09-10)

## [4.12.2](https://github.com/theholocron/holocron/compare/v4.12.1...v4.12.2) (2026-09-10)

## [4.12.1](https://github.com/theholocron/holocron/compare/v4.12.0...v4.12.1) (2026-09-10)

## [4.12.0](https://github.com/theholocron/holocron/compare/v4.11.0...v4.12.0) (2026-09-10)

## [4.11.0](https://github.com/theholocron/holocron/compare/v4.10.3...v4.11.0) (2026-09-09)

## [4.10.3](https://github.com/theholocron/holocron/compare/v4.10.2...v4.10.3) (2026-09-09)

## [4.10.2](https://github.com/theholocron/holocron/compare/v4.10.1...v4.10.2) (2026-09-09)

## [4.10.1](https://github.com/theholocron/holocron/compare/v4.10.0...v4.10.1) (2026-09-09)

## [4.10.0](https://github.com/theholocron/holocron/compare/v4.9.0...v4.10.0) (2026-09-09)

## [4.9.0](https://github.com/theholocron/holocron/compare/v4.8.0...v4.9.0) (2026-09-09)

## [4.8.0](https://github.com/theholocron/holocron/compare/v4.7.0...v4.8.0) (2026-09-09)

## [4.7.0](https://github.com/theholocron/holocron/compare/v4.6.0...v4.7.0) (2026-09-09)

## [4.6.0](https://github.com/theholocron/holocron/compare/v4.5.0...v4.6.0) (2026-09-09)

## [4.5.0](https://github.com/theholocron/holocron/compare/v4.4.0...v4.5.0) (2026-09-09)

## [4.4.0](https://github.com/theholocron/holocron/compare/v4.3.0...v4.4.0) (2026-09-09)

## [4.3.0](https://github.com/theholocron/holocron/compare/v4.2.0...v4.3.0) (2026-09-09)

## [4.2.0](https://github.com/theholocron/holocron/compare/v4.1.0...v4.2.0) (2026-09-08)

## [4.1.0](https://github.com/theholocron/holocron/compare/v4.0.1...v4.1.0) (2026-09-08)

## [4.0.1](https://github.com/theholocron/holocron/compare/v4.0.0...v4.0.1) (2026-09-08)

## [4.0.0](https://github.com/theholocron/holocron/compare/v3.66.0...v4.0.0) (2026-09-08)

## [3.66.0](https://github.com/theholocron/holocron/compare/v3.65.0...v3.66.0) (2026-09-08)

## [3.65.0](https://github.com/theholocron/holocron/compare/v3.64.0...v3.65.0) (2026-09-08)

## [3.64.0](https://github.com/theholocron/holocron/compare/v3.63.0...v3.64.0) (2026-09-07)

## [3.63.0](https://github.com/theholocron/holocron/compare/v3.62.1...v3.63.0) (2026-09-07)

## [3.62.1](https://github.com/theholocron/holocron/compare/v3.62.0...v3.62.1) (2026-09-07)

## [3.62.0](https://github.com/theholocron/holocron/compare/v3.61.0...v3.62.0) (2026-09-07)

## [3.61.0](https://github.com/theholocron/holocron/compare/v3.60.0...v3.61.0) (2026-09-07)

## [3.60.0](https://github.com/theholocron/holocron/compare/v3.59.0...v3.60.0) (2026-09-07)

## [3.59.0](https://github.com/theholocron/holocron/compare/v3.58.1...v3.59.0) (2026-09-07)

## [3.58.1](https://github.com/theholocron/holocron/compare/v3.58.0...v3.58.1) (2026-09-06)

## [3.58.0](https://github.com/theholocron/holocron/compare/v3.57.0...v3.58.0) (2026-09-06)

## [3.57.0](https://github.com/theholocron/holocron/compare/v3.56.0...v3.57.0) (2026-09-06)

## [3.56.0](https://github.com/theholocron/holocron/compare/v3.55.1...v3.56.0) (2026-09-06)

## [3.55.1](https://github.com/theholocron/holocron/compare/v3.55.0...v3.55.1) (2026-09-06)

## [3.55.0](https://github.com/theholocron/holocron/compare/v3.54.0...v3.55.0) (2026-09-06)

## [3.54.0](https://github.com/theholocron/holocron/compare/v3.53.0...v3.54.0) (2026-09-06)

## [3.53.0](https://github.com/theholocron/holocron/compare/v3.52.0...v3.53.0) (2026-09-06)

## [3.52.0](https://github.com/theholocron/holocron/compare/v3.51.1...v3.52.0) (2026-09-06)

## [3.51.1](https://github.com/theholocron/holocron/compare/v3.51.0...v3.51.1) (2026-09-06)

## [3.51.0](https://github.com/theholocron/holocron/compare/v3.50.0...v3.51.0) (2026-09-06)

## [3.50.0](https://github.com/theholocron/holocron/compare/v3.49.0...v3.50.0) (2026-09-05)

## [3.49.0](https://github.com/theholocron/holocron/compare/v3.48.0...v3.49.0) (2026-09-05)

## [3.48.0](https://github.com/theholocron/holocron/compare/v3.47.1...v3.48.0) (2026-09-04)

## [3.47.1](https://github.com/theholocron/holocron/compare/v3.47.0...v3.47.1) (2026-09-03)

## [3.47.0](https://github.com/theholocron/holocron/compare/v3.46.1...v3.47.0) (2026-09-02)

## [3.46.1](https://github.com/theholocron/holocron/compare/v3.46.0...v3.46.1) (2026-09-02)

## [3.46.0](https://github.com/theholocron/holocron/compare/v3.45.5...v3.46.0) (2026-09-02)

## [3.45.5](https://github.com/theholocron/holocron/compare/v3.45.4...v3.45.5) (2026-09-01)

## [3.45.4](https://github.com/theholocron/holocron/compare/v3.45.3...v3.45.4) (2026-09-01)

## [3.45.3](https://github.com/theholocron/holocron/compare/v3.45.2...v3.45.3) (2026-09-01)

## [3.45.2](https://github.com/theholocron/holocron/compare/v3.45.1...v3.45.2) (2026-09-01)

## [3.45.1](https://github.com/theholocron/holocron/compare/v3.45.0...v3.45.1) (2026-09-01)

## [3.45.0](https://github.com/theholocron/holocron/compare/v3.44.0...v3.45.0) (2026-09-01)

## [3.44.0](https://github.com/theholocron/holocron/compare/v3.43.0...v3.44.0) (2026-09-01)

## [3.43.0](https://github.com/theholocron/holocron/compare/v3.42.0...v3.43.0) (2026-08-31)

## [3.42.0](https://github.com/theholocron/holocron/compare/v3.41.1...v3.42.0) (2026-08-31)

## [3.41.1](https://github.com/theholocron/holocron/compare/v3.41.0...v3.41.1) (2026-08-31)

## [3.41.0](https://github.com/theholocron/holocron/compare/v3.40.0...v3.41.0) (2026-08-31)

## [3.40.0](https://github.com/theholocron/holocron/compare/v3.39.0...v3.40.0) (2026-08-31)

## [3.39.0](https://github.com/theholocron/holocron/compare/v3.38.2...v3.39.0) (2026-08-31)

## [3.38.2](https://github.com/theholocron/holocron/compare/v3.38.1...v3.38.2) (2026-08-31)

## [3.38.1](https://github.com/theholocron/holocron/compare/v3.38.0...v3.38.1) (2026-08-31)

## [3.38.0](https://github.com/theholocron/holocron/compare/v3.37.2...v3.38.0) (2026-08-31)

## [3.37.2](https://github.com/theholocron/holocron/compare/v3.37.1...v3.37.2) (2026-08-30)

## [3.37.1](https://github.com/theholocron/holocron/compare/v3.37.0...v3.37.1) (2026-08-30)

## [3.37.0](https://github.com/theholocron/holocron/compare/v3.36.0...v3.37.0) (2026-08-30)

## [3.36.0](https://github.com/theholocron/holocron/compare/v3.35.0...v3.36.0) (2026-08-28)

## [3.35.0](https://github.com/theholocron/holocron/compare/v3.34.6...v3.35.0) (2026-08-28)

## [3.34.6](https://github.com/theholocron/holocron/compare/v3.34.5...v3.34.6) (2026-08-28)

## [3.34.5](https://github.com/theholocron/holocron/compare/v3.34.4...v3.34.5) (2026-08-27)

## [3.34.4](https://github.com/theholocron/holocron/compare/v3.34.3...v3.34.4) (2026-08-27)

## [3.34.3](https://github.com/theholocron/holocron/compare/v3.34.2...v3.34.3) (2026-08-27)

## [3.34.2](https://github.com/theholocron/holocron/compare/v3.34.1...v3.34.2) (2026-08-27)

## [3.34.1](https://github.com/theholocron/holocron/compare/v3.34.0...v3.34.1) (2026-08-27)

## [3.34.0](https://github.com/theholocron/holocron/compare/v3.33.4...v3.34.0) (2026-08-27)

## [3.33.4](https://github.com/theholocron/holocron/compare/v3.33.3...v3.33.4) (2026-08-27)

## [3.33.3](https://github.com/theholocron/holocron/compare/v3.33.2...v3.33.3) (2026-08-27)

## [3.33.2](https://github.com/theholocron/holocron/compare/v3.33.1...v3.33.2) (2026-08-27)

## [3.33.1](https://github.com/theholocron/holocron/compare/v3.33.0...v3.33.1) (2026-08-27)

## [3.33.0](https://github.com/theholocron/holocron/compare/v3.32.0...v3.33.0) (2026-08-27)

## [3.32.0](https://github.com/theholocron/holocron/compare/v3.31.1...v3.32.0) (2026-08-27)

## [3.31.1](https://github.com/theholocron/holocron/compare/v3.31.0...v3.31.1) (2026-08-27)

## [3.31.0](https://github.com/theholocron/holocron/compare/v3.30.6...v3.31.0) (2026-08-27)

## [3.30.6](https://github.com/theholocron/holocron/compare/v3.30.5...v3.30.6) (2026-08-26)

## [3.30.5](https://github.com/theholocron/holocron/compare/v3.30.4...v3.30.5) (2026-08-26)

## [3.30.4](https://github.com/theholocron/holocron/compare/v3.30.3...v3.30.4) (2026-08-26)

## [3.30.3](https://github.com/theholocron/holocron/compare/v3.30.2...v3.30.3) (2026-08-26)

## [3.30.2](https://github.com/theholocron/holocron/compare/v3.30.1...v3.30.2) (2026-08-26)

## [3.30.1](https://github.com/theholocron/holocron/compare/v3.30.0...v3.30.1) (2026-08-26)

## [3.30.0](https://github.com/theholocron/holocron/compare/v3.29.12...v3.30.0) (2026-08-26)

## [3.29.12](https://github.com/theholocron/holocron/compare/v3.29.11...v3.29.12) (2026-08-21)

## [3.29.11](https://github.com/theholocron/holocron/compare/v3.29.10...v3.29.11) (2026-08-20)

## [3.29.10](https://github.com/theholocron/holocron/compare/v3.29.9...v3.29.10) (2026-08-20)

## [3.29.9](https://github.com/theholocron/holocron/compare/v3.29.8...v3.29.9) (2026-08-20)

## [3.29.8](https://github.com/theholocron/holocron/compare/v3.29.7...v3.29.8) (2026-08-20)

## [3.29.7](https://github.com/theholocron/holocron/compare/v3.29.6...v3.29.7) (2026-08-20)

## [3.29.6](https://github.com/theholocron/holocron/compare/v3.29.5...v3.29.6) (2026-08-20)

## [3.29.5](https://github.com/theholocron/holocron/compare/v3.29.4...v3.29.5) (2026-08-20)

## [3.29.4](https://github.com/theholocron/holocron/compare/v3.29.3...v3.29.4) (2026-08-19)

## [3.29.3](https://github.com/theholocron/holocron/compare/v3.29.2...v3.29.3) (2026-08-19)

## [3.29.2](https://github.com/theholocron/holocron/compare/v3.29.1...v3.29.2) (2026-08-18)

## [3.29.1](https://github.com/theholocron/holocron/compare/v3.29.0...v3.29.1) (2026-08-18)

## [3.29.0](https://github.com/theholocron/holocron/compare/v3.28.1...v3.29.0) (2026-08-18)

## [3.28.1](https://github.com/theholocron/holocron/compare/v3.28.0...v3.28.1) (2026-08-18)

## [3.28.0](https://github.com/theholocron/holocron/compare/v3.27.0...v3.28.0) (2026-08-18)

## [3.27.0](https://github.com/theholocron/holocron/compare/v3.26.0...v3.27.0) (2026-08-18)

## [3.26.0](https://github.com/theholocron/holocron/compare/v3.25.1...v3.26.0) (2026-08-18)

## [3.25.1](https://github.com/theholocron/holocron/compare/v3.25.0...v3.25.1) (2026-08-17)

## [3.25.0](https://github.com/theholocron/holocron/compare/v3.24.4...v3.25.0) (2026-08-17)

## [3.24.4](https://github.com/theholocron/holocron/compare/v3.24.3...v3.24.4) (2026-08-15)

## [3.24.3](https://github.com/theholocron/holocron/compare/v3.24.2...v3.24.3) (2026-08-13)

## [3.24.2](https://github.com/theholocron/holocron/compare/v3.24.1...v3.24.2) (2026-08-13)

## [3.24.1](https://github.com/theholocron/holocron/compare/v3.24.0...v3.24.1) (2026-08-13)

## [3.24.0](https://github.com/theholocron/holocron/compare/v3.23.0...v3.24.0) (2026-08-13)

## [3.23.0](https://github.com/theholocron/holocron/compare/v3.22.1...v3.23.0) (2026-08-13)

## [3.22.1](https://github.com/theholocron/holocron/compare/v3.22.0...v3.22.1) (2026-08-13)

## [3.22.0](https://github.com/theholocron/holocron/compare/v3.21.0...v3.22.0) (2026-08-13)

## [3.21.0](https://github.com/theholocron/holocron/compare/v3.20.0...v3.21.0) (2026-08-13)

## [3.20.0](https://github.com/theholocron/holocron/compare/v3.19.2...v3.20.0) (2026-08-12)

## [3.19.2](https://github.com/theholocron/holocron/compare/v3.19.1...v3.19.2) (2026-08-12)

## [3.19.1](https://github.com/theholocron/holocron/compare/v3.19.0...v3.19.1) (2026-08-11)

## [3.19.0](https://github.com/theholocron/holocron/compare/v3.18.8...v3.19.0) (2026-08-11)

## [3.18.8](https://github.com/theholocron/holocron/compare/v3.18.7...v3.18.8) (2026-08-11)

## [3.18.7](https://github.com/theholocron/holocron/compare/v3.18.6...v3.18.7) (2026-08-11)

## [3.18.6](https://github.com/theholocron/holocron/compare/v3.18.5...v3.18.6) (2026-08-11)

## [3.18.5](https://github.com/theholocron/holocron/compare/v3.18.4...v3.18.5) (2026-08-11)

## [3.18.4](https://github.com/theholocron/holocron/compare/v3.18.3...v3.18.4) (2026-08-11)

## [3.18.3](https://github.com/theholocron/holocron/compare/v3.18.2...v3.18.3) (2026-08-11)

## [3.18.2](https://github.com/theholocron/holocron/compare/v3.18.1...v3.18.2) (2026-08-11)

## [3.18.1](https://github.com/theholocron/holocron/compare/v3.18.0...v3.18.1) (2026-08-10)

## [3.18.0](https://github.com/theholocron/holocron/compare/v3.17.2...v3.18.0) (2026-08-10)

## [3.17.2](https://github.com/theholocron/holocron/compare/v3.17.1...v3.17.2) (2026-08-10)

## [3.17.1](https://github.com/theholocron/holocron/compare/v3.17.0...v3.17.1) (2026-08-09)

## [3.17.0](https://github.com/theholocron/holocron/compare/v3.16.1...v3.17.0) (2026-08-07)

## [3.16.1](https://github.com/theholocron/holocron/compare/v3.16.0...v3.16.1) (2026-08-07)

## [3.16.0](https://github.com/theholocron/holocron/compare/v3.15.0...v3.16.0) (2026-08-07)

## [3.15.0](https://github.com/theholocron/holocron/compare/v3.14.0...v3.15.0) (2026-08-07)

## [3.14.0](https://github.com/theholocron/holocron/compare/v3.13.1...v3.14.0) (2026-08-07)

## [3.13.1](https://github.com/theholocron/holocron/compare/v3.13.0...v3.13.1) (2026-08-07)

## [3.13.0](https://github.com/theholocron/holocron/compare/v3.12.3...v3.13.0) (2026-08-06)

## [3.12.3](https://github.com/theholocron/holocron/compare/v3.12.2...v3.12.3) (2026-08-06)

## [3.12.2](https://github.com/theholocron/holocron/compare/v3.12.1...v3.12.2) (2026-08-06)

## [3.12.1](https://github.com/theholocron/holocron/compare/v3.12.0...v3.12.1) (2026-08-06)

## [3.12.0](https://github.com/theholocron/holocron/compare/v3.11.0...v3.12.0) (2026-08-05)

## [3.11.0](https://github.com/theholocron/holocron/compare/v3.10.0...v3.11.0) (2026-08-05)

## [3.10.0](https://github.com/theholocron/holocron/compare/v3.9.6...v3.10.0) (2026-08-05)

## [3.9.6](https://github.com/theholocron/holocron/compare/v3.9.5...v3.9.6) (2026-08-05)

## [3.9.5](https://github.com/theholocron/holocron/compare/v3.9.4...v3.9.5) (2026-08-05)

## [3.9.4](https://github.com/theholocron/holocron/compare/v3.9.3...v3.9.4) (2026-08-05)

## [3.9.3](https://github.com/theholocron/holocron/compare/v3.9.2...v3.9.3) (2026-08-05)

## [3.9.2](https://github.com/theholocron/holocron/compare/v3.9.1...v3.9.2) (2026-08-04)

## [3.9.1](https://github.com/theholocron/holocron/compare/v3.9.0...v3.9.1) (2026-08-04)

## [3.9.0](https://github.com/theholocron/holocron/compare/v3.8.3...v3.9.0) (2026-08-04)

## [3.8.3](https://github.com/theholocron/holocron/compare/v3.8.2...v3.8.3) (2026-08-04)

## [3.8.2](https://github.com/theholocron/holocron/compare/v3.8.1...v3.8.2) (2026-08-04)

## [3.8.1](https://github.com/theholocron/holocron/compare/v3.8.0...v3.8.1) (2026-08-03)

## [3.8.0](https://github.com/theholocron/holocron/compare/v3.7.1...v3.8.0) (2026-08-03)

## [3.7.1](https://github.com/theholocron/holocron/compare/v3.7.0...v3.7.1) (2026-08-03)

## [3.7.0](https://github.com/theholocron/holocron/compare/v3.6.0...v3.7.0) (2026-08-03)

## [3.6.0](https://github.com/theholocron/holocron/compare/v3.5.4...v3.6.0) (2026-08-02)

## [3.5.4](https://github.com/theholocron/holocron/compare/v3.5.3...v3.5.4) (2026-08-02)

## [3.5.3](https://github.com/theholocron/holocron/compare/v3.5.2...v3.5.3) (2026-08-02)

## [3.5.2](https://github.com/theholocron/holocron/compare/v3.5.1...v3.5.2) (2026-08-01)

## [3.5.1](https://github.com/theholocron/holocron/compare/v3.5.0...v3.5.1) (2026-07-31)

## [3.5.0](https://github.com/theholocron/holocron/compare/v3.4.0...v3.5.0) (2026-07-31)

## [3.4.0](https://github.com/theholocron/holocron/compare/v3.3.15...v3.4.0) (2026-07-30)

## [3.3.15](https://github.com/theholocron/holocron/compare/v3.3.14...v3.3.15) (2026-07-30)

## [3.3.14](https://github.com/theholocron/holocron/compare/v3.3.13...v3.3.14) (2026-07-29)

## [3.3.13](https://github.com/theholocron/holocron/compare/v3.3.12...v3.3.13) (2026-07-29)

## [3.3.12](https://github.com/theholocron/holocron/compare/v3.3.11...v3.3.12) (2026-07-29)

## [3.3.11](https://github.com/theholocron/holocron/compare/v3.3.10...v3.3.11) (2026-07-29)

## [3.3.10](https://github.com/theholocron/holocron/compare/v3.3.9...v3.3.10) (2026-07-29)

## [3.3.9](https://github.com/theholocron/holocron/compare/v3.3.8...v3.3.9) (2026-07-29)

## [3.3.8](https://github.com/theholocron/holocron/compare/v3.3.7...v3.3.8) (2026-07-29)

## [3.3.7](https://github.com/theholocron/holocron/compare/v3.3.6...v3.3.7) (2026-07-29)

## [3.3.6](https://github.com/theholocron/holocron/compare/v3.3.5...v3.3.6) (2026-07-29)

## [3.3.5](https://github.com/theholocron/holocron/compare/v3.3.4...v3.3.5) (2026-07-29)

## [3.3.4](https://github.com/theholocron/holocron/compare/v3.3.3...v3.3.4) (2026-07-29)

## [3.3.3](https://github.com/theholocron/holocron/compare/v3.3.2...v3.3.3) (2026-07-28)

## [3.3.2](https://github.com/theholocron/holocron/compare/v3.3.1...v3.3.2) (2026-07-28)

## [3.3.1](https://github.com/theholocron/holocron/compare/v3.3.0...v3.3.1) (2026-07-28)

## [3.3.0](https://github.com/theholocron/holocron/compare/v3.2.0...v3.3.0) (2026-07-28)

## [3.2.0](https://github.com/theholocron/holocron/compare/v3.1.1...v3.2.0) (2026-07-28)

## [3.1.1](https://github.com/theholocron/holocron/compare/v3.1.0...v3.1.1) (2026-07-28)

## [3.1.0](https://github.com/theholocron/holocron/compare/v3.0.2...v3.1.0) (2026-07-28)

## [3.0.2](https://github.com/theholocron/holocron/compare/v3.0.1...v3.0.2) (2026-07-27)

## [3.0.1](https://github.com/theholocron/holocron/compare/v3.0.0...v3.0.1) (2026-07-27)

## [3.0.0](https://github.com/theholocron/holocron/compare/v2.2.3...v3.0.0) (2026-07-27)

## [2.2.4](https://github.com/theholocron/holocron/compare/v2.2.3...v2.2.4) (2026-07-23)

## [2.2.3](https://github.com/theholocron/holocron/compare/v2.2.2...v2.2.3) (2026-07-23)

## [2.2.2](https://github.com/theholocron/holocron/compare/v2.2.1...v2.2.2) (2026-07-23)

## [2.2.1](https://github.com/theholocron/holocron/compare/v2.2.0...v2.2.1) (2026-07-22)

## [2.2.0](https://github.com/theholocron/holocron/compare/v2.1.1...v2.2.0) (2026-07-22)

## [2.1.1](https://github.com/theholocron/holocron/compare/v2.1.0...v2.1.1) (2026-07-22)

## [2.1.0](https://github.com/theholocron/holocron/compare/v2.0.2...v2.1.0) (2026-07-22)

## [2.0.2](https://github.com/theholocron/holocron/compare/v2.0.1...v2.0.2) (2026-07-22)

## [2.0.1](https://github.com/theholocron/holocron/compare/v2.0.0...v2.0.1) (2026-07-22)

## [2.0.0](https://github.com/theholocron/holocron/compare/v1.0.0...v2.0.0) (2026-07-22)

## [2.0.0-alpha.77](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.76...v2.0.0-alpha.77) (2026-07-22)

## [2.0.0-alpha.76](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.75...v2.0.0-alpha.76) (2026-07-22)

## [2.0.0-alpha.75](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.74...v2.0.0-alpha.75) (2026-07-22)

## [2.0.0-alpha.74](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.73...v2.0.0-alpha.74) (2026-07-22)

## [2.0.0-alpha.73](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.72...v2.0.0-alpha.73) (2026-07-22)

## [2.0.0-alpha.72](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.71...v2.0.0-alpha.72) (2026-07-21)

## [2.0.0-alpha.71](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.70...v2.0.0-alpha.71) (2026-07-21)

## [2.0.0-alpha.70](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.69...v2.0.0-alpha.70) (2026-07-21)

## [2.0.0-alpha.69](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.68...v2.0.0-alpha.69) (2026-07-21)

## [2.0.0-alpha.68](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.67...v2.0.0-alpha.68) (2026-07-21)

## [2.0.0-alpha.67](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.66...v2.0.0-alpha.67) (2026-07-21)

## [2.0.0-alpha.66](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.65...v2.0.0-alpha.66) (2026-07-20)

## [2.0.0-alpha.65](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.64...v2.0.0-alpha.65) (2026-07-20)

## [2.0.0-alpha.64](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.63...v2.0.0-alpha.64) (2026-07-20)

## [2.0.0-alpha.63](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.62...v2.0.0-alpha.63) (2026-07-20)

## [2.0.0-alpha.62](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.61...v2.0.0-alpha.62) (2026-07-20)

## [2.0.0-alpha.61](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.60...v2.0.0-alpha.61) (2026-07-20)

## [2.0.0-alpha.60](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.59...v2.0.0-alpha.60) (2026-07-20)

## [2.0.0-alpha.59](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.58...v2.0.0-alpha.59) (2026-07-20)

## [2.0.0-alpha.58](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.57...v2.0.0-alpha.58) (2026-07-20)

## [2.0.0-alpha.57](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.56...v2.0.0-alpha.57) (2026-07-20)

## [2.0.0-alpha.56](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.55...v2.0.0-alpha.56) (2026-07-20)

## [2.0.0-alpha.55](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.54...v2.0.0-alpha.55) (2026-07-20)

## [2.0.0-alpha.54](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.53...v2.0.0-alpha.54) (2026-07-18)

## [2.0.0-alpha.53](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.52...v2.0.0-alpha.53) (2026-07-18)

## [2.0.0-alpha.52](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.51...v2.0.0-alpha.52) (2026-07-18)

## [2.0.0-alpha.51](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.50...v2.0.0-alpha.51) (2026-07-18)

## [2.0.0-alpha.50](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.49...v2.0.0-alpha.50) (2026-07-17)

## [2.0.0-alpha.49](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.48...v2.0.0-alpha.49) (2026-07-17)

## [2.0.0-alpha.48](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.47...v2.0.0-alpha.48) (2026-07-17)

## [2.0.0-alpha.47](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.46...v2.0.0-alpha.47) (2026-07-17)

## [2.0.0-alpha.46](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.45...v2.0.0-alpha.46) (2026-07-16)

## [2.0.0-alpha.45](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.44...v2.0.0-alpha.45) (2026-07-16)

## [2.0.0-alpha.44](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.43...v2.0.0-alpha.44) (2026-07-16)

## [2.0.0-alpha.43](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.42...v2.0.0-alpha.43) (2026-07-15)

## [2.0.0-alpha.42](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.41...v2.0.0-alpha.42) (2026-07-15)

## [2.0.0-alpha.41](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.40...v2.0.0-alpha.41) (2026-07-15)

## [2.0.0-alpha.40](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.39...v2.0.0-alpha.40) (2026-07-15)

## [2.0.0-alpha.39](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.38...v2.0.0-alpha.39) (2026-07-15)

## [2.0.0-alpha.38](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.37...v2.0.0-alpha.38) (2026-07-15)

## [2.0.0-alpha.37](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.36...v2.0.0-alpha.37) (2026-07-15)

## [2.0.0-alpha.36](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.35...v2.0.0-alpha.36) (2026-07-15)

## [2.0.0-alpha.35](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.34...v2.0.0-alpha.35) (2026-07-14)

## [2.0.0-alpha.34](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.33...v2.0.0-alpha.34) (2026-07-14)

## [2.0.0-alpha.33](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.32...v2.0.0-alpha.33) (2026-07-14)

## [2.0.0-alpha.32](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.31...v2.0.0-alpha.32) (2026-07-14)

## [2.0.0-alpha.31](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.30...v2.0.0-alpha.31) (2026-07-14)

## [2.0.0-alpha.30](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.29...v2.0.0-alpha.30) (2026-07-14)

## [2.0.0-alpha.29](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.28...v2.0.0-alpha.29) (2026-07-14)

## [2.0.0-alpha.28](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.27...v2.0.0-alpha.28) (2026-07-14)

## [2.0.0-alpha.27](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.26...v2.0.0-alpha.27) (2026-07-14)

## [2.0.0-alpha.26](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.25...v2.0.0-alpha.26) (2026-07-14)

## [2.0.0-alpha.25](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.24...v2.0.0-alpha.25) (2026-07-14)

## [2.0.0-alpha.24](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.23...v2.0.0-alpha.24) (2026-07-14)

## [2.0.0-alpha.23](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.22...v2.0.0-alpha.23) (2026-07-14)

## [2.0.0-alpha.22](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.21...v2.0.0-alpha.22) (2026-07-13)

## [2.0.0-alpha.21](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.20...v2.0.0-alpha.21) (2026-07-13)

## [2.0.0-alpha.20](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.19...v2.0.0-alpha.20) (2026-07-11)

## [2.0.0-alpha.19](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.18...v2.0.0-alpha.19) (2026-07-11)

## [2.0.0-alpha.18](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.17...v2.0.0-alpha.18) (2026-07-11)

## [2.0.0-alpha.17](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.16...v2.0.0-alpha.17) (2026-07-11)

## [2.0.0-alpha.16](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.15...v2.0.0-alpha.16) (2026-07-11)

## [2.0.0-alpha.15](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.14...v2.0.0-alpha.15) (2026-07-11)

## [2.0.0-alpha.14](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.13...v2.0.0-alpha.14) (2026-07-11)

## [2.0.0-alpha.13](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.12...v2.0.0-alpha.13) (2026-07-11)

## [2.0.0-alpha.12](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.11...v2.0.0-alpha.12) (2026-07-11)

## [2.0.0-alpha.11](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.10...v2.0.0-alpha.11) (2026-07-11)

## [2.0.0-alpha.10](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.9...v2.0.0-alpha.10) (2026-07-10)

## [2.0.0-alpha.9](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.8...v2.0.0-alpha.9) (2026-07-09)

## [2.0.0-alpha.8](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.7...v2.0.0-alpha.8) (2026-07-09)

## [2.0.0-alpha.7](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.6...v2.0.0-alpha.7) (2026-07-09)

## [2.0.0-alpha.6](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.5...v2.0.0-alpha.6) (2026-07-09)

## [2.0.0-alpha.5](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.4...v2.0.0-alpha.5) (2026-07-09)

## [2.0.0-alpha.4](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.3...v2.0.0-alpha.4) (2026-07-09)

## [2.0.0-alpha.3](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.2...v2.0.0-alpha.3) (2026-07-09)

## [2.0.0-alpha.2](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.1...v2.0.0-alpha.2) (2026-07-09)

## [2.0.0-alpha.1](https://github.com/theholocron/holocron/compare/v2.0.0-alpha.0...v2.0.0-alpha.1) (2026-07-01)

# Changelog

## 1.0.0 (2024-10-31)

### Features

- create `bootstrap` command to update template variables ([#5](https://github.com/theholocron/holocron/issues/5)) ([cf85fc5](https://github.com/theholocron/holocron/commit/cf85fc5989cee4c46c6a0b3f6ff9777441f4bb14))
