# @theholocron/sounds-component

<!-- holocron:description -->

Click and toggle sounds for the components: a provider that turns them on, a hook that plays one, and a switch that keeps the user's choice. Off by default, quiet, and silent when the user asks for reduced motion.

<!-- /holocron:description -->

Sounds come from [Button Sounds](https://buttons.joshwcomeau.com) (`button-sounds`, MIT): 50+ recorded clicks and
toggles, each with several samples so a repeated click never sounds the same.

## Installation

```sh
pnpm add @theholocron/sounds-component button-sounds
```

`button-sounds` is an optional peer dependency. Without it every sound is skipped, and nothing of it is loaded until
the first sound plays. It ships about 9 MB of samples in its package, but a page fetches only the sound it plays.

## Usage

Sound is opt-in. Wrap the app in a `SoundProvider`, and pass the user's own on/off choice as `enabled`:

```tsx
import { SoundProvider } from "@theholocron/sounds-component";

<SoundProvider enabled={preferences.sound} volume={0.25}>
  <App />
</SoundProvider>;
```

The components that support sound take a `sound` prop with the name of a sound:

```tsx
<AddButton sound="ps5-snappy" onClick={save}>
  Save
</AddButton>
```

Use the hook for your own element, and call it from a click or key handler:

```tsx
import { useSound } from "@theholocron/sounds-component";

const play = useSound("ps5-snappy");
<button
  onClick={() => {
    play();
    save();
  }}
>
  Save
</button>;
```

## Letting people choose

`SoundPreferenceProvider` works like a dark mode switch. It keeps a choice of `system`, `on` or `off`, and it renders
the `SoundProvider` for you with the result, so you pass no `enabled`. `SoundToggle` is the control:

```tsx
import { SoundPreferenceProvider, SoundToggle } from "@theholocron/sounds-component";

<SoundPreferenceProvider volume={0.25}>
  <SoundToggle />
  <App />
</SoundPreferenceProvider>;
```

For your own control, `useSoundPreference()` returns `{ choice, enabled, reason, setChoice }`. `reason` is
`"reduced-motion"` or `"save-data"` when the system turned sound off, and `undefined` otherwise.

The choice is kept in `localStorage` (key `holocron-sound`, or `storageKey`) and follows the `storage` event, so a
change in one tab reaches the others. Storage that is blocked or throws is not an error: the choice then lasts for the
session only.

### What `system` looks at

| Setting                                     | Effect                                                               |
| ------------------------------------------- | -------------------------------------------------------------------- |
| `prefers-reduced-motion: reduce`            | Sound is off, whatever was chosen except `off` (which is off anyway) |
| Save-Data (`navigator.connection.saveData`) | Sound is off under `system`; an explicit `on` is honoured            |
| Neither                                     | `defaultEnabled`, which is `false`: sound stays opt-in               |

Both are watched live: turning Data Saver or reduced motion on or off updates the page without a reload. Save-Data
is only exposed by Chromium browsers; elsewhere it is never detected.

What it does not detect, on purpose:

- **Sound itself.** No media query or API says "this person wants no sound".
- **A screen reader.** A browser cannot tell reliably, and sniffing for one is wrong. A person who uses one can
  turn sound off with the switch, or you can leave `defaultEnabled` at `false`.
- **`prefers-reduced-data`.** It is a real media query, but no browser turns it on by default, so it detects
  nothing today.

### The toggle

`SoundToggle` is a `button` with `role="switch"` and `aria-checked`, with a name (`label`, default "Sound") and a
text status beside it, so it works with Tab, Space and Enter and the state is announced. A second button, "Follow
system" (`aria-pressed`), returns to `system`. When the system turned sound off, the status says why in words ("Off:
your system asks for reduced motion."). Under reduced motion the switch has `aria-disabled` set and does nothing,
because sounds never play then, so it never shows as on. It adds no styles: the browser's focus ring is kept, and
`className` styles the wrapper.

### Server rendering

Nothing reads `window` while rendering. The server and the first client render use `system` and `defaultEnabled`; the
stored choice and the system settings are read right after hydration. The page therefore never mismatches, but a
person who chose differently may see the switch change once on load.

## What it never does

- Play without a `SoundProvider`, or while it has `enabled={false}`.
- Play when the system asks for reduced motion (`prefers-reduced-motion: reduce`).
- Play before a user gesture: the function is called from an event handler, and a browser that blocks audio makes
  it a quiet no-op, never an error.
- Carry information on its own. A sound only repeats what the interface already shows.

By default the samples are fetched from a public CDN (`cdn.jsdelivr.net`). To serve them yourself, copy the
`button-sounds` `assets` folder and pass its path as `baseUrl`.

## Development

| Script                 | What it does                                      |
| ---------------------- | ------------------------------------------------- |
| `pnpm build`           | Builds the library and its type declarations      |
| `pnpm test:storybook`  | Runs the stories and the unit tests with coverage |
| `pnpm start:storybook` | Opens Storybook                                   |
| `pnpm typecheck`       | Type-checks the package                           |

## Releases

Automated with semantic-release, on the `components` version line. See the [changelog](../CHANGELOG.md).

## Documentation

<https://docs.theholocron.dev/holocron/components/sounds-component/>
