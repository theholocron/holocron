---
id: SPEC-0120
status: archived
issue: theholocron/holocron#2817
blocked-by: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1577456545283707053
---

# An npm provider so `doctor tokens` checks the npm token

Follow-up from #2777 (SPEC-0119, part 1), which left "`doctor tokens` has no npm row" open.

## Problem

`holocron doctor tokens` only checks the tokens that provider plugins declare (`PluginToken`, `tokenExpectations()`).
npm has no plugin, so the stage-only npm token (`HOLOCRON_NPM_TOKEN`, held by the `agent` layer) is not checked at all:
nothing says whether it is present, still accepted by the registry, or due for rotation.

## Decision

### A `registry` capability

Single, optional (no repository has to declare it): the package registry a repository publishes to.

```ts
interface Registry extends ProviderIdentity {
  readonly key: "registry";
  /** Who the configured token is. Throws when the registry refuses the token. */
  whoami(): Promise<{ username: string }>;
  /** The latest version of a package, or `undefined` when the registry does not have it. */
  latestVersion(name: string): Promise<string | undefined>;
}
```

`latestVersion()` is the question `publish package --initial` asks today with `npm view`. `publish package` is **not**
rewired to the capability here: this part adds the provider and the token check only.

The capability is a value the organization's `holocron_capabilities` property has to allow before a repository
declares it (`holocron apply properties`), and `doctor` has no deep check for it (the token probe is the check).

### `@theholocron/npm-client` (`clients/`)

- `whoami()` is `GET https://registry.npmjs.org/-/whoami` with `Authorization: Bearer <token>`; it returns `{ username }`.
- `packages.latestVersion(name)` is `GET /<name>` with a scoped name written `@scope%2Fname`, sent with
  `accept: application/vnd.npm.install-v1+json` (the abbreviated document), and returns `dist-tags.latest`, or
  `undefined` on a 404. Any other failure is a `ProviderApiError`.
- Built on `@theholocron/http-client`; tests inject `fetch` and never call the real registry.

### `@theholocron/holocron-plugin-npm` (`plugins/`)

`createPlugin()` returns `capabilities.registry`, `probes.token` and `whoami`; the module exports `tokens`,
`verifyToken` and `AUTH_HINT`, like the other plugins.

The token: `envName: "HOLOCRON_NPM_TOKEN"`, `vendorEnvName: "NPM_TOKEN"`, `keyringKey: "npm"`,
`page: "https://www.npmjs.com/settings/~/tokens"` and

```ts
expect: { layers: ["agent"], rotation: { maxAgeDays: 30, warnDays: 7 } }
```

The `agent` layer is the only one that holds it (it is already an `EnvironmentLayer`, so `tokenExpectations()` needs no
change). A short rotation, because the token is a short-lived stage-only token.

`verifyToken` calls `whoami` and returns the username as the identity.

### What the probe can and cannot say

`holocron probe npm token [--environment <layer>]` reports:

- the token is present (never printed) and, with a layer, whether that layer is one that should hold it;
- the token is valid: the registry answers `whoami` with a user name;
- the token's age and expiry are **not exposed** by npm to the token itself (listing tokens needs a logged-in session),
  so `tokenRotationRows(undefined, ...)` says so as an `info` row, never a pass;
- permissions cannot be read from npm (`info`), and the probe says plainly that it cannot tell a stage-only token from
  one that can publish directly.

A refused token (401, 403) is a `fail` row; a network error or a 5xx is a `fail` row too.

### This repository

`holocron.config.ts` gets `registry: "npm"` under `providers`, and the root `package.json` links the plugin
(`link:./plugins/holocron-plugin-npm`).

## Not decided here

- Rewiring `publish package` (`npm view`, `npm whoami`) to the capability.
- `rotate tokens` for npm: npm has no `mintToken`, so the rotation is by hand at the tokens page.
- After merge, by the maintainer: `holocron apply properties` for the new `registry` value, the first publish of the two
  new packages (`publish package --initial`), and the Trusted Publisher entries for them.
