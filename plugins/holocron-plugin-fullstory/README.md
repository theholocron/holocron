<!-- editorconfig-checker-disable-file -->

# `@theholocron/holocron-plugin-fullstory`

FullStory plugin for [Holocron](../cli). Implements the `analytics`
capability against the [FullStory server API](https://developer.fullstory.com/server/v2/getting-started/):
it proves the API key and names the env key the browser snippet needs.

## Install

<!-- prettier-ignore -->
```bash
pnpm add -D @theholocron/holocron-plugin-fullstory

```

## Auth

Token resolution order:

1. `--token <KEY>` flag on the holocron invocation
2. `HOLOCRON_FULLSTORY_TOKEN` env var
3. `FULLSTORY_API_KEY` env var
4. Keyring `fullstory.<org>` — tried first when an org is active via `--org`, `HOLOCRON_ORG`, or `org` in `holocron.config.ts`
5. Keyring `fullstory` — unnamespaced fallback; set via `holocron new token fullstory <key>`

The key is sent as `Authorization: Basic <key>`. A **Standard** key is enough
for `whoami`. Keys are made in FullStory (Settings, Integrations, API keys).

## Config

<!-- prettier-ignore -->
```jsonc
{
  "providers": {
    "analytics": "fullstory",
  },
}

```

## What's implemented

| Method     | What it does                                                                                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `describe` | Returns `{ provider: "fullstory", envKeys: ["NEXT_PUBLIC_FULLSTORY_ORG_ID"] }` — the organization id the browser snippet is keyed by (a public id, not a secret). |
| `whoami`   | Calls `GET /v2/organization/quotas` to prove the key. FullStory names no organization, so `org` is `fullstory (<data center>)`, read from the key's prefix.       |

There is no `ensureProject`: FullStory has no project to create.
