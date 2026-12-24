<!-- editorconfig-checker-disable-file -->

# components — agent operating contract

`CLAUDE.md` is a symlink to this file. These rules apply to the `@theholocron/*-component` React packages in this folder
(`bootstrap`, `display`, `forms`, `icon-component`, `interaction`, `page`, `sounds` and `theme-component`; formerly the `theholocron/components` repo). Repo-wide rules
are in the root `AGENTS.md`. The group releases on its own version line, tags `components-v*`.

Dependencies go one way: `components` depends on `adapters` (the Tamagui adapter), which depends on the tokens in
`themes/design-tokens`. A component package never imports a UI library's theme code, and the tokens never import a UI
library.

## Component architecture

Components are pure and presentational: they render from props and decide nothing themselves.

- **Utility logic** (anything not specific to React or to one component) goes in utils: a `<name>.utils.ts` beside the
  component. Use `@theholocron/*-utils` before writing your own.
- **Component-specific logic** (state, effects, derived behaviour) goes in hooks: a `use-<name>.ts` beside the
  component.
- A component calls its hooks, passes props down and returns markup. A conditional or a one-line event adapter in the
  markup is fine; computing values, holding state and running effects are not.
- Name every parameter type (`state: ListingStatusState`); do not write object, union or function types inline in a
  parameter list.
- Every util and hook has its own `*.test.tsx`. New ones stay internal unless a package means to publish them.

## Things to know

- `icon-component`'s main entry imports no UI library; Tamagui code lives only under `src/tamagui/` (the `/tamagui` entry, `tamagui` an optional peer). Check a build with `grep tamagui dist/index.*`: it must find nothing.
- Each package has its own Storybook, tested in the browser. Run one with `pnpm --filter <package> run start:storybook`
  and `test:storybook`.
- `page` builds `display` and `interaction` first.
- Cypress end-to-end specs sit beside their components (`<name>.cy.ts`) and run against the dev apps.
- Every export has a TSDoc comment: Codecov's `codecov/patch/documentation` fails a pull request that adds one
  without. Check with `pnpm exec holocron probe docs coverage`.
- Coverage floors, enforced in each `vitest.config.ts`: 90% lines, functions and statements, 85% branches.
- `bootstrap` is also a Next.js demo app (`app/`, `page/`); its published library is `build:lib`. Its `FullStory` provider takes `@fullstory/browser` as an optional peer, imported lazily (like `sounds`), records nothing without an org id, `enabled` and `consent`, and never touches the API key (`HOLOCRON_FULLSTORY_TOKEN`).
- Chromatic project tokens and the Cypress Cloud key are Actions secrets a maintainer sets; no file holds one.
