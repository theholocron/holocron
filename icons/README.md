# Icons

The Symbolset icon sets as plain data, and the React `Icon` component that draws them.

## What is in this folder

| Package                                             | Version | Published | What it is for                                                                        |
| --------------------------------------------------- | ------- | --------- | ------------------------------------------------------------------------------------- |
| [`@theholocron/symbolset-icons`](./symbolset-icons) | 2.0.0   | public    | The licensed Symbolset sets as plain data: outlines, names and sprites, no UI library |
| [`@theholocron/icon-component`](./icon-component)   | 2.0.0   | public    | The React `Icon` component, drawn from a sprite or one outline                        |

`symbolset-icons` has fifteen sets, one entry each, plus the sprites; `icon-component` depends on it. Docs: [symbolset-icons](https://docs.theholocron.dev/holocron/icons/symbolset-icons/) and [icon-component](https://docs.theholocron.dev/holocron/icons/icon-component/).

## Licence

The icons are generated from the commercial [Symbolset](https://symbolset.com) fonts (Oak Studios LLC). The maintainer holds the licence and has confirmed that it allows these sets in this repository, and the package is published. Each set's licence ships unchanged in [`symbolset-icons/LICENSES/`](./symbolset-icons/LICENSES) and is what applies, not a summary; read the package's [README](./symbolset-icons/README.md#licence) before you use or pass the icons on. This package is not affiliated with Oak Studios.

## What goes here

Icon packages that use no UI library: the data (`symbolset-icons`, no React either) and the component that draws it (`icon-component`, React only). The generated sets are committed and are never edited by hand: change the generator and regenerate. The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`icons/` was a separate repository and is now a release group: it releases on its own version line, tagged `icons-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config. 2.0.0 aligned the line with the components and the adapters and changed nothing in the package; the next major splits the data (`symbolset-icons`) from the component (`icon-component`); see [https://docs.theholocron.dev/holocron/components/migrating-to-2/](https://docs.theholocron.dev/holocron/components/migrating-to-2/).

## Development

```bash
pnpm --filter @theholocron/symbolset-icons run test:unit
pnpm --filter @theholocron/icon-component run test:storybook
pnpm --filter @theholocron/icon-component run build
```

`symbolset-icons` runs the generator's tests in Node (`test:unit`); `icon-component` runs its tests in a browser (`test:storybook`), which the repository's generic unit job does not install. Each package README lists the other commands.

## Dependencies

`icon-component` depends on `symbolset-icons` (`workspace:^`) and peers on `react`; `symbolset-icons` depends on nothing. Neither depends on `components/`, `adapters/` or `themes/`.
