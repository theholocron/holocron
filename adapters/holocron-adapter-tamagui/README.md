# Holocron Tamagui Adapter

The one place the [design tokens](https://www.npmjs.com/package/@theholocron/design-tokens) meet [Tamagui](https://tamagui.dev):
it turns a colour scheme and the spacing and radius scales into a `createTamagui` configuration, and gives you a
provider and the Vite `define` Tamagui needs in a browser. The Holocron components (`@theholocron/*-component`) import
only from `tamagui` and name themes and tokens, never colours, so this is what you swap if you leave Tamagui.

## Installation

```bash
pnpm add @theholocron/holocron-adapter-tamagui @theholocron/design-tokens tamagui
```

The package expects `react` and `tamagui` (version 3) as peer dependencies.

## Usage

The ready-made configuration and provider, built from the default colour scheme:

```tsx
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import type { ReactNode } from "react";

export function Root({ children }: { children: ReactNode }) {
  return <Provider defaultTheme="light">{children}</Provider>;
}
```

Your own configuration from your own scheme, with `buildThemes()` and the scales:

```ts
import { defaultConfig } from "@tamagui/config/v5";
import { RADIUS, SPACE, type ThemePack } from "@theholocron/design-tokens";
import { buildThemes } from "@theholocron/holocron-adapter-tamagui";
import { createTamagui } from "tamagui";

const pack: ThemePack = { id: "mine", name: "Mine", light: {/* ten colours */}, dark: {/* ten colours */} };

export const config = createTamagui({
  ...defaultConfig,
  themes: {
    ...defaultConfig.themes,
    ...buildThemes(pack, { dark: defaultConfig.themes.dark, light: defaultConfig.themes.light }),
  },
  tokens: {
    ...defaultConfig.tokens,
    radius: { ...defaultConfig.tokens.radius, ...RADIUS },
    space: { ...defaultConfig.tokens.space, ...SPACE },
  },
});
```

A Vite config (Storybook, Vitest in a browser, a dev app) needs Tamagui's `process.env` constants defined:

```ts
import { tamaguiDefine } from "@theholocron/holocron-adapter-tamagui/vite";

export default defineConfig({ define: tamaguiDefine });
```

## What the components expect

Any configuration the Holocron components run under needs:

- the themes `primary`, `success`, `danger`, `primaryText`, `dangerText` and `brand` as sub-themes of `light` and `dark`
  (`buildThemes()` makes them: the first three are a filled control with the palette's `contrast` text, the two `Text`
  ones are the colour as text on the page background, and `brand` is what Tamagui's checked checkbox switches to);
- the space tokens `sm`, `md` and `xl` and the radius tokens `sm` and `md`.

## Version 2.0

2.0.0 changes nothing in this package: it publishes the same export layout as 1.7.0 (`.` and `./vite`, built to `dist/`). The major aligns the version line of the adapters with the components, which declare the move from Mantine to Tamagui a major. See <https://docs.theholocron.dev/holocron/components/migrating-to-2/>.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                             | What it does                      |
| ------------------------------------------------------------------- | --------------------------------- |
| `pnpm --filter @theholocron/holocron-adapter-tamagui run test:unit` | Run the tests, with coverage      |
| `pnpm --filter @theholocron/holocron-adapter-tamagui run build`     | Build `dist/` (what is published) |
| `pnpm --filter @theholocron/holocron-adapter-tamagui run typecheck` | Check the types                   |
