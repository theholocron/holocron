<!-- editorconfig-checker-disable-file -->

# `@theholocron/holocron-plugin-apple`

Apple plugin for [Holocron](../../cli/cli). Implements the `native` capability: it runs Xcode's own command line tools on
this Mac to build and test an Xcode app. It needs no token and makes no network call.

## Install

```bash
pnpm add -D @theholocron/holocron-plugin-apple
```

## Config

```ts
export default defineConfig({
  apps: [
    {
      name: "ios",
      path: "apps/ios",
      kind: "apple",
      apple: { platform: "ios", project: "Example.xcodeproj", scheme: "Example", bundleId: "com.example.app" },
    },
  ],
  providers: { native: "apple" },
});
```

Then:

```bash
holocron run build ios      # builds unsigned for the simulator
holocron run test:unit ios  # runs the scheme's tests
holocron run build ios --dry-run
```

The fields of the `apple` block, what a build touches and where its products go are on the
[plugin's docs page](https://docs.theholocron.dev/holocron/plugins/apple/). The design is spec `tech-apple-apps`.

## Layout

| File                         | What it does                                                               |
| ---------------------------- | -------------------------------------------------------------------------- |
| `src/shell.ts`               | Runs a program with an argument list, no shell; streams or captures output |
| `src/apple-app.ts`           | Checks an app's `apple` block                                              |
| `src/destination.ts`         | The `-destination` and the choice of a simulator from `simctl`'s JSON      |
| `src/xcodebuild.ts`          | The `xcodebuild` arguments and the folder for a build's products           |
| `src/capabilities/native.ts` | The `native` capability                                                    |

Tests inject the runner, so none needs Xcode, a device or an account and all pass on Linux.
