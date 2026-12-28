# Clients

HTTP clients and API wrappers for third-party services, one package per service, plus the shared HTTP primitives they sit on.

## What is in this folder

| Package                                                   | Version | Published | What it is for                                                                              |
| --------------------------------------------------------- | ------- | --------- | ------------------------------------------------------------------------------------------- |
| [`@theholocron/axiom-client`](./axiom-client)             | 2.8.0   | public    | A TypeScript client for the Axiom API                                                       |
| [`@theholocron/better-auth-client`](./better-auth-client) | 2.21.0  | public    | A TypeScript client for an application's Better Auth admin API                              |
| [`@theholocron/checkly-client`](./checkly-client)         | 2.8.0   | public    | A TypeScript client for the Checkly monitoring API                                          |
| [`@theholocron/circleci-client`](./circleci-client)       | 2.8.0   | public    | A TypeScript client for the CircleCI API v2                                                 |
| [`@theholocron/clerk-client`](./clerk-client)             | 2.8.0   | public    | A TypeScript client for the Clerk Backend API                                               |
| [`@theholocron/cloudflare-client`](./cloudflare-client)   | 2.8.0   | public    | A TypeScript client for the Cloudflare API                                                  |
| [`@theholocron/codecov-client`](./codecov-client)         | 2.8.0   | public    | A TypeScript client for the Codecov REST API                                                |
| [`@theholocron/confluence-client`](./confluence-client)   | 2.8.0   | public    | A TypeScript client for the Confluence API                                                  |
| [`@theholocron/discord-client`](./discord-client)         | 2.8.0   | public    | A TypeScript client for the Discord webhooks API                                            |
| [`@theholocron/doppler-client`](./doppler-client)         | 2.8.0   | public    | A TypeScript client for the Doppler API                                                     |
| [`@theholocron/fullstory-client`](./fullstory-client)     | 2.8.0   | public    | A TypeScript client for the FullStory server API                                            |
| [`@theholocron/github-client`](./github-client)           | 2.8.0   | public    | A TypeScript client for the GitHub REST API                                                 |
| [`@theholocron/google-client`](./google-client)           | 2.8.0   | public    | A TypeScript client for Google Workspace APIs (Docs, Sheets)                                |
| [`@theholocron/http-client`](./http-client)               | 2.8.0   | public    | Shared HTTP primitives for theholocron — REST client factory, retry events, and error types |
| [`@theholocron/infisical-client`](./infisical-client)     | 2.8.0   | public    | A TypeScript client for the Infisical API                                                   |
| [`@theholocron/jira-client`](./jira-client)               | 2.8.0   | public    | A TypeScript client for the Jira REST API                                                   |
| [`@theholocron/linear-client`](./linear-client)           | 2.8.0   | public    | A TypeScript client for the Linear GraphQL API                                              |
| [`@theholocron/neon-client`](./neon-client)               | 2.8.0   | public    | A TypeScript client for the Neon API                                                        |
| [`@theholocron/netlify-client`](./netlify-client)         | 2.8.0   | public    | A TypeScript client for the Netlify API                                                     |
| [`@theholocron/npm-client`](./npm-client)                 | 2.8.0   | public    | A TypeScript client for the npm registry (whoami and a package's latest version)            |
| [`@theholocron/posthog-client`](./posthog-client)         | 2.8.0   | public    | A TypeScript client for the PostHog management API                                          |
| [`@theholocron/postman-client`](./postman-client)         | 2.8.0   | public    | A TypeScript client for the Postman API                                                     |
| [`@theholocron/sentry-client`](./sentry-client)           | 2.8.0   | public    | A TypeScript client for the Sentry management API                                           |
| [`@theholocron/slack-client`](./slack-client)             | 2.8.0   | public    | A TypeScript client for the Slack Web API                                                   |
| [`@theholocron/turbo-client`](./turbo-client)             | 2.8.0   | public    | A TypeScript client for Turborepo's Remote Cache API (served by Vercel)                     |
| [`@theholocron/vercel-client`](./vercel-client)           | 2.8.0   | public    | A TypeScript client for the Vercel API                                                      |
| [`@theholocron/zendesk-client`](./zendesk-client)         | 2.8.0   | public    | A TypeScript client for the Zendesk API                                                     |

Each client has a page under [https://docs.theholocron.dev/holocron/clients/](https://docs.theholocron.dev/holocron/clients/).

## What goes here

REST and GraphQL clients for third-party services, and the shared HTTP primitives. Not here: finding a token (that lives in `@theholocron/kyber/secrets`), what the CLI does with a vendor (that is a [plugin](../plugins)), and generic helpers ([`utils/`](../utils)). The org-wide placement rules are "Where code lives" in the root [`AGENTS.md`](../AGENTS.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`clients/` was a separate repository and is now a release group: it releases on its own version line, tagged `clients-v*`, apart from the repo-wide `v*` release. The groups are listed in `release.config.ts` and in the `release` task of the config.

## Development

Run from the repository root after `./.humans/setup.sh`. Use pnpm only:

```bash
pnpm --filter @theholocron/github-client run test:unit
pnpm --filter @theholocron/github-client run typecheck
pnpm --filter @theholocron/github-client run lint:code
pnpm --filter @theholocron/github-client run build
```

To add a client, use the [`holocron-skill-client`](../skills/src/holocron-skill-client/SKILL.md) skill. The CLI and the plugins consume clients as `workspace:^`; see "Consuming packages from `clients/`" in the root `AGENTS.md`.

## Dependencies

`@theholocron/http-client` is the base: every other client depends on it. The plugins and the CLI depend on the clients, never the reverse.
