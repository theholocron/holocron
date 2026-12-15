---
id: SPEC-0119
status: archived
issue: theholocron/holocron#2777
blocked-by: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1577362698000142386
---

# An npm token for the first publish, and a Discord post for each release

## Problem

1. `holocron publish package --initial` runs `npm login --auth-type=web` whenever `npm whoami` fails, a browser flow on
   every bootstrap. npm has no service accounts to replace it.
2. A release is silent in Discord, while npm emails every maintainer once per package. `#releases` and its webhook
   exist (`.holocron/notifications.ts`) and nothing posts to it.

## Decision

### Part 1: a stage-only token for `--initial`

npm is ending direct publishing with granular tokens (January 2027 per its docs), so a token that publishes without 2FA is
not an option. What replaces it is **staged publishing** (npm CLI 11.15 or later, Node 22.14 or later, 2FA on the account):
`npm stage publish` uploads a version that is not public until a maintainer approves it with 2FA (`npm stage approve <id>`,
or the Staged Packages tab). A **stage-only** granular token can stage and cannot publish.

Verified by hand on 2026-12-01: a stage-only token scoped to `@theholocron` (no 2FA bypass, no IP range, no org
permission) ran `npm stage publish` for `@theholocron/stage-test`, a package that did not exist, and got a stage id with
status `validating`. No real version was published. npm's docs say a new package's name also appears on the registry with
a public placeholder version, `0.0.0-stage`, until the stage is approved or rejected; that was not looked at on the
registry. It cannot be avoided from here (a package that has never existed must exist to be staged), so staging a new
package makes its name visible before anyone approves it.

- **The token.** Made in the npmjs.com web UI (no API): Read and write (stage only), `@theholocron` scope, 2FA bypass
  unchecked, a short expiry. It is a rotating secret.
- **Where it lives.** `HOLOCRON_NPM_TOKEN`, with the bare `NPM_TOKEN` as the fallback (already in `env-allowlist.ts`), read
  by `resolveValue()` so a 1Password Environment for `dev` or `local` supplies it with no `process.env` copy.
- **How it is used.** With a token present, `publish package --initial` stages each new package with `npm stage publish`
  (the token in the child's environment as `npm_config_//registry.npmjs.org/:_authToken`, for that run only; no `.npmrc` is
  written) instead of publishing, then prints one `npm stage approve <id>` per package and the Staged Packages link. The
  person approves each, which asks for 2FA, so the command removes the browser login and the upload, not the approval. It
  publishes nothing itself. With no token, behaviour is as today (web login, direct publish). A package that exists is
  never staged by this path. `npm whoami` runs first, so an expired token is reported by name. The dist-tag the run
  uses (`--tag`, `alpha` by default for `--initial`) is passed to `npm stage publish`, so approving applies it.
- **Partial runs and reruns.** When a later package fails to stage, the ones already staged are still reported, each with
  its stage id and `npm stage approve <id>` line, and the exit is a failure. A rerun does not stage them twice: before
  staging it reads `npm stage list` (id, package name, version, status) and reports a pending stage for the same name and
  version again instead of uploading it. A package whose only version on npm is the `0.0.0-stage` placeholder is not
  counted as already published, so the existing-package filter does not skip it.
- **Requirements the command checks.** `npm --version` of 11.15 or later and `node --version` of 22.14 or later; the
  command names the version it needs and stops, and does not fetch a newer npm itself.
- **Steady state is untouched.** Releases stay on OIDC trusted publishing. The existing "revoke this token" reminder
  (`print-next-steps.ts`) stays, now naming the token's expiry.
- **`doctor tokens`.** The token joins the expectations with its rotation (`rotation`, expiry) so it fails when due. npm
  has no `mintToken`, so `rotate tokens` names the npm tokens page as the way, as it does for any provider without one.

### Part 2: `holocron sync releases`

`sync` already carries `sync incidents` (a poster that is idempotent and reads what it posted), so the command is a step of
`sync`, not a new verb.

1. **What was published.** `--from <sha> --to <sha>` (the release's `previous` and `commit` outputs, as `deploy on-release`
   takes them). A package is published when its `version` in `package.json` differs between the two commits and it is
   public (not `private`, not an app). Each is a `name`, a `version` and the dist-tag (`latest` or `alpha`). The first
   release has no earlier tag, so `previous` is empty and `--from` is absent: every public package then counts as
   published, and the announcement lists them all.
2. **The post.** One message in the `releases` channel through its webhook (`Notifications.send()`): the release's name
   (the tag, or the group's tag), the count, the channel, and a link to the GitHub Release.
3. **The thread.** The bot starts a thread on that message, named after the release, and posts one list item per package, each linking to its version on npm
   (`@theholocron/cli 5.0.0-alpha.577`), in chunks under Discord's 2,000 character limit. A webhook cannot start a thread
   on a text channel's message, so this needs the bot token the Discord plugin already holds for provisioning, and the
   Create Public Threads permission on `#releases`. It needs five new optional methods on `Notifications`, the ones in
   `capabilities.type.ts`: `sendWithId(channel, message)` (the webhook post that returns the message, `wait=true`),
   `findMessage(channel, marker)`, `startThread(message, name)`, `postToThread(threadId, lines)` and
   `readThread(threadId)`; `send()` is unchanged.
4. **Idempotent.** The message carries a marker with the release tag (the way incident posts do). A rerun finds it and
   adds only the lines that are missing; it never posts twice. `findMessage` reads back through the channel in pages of
   100, up to 1,000 messages, before it decides there is no post, so newer chatter does not hide a release. A post older
   than that counts as not found, and the cap is the stated limit. There is no lock: the release workflow's concurrency
   group queues the runs of one ref, so two announcements of one release do not overlap there, and two started by hand at
   the same moment could both post (accepted: the marker is looked up before each post, and a duplicate is a visible,
   harmless message).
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
- Not verified live: that a webhook post with `wait=true` returns an id the bot can thread on; that `npm stage approve`
  accepts `--otp` (so an approval can be scripted); the `0.0.0-stage` placeholder's effect on a real package name.
- Is the public placeholder acceptable for a real package name? It is public until the stage is approved or rejected.

## Plan

| #   | PR                                                                                          | Size |
| --- | ------------------------------------------------------------------------------------------- | ---- |
| 1   | `feat(cli): NPM token for publish package --initial` (token read, env hand-off, doctor row) | S    |
| 2   | `feat(notifications): post a message and start a thread` (`Notifications` methods, Discord) | M    |
| 3   | `feat(cli): sync releases` (the command, the `release.yml` job, docs)                       | M    |
