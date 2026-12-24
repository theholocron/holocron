# Icon Component

The `Icon` component for the [Symbolset](https://symbolset.com) icon sets of [`@theholocron/symbolset-icons`](../symbolset-icons), in React. It draws an icon from a sprite or from one outline, uses no UI library, and takes the text colour, so it works under Tamagui or any other. Optional [`/tamagui`](#tamagui-tokens) and [`/native`](#react-native) entries take Tamagui tokens and draw for React Native.

> The icons come from the commercial Symbolset sets (Oak Studios LLC); their licence ships with `@theholocron/symbolset-icons`, which this package installs. See its [Licence](../symbolset-icons/README.md#licence). This package is not affiliated with Oak Studios.

## Installation

```bash
pnpm add @theholocron/icon-component @theholocron/symbolset-icons
```

It expects `react` as a peer dependency (and, optionally, `tamagui` for the `/tamagui` entry, `react-native` and `react-native-svg` for the `/native` entry). The sets are imported from `@theholocron/symbolset-icons`, so only the sets you import reach your bundle.

## Usage

One component per icon: pass the icon's outline to `makeIcon`. A bundler keeps only the icons you import, and each draws itself (no sprite on the page):

```tsx
import { makeIcon } from "@theholocron/icon-component";
import { Check, Heart } from "@theholocron/symbolset-icons/standard";

const CheckIcon = makeIcon("check", Check);
const HeartIcon = makeIcon("heart", Heart);

export function Saved() {
  return (
    <p>
      <CheckIcon title="Saved" /> <HeartIcon size={24} />
    </p>
  );
}
```

When the name is data (read from a CMS, a config or a prop), use `<Icon set name>` with the set's sprite. `set` and `name`
are typed with the real names of every set you import:

```tsx
import { Icon, SpriteSheet } from "@theholocron/icon-component";
import { sprite } from "@theholocron/symbolset-icons/standard";

export function Root() {
  return (
    <>
      <SpriteSheet sprite={sprite} /> {/* once, near the root */}
      <Icon set="standard" name="check" size={24} title="Saved" />
    </>
  );
}
```

Or serve the sprite as a cached file instead of putting it in the JavaScript (it must be on the page's own origin):

```tsx
<Icon set="standard" name="check" spriteUrl="/sprites/standard.svg" />
```

The file is `@theholocron/symbolset-icons/sprites/<set>.svg`; copy it to your `public/` folder or import it with your bundler's asset URL.

### Props

| Prop                       | What it does                                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `size`                     | Width and height: a number is pixels, a string is a CSS length. Default `1em`, the size of the text.        |
| `title`                    | Names the icon: it becomes the `<title>` and the accessible name. Without a name the icon is `aria-hidden`. |
| `aria-label`               | Names the icon without a `<title>` (so no hover tooltip).                                                   |
| `set`, `name`, `spriteUrl` | `<Icon>` only: which symbol to draw, and where the sprite file is (omit it for an inline sprite).           |
| any SVG prop               | `className`, `style`, `onClick`, ... reach the `<svg>`.                                                     |

Icons use `fill="currentColor"`, so they take the text colour; set `color` on the icon or a parent. Every icon is drawn on a
2048-unit square (`viewBox="0 0 2048 2048"`), the same in every set.

### Accessibility

An icon is `aria-hidden` and `focusable="false"` unless something names it (`title`, `aria-label` or `aria-labelledby`), in
which case it is `role="img"` with that name. Put the meaning in text beside a decorative icon, or name the icon; an icon that
is the only content of a button needs a name on the button.

## Tamagui tokens

The main entry imports no UI library. Under Tamagui, add the optional `tamagui` entry, which takes theme and size tokens:

```bash
pnpm add tamagui
```

`tamagui` is an optional peer dependency (`^3`): only an application that imports `@theholocron/icon-component/tamagui` needs it, and the main entry (`@theholocron/icon-component`) is unchanged and has no Tamagui import. Render the icon under a `TamaguiProvider`.

```tsx
import { makeTamaguiIcon, TamaguiIcon } from "@theholocron/icon-component/tamagui";
import { Check } from "@theholocron/symbolset-icons/standard";

const CheckIcon = makeTamaguiIcon("check", Check);

export const Saved = () => <CheckIcon color="$color10" size="$4" title="Saved" />;
export const Named = () => <TamaguiIcon set="standard" name="check" color="$color10" size="$4" />;
```

`makeTamaguiIcon(name, outline)` is the twin of `makeIcon`, and `TamaguiIcon` of `Icon`; both draw through the plain icon, so the SVG and every other prop, `title` and the decorative `aria-hidden` default included, are the same.

| Prop    | Takes                                                                                                                              |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `color` | A theme key as a token (`"$color10"`), read in the current theme with `useTheme`, so it follows light and dark; or any CSS colour. |
| `size`  | A size token (`"$4"`, resolved to its pixels through `getTokens`); a number of pixels; or any CSS length.                          |

A token that the theme or the config does not have leaves the icon in the text colour and at `1em`, rather than a broken value.

## React Native

The main entry draws a DOM `<svg>`, which React Native does not have. For a React Native app, add the optional `native` entry, which draws with [`react-native-svg`](https://github.com/software-mansion/react-native-svg):

```bash
pnpm add react-native-svg
```

`react-native` and `react-native-svg` are optional peer dependencies: only an application that imports `@theholocron/icon-component/native` needs them, and the main entry has no React Native import.

```tsx
import { makeIcon } from "@theholocron/icon-component/native";
import { Check } from "@theholocron/symbolset-icons/standard";

const CheckIcon = makeIcon("check", Check);

export const Saved = () => <CheckIcon color="#0a7" size={32} title="Saved" />;
```

`makeIcon(name, outline)` is the same call as the main entry's, and the icon is drawn in the same 2048-unit square (`viewBox="0 0 2048 2048"`). There is no native `<Icon set name>`: it needs a sprite in the DOM, so import the icons you use and make one component of each.

| Prop                 | What it does                                                                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`               | Width and height in density-independent pixels. Default `24`, because React Native has no `1em`.                                                                     |
| `color`              | The colour of the icon. React Native has no inherited text colour, so pass the colour of the text around it; the default is `react-native-svg`'s own, a dark colour. |
| `title`              | Names the icon for VoiceOver and TalkBack. The same as `accessibilityLabel`, which wins when both are set.                                                           |
| `accessibilityLabel` | Names the icon.                                                                                                                                                      |
| any `Svg` prop       | `style`, `testID`, ... reach the `<Svg>`.                                                                                                                            |

Accessibility: an icon with a name is one accessible image (`accessible`, `accessibilityRole="image"`) with that name; any other is decoration and is hidden from assistive technology on iOS (`accessibilityElementsHidden`) and on Android (`importantForAccessibility="no-hide-descendants"`). The package's tests render against a stand-in for `react-native-svg`, so they do not run on a device.

## Sprite or one component per icon?

The two ways to draw an icon. The one to reach for first is **one component per icon** (`makeIcon(name, outline)`): the numbers below favour it for
size and for render time, and the sprite wins only on the weight of the DOM and for names that are data. Measured with a benchmark that lived in this package before the split (Vite 8, minified, React external, headless Chromium on a laptop, median of 15 runs; measure your own application for your own numbers).

**Bundle size**, `standard` (173 icons), KB:

| What the application ships                 |  min | gzip | brotli |
| ------------------------------------------ | ---: | ---: | -----: |
| per-icon components, 3 icons               |  2.6 |  1.1 |    1.0 |
| per-icon components, 10 icons              |  5.5 |  2.1 |    1.8 |
| per-icon components, 30 icons              | 12.6 |  4.3 |    3.6 |
| per-icon components, 60 icons              | 24.1 |  7.5 |    6.3 |
| per-icon components, all 173 icons         | 65.5 | 16.9 |   14.0 |
| inline sprite (the whole set), any icons   | 68.1 | 16.4 |   13.7 |
| external sprite: JavaScript for `<Icon>`   |  1.6 |  0.7 |    0.7 |
| external sprite: the cached `standard.svg` | 66.2 | 15.4 |   13.1 |
| all 15 sets, every sprite                  | 2899 |  849 |    664 |
| all 15 sets, every icon as a component     | 2749 |  861 |    671 |

An inline sprite costs the whole set whatever you use; a component costs about 0.1 KB gzip per icon, so the two meet near
the whole set (about 170 of 173 icons, and brotli puts them level there). An external sprite costs no JavaScript and is fetched once and cached, but every page
of the application downloads the whole file the first time.

**Render**, 1000 and 3000 icons of `standard` in one tree (React 19, `createRoot`), ms:

| Icons | Mode               | Commit | First paint | Re-render | DOM nodes | Markup KB |
| ----: | ------------------ | -----: | ----------: | --------: | --------: | --------: |
|  1000 | inline sprite      |   15.4 |        18.9 |       5.4 |      2348 |       252 |
|  1000 | external sprite    |   17.0 |        27.9 |       5.8 |      2001 |       195 |
|  1000 | per-icon component |   11.9 |        17.8 |       3.8 |      2001 |       470 |
|  3000 | inline sprite      |   31.3 |        41.7 |      14.0 |      6348 |       621 |
|  3000 | external sprite    |   33.7 |        67.4 |      13.9 |      6001 |       586 |
|  3000 | per-icon component |   20.6 |        26.9 |       9.1 |      6001 |      1410 |

(An inline sprite's extra nodes are the set's 173 `<symbol>` elements. The external sprite's first paint includes fetching
the file, uncached, from localhost.) Reading it:

- A component commits and re-renders a quarter to a third faster than a `<use>`, because the browser does not resolve a reference
  into a shadow tree for each instance. First paint is the same within a frame.
- A component repeats its outline in every instance: more than twice the markup (and so the DOM memory) of a `<use>` at 3000 icons.
  That is the one place the sprite wins; a page with thousands of icons is rare.
- A sprite is needed when the name is not known when you build (`<Icon name={item.icon}>`): a bundler cannot tree-shake a
  string. The set's cost is then fixed (16 KB gzip for `standard`, as little as 0.7 KB with `spriteUrl`).

**Delivering the sprite.** Inline (`<SpriteSheet>`) is plain markup, so it server-renders and hydrates with no mismatch, and
it works across origins and in email or print. An external `<use href="/file.svg#id">` needs the file on the page's origin
(browsers refuse a cross-origin `<use>`), and draws nothing until the file arrives, but it keeps 15 KB out of the JavaScript and caches across pages.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                         | What it does                                          |
| --------------------------------------------------------------- | ----------------------------------------------------- |
| `pnpm --filter @theholocron/icon-component run start:storybook` | Run Storybook on <http://localhost:6006>              |
| `pnpm --filter @theholocron/icon-component run test:storybook`  | Run the stories and tests in a browser, with coverage |
| `pnpm --filter @theholocron/icon-component run build`           | Build                                                 |
| `pnpm --filter @theholocron/icon-component run typecheck`       | Check the types                                       |
