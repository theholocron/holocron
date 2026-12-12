# Icons

The Symbolset icon sets as plain data. The React `Icon` component that draws them is [`components/icon-component`](../components/icon-component).

## What is in this folder

| Package                                             | Version | Published | What it is for                                                                        |
| --------------------------------------------------- | ------- | --------- | ------------------------------------------------------------------------------------- |
| [`@theholocron/symbolset-icons`](./symbolset-icons) | 2.0.0   | public    | The licensed Symbolset sets as plain data: outlines, names and sprites, no UI library |

It has fifteen sets, one entry each, plus the sprites. Docs: [https://docs.theholocron.dev/holocron/icons/symbolset-icons/](https://docs.theholocron.dev/holocron/icons/symbolset-icons/).

## Licence

The icons are generated from the commercial [Symbolset](https://symbolset.com) fonts (Oak Studios LLC). The maintainer holds the licence and has confirmed that it allows these sets in this repository, and the package is published. Each set's licence ships unchanged in [`symbolset-icons/LICENSES/`](./symbolset-icons/LICENSES) and is what applies, not a summary; read the package's [README](./symbolset-icons/README.md#licence) before you use or pass the icons on. This package is not affiliated with Oak Studios.

## What goes here

Icon data that uses no UI library, and no React either. The generated sets are committed and are never edited by hand: change the generator and regenerate. The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`icons/` was a separate repository and is now a release group: it releases on its own version line, tagged `icons-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config. 2.0.0 aligned the line with the components and the adapters and changed nothing in the package; the next release moves the React component out to `components/icon-component`; see [https://docs.theholocron.dev/holocron/components/migrating-to-2/](https://docs.theholocron.dev/holocron/components/migrating-to-2/).

## Development

```bash
pnpm --filter @theholocron/symbolset-icons run test:unit
pnpm --filter @theholocron/symbolset-icons run build
```

The generator's tests run in Node (`test:unit`). The package README lists the other commands.

## Dependencies

It depends on nothing in this repository. `components/icon-component` depends on it.
