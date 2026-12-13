# @theholocron/fullstory-client

A TypeScript client for the FullStory server API (v2): users, custom events, sessions (replay links) and the
organization's quotas.

## Installation

```bash
pnpm add @theholocron/fullstory-client
```

## Usage

```ts
import { createFullStoryClient } from "@theholocron/fullstory-client";

const client = createFullStoryClient({ apiKey: process.env.FULLSTORY_API_KEY! });

// Prove the key (a Standard-level read)
const quotas = await client.organization.quotas();

// Create or update a user, then send an event for them
const { id } = await client.users.create({ uid: "user-123", email: "ada@example.com" });
await client.events.create({
  name: "Support Ticket",
  user: { uid: "user-123" },
  session: { use_most_recent: true },
  properties: { priority: "Normal" },
});

// Replay links for a user's recent sessions
const { results } = await client.sessions.list({ uid: "user-123", limit: 5 });
```

## API

### `createFullStoryClient(opts)`

| Option    | Type           | Default                     | Description                                                                              |
| --------- | -------------- | --------------------------- | ---------------------------------------------------------------------------------------- |
| `apiKey`  | `string`       | —                           | FullStory API key, sent as `Authorization: Basic <key>`                                  |
| `baseUrl` | `string`       | `https://api.fullstory.com` | Override the API root; FullStory routes `api.fullstory.com` to the key's own data center |
| `fetch`   | `typeof fetch` | `globalThis.fetch`          | Override fetch for testing                                                               |

| Method                               | Endpoint                      | Key level |
| ------------------------------------ | ----------------------------- | --------- |
| `organization.quotas()`              | `GET /v2/organization/quotas` | Standard  |
| `users.create(input)`                | `POST /v2/users`              | Standard  |
| `users.update(id, input)`            | `POST /v2/users/{id}`         | Standard  |
| `users.get(id, { include_schema })`  | `GET /v2/users/{id}`          | Architect |
| `users.list(filters)`                | `GET /v2/users`               | Architect |
| `users.delete(id)`                   | `DELETE /v2/users/{id}`       | Architect |
| `events.create(input)`               | `POST /v2/events`             | Standard  |
| `sessions.list({ uid, email, ... })` | `GET /v2/sessions`            | Standard  |

Architect keys need an Enterprise plan. Not covered: batch imports, the streaming user import, session context and
summaries, visit profiles, annotations and idempotency keys.

## License

MIT © [Newton Koumantzelis](https://github.com/iamnewton)
