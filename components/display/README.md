# Display Components

A set of components to display data.

## Installation

```bash
pnpm add @theholocron/display-component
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

The components name only themes and tokens, never colours, so the configuration must have the theme `primaryText`
(a link-coloured text on the page background, as a sub-theme of `light` and `dark`) and the space tokens `md` and
`xl`. The repository's own configuration, built from its [design tokens](../tokens) by the
[Tamagui adapter](../tamagui), is a working example; it is not published.

## Usage

```tsx
import { IconSun } from "@tabler/icons-react";
import { Greeting, Listing, Rando } from "@theholocron/display-component";

export function People() {
  return (
    <>
      <Greeting icon={IconSun} when="Morning" who="Ada" />
      <Listing component={Rando} data={[{ location: "1111 Sunset Blvd.", name: "Eleanor Sanchez" }]} noun="person" />
    </>
  );
}
```

The props are Tamagui's where a component takes layout: `Rando`'s `component` is a tag name (`"a"` by default) or a
component such as a router's `Link`, which is given the row's props.

## Components

| Export                             | What it is                                                           |
| ---------------------------------- | -------------------------------------------------------------------- |
| `Greeting`                         | A greeting for a person, with an optional icon                       |
| `Listing`                          | A count and a list of items, each drawn by the component you give it |
| `Pet`, `PetIcon`                   | A pet's name and icon (cat or dog)                                   |
| `Rando`                            | A row for one person, inside a link                                  |
| `RelatedNames`                     | Related people's names, with a button to show them all               |
| `TimeOfDayIcon`, `useGetTimeOfDay` | The icon and the name of the part of the day                         |

## Migrating to 2.0

2.0.0 declares the move from Mantine to Tamagui (released across 1.3.0 to 1.7.0) a major. From 1.2.x or earlier: `@mantine/core` and `@mantine/hooks` are no longer peers, `tamagui` `^3` and `@tabler/icons-react` `^3` are peers, and you provide a Tamagui configuration (see `@theholocron/holocron-adapter-tamagui`) in place of `MantineProvider`. `Rando`'s `component` prop is a tag name or a component given the row's props, its avatar is an initials box, and the configuration needs the `primaryText` theme and the `md` and `xl` space tokens. From 1.7.0 there is nothing to change. The full guide is at <https://docs.theholocron.dev/holocron/components/migrating-to-2/>.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                            | What it does                                          |
| ------------------------------------------------------------------ | ----------------------------------------------------- |
| `pnpm --filter @theholocron/display-component run start:storybook` | Run Storybook on <http://localhost:6006>              |
| `pnpm --filter @theholocron/display-component run test:storybook`  | Run the stories and tests in a browser, with coverage |
| `pnpm --filter @theholocron/display-component run dev`             | Run the development app (`app/`)                      |
| `pnpm --filter @theholocron/display-component run build`           | Build                                                 |
| `pnpm --filter @theholocron/display-component run typecheck`       | Check the types                                       |
