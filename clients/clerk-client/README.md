# `@theholocron/clerk-client`

TypeScript client for the [Clerk Backend API](https://clerk.com/docs/reference/backend-api).

## Install

```bash
pnpm add @theholocron/clerk-client
```

## Usage

```ts
import { createClerkClient } from "@theholocron/clerk-client";

const clerk = createClerkClient({ token: process.env.CLERK_SECRET_KEY! });

// List users
const users = await clerk.users.list({ limit: 10 });

// Get a user by ID
const user = await clerk.users.get("user_abc123");

// Create a user
const newUser = await clerk.users.create({
  first_name: "Jane",
  last_name: "Doe",
  email_address: ["jane@example.com"],
});

// Update a user
await clerk.users.update("user_abc123", { first_name: "Janet" });

// Delete a user
await clerk.users.delete("user_abc123");

// Ban / unban
await clerk.users.ban("user_abc123");
await clerk.users.unban("user_abc123");

// Lock / unlock
await clerk.users.lock("user_abc123");
await clerk.users.unlock("user_abc123");
```

## Verifying webhooks

`verifyWebhook` checks a Clerk webhook (a Svix delivery) and returns the typed event. It uses `node:crypto`, so there
is no extra dependency. Pass the **raw** request body (not re-serialised JSON), the headers and the endpoint's signing
secret (`whsec_...`, from the Clerk dashboard).

```ts
import { ClerkWebhookVerificationError, verifyWebhook } from "@theholocron/clerk-client";

export async function POST(req: Request) {
  const body = await req.text();
  try {
    const event = verifyWebhook(body, req.headers, process.env.CLERK_WEBHOOK_SECRET!);
    if (event.type === "user.created") {
      // event.data is a ClerkWebhookUser
    }
    return new Response("ok");
  } catch (error) {
    if (error instanceof ClerkWebhookVerificationError) return new Response(error.code, { status: 400 });
    throw error;
  }
}
```

`headers` is a `Headers` or a plain object with `svix-id`, `svix-timestamp` and `svix-signature`. A timestamp more
than 300 seconds from now (either way) is rejected; change it with `{ toleranceSeconds }`. Errors are
`ClerkWebhookVerificationError` with a `code`: `missing_headers`, `invalid_secret`, `invalid_timestamp`,
`timestamp_too_old`, `timestamp_too_new`, `invalid_signature` or `invalid_payload`. Typed events: `user.created`,
`user.updated`, `user.deleted`; any other type is returned as `ClerkOtherEvent` with untyped `data`.

## Status

`v0.11.3` — published on npm. APIs may shift before v1.
