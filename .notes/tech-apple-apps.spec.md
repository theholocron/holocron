---
id: SPEC-0132
status: draft
issue: theholocron/holocron#3466
blocked-by: []
related: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1586514914191610036
---

# Apple apps: build, test, install and release

## Problem

Holocron deploys web apps and knows nothing about an app made with Xcode. A repository that has one writes its own shell scripts around `xcodebuild` and `devicectl`, and one `package.json` script for each app and device. A real repository with an iPhone, a Mac and a Vision Pro app has 13 such scripts. They repeat each other, one app has none, and a device ID is written into one of them.

## Decision

1. **Two packages.** A client for the web API, and a plugin that runs the tools on this Mac and uses the client.
2. **One new capability, `native`** (single). `deployment` doesn't fit: its required methods are about web projects, branches and environment variables, and building or installing on a device is none of those.
3. **Apps are declared in `apps`,** the root config key that exists today and that nothing reads. `resolveApp()` finds an app only when its folder is a pnpm package, and an Xcode app's folder isn't one.
4. **No new verbs.** `run`, `install`, `open`, `deploy` and `doctor` each learn that a word can be the name of a native app.
5. **Personal details and credentials stay out of the config.** Personal device IDs and App Store Connect keys come from the environment or vault. The public Apple Developer Team ID is a repository release setting, not an issuer UUID or credential.

## Config

```ts
export default defineConfig({
  apps: [
    {
      name: "ios",
      path: "apps/ios",
      kind: "apple",
      apple: {
        platform: "ios", // ios (iPhone and iPad) | macos | visionos | watchos | tvos
        project: "Example.xcodeproj", // or workspace
        scheme: "Example",
        bundleId: "com.example.app",
        generate: ["xcodegen", "generate", "--quiet"], // optional, before every command
        requires: [{ path: "Artwork/Icons.xcassets", hint: "Copy it from the design folder." }], // optional
        simulator: "iPhone 17", // optional
        testflightGroup: "Team", // optional; the internal TestFlight group `deploy --env preview` adds the build to
        developerTeamId: "ABC1234567", // optional; public Apple Developer Team ID for release signing
      },
    },
  ],
  providers: { native: "apple" },
});
```

- `kind` stays a free string. An app of any other kind is ignored by all of this.
- `AppConfig` (`cli/cli/src/config/config/config.type.ts`) has only `name`, `path` and `kind` today. It gains one optional block named for the provider (`apple`). The CLI types it as an open record and the plugin validates it, so the CLI never learns what an Xcode project is.
- An app name may not be a subcommand of the verb it is typed after: `install skills`, `open requests`, and `deploy cleanup-preview`, `on-release` and `stage`. Read the set from the registered commands, not from a list written here, so a new subcommand is covered. That is a `ConfigError` at load.
- `apple.developerTeamId` selects the release archive and export signing team; exactly ten uppercase letters or digits. Omitted values use the project settings. Unsigned build and test do not use this field.
- `requires` is for files a clone may not have. A missing one stops the command with its hint before Xcode starts.
- Anything unusual stays in the repository. This isn't a place for hooks.

## Commands

| Command                                     | What it does                                                    |
| ------------------------------------------- | --------------------------------------------------------------- |
| `holocron run build <app>`                  | Builds for the simulator, or for this Mac, without signing      |
| `holocron run test:unit <app>`              | Runs the scheme's tests the same way                            |
| `holocron install <app> [--device <which>]` | Builds signed, and installs over the copy that is there         |
| `holocron open <app>`                       | Generates the project and opens it in Xcode                     |
| `holocron deploy <app> --env preview`       | Archives, uploads and hands the build to TestFlight             |
| `holocron deploy <app> --env production`    | Prepares the App Store version. A person submits it             |
| `holocron doctor native`                    | Read-only: what is missing on this Mac and in App Store Connect |
| `holocron probe apple devices`              | Lists the devices and simulators this Mac can see               |

- **`install` and `open` are groups with subcommands and no positional today** (`install skills`, `open requests`). Each gains an optional `[app]` positional beside them, the way `deploy [branch]` has one beside its subcommands, so a word that is a subcommand is never read as an app.
- **`run` changes only when a native app is named.** `holocron run build` and `holocron run ci` do what they do today. The app's name is looked up before turbo and before the `[job]` argument. A repository can opt in to more later.
- **`--env` keeps its two values.** `preview` is TestFlight and `production` is the App Store, so there is no third word to learn.
- **Every command takes `--dry-run`** and prints the exact Xcode commands it would run, with keys left out.

### Choosing a device

`--device` takes a kind (`iphone`, `ipad`, `watch`, `vision`, `mac`), a device's name or its ID. Read them from `xcrun devicectl list devices --json-output <file>`, not from the printed table.

- One match: use it, and print its name before the build starts.
- Several: ask on a terminal. Without one, fail and list them.
- None: say what to check. Plugged in, unlocked, trusted, Developer Mode on.
- With no `--device`, use `HOLOCRON_APPLE_DEVICE`, then the only connected device that fits the app.

## Safety

These matter more than any feature here. People keep real data in the apps this installs.

- **Install over, never uninstall.** Never call `devicectl device uninstall`, and never suggest it. It deletes the app's data.
- **A failed build leaves the installed app alone.** On the Mac, copy to a temporary name beside the old app and swap only when the copy is complete. Never delete first.
- **`install` and `open` act on someone's real device,** so without a terminal they need `--yes`. `run build` and `run test:unit` never touch an installed app.
- **A locked device isn't a failure.** The app is installed. Say "Unlock it and open the app."
- **Registering a device** uses one of the account's yearly places, so it needs `--register`. Without it, say why the build can't be signed and name the flag.
- **`--env production` never submits for review,** never releases, and never answers Apple's encryption, privacy or age questions.
- **Keys:** App Store Connect keys arrive as values. Xcode wants a file, so write it to a new private folder (0700, file 0600), delete it in a `finally` and on a signal, and never print it. Nothing goes in the repository.

## The client: `clients/app-store-connect-client`

Made with the `holocron-skill-client` skill.

- **Signing in.** Every request carries a JWT signed with ES256: header `alg`, `kid`, `typ`; payload `iss`, `iat`, `exp`, `aud: "appstoreconnect-v1"`. Apple rejects a token that lasts more than 20 minutes. Use 15, reuse it until 2 minutes before it ends, then sign another. Use Web Crypto, like `github-client`'s `app-auth`. Web Crypto gives an ES256 signature in the form a JWT needs, so don't convert it.
- **The token changes while a client lives.** `createRestClient()` takes one fixed `token`. Either wrap the injected `fetch` to set the header, or let `token` also be a function in `http-client`. Prefer the second. It's a small change that other clients can use, and it goes in its own pull request.
- **Team keys only at first.** Individual keys have a different payload (`sub: "user"`, no `iss`), can't use the provisioning endpoints, and there are reports of Xcode's upload refusing them.
- **Paging.** Lists are JSON:API with `links.next`. Follow it, and only on Apple's own host.
- **Resources, only what phase 4 needs:** apps (find by bundle ID), builds (list, latest build number, processing state), beta groups (list, add a build), App Store versions (find or make the draft, attach a build), and build uploads (read).
- Errors are `ProviderApiError`, with Apple's `errors[].detail` readable in the message.

## The plugin: `plugins/holocron-plugin-apple`

- `auth.ts` reads three values: `HOLOCRON_APP_STORE_CONNECT_KEY_ID`, `HOLOCRON_APP_STORE_CONNECT_ISSUER_ID` and `HOLOCRON_APP_STORE_CONNECT_PRIVATE_KEY`. **The first two phases need none of them,** so the plugin has to load without them, and only `deploy` and the App Store rows of `doctor` ask.
- `shell.ts` runs `xcodebuild`, `xcrun` and `ditto`, always with an argument list and never through a shell. Builds take minutes, so stream their output. The 1Password plugin's `spawnSync` wrapper collects it, which only suits short calls such as listing devices.
- `capabilities/native.ts` implements the interface below.
- Build products go in a folder of their own under the user's cache, one for each repository and app, so two checkouts never share one.
- **Off a Mac,** `run` reports the task as skipped, with the reason, as it does for a task that only runs in CI. `install`, `open` and `deploy` fail and say they need a Mac with Xcode.

```ts
interface Native extends ProviderIdentity {
  readonly key: "native";
  build(app: NativeApp, options: NativeRunOptions): Promise<NativeResult>;
  test(app: NativeApp, options: NativeRunOptions): Promise<NativeResult>;
  listDevices(): Promise<NativeDevice[]>;
  install(app: NativeApp, options: NativeInstallOptions): Promise<NativeResult>;
  open(app: NativeApp, options: NativeRunOptions & { confirm }): Promise<NativeResult>;
  check(apps: readonly NativeApp[]): Promise<NativeCheck[]>;
  release?(app: NativeApp, target: "preview" | "production", options: NativeReleaseOptions): Promise<NativeResult>;
}
```

As built: the **provider chooses the device**, so `install` takes no `device`. "The only connected device that fits the app" needs the app's platform, which the CLI never reads, so `NativeInstallOptions` carries `device` (`--device`), `register`, and two callbacks from the CLI: `choose` (a question for a terminal) and `confirm` (the yes). `check()` backs `doctor native`, and every command returns a `NativeResult` (`ok`, `fail` or `skip`, a message and the commands run).

Nothing in the interface says Apple, so Android could be a second provider later. Don't build for that now.

## Releasing

1. Refuse a checkout with uncommitted changes, unless `--allow-dirty`.
2. Ask App Store Connect for the newest build number and use the next one for the archive only. Change no file.
3. `xcodebuild archive`, then `xcodebuild -exportArchive` with a generated options file whose destination is `upload`. Apple also has an upload API now. Xcode's own upload is less to build and already handles every platform, so start there.
4. Wait until Apple has processed the build, with a limit, and print progress. When time runs out, say the upload worked and how to check again.
5. `preview`: add the build to the internal testing group named in the config. External testers need Apple's review, so that isn't automatic.
6. `production`: attach the build to the draft version, print what is still missing and the link. Stop there.

## Doctor

One row each, read-only: Xcode and its version, the license accepted, `xcodegen` when `generate` uses it, the simulator, every `requires` path, a signing identity, then with keys: the key works, the app exists for that bundle ID, and it has the platforms the config declares. A row that needs a key is a skip when there is none.

## Phases

Each one is its own pull request or more, useful alone, with tests and docs.

1. The `native` capability, `apps` validation, the plugin with `build` and `test`.
2. `install`, `open`, `probe apple devices`, `doctor native`.
3. The client, after the `http-client` change.
4. `deploy` to TestFlight, then the App Store draft.

## Tests

- Stub the process runner and `fetch`. No test needs Xcode, a device or an account, because CI runs on Linux.
- Keep real, cleaned output from `devicectl` and `simctl` as fixtures, with invented names and IDs.
- Cover: two iPads, none, a locked device, an app path with a space, a build that fails halfway, a key file removed after an error and after Ctrl-C, a token that ends between two pages, a failed Mac copy that leaves the old app.
- Two things need a person with a Mac: one install on a real device, and one TestFlight upload. Say plainly in the pull request when they haven't been done.

## Docs

A page each for the client and the plugin, new `install` and `open` pages, additions to `run`, `deploy`, `doctor` and `config`, the environment variables page, `AGENTS.md`, and `docs/agents/architecture/apple-apps.md`.

The CLI counts its capabilities in prose (25 today, twice in `AGENTS.md` and once in `cli/cli/README.md`), so `native` makes that 26 in each place. `CARDINALITY` in `cli/cli/src/plugin/capabilities/capabilities.ts` gets `native: "single"`.

A new capability is also a value of the organization's `holocron_capabilities` property. Someone has to allow `native` there, and `doctor repo` says so until they do.

## Out of scope

Running tests on a Mac in CI, Xcode Cloud, making certificates or profiles, screenshots and store text, prices and in-app purchases, reading reviews, Android.

## Open questions

1. Is `native` the right name for the capability, or `apps`?
2. Should `apps` live in the root config, or should an Xcode app's folder have its own `holocron.config.ts` like the web apps do? The root is proposed because those configs are found through pnpm packages.
3. Does `http-client` take a token function?

## Sources

- [Generating tokens for API requests](https://developer.apple.com/documentation/appstoreconnectapi/generating-tokens-for-api-requests)
- [Build uploads](https://developer.apple.com/documentation/appstoreconnectapi/build-uploads)
- [Upload builds](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/)
