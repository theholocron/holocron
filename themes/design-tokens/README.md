# Design Tokens

The colour schemes and the spacing, radius and font-size scales of the components, as plain TypeScript data with no UI
library. Nothing here imports React, Tamagui or any other UI package (a test checks both `package.json` and the source),
so changing the library means rewriting one adapter, not the palettes.

## Installation

```bash
pnpm add @theholocron/design-tokens
```

## Usage

```ts
import { DEFAULT_THEME, getThemePack, RADIUS, SPACE, THEME_PACKS } from "@theholocron/design-tokens";

DEFAULT_THEME.light.primary; // "#228be6"
getThemePack("default")?.dark.background; // "#242424"
SPACE.md; // 16
```

To build a Tamagui configuration from the tokens, use `@theholocron/holocron-adapter-tamagui`,
(published separately), which turns a `ThemePack` into the `themes` of `createTamagui` and the scales into tokens:

```ts
import { config } from "@theholocron/holocron-adapter-tamagui";
```

## What is in it

| Export                         | What it is                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| `ThemePack`, `ThemePalette`    | A named colour scheme: a `light` and a `dark` palette with the same ten colours each |
| `DEFAULT_THEME`, `THEME_PACKS` | The default scheme, and the list of every scheme (add one as `<name>.theme.ts`)      |
| `getThemePack(id, packs?)`     | Finds a scheme by its identifier                                                     |
| `SPACE`, `RADIUS`, `FONT_SIZE` | The `xs` to `xl` steps of the spacing, corner radius and font size scales, in pixels |

A palette has `background`, `foreground`, `primary`, `secondary`, `accent`, `muted`, `border`, `contrast`, `success` and
`danger`, as CSS hex colours.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                  | What it does                      |
| -------------------------------------------------------- | --------------------------------- |
| `pnpm --filter @theholocron/design-tokens run test:unit` | Run the tests, with coverage      |
| `pnpm --filter @theholocron/design-tokens run build`     | Build `dist/` (what is published) |
| `pnpm --filter @theholocron/design-tokens run typecheck` | Check the types                   |
