# `@theholocron/better-auth-client`

TypeScript client for the admin routes of an application's own [Better Auth](https://better-auth.com) instance.

Better Auth is a library the application hosts itself, so there is no vendor API to call, unlike Clerk's Backend API.
This client talks to `<BETTER_AUTH_URL>/api/auth` of one application, through the
[admin plugin](https://better-auth.com/docs/plugins/admin).

## Install

```bash
pnpm add @theholocron/better-auth-client
```

## Usage

```ts
import { createBetterAuthClient } from "@theholocron/better-auth-client";

const auth = createBetterAuthClient({
  url: process.env.BETTER_AUTH_URL!, // the application's own address
  token: process.env.BETTER_AUTH_API_KEY!, // an admin user's API key, sent as x-api-key
});

// List users (one page), or look one up by email
const page = await auth.users.list({ limit: 10 });
const found = await auth.users.list({ searchField: "email", searchValue: "jane@example.com" });

// Get, create and remove a user
const user = await auth.users.get("user_abc123");
const created = await auth.users.create({ email: "jane@example.com", password: "…", name: "Jane" });
await auth.users.remove(created.id);
```

`basePath` defaults to `/api/auth`; pass `basePath` if the application sets another.

## What the application must have

- the admin plugin (`admin()`), and a user with the `admin` role to own the key;
- the API-key plugin with `enableSessionForAPIKeys: true`, so the key stands in for a session.

The token is **not** `BETTER_AUTH_SECRET`. That secret signs sessions and cookies; never send it over the wire.

Not verified against a live instance: that `x-api-key` authorises `/admin/*` routes, the response shape of
`create-user`, and what it answers for an email that already exists. See
`.notes/tech-better-auth-provider.spec.md` in the repository.

## Status

Part of the `clients/` release group; see the repository's changelog for the version.
