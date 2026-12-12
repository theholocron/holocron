# Icons

Icon sets as SVG sprites and React components.

## What is in this folder

| Package                                           | Version | Published | What it is for                                                                |
| ------------------------------------------------- | ------- | --------- | ----------------------------------------------------------------------------- |
| [`@theholocron/symbolset-icons`](./symbolset-icons) | 2.0.0   | public    | Icon sets as SVG sprites and React components, built from the Symbolset fonts |

It has fifteen sets, one entry each, plus the sprites. Docs: [https://docs.theholocron.dev/holocron/icons/symbolset-icons/](https://docs.theholocron.dev/holocron/icons/symbolset-icons/).

## Licence

The icons are generated from the commercial [Symbolset](https://symbolset.com) fonts (Oak Studios LLC). The maintainer holds the licence and has confirmed that it allows these sets in this repository, and the package is published. Each set's licence ships unchanged in [`symbolset-icons/LICENSES/`](./symbolset-icons/LICENSES) and is what applies, not a summary; read the package's [README](./symbolset-icons/README.md#licence) before you use or pass the icons on. This package is not affiliated with Oak Studios.

## What goes here

Icon packages that use no UI library. The generated sets are committed and are never edited by hand: change the generator and regenerate. The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`icons/` was a separate repository and is now a release group: it releases on its own version line, tagged `icons-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config. 2.0.0 aligned the line with the components and the adapters and changed nothing in the package; see [https://docs.theholocron.dev/holocron/components/migrating-to-2/](https://docs.theholocron.dev/holocron/components/migrating-to-2/).

## Development

```bash
pnpm --filter @theholocron/symbolset-icons run test:storybook
pnpm --filter @theholocron/symbolset-icons run typecheck
pnpm --filter @theholocron/symbolset-icons run build
```

There is no `test:unit` script: the repository's generic unit job installs no browser. The package README lists the generator and benchmark commands.

## Dependencies

None in this repository: it depends on nothing in `components/`, `adapters/` or `themes/`. It peers on `react`.
