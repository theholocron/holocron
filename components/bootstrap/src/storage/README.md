# Browser Storage

Shares a session store (`window.sessionStorage`) for the application.

## Usage

```tsx
import { Storage } from "@theholocron/bootstrap-component";
import type { ReactNode } from "react";

export function App({ children }: { children: ReactNode }) {
  return <Storage.Provider conf={{ id: "my-app", name: "My App" }}>{children}</Storage.Provider>;
}
```

## Hook

```tsx
import { useStorage } from "@theholocron/bootstrap-component";

export function Remember() {
  const storage = useStorage();

  return (
    <>
      <button type="button" onClick={() => storage.sendTo("user.theme", "dark")}>
        Save
      </button>
      <button type="button" onClick={() => console.log(storage.getFrom("user.theme"))}>
        Read
      </button>
      <button type="button" onClick={() => storage.removeFrom("user.theme")}>
        Forget
      </button>
    </>
  );
}
```
