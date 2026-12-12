# Icons Component

Icon sets as SVG sprites and React components, built from the [Symbolset](https://symbolset.com) fonts.

> The icons come from the commercial [Symbolset](https://symbolset.com) sets (Oak Studios LLC). Each set's licence ships with the
> package in [`LICENSES/`](./LICENSES); read it before you use or pass on the icons. See [Licence](#licence). This package is not
> affiliated with Oak Studios.

## Installation

```bash
pnpm add @theholocron/symbolset-icons
```

It expects `react` as a peer dependency. It uses no UI library, so it works under any of the other packages here.
Each set is its own entry, so an application that uses `standard` never loads `pika`:
`air`, `community`, `elements`, `forecast`, `geomicons-squared`, `glyphish-filled`, `glyphish-outlined`, `junior`, `pika`,
`social-circle`, `social-regular`, `standard`, `steedicons`, `symbolicons-block` and `symbolicons-line`.

## Usage

Import the icons you use by name. They are tree-shaken, so only those icons reach your bundle, and each draws itself
(no sprite on the page):

```tsx
import { Check, Heart } from "@theholocron/symbolset-icons/standard";

export function Saved() {
  return (
    <p>
      <Check title="Saved" /> <Heart size={24} />
    </p>
  );
}
```

When the name is data (read from a CMS, a config or a prop), use `<Icon set name>` with the set's sprite. `set` and `name`
are typed with the real names of every set you import:

```tsx
import { Icon, SpriteSheet } from "@theholocron/symbolset-icons";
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

The file is `dist/sprites/<set>.svg` in the package (exported as `@theholocron/symbolset-icons/sprites/<set>.svg`); copy it
to your `public/` folder or import it with your bundler's asset URL.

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

## Regenerating the sets

The generated sets are committed in `src/generated/<set>/`: use them as they are. To regenerate them (a new Symbolset release, a change to the generator), read the Symbolset download, which holds each set as an icon font (`ss-<set>/webfonts/ss-<set>.svg`,
an SVG font, with its `.css` that names the glyphs):

```bash
pnpm --filter @theholocron/symbolset-icons run generate                       # reads $SYMBOLSET_SOURCE, then ~/Downloads/symbolset
pnpm --filter @theholocron/symbolset-icons run generate -- --source <dir> --set standard
```

When a set is added or updated, copy its `license.txt` to `LICENSES/<set>.txt` too. It writes `src/generated/<set>/`, already formatted by Prettier so nothing rewrites it afterwards: `names.ts`, `sprite.ts`, `icons.ts`, `index.ts` and `<set>.svg`. For each glyph
it takes the outline from the font, names it from the stylesheet (`.ss-check:before { content: ... }`), scales it from the
font's `units-per-em` to the 2048 square (fourteen sets are 2048; `pika` is 960) and flips the y axis, because an SVG font
points y up and an SVG points down. Glyphs that no stylesheet class names (the letters and ligature helpers every font
carries) are left out; a class that names a character the font lacks is reported and left out. A few stylesheets
(`glyphish-filled`) write the private-use twin (`U+F50E`) of the astral character the font holds (`U+1F50E`); the generator
tries both. A legacy class for a glyph already named is an alias, kept in `aliases` and not drawn twice.

| Set                 | Icons | Aliases | Notes                                   |
| ------------------- | ----: | ------: | --------------------------------------- |
| `air`               |   264 |       0 |                                         |
| `community`         |   296 |       0 |                                         |
| `elements`          |   100 |       0 |                                         |
| `forecast`          |   100 |       0 |                                         |
| `geomicons-squared` |   225 |       0 |                                         |
| `glyphish-filled`   |   362 |       3 | 143 names found through the twin lookup |
| `glyphish-outlined` |   365 |       0 |                                         |
| `junior`            |   264 |       0 |                                         |
| `pika`              |   504 |       0 | 960 units per em, scaled to 2048        |
| `social-circle`     |    64 |       1 |                                         |
| `social-regular`    |    64 |       1 |                                         |
| `standard`          |   173 |      12 |                                         |
| `steedicons`        |   242 |       0 | `dollarsign` has no glyph in the font   |
| `symbolicons-block` |   567 |       0 | `dollarsign` has no glyph in the font   |
| `symbolicons-line`  |   567 |       0 | `dollarsign` has no glyph in the font   |
| **Total**           |  4157 |         |                                         |

The generator is tested on a font drawn for the tests (`scripts/fixtures/demo-font.ts`), and its output, the `demo` set in
`src/fixtures/demo`, is committed too and is what the tests and the stories use, so they do not depend on which sets are present.
`pnpm run generate:fixture` rewrites it; a test fails when it is stale.

## Sprite or one component per icon?

Both are exported. The default, the one to reach for first, is **one component per icon**: the numbers below favour it for
size and for render time, and the sprite wins only on the weight of the DOM and for names that are data. Measured with
`pnpm run bench` (Vite 8, minified, React external, headless Chromium on a laptop, median of 15 runs; run it for your own numbers).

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

## Licence

The Symbolset sets are commercial, from [Symbolset](https://symbolset.com) (Oak Studios LLC). Each set ships a `license.txt`.
In summary:

- The licence is for **up to five simultaneous users**, all from the same company or household that bought it.
- You **may embed the fonts into software**, websites and mobile apps included. You **may not redistribute or transfer the
  product to end users or third parties through your software, or by any means.**
- You may not copy the product except for backups and the embedding above.
- You may import characters as graphics into a drawing program and modify those graphics. You may not modify, adapt,
  translate or create derivative works of **the licensed font itself** without Symbolset's written consent.
- You may not give, rent or lease the product to third parties or disseminate any part of it through an online service.

The package ships the licence of each set in [`LICENSES/`](./LICENSES) (`LICENSES/<set>.txt`, the `license.txt` that comes with
that set, unchanged). That licence, not this summary, is what applies. The maintainer holds the Symbolset licence, was told of its
"may not redistribute or transfer the Product" clause, and decided to publish the generated icons in this package. Anyone who
uses them is bound by the Symbolset licence for the set they use.

## Version 2.0

2.0.0 changes nothing in this package: it publishes the same entries as 1.8.0 (one per icon set, and the sprites), each set with its licence in `LICENSES/`. The major aligns the version line of the icons with the components and the adapters. See <https://docs.theholocron.dev/holocron/components/migrating-to-2/>.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                          | What it does                                          |
| ---------------------------------------------------------------- | ----------------------------------------------------- |
| `pnpm --filter @theholocron/symbolset-icons run generate`         | Regenerate the sets from the Symbolset download       |
| `pnpm --filter @theholocron/symbolset-icons run generate:fixture` | Rewrite the committed `demo` set from the test font   |
| `pnpm --filter @theholocron/symbolset-icons run bench`            | Measure size and render cost                          |
| `pnpm --filter @theholocron/symbolset-icons run start:storybook`  | Run Storybook on <http://localhost:6006>              |
| `pnpm --filter @theholocron/symbolset-icons run test:storybook`   | Run the stories and tests in a browser, with coverage |
| `pnpm --filter @theholocron/symbolset-icons run build`            | Build                                                 |
| `pnpm --filter @theholocron/symbolset-icons run typecheck`        | Check the types                                       |

The Storybook gallery (Icons / Gallery) lists every icon of every set in `src/generated`, with a search box, and the `demo` set.
