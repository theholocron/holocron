# FullStory

Records sessions with [FullStory](https://developer.fullstory.com/browser/getting-started/), once the person has consented.

## Installation

The SDK is an optional peer dependency, loaded with a dynamic `import()` the first time recording starts, so an
application that never turns FullStory on ships none of it.

```bash
pnpm add @fullstory/browser
```

## Usage

```tsx
import { FullStory } from "@theholocron/bootstrap-component";
import type { ReactNode } from "react";

export function App({ children, hasConsented }: { children: ReactNode; hasConsented: boolean }) {
  return (
    <FullStory.Provider orgId={process.env.NEXT_PUBLIC_FULLSTORY_ORG_ID} enabled consent={hasConsented}>
      {children}
    </FullStory.Provider>
  );
}
```

| Prop      | Default                                                    | What it does                                                                                |
| --------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `orgId`   | none                                                       | The public org id. Without it nothing is recorded. A region is part of it (`o-ABC123-eu1`). |
| `enabled` | `false`                                                    | Turns FullStory on.                                                                         |
| `consent` | `false`                                                    | Whether the person consented. `false` again stops capture.                                  |
| `host`    | FullStory's                                                | A proxy or Relay domain of your own. A FullStory domain takes the region of the org id.     |
| `devMode` | `true` outside `production`, `false` with no `Environment` | FullStory's `devMode`: it does not record and every SDK call does nothing.                  |

Pass `fullstory` to `Bootstrap` to nest this provider inside `Environment`, so `devMode` follows the environment.

## Hook

```tsx
import { useFullStory } from "@theholocron/bootstrap-component";

export function Account({ userId }: { userId: string }) {
  const { identify, anonymize, track, consented, ready } = useFullStory();

  // identify(userId) sends only the opaque id; pass properties only when you mean to send them.
  return (
    <button onClick={() => track("Opened account", { plan: "free" })}>{ready ? "Recording" : "Not recording"}</button>
  );
}
```

## Privacy

- Nothing is loaded or sent until an org id is set, `enabled` is `true` and `consent` is `true`.
- On consent it calls `FS('setIdentity', { consent: true })` after `init`. On revoking it calls
  `FS('setIdentity', { consent: false })`, `FS('setIdentity', { anonymous: true })` and `FS('shutdown')`. Giving consent again calls `FS('restart')`.
- `identify(uid)` sends only `uid`. Send an email, name or other property only by passing it; never send
  secrets or health or financial data. An identity set before consent is held in memory and sent once recording starts.
- `track` does nothing until recording starts, and nothing is held back.
- The org id is public (`NEXT_PUBLIC_`). The API key (`HOLOCRON_FULLSTORY_TOKEN`) is for the Holocron CLI only and never belongs in browser code.

Not verified against a live FullStory org or a real browser session.
