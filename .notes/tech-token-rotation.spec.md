---
id: SPEC-0116
status: draft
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
default, a 14 day warning), near its expiry or expired. To act on it a person reads the rows, works out which providers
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
   then `holocron provider <name> revoke <old-id>`. The old id is the one the vendor's page shows. It is not read for
   the person: the token a layer holds is in a 1Password Environment the run reads in memory and the plugin is never
   handed, and `provider <name> whoami` describes the token this machine resolves, which need not be the one the layer
   holds, so printing its id as "the old one" could name the wrong token.

## Not built

Writing a 1Password Environment, running the sync, a schedule (a person is in the loop for the import), finding the old
token's id for the person (see 4), and a provider with no mint API (it is only listed).

## Not verified

Against any live vendor: the whole flow is the existing doctor, mint and hand-off steps joined together.
