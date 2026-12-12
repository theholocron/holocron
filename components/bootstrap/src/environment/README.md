# Environment

Shares the environment the application runs in: the first valid value (`development`, `test`, `staging` or
`production`) of `NEXT_PUBLIC_ENVIRONMENT`, `NODE_ENV` and `ENVIRONMENT`, or `production`.

## Usage

```tsx
import { Environment } from "@theholocron/bootstrap-component";
import type { ReactNode } from "react";

export function App({ children }: { children: ReactNode }) {
  return <Environment.Provider>{children}</Environment.Provider>;
}
```

## Hook

```tsx
import { useEnvironment } from "@theholocron/bootstrap-component";

export function Badge() {
  return <code>{useEnvironment()}</code>;
}
```
