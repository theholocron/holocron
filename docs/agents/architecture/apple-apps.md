# Apple apps (the `native` capability)

Spec `tech-apple-apps` (`.notes/tech-apple-apps.spec.md`), issue #3466. Built in four phases, each its own pull request:
(1) the capability, the `apps` validation and `build` and `test`; (2) `install`, `open`, `probe apple devices` and
`doctor native`; (3) the App Store Connect client; (4) `deploy` to TestFlight and the App Store.

## What exists after phase 1

- **`native` is a single, optional capability** (`CARDINALITY`, `Native` in `capabilities.type.ts`). It is not
  `deployment`, whose methods are about web projects, branches and environment variables. Its methods take a `NativeApp`
  (`name`, `dir`, `repoRoot` and the provider's own block `options`, which the CLI never reads) and a `NativeRunOptions`
  (`dryRun`, `onOutput`), and answer a `NativeResult` (`status` `ok`, `fail` or `skip`, a message, and the commands that
  ran or, on a dry run, would). Nothing in the interface says Apple.
- **Apps are declared in the root `apps` list**, the key that existed and that nothing read. `AppConfig` gained an optional
  `apple` block, typed as an open record in the CLI and checked by the plugin (`parseAppleApp()`). An app belongs to the
  `native` provider when its `kind` is the provider's name (`findNativeApp()`, `commands/native-app/`), so an app of any
  other kind is left alone. `validateApps()` (`config/validate-apps/`, called from `resolveConfig()`) refuses an entry with
  no name or folder, a name used twice and a name that is a subcommand of `install`, `open` or `deploy`
  (`RESERVED_APP_NAMES`; its test compares the list with `COMMAND_REGISTRY`, so a new subcommand fails the test until it
  is listed).
- **`run` learns that a word can be an app.** When `run <task> <job>` is given a job, `runNativeApp()` loads the config and,
  for an app of the `native` provider named by the job (or by the first word after `test unit`), runs `build` for `build`
  and `test` for `test:unit` (also `test unit`). Anything else, no config, no `native` provider, another kind or an unknown
  word, is `{ handled: false }` and `run` goes on as it always did. A `ConfigError` is not swallowed. A task other than the
  two is a failure that says what a native app runs.
- **The plugin, `plugins/holocron-plugin-apple`,** has `shell.ts` (an injected `Runner`: `stream` for a build, `capture` for
  a short call; `spawn` with an argument list, never a shell), `apple-app.ts`, `destination.ts` (`pickSimulator()` reads
  `xcrun simctl list devices available --json`; a build with no named simulator uses the platform's generic one),
  `xcodebuild.ts` (the arguments, and `derivedDataPath()`: one folder for each repository and app under the user's cache)
  and `capabilities/native.ts`. A build is unsigned (`CODE_SIGNING_ALLOWED=NO`) and touches no installed app. `generate`
  runs first, in the app's folder; a missing `requires` file stops the command before Xcode starts. A real run off a Mac is
  `skip` with the reason; a dry run works anywhere.
- **Tests inject the runner and the file check**, so none needs Xcode and all pass on Linux. The simulator list fixture is
  `src/fixtures/simctl-devices.json`, shaped like real `simctl` output with invented names and IDs.

## What phase 2 adds

- **`Native` grew four methods** (`capabilities.type.ts`): `listDevices()`, `install(app, options)`, `open(app, options)` and `check(apps)`. `NativeInstallOptions` carries `device` (`--device`), `register` (`--register`), `choose` (the CLI's question on a terminal) and `confirm` (the CLI's yes, always asked after the provider has named the device and before it builds anything). **The provider chooses the device**, not the CLI, because "the only connected device that fits the app" needs the app's platform, which the CLI never reads (the spec's `install(app, device, options)` became `install(app, options)`).
- **`holocron install <app>` and `holocron open <app>`** (`commands/install/`, `commands/open/`, `runNativeCommand()` in `commands/native-app/`). Each verb group gained an optional `[app]` positional beside its subcommands (`install skills`, `open requests`), as `deploy [branch]` has one beside its own; bare `install` and `open` open the group menu. Without a terminal they need `--yes`, checked before the config is read; a dry run needs neither; on a terminal they ask (`askYesNo()`), and `pickDevice()` asks among several devices. They are exempt from the start-up spinner (`PROGRESS_EXEMPT`, exact) because Xcode writes to the terminal. `COMMAND_CONTEXTS` has `install` and `open` as `workspace`; `install skills` stays `global`.
- **Safety, in `plugins/holocron-plugin-apple/src/install.ts`.** `install` never calls `devicectl device uninstall`. A device install builds first (`signedBuildArgs()`: automatic signing and `-allowProvisioningUpdates`; `-allowProvisioningDeviceRegistration` only with `--register`, because it uses one of the account's yearly device places), finds the product with `xcodebuild -showBuildSettings -json` (`builtProductPath()`), then `devicectl device install app` over the copy there, then `process launch`; a launch that fails (a locked device) is `ok` with "Unlock it and open the app". A Mac install copies with `ditto` to `.<name>.holocron-new` beside the old app, renames the old app to `.<name>.holocron-old`, renames the new one into place and removes the old one last; if a rename returns an error, the old copy is restored. A build that fails leaves the installed app alone.
- **Devices** (`devices.ts`) are read from `xcrun devicectl list devices --json-output <file>` in a private temporary folder removed in a `finally`, never from the printed table. `parseDevices()` keeps only `reality: "physical"` (the list also holds this Mac's simulators); `kindOf()` maps `iPhone`, `iPad`, `appleWatch`, `realityDevice` and `appleTV` to `iphone`, `ipad`, `watch`, `vision` and `tv`; connected means `tunnelState: "connected"`. `chooseDevice()` matches `--device` by kind, name or ID and says what to check when none fits (plugged in, unlocked, trusted, Developer Mode). `HOLOCRON_APPLE_DEVICE` is read through `holocronEnv()`.
- **`doctor native`** is a deep check (`commands/doctor-native/`, `DEEP_CHECKS`, `checkApps()` in the plugin): Xcode and its version, the license, `xcodegen` when an app generates with it, a simulator per platform, each `requires` path and a signing identity; off a Mac one skipped row. **`probe apple devices`** lists the physical devices and the simulators.
- **Fixtures** are `devicectl-devices.json` and `simctl-devices.json` in `src/fixtures/`, shaped like the real output (checked against a real Mac's `devicectl` and `simctl`) with invented names and IDs. A real install on a device is not verified.

## What phase 3 adds

- **`@theholocron/http-client`'s `token` may be a function** (`string | () => string | Promise<string>`), called once for each `request()` before the first send; a retry sends the same value, a function that throws stops the request, and `extraHeaders` keep the last word. It is its own change, for any client with a credential that is renewed.
- **`clients/app-store-connect-client`** (`createAppStoreConnectClient()`; made with the `holocron-skill-client` skill). `createTokenSigner()` (`auth/token-signer.ts`) signs an ES256 JWT with Web Crypto (header `alg`, `kid`, `typ`; payload `iss`, `iat`, `exp`, `aud: "appstoreconnect-v1"`), for 15 minutes, reused until 2 minutes before it ends; a lifetime over Apple's 20 minutes is a `RangeError`; the key is imported on first use; `\n` written as two characters is accepted. Team keys only. The REST client passes `token: () => signer.token()`, so a token that ends between two pages is replaced for the second. `listAll()` (`jsonapi.ts`) follows `links.next` only on Apple's own origin (`nextPath()`), at most 20 pages; an incomplete list (a continuation at the cap or a malformed or off-origin link) fails instead of returning partial results. An unsuccessful request returns a `ProviderApiError` whose message carries Apple's `errors[].detail` (`details` stays the raw body).
- **Resources, only what phase 4 needs:** `apps.findByBundleId`, `builds.list/latestNumber/get` (and `compareBuildNumbers`, dotted numbers compared as numbers), `betaGroups.list/addBuild`, `appStoreVersions.list/platforms/findDraft/createDraft/attachBuild` and `buildUploads.list/get`. Tests stub `fetch` and verify the signature with the matching public key; the client has not been run against the live API.

## What phase 4 adds

- **`Native.release?(app, target, options)`** and `NativeReleaseOptions` (`allowDirty`). `holocron deploy <app> --env preview|production` (`runNativeDeploy()`, looked up in `apps` before `deployApp()`; one environment at a time; `--allow-dirty` on `deploy`) calls it. `releaseApp()` (`plugins/holocron-plugin-apple/src/release.ts`): refuses a checkout with uncommitted changes (`git status --porcelain`), finds the app by bundle ID, checks the internal TestFlight group exists (before building), takes `nextBuildNumber()` of the newest build and passes it as `CURRENT_PROJECT_VERSION` (no file changes), `xcodebuild archive`, `xcodebuild -exportArchive` with `exportOptionsPlist()` (destination `upload`, method `app-store-connect`), then `waitForBuild()` (poll 30 s, limit 30 min; preview timeout returns `fail` with the App Store Connect link; production retains its existing draft workflow), then `betaGroups.addBuild` or the draft (`findDraft`, else `createDraft` from `MARKETING_VERSION`) and `attachBuild`. A watchOS app is refused (it ships inside its iOS app).
- **The key** (`credentials.ts`: `resolveValue()` of `HOLOCRON_APP_STORE_CONNECT_KEY_ID`, `…_ISSUER_ID`, `…_PRIVATE_KEY`) is asked for only by a real release, the App Store Connect rows of `checkApps()`, and the named read-only TestFlight preflight; an ordinary dry run needs none. `withPrivateKey()` (`key-file.ts`) writes it to a `mkdtemp` folder (0700, file 0600) and removes the folder in a `finally` and on SIGINT, SIGTERM and SIGHUP (`AscContext.onStop`, which then re-raises the signal). The commands the result lists carry `<key file>`, never the path or the text. The client is a peer dependency imported on first use, so `run`, `install` and `open` load without it.
- **`doctor native`** gained `app-store-connect`, `app:<name>` and `platform:<name>` rows (one skipped row without a key).
- **Tests** use `fakeAsc()` (`asc.testing.ts`): a recorded fake API with a clock that `sleep` moves, so waiting ends at once. Not verified: a real upload.

## Internal TestFlight export boundary (#3492)

Preview export options set `testFlightInternalTestingOnly` to `true`: the uploaded build cannot be used for external testing
or an App Store release. Production exports omit that key and remain eligible for the App Store. Both set
`manageAppVersionAndBuildNumber` to `false` so the number selected before archiving is the one the release waits for.
Use a **separate production archive** when the app is ready for external testing or an App Store draft. A release takes
an atomic lock directory per bundle ID under the Holocron cache before asking Apple for the next build number. A
second release using that cache is refused until the first ends; the lock is removed on normal completion or failure.
After an interrupted process, verify that neither a release nor an Xcode upload is still active before removing the reported lock.
This is a local guard; the generated workflow must use repository-wide concurrency keyed by bundle ID, independent
of task name, branch or environment, and must not cancel active uploads. A bundle must have one publishing repository;
other repositories, servers and manual runs must be serialized by the publisher. Neither lock is a global reservation.
This is one prerequisite for protected CI delivery, not the generated workflow itself; see
[the draft CI spec](../../../.notes/tech-native-testflight-ci.spec.md).

## Read-only TestFlight preflight (#3492)

`holocron probe apple testflight-preflight <bundle-id> <platform> "<internal-group>"` runs on any platform with no Xcode:
the team's credentials are checked for ten-character key ID, issuer UUID and PKCS#8 P-256 EC private key. Both API
credentials and the Xcode key file use normalized line endings. The probe reads the exact app, exactly one matching
internal TestFlight group, the latest build number and exactly one registered bundle identifier. The client's
`provisioning` group reads distribution certificate metadata without requesting certificate contents; a complete empty
list establishes read access only. It registers key values as secrets and reports a safe HTTP status rather than the
raw response or error. The complete probe has a two-minute deadline; its cancellation signal is passed through the
client to fetch and retry waits. Incomplete pagination prevents verification. It never provisions, signs, uploads
or changes a group. Certificate availability and signing/upload rights, and generated protected CI are outstanding.
The optional checked `apple.developerTeamId` sets `DEVELOPMENT_TEAM`, `CODE_SIGN_STYLE=Automatic` for the archive
and the export options `teamID`; unsigned builds and tests do not use it. The optional `apple.release` block
(`apple-app.ts`) sets the build-number alias and preview-only build settings and verification hooks. Hooks are
app-relative executables with literal argv, run before generation and after archive creation, with the archive path
appended to the latter. Each hook has a finite deadline (default five minutes, `hookTimeoutMs` overrides within
1–900,000 ms); a deadline terminates its POSIX process group. Hooks must not detach children into separate groups.
A failed archive or post-archive hook removes the cached archive to permit retry. The integer number restriction is preview-only.
Archive, generation, version lookup and export subprocesses use a small environment allowlist rather than
inheriting credentials; archive and export use separate private key lifetimes, so post-archive validation runs after key removal. For explicit-team releases, `archive-validation.ts` checks the
actual app's Info.plist and `codesign` team and identifier against exact resolved settings and validates the
local recursive signature before export. Each archive validation capture has a two-minute deadline; a rejected
archive is removed before returning. Production without an explicit team retains the original default-build marketing
version lookup. Apple's server-side validation and delivery still require an upload. Preview checks existing app/platform upload
records, including any with unknown platform, stops on unresolved uploads, and confirms exact nonexpired processed
build membership using `betaGroups.hasBuild`. Build/upload histories use a bounded, cancellation-aware scan with
same-origin continuation and cycle checks, not a page-count cap. Group membership stops at the matching ID; a
negative result requires complete traversal. A group membership timeout returns `fail`; API errors are
reported without raw responses. A previous successful upload cannot be correlated with a Git revision by ASC alone.

## Not verified

A real `xcodebuild` build and test run on a Mac, a real archive, upload and TestFlight or App Store step, the client against the live API, a real install on a device or in `/Applications`, and `simctl` and `devicectl` output from every Xcode version.
