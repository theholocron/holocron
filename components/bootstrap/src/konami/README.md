# Konami

Shares whether the Konami code (↑ ↑ ↓ ↓ ← → ← → B A) has been entered.

![The Konami code](./konami.jpg)

## Usage

```tsx
import { Konami } from "@theholocron/bootstrap-component";
import type { ReactNode } from "react";

export function App({ children }: { children: ReactNode }) {
  return <Konami.Provider>{children}</Konami.Provider>;
}
```

## Hook

```tsx
import { useKonami } from "@theholocron/bootstrap-component";

export function Secret() {
  return <p>{useKonami() ? "Konami code entered!" : "Enter the Konami code"}</p>;
}
```
