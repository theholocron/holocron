# Themes

The visual layer shared by the components and the docs sites: the design tokens, the brand kit and the Starlight docs theme.

## What is in this folder

| Package                                         | Version | Published | What it is for                                                                                                 |
| ----------------------------------------------- | ------- | --------- | -------------------------------------------------------------------------------------------------------------- |
| [`@theholocron/brand-kit`](./brand-kit)         | 0.0.0   | public    | A typed brand colour set with a WCAG AA contrast check, and a typed, versioned asset-path registry             |
| [`@theholocron/design-tokens`](./design-tokens) | 1.9.0   | public    | The colour schemes and the spacing, radius and type scales of the components, as plain data with no UI library |
| [`@theholocron/docs-theme`](./docs-theme)       | 2.0.2   | public    | Starlight plugin providing the shared docs theme                                                               |

- [`brand-kit/`](./brand-kit) holds the shape of a brand (the `BrandColors` roles, a `defineBrand` helper that checks WCAG AA, a typed asset registry builder) and no brand values. Docs: [https://docs.theholocron.dev/holocron/themes/brand-kit/](https://docs.theholocron.dev/holocron/themes/brand-kit/)
- [`design-tokens/`](./design-tokens) holds colour schemes and the spacing, radius and type scales as plain data, with no UI library. Docs: [https://docs.theholocron.dev/holocron/themes/design-tokens/](https://docs.theholocron.dev/holocron/themes/design-tokens/).
- [`docs-theme/`](./docs-theme) is the Starlight plugin that gives the docs sites their shared look. Docs: [https://docs.theholocron.dev/holocron/themes/docs-theme/](https://docs.theholocron.dev/holocron/themes/docs-theme/).

## What goes here

Colours, scales and theming that more than one site or package shares. Not here: code that imports a UI library to apply them (that is an [adapter](../adapters)), or a component ([`components/`](../components)). The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`themes/` was a separate repository and is now a release group: it releases on its own version line, tagged `themes-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config.

## Development

Run from the repository root after `./.humans/setup.sh`. Use pnpm only:

```bash
pnpm --filter @theholocron/design-tokens run test:unit
pnpm --filter @theholocron/design-tokens run typecheck
pnpm --filter @theholocron/design-tokens run lint:code
pnpm --filter @theholocron/design-tokens run build
```

A test checks that the tokens import no UI library.

## Dependencies

The direction is one way: [`components/`](../components) depend on [`adapters/`](../adapters), which depend on `themes/design-tokens`. The tokens import nothing from them.
