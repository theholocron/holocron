# Loading

Shares a loading state. While it is on, `loader` is rendered in place of the children.

## Usage

```tsx
import { Loading } from "@theholocron/bootstrap-component";
import type { ReactNode } from "react";

export function App({ children }: { children: ReactNode }) {
  return <Loading.Provider loader={<p role="status">Loading…</p>}>{children}</Loading.Provider>;
}
```

## Hook

```tsx
import { useLoading } from "@theholocron/bootstrap-component";

export function Reload() {
  const { setLoading } = useLoading();

  return (
    <button type="button" onClick={() => setLoading?.(true)}>
      Reload
    </button>
  );
}
```
