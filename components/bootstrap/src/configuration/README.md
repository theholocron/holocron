# Configuration

Shares the application's configuration. A missing `slug` or `title` is filled in.

## Usage

```tsx
import { Configuration } from "@theholocron/bootstrap-component";
import type { ReactNode } from "react";

const conf = { application: { id: "my-app", name: "My App", version: "1.0.0" } };

export function App({ children }: { children: ReactNode }) {
  return <Configuration.Provider conf={conf}>{children}</Configuration.Provider>;
}
```

## Hook

```tsx
import { useConfiguration } from "@theholocron/bootstrap-component";

export function Title() {
  const { application } = useConfiguration();

  return <h1>{application.title}</h1>;
}
```
