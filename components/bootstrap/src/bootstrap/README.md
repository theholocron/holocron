# Bootstrap Component

Sets an application up by nesting the configuration, environment, storage, loading, location and Konami providers, and FullStory when its `fullstory` prop is given.

## Usage

```tsx
import { Bootstrap, type BootstrapProps } from "@theholocron/bootstrap-component";

export function App({ children, conf }: Pick<BootstrapProps, "children" | "conf">) {
  return (
    <Bootstrap conf={conf} loader={<p role="status">Loading…</p>}>
      {children}
    </Bootstrap>
  );
}
```
