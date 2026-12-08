<!-- alex disable failed -->

# tsdown Config

Shared [tsdown](https://tsdown.dev) configurations for `@theholocron` packages.

## Installation

```bash
pnpm add -D @theholocron/tsdown-config tsdown
```

## Presets

### `library` — published ESM library

Single entry point (`src/index.ts`), generates `.d.ts` type declarations, does not bundle `@theholocron/*` peers.

After every successful build it also fails if an emitted `.js`/`.mjs`/`.cjs` file in `outDir` is over 512KB. That is the symptom of a dependency that failed to externalize (`deps.neverBundle` misconfigured, or a tsdown/rolldown regression), which inlines the whole tree ([holocron#762](https://github.com/theholocron/holocron/issues/762)). A caller's own `onSuccess` still runs, after the check.

It also fails the build if `package.json` names a file in `exports`, `main`, `module` or `types` that the build did not write (a path with a `*` and `./package.json` are skipped). Such a package installs and then cannot be imported ([holocron#3136](https://github.com/theholocron/holocron/issues/3136)): six utils named `dist/index.js` while the build wrote `dist/index.mjs`.

A package that inlines other code on purpose passes its own limit as the second argument, `library(options, { maxBundleBytes })`: set it a little above the package's real size, so the check still catches a dependency inlined by mistake (that adds megabytes) without failing every feature the package grows by. `apps/sentinel`, which inlines three workspace packages, does.

```ts
// tsdown.config.ts
export { default } from "@theholocron/tsdown-config/presets/library";
```

To customise entry points or other options, use the `library()` factory:

```ts
// tsdown.config.ts
import { library } from "@theholocron/tsdown-config/presets/library";

export default library({
  entry: ["src/index.ts", "src/capabilities/index.ts"],
});
```

### `cli` — CLI binary

Single entry point (`src/cli.ts`), no type declarations (binaries don't need them), sourcemap enabled, injects `#!/usr/bin/env node` shebang so the output is directly executable.

```ts
// tsdown.config.ts
export { default } from "@theholocron/tsdown-config/presets/cli";
```

To customise the entry point or other options, use the `cli()` factory:

```ts
// tsdown.config.ts
import { cli } from "@theholocron/tsdown-config/presets/cli";

export default cli({
  entry: ["src/my-cli.ts"],
});
```

### `cli` — CLI binary

Single entry point (`src/cli.ts`), no type declarations (binaries don't need them), sourcemap enabled, injects `#!/usr/bin/env node` shebang so the output is directly executable.

```ts
// tsdown.config.ts
export { default } from "@theholocron/tsdown-config/presets/cli";
```

To customise the entry point or other options, use the `cli()` factory:

```ts
// tsdown.config.ts
import { cli } from "@theholocron/tsdown-config/presets/cli";

export default cli({
  entry: ["src/my-cli.ts"],
});
```
