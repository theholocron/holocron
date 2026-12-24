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

| Export                                                                           | What it is                                                                                  |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `ThemePack`, `ThemePalette`                                                      | A named colour scheme: a `light` and a `dark` palette with the same ten colours each        |
| `DEFAULT_THEME`, `THEME_PACKS`                                                   | The default scheme, and the list of every scheme (add one as `<name>.theme.ts`)             |
| `getThemePack(id, packs?)`                                                       | Finds a scheme by its identifier                                                            |
| `definePack(input)`                                                              | Fills the `contrast`, `success` and `danger` a scheme leaves out, so it needs seven colours |
| `mix`, `contrast`, `readableOn`, `luminance`, `hexToRgb`, `rgbToHex`, `hslToHex` | Small hex-colour and WCAG contrast helpers                                                  |
| `SPACE`, `RADIUS`, `FONT_SIZE`                                                   | The `xs` to `xl` steps of the spacing, corner radius and font size scales, in pixels        |

A palette has `background`, `foreground`, `primary`, `secondary`, `accent`, `muted`, `border`, `contrast`, `success` and
`danger`, as CSS hex colours.

## Packs

The 46 schemes besides the default (19 holiday and 27 everyday) are a separate export, so a consumer that wants only the default does not load them:

```ts
import { generateThemePack, getActiveSeasonalPacks, randomSeed } from "@theholocron/design-tokens";
import { ALL_THEME_PACKS, EVERYDAY_THEMES, HOLIDAY_THEMES } from "@theholocron/design-tokens/packs";

getActiveSeasonalPacks(ALL_THEME_PACKS, new Date()); // the holiday schemes in season today
generateThemePack(randomSeed()); // a readable scheme from a seed; the same seed gives the same scheme
```

| Export                                    | From     | What it is                                                                                        |
| ----------------------------------------- | -------- | ------------------------------------------------------------------------------------------------- |
| `ALL_THEME_PACKS`                         | `/packs` | The default, the holiday schemes and the everyday ones                                            |
| `HOLIDAY_THEMES`, `EVERYDAY_THEMES`       | `/packs` | The 19 seasonal schemes (each with a yearly window) and the 27 that are always available          |
| `generateThemePack(seed)`, `randomSeed()` | the root | A complete, readable scheme from a seed string, and a new seed                                    |
| `getActiveSeasonalPacks(packs, now)`      | the root | The seasonal schemes whose yearly window covers `now`, including a window that wraps the new year |
| `isWithinSeasonalWindow(from, to, m, d)`  | the root | Whether a month and day fall in a window                                                          |

A scheme's `id` is stored in cookies and accounts, so it never changes once shipped; a test pins the list. Whether a scheme in season is free is the consumer's pricing rule: the tokens only say which schemes are in season. To add a scheme, copy `src/packs/example.theme.ts`; the test over every registered scheme holds it to WCAG AA.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                  | What it does                      |
| -------------------------------------------------------- | --------------------------------- |
| `pnpm --filter @theholocron/design-tokens run test:unit` | Run the tests, with coverage      |
| `pnpm --filter @theholocron/design-tokens run build`     | Build `dist/` (what is published) |
| `pnpm --filter @theholocron/design-tokens run typecheck` | Check the types                   |

A scheme may also carry `kind` (`default`, `seasonal` or `custom`), `activeFrom` and `activeTo` (a month and a day, repeating every year) and `isPaid`. All four are optional, so a scheme without them is unchanged. What `isPaid` means is the consumer's rule; the tokens only record it.

`definePack` takes a scheme written with the seven core colours per mode (`background`, `foreground`, `primary`, `secondary`, `accent`, `muted`, `border`) and returns a full `ThemePack`: `success` and `danger` take shared defaults and `contrast` is `#ffffff` or `#000000`, whichever reads better on `primary`. A colour the scheme sets itself is kept.

```ts
import { definePack } from "@theholocron/design-tokens";

const ocean = definePack({ id: "ocean", name: "Ocean", light: {/* seven colours */}, dark: {/* seven colours */} });
```
