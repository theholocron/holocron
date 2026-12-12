# Location

Looks up the user's position once and shares it. The position is cached in session storage for 15 minutes, so a
`Storage.Provider` must be above it.

## Usage

```tsx
import { Location, Storage } from "@theholocron/bootstrap-component";
import type { ReactNode } from "react";

export function App({ children }: { children: ReactNode }) {
  return (
    <Storage.Provider conf={{ id: "my-app", name: "My App" }}>
      <Location.Provider>{children}</Location.Provider>
    </Storage.Provider>
  );
}
```

## Hook

```tsx
import { useLocation } from "@theholocron/bootstrap-component";

export function Position() {
  const { location, isLoading } = useLocation();

  if (isLoading) return <p>Finding you…</p>;
  if (!location) return <p>Position unavailable</p>;

  return (
    <p>
      {location.latitude}, {location.longitude}
    </p>
  );
}
```
