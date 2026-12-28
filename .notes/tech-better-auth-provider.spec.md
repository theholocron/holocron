---
id: SPEC-0133
status: draft
issue: theholocron/holocron#3463
blocked-by: []
related:
  - rando-id/rando.id#760
discussion:
  url: https://discord.com/channels/1303969001822486568/1586761699728302191
---

# A Better Auth provider for the `auth` capability

## Problem

A repository picks its auth provider with `providers.auth` (rando.id uses `"clerk"`). Clerk is a hosted service with a Backend API, so `@theholocron/holocron-plugin-clerk` talks to `api.clerk.com`. Rando wants to be able to move to [Better Auth](https://better-auth.com) with one config line. Better Auth is a library the application runs itself, so the Clerk shape cannot be copied as it is.

## What was checked, and what was not

Read on 2026-12-24 from the current docs. Anything not on a page I read is marked **unverified**; nothing below states it as fact.

| Question                                                 | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Source                                                                                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Is there a hosted management API?                        | **None found.** The product page for "Better Auth Infrastructure" describes a dashboard, audit logs, security detection, SSO and directory sync, "to power your self-hosted Better Auth". It names no REST endpoints, API keys or CLI. A blog post for 1.5 mentions an "Auth CLI"; I did not open it.                                                                                                                                                                                                                                                                                                                                                               | [pricing](https://better-auth.com/pricing), [infrastructure](https://better-auth.com/products/infrastructure)                    |
| What can a client talk to?                               | The application's own instance, under its base path (default `/api/auth`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | [options](https://better-auth.com/docs/reference/options.md)                                                                     |
| Creating and listing users                               | The admin plugin: `POST /admin/create-user` (`email`, `password`, `name` required; `role`, `data` optional), `GET /admin/list-users` (`searchValue`, `searchField` of `email` or `name`, `searchOperator`, `limit` default 100, `offset`; answers `users`, `total`, `limit`, `offset`), `GET /admin/get-user`, `POST /admin/remove-user`, ban and role routes.                                                                                                                                                                                                                                                                                                      | [admin](https://better-auth.com/docs/plugins/admin.md)                                                                           |
| How is the admin route authorised?                       | "The user must be authenticated with an admin account" (the `admin` role or an id in `adminUserIds`). Most server examples say "This endpoint requires session cookies". The page does not mention an API key for admin routes.                                                                                                                                                                                                                                                                                                                                                                                                                                     | [admin](https://better-auth.com/docs/plugins/admin.md)                                                                           |
| A key instead of a cookie                                | The API-key plugin reads `x-api-key` by default and, with `enableSessionForAPIKeys: true`, turns a valid key into a session. It warns that a leaked key impersonates its user.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | [api-key](https://better-auth.com/docs/plugins/api-key.md), [advanced](https://better-auth.com/docs/plugins/api-key/advanced.md) |
| Does create-user say what happens for an existing email? | **Not stated.** The page gives no error code or status, and no response shape.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | [admin](https://better-auth.com/docs/plugins/admin.md)                                                                           |
| Health and session endpoints                             | **Unverified from the docs I read.** Neither `/ok` nor `/get-session` is on the installation or options pages. The client uses the admin list route as its probe instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | [installation](https://better-auth.com/docs/installation.md)                                                                     |
| OpenAPI plugin                                           | **Unverified.** The page I tried returned 404.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | none                                                                                                                             |
| Outgoing webhooks                                        | **Not found.** The webhooks page returned 404; no page I read mentions an outgoing user event. Better Auth keeps users in the application's own database, so the app does not need one to stay in sync.                                                                                                                                                                                                                                                                                                                                                                                                                                                             | none                                                                                                                             |
| Apple                                                    | `socialProviders.apple` takes `clientId` (a Service ID for web, the bundle id for native), `clientSecret` (a JWT the app signs with the `.p8` key, team id and key id; Apple refuses one longer than six months, the example uses 180 days) and an optional `appBundleIdentifier` for ID-token sign-in. The callback is `https://<domain>/api/auth/callback/apple`; it needs `trustedOrigins: ["https://appleid.apple.com"]` and does not work on `localhost` or plain HTTP. The docs' env names are `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`, `APPLE_APP_BUNDLE_IDENTIFIER`. The type and default of `audience` are **not stated**. | [apple](https://better-auth.com/docs/authentication/apple.md)                                                                    |
| Passkey                                                  | `import { passkey } from "@better-auth/passkey"` (client: `@better-auth/passkey/client`), built on SimpleWebAuthn. Options `rpID`, `rpName`, `origin` (defaults to the `baseURL` origin plus a listed `trustedOrigins` entry), `authenticatorSelection`, `registration`. No defaults stated for `rpID` and `rpName`; the table's columns are **unverified**.                                                                                                                                                                                                                                                                                                        | [passkey](https://better-auth.com/docs/plugins/passkey.md)                                                                       |
| Licence                                                  | MIT, "Copyright (c) 2024 - present, Bereket Engida".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | [LICENSE](https://raw.githubusercontent.com/better-auth/better-auth/main/LICENSE.md)                                             |
| Pricing                                                  | The library is free. The managed infrastructure is Starter $0, Pro $20 a month and Enterprise custom; the product page and the pricing page disagree about a further tier, so check the live site.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | [pricing](https://better-auth.com/pricing)                                                                                       |
| Ownership                                                | "Better Auth Inc."; a $5M seed round led by Peak XV Partners, with Y Combinator and others (June 2025); a post dated 2026-07-07 says "Better Auth is joining Vercel". The deal's terms, and whether the MIT licence changes, are **not stated**.                                                                                                                                                                                                                                                                                                                                                                                                                    | [seed round](https://better-auth.com/blog/seed-round), [joins Vercel](https://better-auth.com/blog/better-auth-joins-vercel)     |

Nothing here was run against a live Better Auth instance.

## Design

### What the client talks to

`@theholocron/better-auth-client` is a REST client for one application's Better Auth instance. Its base URL is the application's `BETTER_AUTH_URL` plus the base path (default `/api/auth`), so it works for any deployment (local, preview, production) and holds no vendor URL.

It sends the credential as `x-api-key` (`tokenScheme: "apikey"` in `createRestClient`). The credential is an API key of an admin user, with the API-key plugin's `enableSessionForAPIKeys` on.

**This is the part most likely to be wrong.** The docs say the admin routes need an admin session and say the API key can stand in for a session, but no page I read says the two together work for `/admin/*`. Until it is tried against a real instance, `whoami` is the proof: it calls the admin list route, so a key that cannot reach admin routes fails there with a status and not later in `createUser`.

Resources, one file each, as Clerk's client:

- `users`: `list(params)` (`GET /admin/list-users`), `get(id)` (`GET /admin/get-user`), `create(input)` (`POST /admin/create-user`), `remove(id)` (`POST /admin/remove-user`).

No webhooks resource and no instance resource: Better Auth has neither.

### How each `auth` capability method maps

| Method                                   | Better Auth                                                                                                                                                                             |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `describe`                               | No call. Declares the runtime env keys below.                                                                                                                                           |
| `whoami`                                 | `GET /admin/list-users?limit=1`; answers `{ provider: "better-auth", details: { userCount: total, baseUrl } }`. A refused key throws `ProviderApiError`.                                |
| `createUser`                             | Check, then create: list by email, return the existing user when one matches exactly, otherwise `POST /admin/create-user`. See "Idempotency".                                           |
| `ensureWebhookApp`                       | **Not implemented.** Better Auth has no Svix-like service, and the app writes users itself. `setup` records a skip, "provider does not implement ensureWebhookApp".                     |
| `getWebhookDashboardUrl`                 | **Not implemented**, for the same reason.                                                                                                                                               |
| `ensureRelaySource`                      | **Not implemented**: there is no webhook to relay.                                                                                                                                      |
| `createSignInToken`, `revokeSignInToken` | **Not implemented.** Better Auth has no one-time sign-in ticket in the pages I read, so `holocron screenshot` cannot sign in as a test user through it. Revisit if a plugin offers one. |
| `syncWebhook`                            | **Not implemented.**                                                                                                                                                                    |

The plugin does not export `parseWebhook`, for the same reason.

### Idempotency

`createUser` checks, then creates, because the docs say nothing about a duplicate. It lists with `searchField: "email"`, `searchValue: <email>` and compares the email of each result exactly (case-insensitive), because `searchOperator` defaults are not stated. It returns the match and never creates a second user. If the create then answers a failure that reads as "exists" (a 409, or a 400/422 whose text contains "already" or "exists"), it lists again and returns that user; any other failure is thrown. The password of an existing user is never changed.

### Token, secret and base URL resolution

Mirrors the Clerk plugin (`createResolveToken`), with one deliberate difference.

1. `--token <KEY>`
2. `HOLOCRON_BETTER_AUTH_API_KEY`
3. `BETTER_AUTH_API_KEY`
4. Keyring `better-auth.<org>`, then `better-auth` (`holocron new token better-auth <key>`)

**`BETTER_AUTH_SECRET` is not in this list.** It is the key the application signs sessions and cookies with, not a credential the API accepts; the docs never say it authenticates a request. Sending it to a server as a header would hand the signing secret to anything between, and a leak would let someone forge sessions. It stays a runtime variable of the application (`describe` declares it) and is never read by the plugin. This differs from the brief, so it is the first open question.

The base URL resolves from the plugin option `baseUrl`, then `HOLOCRON_BETTER_AUTH_URL`, then `BETTER_AUTH_URL`; with none the first call throws `AuthError` naming the variables. `basePath` is an option, default `/api/auth`.

### `describe` env keys

`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY`.

The brief asked for the Apple client id and key; the team id and key id are in the list because the docs' client-secret JWT cannot be made without them. `APPLE_APP_BUNDLE_IDENTIFIER` is left out because it is optional and only matters for native ID-token sign-in; add it when Rando's iOS app needs it.

### Plugin configuration

```ts
providers: {
  auth: "better-auth",
},
```

Options on the plugin (all optional): `baseUrl`, `basePath`. The plugin has a `connection` probe (the admin list route) and a `whoami` action, as Clerk's, and a `tokens` list for `holocron doctor secrets --verify`.

### Not in scope

- Rando's runtime seam (rando-id/rando.id#760) and any change to rando.id. The consumer line is documented, not applied.
- Creating the instance's Apple key, passkey relying-party settings or secrets: these are application configuration in the application's own `auth` file, not something a client of the admin API can write. The plugin only declares the variables.
- Changing the Clerk packages.

## Open questions

1. Is a separate admin API key acceptable in place of `BETTER_AUTH_SECRET` (see above)? It needs the API-key plugin and `enableSessionForAPIKeys` in the application, and a user with the `admin` role to own the key.
2. Does `x-api-key` authorise `/admin/*` routes? Needs one run against a real instance.
3. What does `create-user` answer for an existing email? Needs the same run; the check-then-create does not depend on it.
4. Does Rando's iOS app sign in with the bundle id (ID token) or the web Service ID? That decides whether `APPLE_APP_BUNDLE_IDENTIFIER` is declared.
5. After the Vercel announcement, does the hosted Infrastructure product stay? If it grows a management API, a second client resource can sit beside `users`.
