# `@theholocron/holocron-plugin-npm`

npm plugin for [Holocron](../../cli/cli). Implements the `registry` capability against the npm registry (`whoami`,
`latestVersion`) and checks the stage-only npm token (`HOLOCRON_NPM_TOKEN`) that `holocron publish package --initial`
stages new packages with.

## Install

```bash
pnpm add -D @theholocron/holocron-plugin-npm@alpha
```

## Auth

The token is a stage-only granular access token, made by hand at <https://www.npmjs.com/settings/~/tokens> (Read and
write, the `@theholocron` scope, 2FA bypass off, a short expiry). Resolution order:

1. `--token <TOKEN>` flag on the holocron invocation
2. `HOLOCRON_NPM_TOKEN` env var
3. `NPM_TOKEN` env var
4. The `credentials` providers' variables (a 1Password Environment)
5. Keyring `npm`, set via `holocron new token npm <token>`

It is held in the `agent` layer only.

## Config

```ts
providers: {
  registry: "npm",
}
```

The token only ever goes to `https://registry.npmjs.org`. A `baseUrl` option (for a test server) is refused unless
`unsafeBaseUrl: true` is also set, so a changed config cannot send the token to another host. Each registry request is
abandoned after 15 seconds.

## Checking the token

```bash
holocron probe npm token --environment agent
holocron provider npm whoami
```

The probe reports that the token is set and that the registry accepts it. npm exposes neither a token's age or expiry
nor its permissions to the token, so the rotation and permissions rows are `info`, and it cannot tell a stage-only token
from one that can publish directly.
