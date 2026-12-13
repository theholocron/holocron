# @theholocron/sounds-component

<!-- holocron:description -->

Click and toggle sounds for the components: a provider that turns them on, and a hook that plays one. Off by default, quiet, and silent when the user asks for reduced motion.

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
