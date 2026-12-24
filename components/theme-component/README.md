# @theholocron/theme-component

<!-- holocron:description -->

A theme picker, a provider that applies the chosen colour scheme, and the system light and dark handling, for the components. It holds no scheme data: the schemes come from the design tokens.

<!-- /holocron:description -->

The schemes themselves (`ThemePack`) live in [`@theholocron/design-tokens`](../../themes/design-tokens) (the 46 holiday and
everyday ones in its `/packs` export), and the Tamagui themes are made from them by `buildThemes()` of
[`@theholocron/holocron-adapter-tamagui`](../../adapters/holocron-adapter-tamagui). This package is the part a person
touches: the picker, the provider, the cookie and the scheme of the operating system. It decides nothing about who may
save how many schemes, and it talks to no server.

## Installation

```sh
pnpm add @theholocron/theme-component @theholocron/design-tokens @theholocron/holocron-adapter-tamagui tamagui
```

`react`, `react-dom` and `tamagui` (version 3) are peer dependencies.

## Usage

Build the Tamagui themes from the schemes you offer, once:

```ts
import { defaultConfig } from "@tamagui/config/v5";
import { ALL_THEME_PACKS } from "@theholocron/design-tokens/packs";
import { buildThemes } from "@theholocron/holocron-adapter-tamagui";
import { createTamagui } from "tamagui";

export const config = createTamagui({
  ...defaultConfig,
  themes: { ...defaultConfig.themes, ...buildThemes(ALL_THEME_PACKS) },
});
```

Read the cookie on the server (the `/prefs` entry imports no UI library, so a server component can use it), put the
blocking script in the head, and wrap the page in the provider:

```tsx
import { parsePrefs, parseScheme, PENDING_CSS, systemSchemeScript } from "@theholocron/theme-component/prefs";

const prefs = parsePrefs(cookies.get("my-theme")?.value, ALL_THEME_PACKS);
const hint = parseScheme(cookies.get("my-theme-scheme")?.value);

<head>
  <style>{PENDING_CSS}</style>
  <script dangerouslySetInnerHTML={{ __html: systemSchemeScript(hint) }} />
</head>;

<ThemeProvider
  initialPrefs={prefs}
  packs={ALL_THEME_PACKS}
  schemeCookie="my-theme-scheme"
  systemHint={hint}
  themeCookie="my-theme"
  onChange={(next) => sendToTheAccount(next)}
>
  {children}
</ThemeProvider>;
```

Then place the picker anywhere below the provider. It is controlled, so you pass what it shows and say what a place is
worth:

```tsx
import { getActiveSeasonalPacks } from "@theholocron/design-tokens";
import { ThemePicker, useThemePrefs } from "@theholocron/theme-component";

function Header() {
  const { prefs, update } = useThemePrefs();
  const inSeason = getActiveSeasonalPacks(ALL_THEME_PACKS, new Date());

  return (
    <ThemePicker
      canSave={canSave(prefs)} // your rule: an in-season scheme may be free
      inSeason={inSeason}
      limit={2}
      packs={ALL_THEME_PACKS}
      prefs={prefs}
      slotsUsed={slotsUsed(prefs)}
      onChange={update}
      onSave={update}
    />
  );
}
```

### The system scheme

With the mode set to `system` the server cannot know the colour scheme of the operating system. It renders from the hint
cookie, the scheme this browser last resolved, so a repeat visit paints right. When the hint is missing or wrong, the
blocking script hides the page (`PENDING_CSS`) before first paint and the provider reveals it once it has applied the
real scheme. A timeout of three seconds (`REVEAL_FALLBACK_MS`) reveals it anyway, so a stalled hydration never leaves it
blank.

### The cookie

The name of both cookies is a prop (`themeCookie`, `schemeCookie`; the defaults are `theme` and `theme-scheme`), so an
app keeps the names it has. The preferences cookie is `{ m, s, v }` (mode, selection, saved), URI-encoded JSON, written
for a year. `parsePrefs` and `normalizePrefs` are tolerant: a bad value or an identifier that is not among the schemes
you pass becomes the default, and each saved scheme is kept once.

### A generated scheme

A selection of the form `seed:k3j9x` names a scheme generated from a seed (`generateThemePack()` of the tokens). It is
never registered as a Tamagui theme, so the provider applies it with CSS variables on top of the `default` theme.

## What is in it

| Export                                                          | What it is                                                                    |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `ThemeProvider`, `useThemePrefs`                                | Applies the scheme, keeps the cookie, follows the system; `update`, `replace` |
| `ThemePicker`                                                   | The controlled picker: modes, schemes, shuffle, save                          |
| `parsePrefs`, `serializePrefs`, `normalizePrefs`, `toggleSaved` | The cookie and the validation (also from `/prefs`)                            |
| `resolvePack`, `seedSelection`, `isSeedSelection`               | From a selection to a scheme                                                  |
| `systemSchemeScript`, `PENDING_CSS`, `parseScheme`              | The blocking script and its CSS (also from `/prefs`)                          |
| `useSystemDark`, `useThemeProvider`, `useThemePicker`           | The hooks behind them                                                         |

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                          | What it does                                  |
| ---------------------------------------------------------------- | --------------------------------------------- |
| `pnpm --filter @theholocron/theme-component run test:storybook`  | Run the stories and unit tests, with coverage |
| `pnpm --filter @theholocron/theme-component run start:storybook` | Run Storybook                                 |
| `pnpm --filter @theholocron/theme-component run build`           | Build `dist/` (what is published)             |
| `pnpm --filter @theholocron/theme-component run typecheck`       | Check the types                               |
