# Bootstrap

A set of components to bootstrap an application.

## Installation

```bash
pnpm add @theholocron/bootstrap-component
```

The package expects `react` and `react-dom` as peer dependencies.

## Usage

```tsx
import { Bootstrap } from "@theholocron/bootstrap-component";
import type { ReactNode } from "react";

const conf = { application: { id: "my-app", name: "My App" } };

export function Root({ children }: { children: ReactNode }) {
  return (
    <Bootstrap conf={conf} loader={<p role="status">Loading…</p>}>
      {children}
    </Bootstrap>
  );
}
```

`Bootstrap` nests the providers below, so render it once at the root of the application.

## Modules

| Module                             | Hook               | What it shares                      |
| ---------------------------------- | ------------------ | ----------------------------------- |
| [Configuration](src/configuration) | `useConfiguration` | The application's configuration     |
| [Environment](src/environment)     | `useEnvironment`   | The environment it runs in          |
| [Storage](src/storage)             | `useStorage`       | A session store                     |
| [Loading](src/loading)             | `useLoading`       | A loading state, with a loader      |
| [Location](src/location)           | `useLocation`      | The user's position                 |
| [Konami](src/konami)               | `useKonami`        | Whether the Konami code was entered |
| [FullStory](src/fullstory)         | `useFullStory`     | Session recording, after consent    |

`FullStory` is off unless `Bootstrap` gets a `fullstory` prop (or you render `FullStory.Provider` yourself, below `Environment`), and it needs the optional peer `@fullstory/browser`.

Each module is also a subpath import, for example `@theholocron/bootstrap-component/loading`.

## Migrating to 2.0

2.0.0 declares the move from Mantine to Tamagui (released across 1.3.0 to 1.7.0) a major. The published library never depended on a UI library, so its peers are unchanged; only the demo app (`app/`, `page/`) changed, and its login form now uses Tamagui's `Label` and `Input`, without Mantine's show or hide button on the password. From 1.7.0 there is nothing to change. The full guide is at <https://docs.theholocron.dev/holocron/components/migrating-to-2/>.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                                              | What it does                                          |
| -------------------------------------------------------------------- | ----------------------------------------------------- |
| `pnpm --filter @theholocron/bootstrap-component run start:storybook` | Run Storybook on <http://localhost:6006>              |
| `pnpm --filter @theholocron/bootstrap-component run test:storybook`  | Run the stories and tests in a browser, with coverage |
| `pnpm --filter @theholocron/bootstrap-component run dev`             | Run the development app (`app/`)                      |
| `pnpm --filter @theholocron/bootstrap-component run build`           | Build                                                 |
| `pnpm --filter @theholocron/bootstrap-component run typecheck`       | Check the types                                       |
