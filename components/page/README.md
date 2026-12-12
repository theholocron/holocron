# Page Components

Page-level components that compose the display and interaction components.

## Installation

```bash
pnpm add @theholocron/page-component
```

The package expects `react`, `react-dom`, `tamagui` (version 3) and `@tabler/icons-react` as peer dependencies. Wrap
the application in a `TamaguiProvider`:

```tsx
import type { ReactNode } from "react";
import { TamaguiProvider } from "tamagui";

import { tamaguiConfig } from "./tamagui.config";

export function Root({ children }: { children: ReactNode }) {
  return <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>;
}
```

The configuration needs what the components it uses need: the themes `primary`, `success`, `danger`, `primaryText` and
`dangerText` and the space tokens `sm`, `md` and `xl`. The repository's own configuration, built from its
[design tokens](../tokens) by the [Tamagui adapter](../tamagui), is a working example; it is not published.

## Usage

```tsx
import { ListingPage } from "@theholocron/page-component";

export function Team() {
  return <ListingPage who="Ada" users={[{ name: "Eleanor Sanchez" }]} onAdd={async () => console.log("add")} />;
}
```

`ListingPage` renders a greeting, an add button and the listing, and has loading (`isLoading`), error (`error`) and
empty (`users={[]}`) states.

## Migrating to 2.0

2.0.0 declares the move from Mantine to Tamagui (released across 1.3.0 to 1.7.0) a major. From 1.2.x or earlier: `@mantine/core` and `@mantine/hooks` are no longer peers, `tamagui` `^3` and `@tabler/icons-react` `^3` are peers, and you provide a Tamagui configuration (see `@theholocron/holocron-adapter-tamagui`) in place of `MantineProvider`. `ListingPage` keeps its props and test ids, and its loading, error and empty states are drawn with Tamagui stacks. From 1.7.0 there is nothing to change. The full guide is at <https://docs.theholocron.dev/holocron/components/migrating-to-2/>.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                         | What it does                                          |
| --------------------------------------------------------------- | ----------------------------------------------------- |
| `pnpm --filter @theholocron/page-component run start:storybook` | Run Storybook on <http://localhost:6006>              |
| `pnpm --filter @theholocron/page-component run test:storybook`  | Run the stories and tests in a browser, with coverage |
| `pnpm --filter @theholocron/page-component run dev`             | Run the development app (`app/`)                      |
| `pnpm --filter @theholocron/page-component run build`           | Build                                                 |
| `pnpm --filter @theholocron/page-component run typecheck`       | Check the types                                       |

Stories and tests resolve the sibling `display` and `interaction` packages from source. Type checking reads their built
types, so build the workspace (`pnpm build`) first.
