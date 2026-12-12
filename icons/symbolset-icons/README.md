# Symbolset Icons

The licensed [Symbolset](https://symbolset.com) icon sets as plain data: each icon's outline, the names of every set and an SVG sprite. It has no UI library and no dependency, so any renderer can draw the icons. For a React component, use [`@theholocron/icon-component`](../icon-component).

> The icons come from the commercial [Symbolset](https://symbolset.com) sets (Oak Studios LLC). Each set's licence ships with the
> package in [`LICENSES/`](./LICENSES); read it before you use or pass on the icons. See [Licence](#licence). This package is not
> affiliated with Oak Studios.

## Installation

```bash
pnpm add @theholocron/symbolset-icons
```

Each set is its own entry, so an application that uses `standard` never loads `pika`:
`air`, `community`, `elements`, `forecast`, `geomicons-squared`, `glyphish-filled`, `glyphish-outlined`, `junior`, `pika`,
`social-circle`, `social-regular`, `standard`, `steedicons`, `symbolicons-block` and `symbolicons-line`.

## Usage

A set exports one outline string per icon (a path in a 2048-unit square, named in PascalCase), the `names` and `aliases`, and the
set's `sprite` as markup. A bundler keeps only the icons you import:

```ts
import { Check, names, sprite } from "@theholocron/symbolset-icons/standard";

// <svg viewBox="0 0 2048 2048"><path d={Check} /></svg>
```

The main entry exports `CANVAS` (2048), `symbolId(set, name)` (`ss-standard-check`, the id of an icon's `<symbol>`) and the
`IconSets` type, which each set's entry extends with its names, so a renderer can type `set` and `name`.
The sprite is also a file, `dist/sprites/<set>.svg`, exported as `@theholocron/symbolset-icons/sprites/<set>.svg`.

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

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                           | What it does                                        |
| ----------------------------------------------------------------- | --------------------------------------------------- |
| `pnpm --filter @theholocron/symbolset-icons run generate`         | Regenerate the sets from the Symbolset download     |
| `pnpm --filter @theholocron/symbolset-icons run generate:fixture` | Rewrite the committed `demo` set from the test font |
| `pnpm --filter @theholocron/symbolset-icons run test:unit`        | Run the generator's tests, with coverage            |
| `pnpm --filter @theholocron/symbolset-icons run build`            | Build                                               |
| `pnpm --filter @theholocron/symbolset-icons run typecheck`        | Check the types                                     |
