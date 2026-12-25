# `@theholocron/holocron-plugin-better-auth`

Better Auth plugin for [Holocron](../../cli/cli). Implements the `auth` capability against the admin routes of an
application's own [Better Auth](https://better-auth.com) instance.

Better Auth is a library the application hosts itself, so unlike Clerk there is no vendor API: the plugin talks to
`<BETTER_AUTH_URL>/api/auth` of your application, with an admin user's API key.

## Install

<!-- prettier-ignore -->
```bash
pnpm add -D @theholocron/holocron-plugin-better-auth
```

## Config

<!-- prettier-ignore -->
```ts
export default defineConfig({
  providers: {
    auth: "better-auth",
  },
});
```

To swap a repository from Clerk, change `auth: "clerk"` to `auth: "better-auth"`.

Plugin options (all optional): `baseUrl` (the application's address) and `basePath` (default `/api/auth`).

## Auth

The credential is an **API key of an admin user**, sent as `x-api-key`. Resolution order:

1. `--token <KEY>` flag on the holocron invocation
2. `HOLOCRON_BETTER_AUTH_API_KEY` env var
3. `BETTER_AUTH_API_KEY` env var
4. Keyring `better-auth.<org>` (when an org is active), then `better-auth`; set with `holocron new token better-auth <key>`

The application's address resolves from the `baseUrl` option, then `HOLOCRON_BETTER_AUTH_URL`, then `BETTER_AUTH_URL`.
There is no default: Better Auth is self-hosted.

**`BETTER_AUTH_SECRET` is not used and must not be given as the token.** It signs the application's sessions and
cookies; it is not a credential the API accepts, and sending it to a server would hand over the signing secret.

The application needs the admin plugin, a user with the `admin` role to own the key, and the API-key plugin with
`enableSessionForAPIKeys: true`.

## What's implemented

| Method                                                                           | What it does                                                                                                              |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `describe`                                                                       | Declares `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` |
| `whoami`                                                                         | `GET /admin/list-users?limit=1`: proves the key reaches the admin routes; returns the user count                          |
| `createUser`                                                                     | Check, then create: an existing email is returned as it is, otherwise `POST /admin/create-user`                           |
| `ensureWebhookApp`, `getWebhookDashboardUrl`, `ensureRelaySource`, `syncWebhook` | Not implemented: Better Auth has no webhook service, the application writes its own users. `setup` records a skip         |
| `createSignInToken`, `revokeSignInToken`                                         | Not implemented: no one-time sign-in ticket in the docs read, so `holocron screenshot` cannot sign in through it          |

No `parseWebhook` is exported, for the same reason.

## Not verified

Nothing here has run against a live Better Auth instance. Run `pnpm --filter @theholocron/holocron-plugin-better-auth
validate:plugin` (read-only) against one to settle: whether `x-api-key` authorises `/admin/*`, the response shape of
`create-user`, and its answer for an existing email. The reasoning and the open questions are in
`.notes/tech-better-auth-provider.spec.md`.

## Status

Part of the repository's plugin release line; see the changelog for the version.
