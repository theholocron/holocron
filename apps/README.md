# Apps

Deployable applications. They are private, are not published to npm and keep version `0.0.0`: they are deployed, not versioned, and their changes land in the root changelog.

## What is in this folder

| Package                               | Version | Published | What it is for                                                                                                                                                                                           |
| ------------------------------------- | ------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@theholocron/comlink`](./comlink)   | 0.0.0   | private   | Holocron's alert relay: one Cloudflare Worker that takes webhooks from services whose alerts Discord cannot read (Sentry first), checks who sent them and posts them as Discord messages                 |
| [`@theholocron/council`](./council)   | 0.0.0   | private   | An Obsidian plugin for the ideas vault: File this idea sets the filing state, runs holocron sync ideas on desktop and trashes the note once it carries an issue; Set idea status picks from a fixed list |
| [`@theholocron/sentinel`](./sentinel) | 0.0.0   | private   | Holocron's minimal GitHub App — webhook receiver, default-branch-only holocron.config.ts validation, custom-properties sync, capability-compliance and commit-standards check runs                       |

- [`sentinel/`](./sentinel) is a GitHub App: a webhook receiver that runs the checks that need only a pull request's diff and the API, and keeps feeds, boards and labels true. Deployed to Vercel. Docs: [https://docs.theholocron.dev/holocron/sentinel/](https://docs.theholocron.dev/holocron/sentinel/).
- [`comlink/`](./comlink) is a Cloudflare Worker that relays alert webhooks (Sentry first) to Discord. Docs: [https://docs.theholocron.dev/holocron/comlink/](https://docs.theholocron.dev/holocron/comlink/).
- [`council/`](./council) is an Obsidian plugin for the ideas vault, built to `dist/main.js` and `manifest.json` and installed by hand. Docs: [https://docs.theholocron.dev/holocron/council/](https://docs.theholocron.dev/holocron/council/).

## What goes here

An application that is deployed or installed, not a library other packages import. Reusable logic an app and the CLI share goes to `cli/` or `utils/`. The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

Not a release group and not published. The deploy-on-release job deploys the commit; there are no `apps-v*` tags.

## Development

Run from the repository root after `./.humans/setup.sh`:

```bash
pnpm --filter @theholocron/sentinel run test:unit
pnpm --filter @theholocron/sentinel run typecheck
pnpm --filter @theholocron/sentinel run build
```

Sentinel and Comlink have their own `holocron.config.ts`; `holocron dev` runs Sentinel locally and `holocron deploy <app> --env <environment>` deploys an app by name. Each app's README has its settings and secrets.

## Dependencies

Apps depend on `cli/` packages, `clients/` and `observability/`; nothing depends on an app.
