---
id: SPEC-0116
status: archived
issue: theholocron/holocron#2717
blocked-by: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1576836652104417292
---

# Rotating the tokens `doctor tokens` reports as due

Follows `tech-token-minting` (#2682): `provider <name> token` makes a replacement and `provider <name> revoke <id>`
deletes the old one. Nothing joins them to the check that says a token is due.

## Problem

`holocron doctor tokens` fails a layer's token that is past its declared rotation (`TokenExpectation.rotation`, 90 days by
default, a 14 day warning), near its expiry or expired. (A GitHub token has an expiry and no creation date, and every one is made with a 366-day
life, so it is rotated by its expiry alone and never by the 90-day age; ADR-0032.) To act on it a person reads the rows, works out which providers
can make a token, runs the mint for each, imports the value, syncs it and finds the old token's id.

## Decision

`holocron rotate tokens [--env <layer>...] [--yes] [--dry-run]`, a `workspace` command and the first of a new `rotate`
verb. It reads the same rows `doctor tokens` does, so the two cannot disagree, and replaces what is due.

1. **Plan, read-only.** It runs `runDoctorTokens()` with its output silenced and takes the failing rows that carry a
   rotation problem: a problem starting `expiry:` or `age:` (`ROTATION_LABELS`, the labels `tokenRotationRows()` writes),
   so a token that fails only for a permission is not rotated. The row id (`tokens:<layer>:<provider>:<envName>`) names the
   layer, provider and token. `--env` limits it to the given layers.
2. **Which can be replaced.** A provider that returns `mintToken` (`PluginLoader.mintTokens()`, or `loadMintToken()` for a
   provider only a workspace package names) can; one that cannot is a failing row naming the vendor's dashboard as the
   way, so the exit code still says something is due.
3. **Act, asks once.** One question for the whole run (`--yes` skips it, `--dry-run` stops after the plan, no terminal
   without `--yes` is a `NonInteractiveError`). Each replaceable token then goes through `runProviderToken()` with
   `yes: true`, which makes the token and hands it to the private import file, one at a time, because each hand-off waits
   for its 1Password import. A failure on one is a row; the next still runs.
4. **It revokes nothing and syncs nothing.** The CLI cannot write a 1Password Environment, so it cannot know the import and
   the sync happened. It ends with the order of what is left for each replaced token: `holocron sync secrets --env <layer>`,
   then `holocron provider <name> revoke <old-id>`. The old id is read for the person, never guessed: the token a layer
   holds is in a 1Password Environment the run reads in memory, and `doctor tokens` already builds the loader again with
   that held token as the provider's `cliToken`, so a plugin is handed the layer's own token for the run. `rotate tokens`
   does the same (`readLayerTokenId()`) and asks the plugin's optional `readTokenId` (the vendor's id for the token it
   was built with). When the id is read and is a plain id, the last row names the exact `revoke <id>` command; when it
   cannot be (the Environment is unreadable, the layer does not hold the token, the provider has no `readTokenId`, it
   returns nothing or throws) the row says so, with the reason, and sends the person to the vendor's token page. Only
   Cloudflare and Vercel have `readTokenId`. `provider <name> whoami` is not used for this: it describes the token this
   machine resolves, which need not be the one the layer holds.

## Not built

Writing a 1Password Environment, running the sync, a schedule (a person is in the loop for the import), reading the old
token's id for a provider with no `readTokenId` (Neon, Axiom and the rest, see 4), and a provider with no mint API (it is only listed).

## Not verified

Against any live vendor, the two id reads included (Cloudflare `/user/tokens/verify`, Vercel `/v5/user/tokens/current`): the whole flow is the existing doctor, mint and hand-off steps joined together.
