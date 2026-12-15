---
id: SPEC-0113
status: archived
issue: theholocron/holocron#2682
blocked-by: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1576516553338392636
---

# Token minting and `provider whoami`

Part of epic #2147 (check the permissions and rotation of every token). Tokens are made by hand today: one visit to a
vendor's page per plugin and per layer. This spec adds a way to ask a token who it is, and a way to make the next one
through the vendor's own API.

## Problem

`verifyToken` says whether a token is accepted and `probe <provider> token` proves its permissions, but only with an
`--environment` and one provider at a time. Nothing answers "who is this token, when does it stop working and what does
it reach" in one command. Making a token, and rotating one that is due (`TokenExpectation.rotation`), is a manual
round trip through a UI for every plugin and layer.

## Decision

### Part 1: `holocron provider <name> whoami`

A third provider action beside `setup` and `doctor` (`ProviderActionName`, `PluginExtras.whoami`), read-only. It reports
one row per fact: the identity the vendor gives (`verifyToken`'s subject), the expiry and age
(`tokenRotationRows()`), and the permissions the plugin declares for the token (`tokenExpectations()`), with the
`probe <provider> token --environment <layer>` command that proves them. `whoamiAction()` (exported from
`@theholocron/cli`, the way `connectionProbe()` is) builds the action from a plugin's `verifyToken`, its `tokens` and an
optional `lifetime()` reader, so a plugin adds it in a few lines. A token the plugin cannot resolve is a `fail` row
naming how to set one. No value is ever printed.

### Part 2: minting

The optional `mintToken(input)` on a plugin (`PluginExtras.mintToken`, `MintTokenInput`, `MintTokenResult`) asks the
vendor's API to make a token and returns the value once. `holocron provider <name> token --env <layer>` calls it (`new token` already stores a token in the keyring; the maintainer chose the `provider` home over a separate `new api-token`)
and gives the value to `handOffSecret()`, the private `.holocron/.private/.credentials` import file the other
hand-offs use. The value is never printed, logged or returned to a row. The CLI cannot write a 1Password Environment, so
the person imports the file; the old value is not revoked until the person says so (`--revoke-old` names it by id).

What a token may do comes from the declaration, not from a flag: Cloudflare's permissions for the layer
(`PluginToken.expect.permissions`) become the policy of the new token, so a `ci` token is made with Pages only. A vendor
whose tokens cannot be scoped (Vercel: team only) makes one of the vendor's own kind and says so in a row.

A minting call needs a more powerful bootstrap token (Cloudflare: API Tokens: Edit; Vercel: any account token), held
only on a maintainer's machine, never in `ci`. It stays manual, so this removes the per-layer round trips, not the
first token.

### Vendors

| Vendor     | Route                                  | Scoped by the declaration |
| ---------- | -------------------------------------- | ------------------------- |
| Cloudflare | `POST /user/tokens`                    | yes                       |
| Vercel     | `POST /v3/user/tokens`                 | no (team only)            |
| Others     | not built; each adds `mintToken` alone | per vendor                |

GitHub fine-grained tokens cannot be made through an API; Apps already have `new github-app`. Discord, Linear, Slack,
Postman, Codecov and Checkly are believed to be UI only and are not checked yet.

## Rollout

1. This spec.
2. `whoami` and its two first providers (Cloudflare, Vercel).
3. `mintToken`, the command and the same two providers.

4. `whoami` for every plugin that holds a token, minting for Neon and Axiom (built).
5. `holocron provider <name> revoke <token-id>` (built, instead of a `--revoke-old` flag on the mint): the optional
   `revokeToken(input: { id })` on a plugin deletes one token by the vendor's id (never a value). The CLI refuses an id
   outside `^[A-Za-z0-9._:-]{1,128}$` before a provider loads, always asks (`--yes`, `--dry-run`), and a token the vendor
   no longer has is a success. A plugin refuses the id of the token the call is made with where it can tell. Cloudflare,
   Vercel, Neon and Axiom have it.

Later, its own change: rotation of every token a `doctor tokens` row reports as due.

## Not verified

Against the live APIs: that Cloudflare accepts the policy built from the declaration, that Vercel returns the value once
in `bearerToken`, and which of the other vendors expose a route.
