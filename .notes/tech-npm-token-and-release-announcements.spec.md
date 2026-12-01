---
id: SPEC-0119
status: draft
issue: theholocron/holocron#2777
blocked-by: []
---

# An npm token for the first publish, and a Discord post for each release

## Problem

1. `holocron publish package --initial` runs `npm login --auth-type=web` whenever `npm whoami` fails, a browser flow on
   every bootstrap. npm has no service accounts to replace it.
2. A release is silent in Discord, while npm emails every maintainer once per package. `#releases` and its webhook
   exist (`.holocron/notifications.ts`) and nothing posts to it.

## Decision

### Part 1: a granular token for `--initial`

- **The token.** A granular access token made in the npmjs.com web UI (there is no API to make one): read and write,
  scoped to the `@theholocron` scope rather than named packages (a token limited to named packages cannot publish a
  package that does not exist yet, which is the `--initial` case), with "bypass 2FA" so no OTP is asked. It expires, and a
  write token that bypasses 2FA has the shortest allowed life, so it is a rotating secret, not a permanent one. The limits
  are npm's and change; the UI states them when the token is made.
- **Where it lives.** `HOLOCRON_NPM_TOKEN`, with the bare `NPM_TOKEN` as the fallback (already in `env-allowlist.ts`), read
  by `resolveValue()` so a 1Password Environment for `dev` or `local` supplies it with no `process.env` copy.
- **How it is used.** `runPublish()` passes it to its `npm` and `pnpm publish` calls through the child's environment
  (`npm_config_//registry.npmjs.org/:_authToken`), for that run only. No `.npmrc` is written, so nothing is left behind and
  nothing can be committed. With a token present the web login is skipped; with none, behaviour is unchanged. `npm whoami`
  still runs first, so a revoked or expired token is reported by name, not as a failed publish.
- **Steady state is untouched.** Releases stay on OIDC trusted publishing; the token is for `--initial` only. The existing
  "revoke this token" reminder (`print-next-steps.ts`) stays, now naming the token's expiry.
- **`doctor tokens`.** The token joins the expectations with its rotation (`rotation`, expiry) so it fails when due. npm
  has no `mintToken`, so `rotate tokens` names the npm tokens page as the way, as it does for any provider without one.

### Part 2: `holocron sync releases`

`sync` already carries `sync incidents` (a poster that is idempotent and reads what it posted), so the command is a step of
`sync`, not a new verb.

1. **What was published.** `--from <sha> --to <sha>` (the release's `previous` and `commit` outputs, as `deploy on-release`
   takes them). A package is published when its `version` in `package.json` differs between the two commits and it is
   public (not `private`, not an app). Each is a `name`, a `version` and the dist-tag (`latest` or `alpha`).
2. **The post.** One message in the `releases` channel through its webhook (`Notifications.send()`): the release's name
   (the tag, or the group's tag), the count, the channel, and a link to the GitHub Release.
3. **The thread.** The bot starts a thread on that message, named after the release, and posts one line per package
   (`@theholocron/cli 5.0.0-alpha.577`), in chunks under Discord's 2,000 character limit. A webhook cannot start a thread
   on a text channel's message, so this needs the bot token the Discord plugin already holds for provisioning, and the
   Create Public Threads permission on `#releases`. It needs two new optional methods on `Notifications`: the webhook post
   that returns the message id (`wait=true`), and `startThread(channel, messageId, name, lines)`; `send()` is unchanged.
4. **Idempotent.** The message carries a marker with the release tag (the way incident posts do). A rerun finds it and
   adds only the lines that are missing; it never posts twice.
5. **Where it runs.** A job in `ci/workflows/release.yml` after `release`, only when `commit` is not empty and the run is
   not a dry run. Like the deploy job, its failure fails only that job: the release is already on npm.
6. **`--dry-run`** prints the message and the thread lines and posts nothing. **`doctor notifications`** gains a row
   checking the bot can create threads in `#releases`.

## Not built

- **Turning off the npm emails.** No setting for the publish emails is known; the post makes them unneeded and a mail rule
  silences them. If one is found, it is a note here, not code.
- **npm hooks.** They would post one event per package, with no release summary, and need a relay.
- **A forum for releases.** A text channel with a thread was the ask; a forum would give a post per release natively but
  changes a channel that exists.
- **Part 1 for existing packages.** A package that exists is published by OIDC; the token is never used for it.

## Open questions

- Does the npm token go in the `local` or the `dev` Environment? The user said either: the command reads the layer the
  run resolves, so it needs no decision in code, only in the docs.
- Not verified live: that a granular token scoped to the organization's scope can publish a first version of a new
  package under the current npm rules, and that a webhook post with `wait=true` returns an id the bot can thread on.

## Plan

| #   | PR                                                                                          | Size |
| --- | ------------------------------------------------------------------------------------------- | ---- |
| 1   | `feat(cli): NPM token for publish package --initial` (token read, env hand-off, doctor row) | S    |
| 2   | `feat(notifications): post a message and start a thread` (`Notifications` methods, Discord) | M    |
| 3   | `feat(cli): sync releases` (the command, the `release.yml` job, docs)                       | M    |
