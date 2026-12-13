# Interaction Components

Components for adding and removing things.

## Installation

```bash
pnpm add @theholocron/interaction-component
```

The package expects `react`, `react-dom`, `tamagui` (version 3) and `@tabler/icons-react` as peer dependencies. Create
a Tamagui configuration once and wrap the application in a `TamaguiProvider`:

```tsx
import { TamaguiProvider } from "tamagui";
import type { ReactNode } from "react";

import { tamaguiConfig } from "./tamagui.config";

export function Root({ children }: { children: ReactNode }) {
  return <TamaguiProvider config={tamaguiConfig}>{children}</TamaguiProvider>;
}
```

The components name only themes and tokens, never colours, so the configuration must have:

- the themes `primary`, `success` and `danger` (a filled control in that colour, with readable text on it) and `dangerText` (the colour as text on the page, for a quiet button), as
  sub-themes of `light` and `dark`;
- the space tokens `sm` and `md`.

The repository's own configuration, built from its [design tokens](../tokens) by the [Tamagui adapter](../tamagui), is
a working example; it is not published.

## Usage

```tsx
import { AddAdditional, AddButton } from "@theholocron/interaction-component";
import { Input } from "tamagui";

export function Emails({ save }: { save: () => Promise<void> }) {
  return (
    <>
      <AddAdditional>{(id) => <Input aria-label={`Email ${id + 1}`} flex={1} name={`email-${id}`} />}</AddAdditional>
      <AddButton onClick={save} onError={(error) => console.error(error.message)}>
        Save
      </AddButton>
    </>
  );
}
```

The props of each component are Tamagui's: `AddRow` and `AddButton` take a `Button`'s props (`variant` is `"outlined"` or
`"quiet"`, an icon is `icon`, a full-width button is `width="100%"`), `DeleteRow` takes an `XStack`'s and
`AddAdditional` a `YStack`'s (`alignItems`, `gap`, `flexWrap`).

`AddButton`, `AddRow` and `DeleteRow` also take `sound`, the name of a click sound such as `"ps5-snappy"`. It plays only
under an enabled `SoundProvider` from [`@theholocron/sounds-component`](../sounds), never when the user asks for reduced
motion, and the sound library is an optional peer (`button-sounds`).

## Components

| Export          | What it is                                                |
| --------------- | --------------------------------------------------------- |
| `AddAdditional` | A list of rows the user can grow and shrink               |
| `AddButton`     | A button that runs an async action and shows its progress |
| `AddRow`        | A button that asks the parent to add a row                |
| `DeleteRow`     | A row of content with a button that removes it            |

## Migrating to 2.0

2.0.0 declares the move from Mantine to Tamagui (released across 1.3.0 to 1.7.0) a major. From 1.2.x or earlier: `@mantine/core` and `@mantine/hooks` are no longer peers, `tamagui` `^3` and `@tabler/icons-react` `^3` are peers, and you provide a Tamagui configuration (see `@theholocron/holocron-adapter-tamagui`) in place of `MantineProvider`. `AddRow` and `AddButton` take Tamagui's `ButtonProps` (`variant` is `"outlined"` or `"quiet"`, `leftSection` is `icon`, `fullWidth` is `width="100%"`, `loading` is gone), and `DeleteRow` and `AddAdditional` take Tamagui's stack props. From 1.7.0 there is nothing to change. The full guide is at <https://docs.theholocron.dev/holocron/components/migrating-to-2/>.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                                | What it does                                          |
| ---------------------------------------------------------------------- | ----------------------------------------------------- |
| `pnpm --filter @theholocron/interaction-component run start:storybook` | Run Storybook on <http://localhost:6006>              |
| `pnpm --filter @theholocron/interaction-component run test:storybook`  | Run the stories and tests in a browser, with coverage |
| `pnpm --filter @theholocron/interaction-component run dev`             | Run the development app (`app/`)                      |
| `pnpm --filter @theholocron/interaction-component run build`           | Build                                                 |
| `pnpm --filter @theholocron/interaction-component run typecheck`       | Check the types                                       |
