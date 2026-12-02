---
id: SPEC-0084
status: accepted
issue: theholocron/holocron#2149
blocked-by: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1570940201059229829
---

# Token declaration

Child of epic #2147 (check the permissions and rotation of every token). One typed place says, for each token a plugin
takes, which layers hold it and what it must and must not be able to do there.

## Problem

`PluginToken.expect` (#2140) was a Cloudflare-only map of layer to permission to rule, with no way to say that a layer
holds a token without permission rules, and every reader walked the map itself.

## Decision

The declaration lives in the plugin's `tokens` export (`PluginToken.expect`), beside `envName`, `vendorEnvName` and
`keyringKey`, which already say where a token is looked up. It is not a `.holocron/` area: the permissions are a fact
about the plugin's code (what it calls), not about one repository, so they ship with the plugin and cannot drift from
it. A repository that needs to differ would be a later, narrower override, not the default.

```ts
type PermissionRule = "required" | "absent";

interface TokenExpectation {
  /** Layers that hold the token with no permission rules (rotation-only). Default: the layers `permissions` names. */
  layers?: readonly EnvironmentLayer[]; // "local" | "dev" | "ci" | "prod"
  /** Per layer, each permission (the plugin's own name) and its rule. */
  permissions?: Partial<Record<EnvironmentLayer, Record<string, PermissionRule>>>;
}

interface PluginToken {
  // ...envName, vendorEnvName, keyringKey, ...
  expect?: TokenExpectation;
}
```

One reader, exported from `@theholocron/cli`, is how everything else reads it:

```ts
tokenExpectations(tokens: readonly PluginToken[], filter?: { layer?: string; envName?: string }): LayerTokenExpectation[];
// { envName, layer, rules, required: string[], absent: string[] }, one per token and layer that holds it,
// in the order local, dev, ci, prod
```

The token probes (`probe <provider> token --environment <layer>`), the later `doctor` entry and the docs check
(`docs tokens` comparing the table in `tokens.mdx`) call `tokenExpectations()` and never read `expect` directly. A layer
no token holds yields no entry, which a probe reports as "no expectations declared".

## Rotation (#2157)

The rotation age is declared with the permissions, **per token with a default**: `TokenExpectation.rotation`
(`{ maxAgeDays?, warnDays? }`) applies to every layer that holds the token, and a token that says nothing gets
`DEFAULT_TOKEN_ROTATION` (90 days old, an expiry flagged 14 days ahead). `tokenExpectations()` returns the merged policy
as `LayerTokenExpectation.rotation`, so no reader applies the default itself. One policy per token and not per layer or
per provider: a token's risk is the same wherever it sits, and a provider with several tokens (Sentry) differs by token.

Reading a token's age is provider-specific, so the CLI only has the neutral half: `TokenLifetime { createdAt?, expiresAt? }`
and `tokenRotationRows(lifetime, rotation, now)` (exported from `@theholocron/cli`), which a token probe calls with what
its provider exposes. `lifetime` is `undefined` when the provider exposes nothing, and the row says so (`info`), never a
pass. An expired token, one inside `warnDays` of its expiry and one older than `maxAgeDays` fail; an unreadable date is
`info`. Cloudflare gives `expires_on` and `not_before` from `/user/tokens/verify` (the start of validity, the nearest to a
creation date); an account or zone token gets a 401 there, so it is reported as not exposed. Other providers adopt it by
filling `TokenLifetime`.

## Forbidden layers (#2825)

`layers` and `permissions` say where a token must be; nothing said where it must not be, so a token declared for one
layer and copied by hand into another was never looked at. `TokenExpectation.forbiddenLayers?: readonly EnvironmentLayer[]`
names the layers whose Environment must not hold the token at all (the stage-only npm token: every layer but `agent`).

- **A separate reader.** `tokenExpectations()` is unchanged: it lists the layers that hold a token, and its readers (the
  probes, due and rotate tokens, the docs check) never see a forbidden layer. `forbiddenTokenLayers(tokens, filter?)`
  (`commands/forbidden-token-layers/`, exported from `@theholocron/cli`) returns `{ envName, layer, declaredFor }[]`, in
  `ENVIRONMENT_LAYERS` order, with the same `{ layer, envName }` filter.
- **A layer is declared or forbidden, never both.** A layer in `forbiddenLayers` that is also in `layers` or a key of
  `permissions` throws a `ConfigError` where the declaration is read, as does a word that is not a layer. Every layer
  word (`local`, `dev`, `ci`, `prod`, `preview`, `agent`) reads a vault Environment, so none is left out; `test` is not
  a layer word.
- **`doctor tokens`** adds, per provider and forbidden layer, a row `tokens:<layer>:<provider>:<envName>` titled like the
  others. It reads the layer's Environment with `environmentTokens()` (same vault, same errors). A token the Environment
  does not hold (`HoldsNoTokenError`, or none of that name) is an `ok` row, "not held, as declared". A token it holds is
  a `fail` row: "`<envName>` is held in `<environment>` but is declared only for `<layers>`". An Environment that cannot
  be read is a `skip` with the reason, never a pass. The value is never printed or logged and no provider probe runs
  against it. Rows count in the summary and the exit code like any other. `doctor tokens` has no layer flag, so there is
  no filter to extend. `local` is read the way the CLI reads it (`- local` over `- dev`), so a token held in `dev` also
  fails a forbidden `local`.
- **Who declares it.** Only the npm token, for now. A token deliberately held in several layers (the same GitHub token
  in `local` and `ci`) would start failing, so each token that sits in one layer is a decision for its maintainer, not a
  default.

## Not decided here

The `doctor` entry's name and a scheduled run stay with #2147 and their own issues.
