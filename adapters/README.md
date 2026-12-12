# Adapters

One package per UI library, each turning the design tokens into that library's configuration.

## What is in this folder

| Package                                                               | Version | Published | What it is for                                                                                                                         |
| --------------------------------------------------------------------- | ------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [`@theholocron/holocron-adapter-tamagui`](./holocron-adapter-tamagui) | 2.0.0   | public    | Turns the Holocron design tokens into a Tamagui configuration: createTamagui, the themes, a provider and the Vite define Tamagui needs |

It builds a `createTamagui` configuration, the themes and a provider from the tokens. Docs: [https://docs.theholocron.dev/holocron/adapters/holocron-adapter-tamagui/](https://docs.theholocron.dev/holocron/adapters/holocron-adapter-tamagui/).

## What goes here

An adapter for one UI library, named `holocron-adapter-<library>`. Library code lives only in its adapter and colours live only in the [tokens](../themes/design-tokens). The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`adapters/` was a separate repository and is now a release group: it releases on its own version line, tagged `adapters-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config.

## Development

Run from the repository root after `./.humans/setup.sh`. Use pnpm only:

```bash
pnpm --filter @theholocron/holocron-adapter-tamagui run test:unit
pnpm --filter @theholocron/holocron-adapter-tamagui run typecheck
pnpm --filter @theholocron/holocron-adapter-tamagui run lint:code
pnpm --filter @theholocron/holocron-adapter-tamagui run build
```

In the workspace `exports` point at `src/`, so Storybook, Vitest and the demo apps need no build first.

## Dependencies

[`components/`](../components) depend on adapters, adapters on [`themes/design-tokens`](../themes/design-tokens); an adapter never imports from `components/`. The package peers on `react` and `tamagui`.
