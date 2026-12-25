# Plugins

The vendor capability providers of the Holocron CLI, one package per provider, named `@theholocron/holocron-plugin-<provider>`. A plugin implements one or more of the CLI's capabilities (its interfaces live in `cli/cli`) and `holocron.config.*` wires it up.

## What is in this folder

| Package                                                                     | Version | Published | What it is for                               |
| --------------------------------------------------------------------------- | ------- | --------- | -------------------------------------------- |
| [`@theholocron/holocron-plugin-1password`](./holocron-plugin-1password)     | 6.0.0   | public    | Holocron plugin for 1Password                |
| [`@theholocron/holocron-plugin-apple`](./holocron-plugin-apple)             | 6.35.0  | public    | Holocron plugin for Apple apps               |
| [`@theholocron/holocron-plugin-axiom`](./holocron-plugin-axiom)             | 6.0.0   | public    | Holocron plugin for Axiom                    |
| [`@theholocron/holocron-plugin-better-auth`](./holocron-plugin-better-auth) | 6.35.0  | public    | Holocron plugin for Better Auth              |
| [`@theholocron/holocron-plugin-bruno`](./holocron-plugin-bruno)             | 6.0.0   | public    | Holocron plugin for Bruno                    |
| [`@theholocron/holocron-plugin-checkly`](./holocron-plugin-checkly)         | 6.0.0   | public    | Holocron plugin for Checkly                  |
| [`@theholocron/holocron-plugin-circleci`](./holocron-plugin-circleci)       | 6.0.0   | public    | Holocron plugin for CircleCI                 |
| [`@theholocron/holocron-plugin-clerk`](./holocron-plugin-clerk)             | 6.0.0   | public    | Holocron plugin for Clerk                    |
| [`@theholocron/holocron-plugin-cloudflare`](./holocron-plugin-cloudflare)   | 6.0.0   | public    | Holocron plugin for Cloudflare               |
| [`@theholocron/holocron-plugin-codecov`](./holocron-plugin-codecov)         | 6.0.0   | public    | Holocron plugin for Codecov                  |
| [`@theholocron/holocron-plugin-discord`](./holocron-plugin-discord)         | 6.0.0   | public    | Holocron plugin for Discord                  |
| [`@theholocron/holocron-plugin-doppler`](./holocron-plugin-doppler)         | 6.0.0   | public    | Holocron plugin for Doppler                  |
| [`@theholocron/holocron-plugin-fern`](./holocron-plugin-fern)               | 6.0.0   | public    | Holocron plugin for Fern                     |
| [`@theholocron/holocron-plugin-fullstory`](./holocron-plugin-fullstory)     | 6.3.0   | public    | Holocron plugin for FullStory                |
| [`@theholocron/holocron-plugin-github`](./holocron-plugin-github)           | 6.0.0   | public    | Holocron plugin for GitHub                   |
| [`@theholocron/holocron-plugin-infisical`](./holocron-plugin-infisical)     | 6.0.0   | public    | Holocron plugin for Infisical                |
| [`@theholocron/holocron-plugin-linear`](./holocron-plugin-linear)           | 6.0.0   | public    | Holocron plugin for Linear                   |
| [`@theholocron/holocron-plugin-neon`](./holocron-plugin-neon)               | 6.0.0   | public    | Holocron plugin for Neon                     |
| [`@theholocron/holocron-plugin-netlify`](./holocron-plugin-netlify)         | 6.0.0   | public    | Holocron plugin for Netlify                  |
| [`@theholocron/holocron-plugin-npm`](./holocron-plugin-npm)                 | 6.0.0   | public    | Holocron plugin for the npm registry         |
| [`@theholocron/holocron-plugin-obsidian`](./holocron-plugin-obsidian)       | 6.0.0   | public    | Holocron plugin for Obsidian                 |
| [`@theholocron/holocron-plugin-posthog`](./holocron-plugin-posthog)         | 6.0.0   | public    | Holocron plugin for PostHog                  |
| [`@theholocron/holocron-plugin-postman`](./holocron-plugin-postman)         | 6.0.0   | public    | Holocron plugin for Postman                  |
| [`@theholocron/holocron-plugin-sentry`](./holocron-plugin-sentry)           | 6.0.0   | public    | Holocron plugin for Sentry                   |
| [`@theholocron/holocron-plugin-slack`](./holocron-plugin-slack)             | 6.0.0   | public    | Holocron plugin for Slack                    |
| [`@theholocron/holocron-plugin-turbo`](./holocron-plugin-turbo)             | 6.0.0   | public    | Holocron plugin for Turborepo's Remote Cache |
| [`@theholocron/holocron-plugin-vercel`](./holocron-plugin-vercel)           | 6.0.0   | public    | Holocron plugin for Vercel                   |

Each plugin has a page under [https://docs.theholocron.dev/holocron/plugins/](https://docs.theholocron.dev/holocron/plugins/); the capabilities are described in [https://docs.theholocron.dev/holocron/capabilities/](https://docs.theholocron.dev/holocron/capabilities/).

## What goes here

One package per provider, in the shape `auth.ts` plus `rest.ts` (or `shell.ts` for a CLI transport) plus `capabilities/<key>.ts` plus `index.ts` exporting `createPlugin()`. Not here: the HTTP call itself, which belongs in a [client](../clients) (a plugin that talks REST depends on one), and the capability interfaces, which belong in [`cli/cli`](../cli/cli). The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

Plugins are not a release group. They are public and release with the repo-wide release (tags `v*`), in lockstep with the `cli/` packages: `release.config.ts` stages `plugins/*/package.json` with the version bump of that release.

## Development

Run from the repository root after `./.humans/setup.sh`. Use pnpm only:

```bash
pnpm --filter @theholocron/holocron-plugin-npm run test:unit
pnpm --filter @theholocron/holocron-plugin-npm run typecheck
pnpm --filter @theholocron/holocron-plugin-npm run lint:code
pnpm --filter @theholocron/holocron-plugin-npm run build
```

To add a plugin, use the [`holocron-skill-plugin`](../skills/src/holocron-skill-plugin/SKILL.md) skill (the scaffold; only the capability method bodies need filling in). The root `AGENTS.md` sets the per-plugin coverage floor and the rules for reading the environment.

## Dependencies

A plugin peers on `@theholocron/cli` (`workspace:*`) and uses the `@theholocron/*-client` packages for REST. Only the CLI loads plugins, by name from the config.
