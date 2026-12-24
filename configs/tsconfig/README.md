# TypeScript Config

A [TypeScript configuration](https://www.typescriptlang.org/docs/handbook/tsconfig-json.html) for writing typed JavaScript.

## Installation

```bash
pnpm add -D @theholocron/tsconfig
```

## Usage

In your project `tsconfig.json`, extend one of the two base configurations:

### Next.js

```json
{
  "extends": "@theholocron/tsconfig/nextjs"
}
```

### Node LTS

Targets the current Node LTS feature set. All theholocron projects use this:

```json
{
  "extends": "@theholocron/tsconfig/node-lts"
}
```

### React

Targets browser environments for React component libraries and apps. Sets `DOM` lib, `ESNext` module with `bundler` resolution, and `react-jsx` transform — no manual overrides needed for Vite-based projects:

```json
{
  "extends": "@theholocron/tsconfig/react"
}
```

## Index and override checks

Every preset (`astro`, `nextjs`, `node-lts` and `react`) sets two strictness flags:

- `noUncheckedIndexedAccess` adds `undefined` to the type of an array element or an index-signature property you read by index, so `items[0]` is `T | undefined` until you check it.
- `noImplicitOverride` requires the `override` keyword on a class member that overrides one from its base class, so a rename in the base class is an error instead of a silent new method.

Both are on by default, so a consumer's typecheck may report new errors: code that indexes an array or overrides a method without `override` now reports errors. A project that cannot adopt them yet sets them to `false` in its own `tsconfig.json`:

```json
{
  "extends": "@theholocron/tsconfig/node-lts",
  "compilerOptions": {
    "noUncheckedIndexedAccess": false,
    "noImplicitOverride": false
  }
}
```
