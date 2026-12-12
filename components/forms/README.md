# Form Components

A set of Tamagui-based components to handle forms.

## Installation

```bash
pnpm add @theholocron/form-component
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

The configuration needs the `dangerText` theme (the error text) as a sub-theme of `light` and `dark`. The repository's
own configuration, built from its [design tokens](../tokens) by the [Tamagui adapter](../tamagui), is a working
example; it is not published.

## Usage

```tsx
import { NameInput, Relationship, Select } from "@theholocron/form-component";

export function PersonForm() {
  return (
    <>
      <Select label="Pets" options={["Dog", "Cat"]} canCreate onChange={(pet) => console.log(pet)} />
      <NameInput user={{ name: { first: "" } }} onChange={(field, value) => console.log(field, value)} />
      <Relationship
        fields={{ firstName: "", lastName: "", relationship: "" }}
        index={0}
        onChange={(field, value, index) => console.log(index, field, value)}
      />
    </>
  );
}
```

`Select` follows the ARIA combobox pattern with an input that keeps focus: type to filter, arrow keys to walk the
options (wrapping), Enter to pick, Escape to close, and with `canCreate` a "+ Create ..." option. It is uncontrolled
(`defaultValue`, `onChange`). Its other props are Tamagui's `YStack` props, for the layout of the field.

Each component is also a subpath import, for example `@theholocron/form-component/select`.

## Migrating to 2.0

2.0.0 declares the move from Mantine to Tamagui (released across 1.3.0 to 1.7.0) a major. From 1.2.x or earlier: `@mantine/core` and `@mantine/hooks` are no longer peers, `tamagui` `^3` and `@tabler/icons-react` `^3` are peers, and you provide a Tamagui configuration (see `@theholocron/holocron-adapter-tamagui`) in place of `MantineProvider`. `Select` is rebuilt on the ARIA combobox pattern: its props no longer extend Mantine's `ComboboxProps`, they extend `YStackProps`, and the list always opens below the input. From 1.7.0 there is nothing to change. The full guide is at <https://docs.theholocron.dev/holocron/components/migrating-to-2/>.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                         | What it does                                          |
| --------------------------------------------------------------- | ----------------------------------------------------- |
| `pnpm --filter @theholocron/form-component run start:storybook` | Run Storybook on <http://localhost:6006>              |
| `pnpm --filter @theholocron/form-component run test:storybook`  | Run the stories and tests in a browser, with coverage |
| `pnpm --filter @theholocron/form-component run dev`             | Run the development app (`app/`)                      |
| `pnpm --filter @theholocron/form-component run build`           | Build                                                 |
| `pnpm --filter @theholocron/form-component run typecheck`       | Check the types                                       |
