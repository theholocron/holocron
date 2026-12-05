---
title: Web App
description: The Next.js application workspace in the monorepo.
---

`apps/web` is the Next.js 16 application with App Router. It uses components from `packages/ui` and provides the production-ready web experience.

## Development

```bash
pnpm --filter web dev          # start Next.js dev server
pnpm --filter web start:storybook  # start Storybook on port 6006
```

## Scripts

| Script                              | Description                             |
| ----------------------------------- | --------------------------------------- |
| `pnpm --filter web dev`             | Start Next.js dev server                |
| `pnpm --filter web build`           | Production build (webpack)              |
| `pnpm --filter web preview`         | Serve the production build              |
| `pnpm --filter web start:storybook` | Start Storybook dev server on port 6006 |
| `pnpm --filter web test`            | Run Storybook interaction tests         |
| `pnpm --filter web test:coverage`   | Run tests with coverage                 |
| `pnpm --filter web test:cypress`    | Open Cypress for user flow tests        |
| `pnpm --filter web typecheck`       | Run TypeScript type-checking            |
| `pnpm --filter web lint`            | Run ESLint                              |

## Testing

- **Storybook + Vitest**: interaction and accessibility tests run via `@storybook/addon-vitest`
- **Cypress**: user flow specs sit next to the code as `*.cy.ts` files under `apps/web/src/`
- **Chromatic**: visual regression via CI; publishes Storybook on each PR

## Key directories

| Path                   | Description                                          |
| ---------------------- | ---------------------------------------------------- |
| `apps/web/app/`        | Next.js App Router layout, page and the MSW provider |
| `apps/web/page/`       | Page-level components                                |
| `apps/web/src/`        | Feature code, stories and Cypress specs              |
| `apps/web/.storybook/` | Storybook configuration                              |
