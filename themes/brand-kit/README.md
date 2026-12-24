# Brand Kit

The shape of a brand, without the brand: a typed set of colour roles for light and dark, a `defineBrand` helper that
fails when ink is unreadable on a surface, and a typed builder for a versioned asset-path registry. An app keeps its own
colours and file names and calls it. No UI library, no runtime dependencies.

## Installation

```bash
pnpm add @theholocron/brand-kit
```

## Usage

```ts
import { defineAssets, defineBrand, resolveAsset } from "@theholocron/brand-kit";

export const brand = defineBrand({
  light: {
    surface: { base: "#ffffff", subtle: "#f4f4f5" },
    ink: { primary: "#111111", muted: "#52525b" },
    accent: { primary: "#1d4ed8", secondary: "#be123c" },
  },
  dark: {
    surface: { base: "#09090b", subtle: "#18181b" },
    ink: { primary: "#fafafa", muted: "#a1a1aa" },
    accent: { primary: "#93c5fd", secondary: "#fda4af" },
  },
});

export const assets = defineAssets({
  v0: { logo: { svg: "v0/logo/logo.svg" } },
});

assets.v0.logo.svg; // the literal type "v0/logo/logo.svg"
resolveAsset("https://cdn.example.com/brand", assets.v0.logo.svg); // "https://cdn.example.com/brand/v0/logo/logo.svg"
```

If a pair does not reach 4.5:1, `defineBrand` throws, naming the mode and the pair:

```text
light: ink.muted (#cccccc) on surface.base (#ffffff) has a contrast of 1.61:1, below the WCAG AA minimum of 4.5:1.
```

## What is in it

| Export                                          | What it is                                                                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `BrandColors`, `Brand`                          | The roles (`surface`, `ink`, `accent`, each with two steps) and a `light` and `dark` pair of them                      |
| `defineBrand(brand)`                            | Checks every `ink` role against every `surface` role in both modes for WCAG AA, then returns the brand, typed as given |
| `contrastRatio`, `relativeLuminance`, `WCAG_AA` | The WCAG contrast maths the check uses, for `#rgb` and `#rrggbb` colours                                               |
| `defineAssets(registry)`                        | Validates and freezes a registry of paths under version keys (`v0`, `v1`), keeping each path as a literal type         |
| `resolveAsset(base, path)`                      | Joins a base URL or directory and a registry path                                                                      |
| `AssetRegistry`, `AssetGroup`, `AssetVersion`   | The registry types                                                                                                     |

Extra roles are allowed: `defineBrand` is generic over the colour set, so an app can add its own (for example a
`silhouette` ink) and still get them in the result's type. Every `ink` role is checked, extras included.

## Why it is not part of design-tokens

`design-tokens` is the components' colour scheme (ten fixed colours per mode) and spacing scales, and the rule there is
that colours of the components live only in it. A brand kit is a different thing: roles an app defines for itself, an
asset registry, and a validator. Keeping it apart means an app can use it without the component stack, and the tokens
stay plain data with no behaviour.

## Development

Run these from the repository root, after `./.humans/setup.sh`.

| Command                                              | What it does                      |
| ---------------------------------------------------- | --------------------------------- |
| `pnpm --filter @theholocron/brand-kit run test:unit` | Run the tests, with coverage      |
| `pnpm --filter @theholocron/brand-kit run build`     | Build `dist/` (what is published) |
| `pnpm --filter @theholocron/brand-kit run typecheck` | Check the types                   |
