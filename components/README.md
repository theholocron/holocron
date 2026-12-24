# Components

The Holocron React components, one package per concern, each with its own Storybook tested in a browser.

## What is in this folder

| Package                                               | Version | Published | What it is for                                   |
| ----------------------------------------------------- | ------- | --------- | ------------------------------------------------ |
| [`@theholocron/bootstrap-component`](./bootstrap)     | 2.0.0   | public    | A set of components to bootstrap an application  |
| [`@theholocron/display-component`](./display)         | 2.0.0   | public    | A set of components to display data              |
| [`@theholocron/icon-component`](./icon-component)     | 2.0.0   | public    | The `Icon` component for the Symbolset icons     |
| [`@theholocron/form-component`](./forms)              | 2.0.0   | public    | A component to handle forms                      |
| [`@theholocron/interaction-component`](./interaction) | 2.0.0   | public    | A component to handle interactions               |
| [`@theholocron/page-component`](./page)               | 2.0.0   | public    | A component to display pages                     |
| [`@theholocron/sounds-component`](./sounds)           | 2.1.0   | public    | Click and toggle sounds, off by default          |
| [`@theholocron/theme-component`](./theme-component)   | 2.6.3   | public    | A theme picker and provider, with no scheme data |

Docs: [https://docs.theholocron.dev/holocron/components/overview/](https://docs.theholocron.dev/holocron/components/overview/).

## What goes here

Presentational React components that render from props, with logic in a utils file or a hook beside them (the architecture rules are in [`AGENTS.md`](./AGENTS.md)). Not here: theme code for a UI library (an [adapter](../adapters)), colour values (the [tokens](../themes/design-tokens)) or the icon data ([`icons/`](../icons), which `icon-component` draws). The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`components/` was a separate repository and is now a release group: it releases on its own version line, tagged `components-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config. The 2.0.0 release was a major: it states as breaking the move from Mantine to Tamagui (shipped across 1.3.0 to 1.7.0), now served by the Tamagui adapter and the design tokens. The migration notes are in [https://docs.theholocron.dev/holocron/components/migrating-to-2/](https://docs.theholocron.dev/holocron/components/migrating-to-2/).

## Development

Each package has Storybook scripts instead of a unit-test script:

```bash
pnpm --filter @theholocron/display-component run start:storybook
pnpm --filter @theholocron/display-component run test:storybook
pnpm --filter @theholocron/display-component run typecheck
```

`bootstrap` also has `build:lib`, `dev` and `test:cypress`. Every export needs a TSDoc comment; check with `pnpm exec holocron probe docs coverage`.

## Dependencies

The direction is one way: components depend on [`adapters/`](../adapters), which depend on [`themes/design-tokens`](../themes/design-tokens). Whether each package declares the adapter in its manifest was not verified for this README. `icon-component` depends on [`icons/symbolset-icons`](../icons/symbolset-icons) for the icon data and uses no UI library in its main entry; its `/tamagui` entry takes `tamagui` as an optional peer dependency. `sounds-component` uses no UI library, and `interaction` depends on it for the `sound` prop. They use `@theholocron/*-utils` for logic (`bootstrap`, `display` and `page` list some).
