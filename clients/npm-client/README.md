# `@theholocron/npm-client`

TypeScript client for the [npm registry](https://github.com/npm/registry/blob/main/docs/REGISTRY-API.md): who a token
is, and the latest version of a package.

## Install

```bash
pnpm add @theholocron/npm-client
```

## Usage

```ts
import { createNpmClient } from "@theholocron/npm-client";

const npm = createNpmClient({ token: process.env.NPM_TOKEN! });

const { username } = await npm.whoami(); // GET /-/whoami
const latest = await npm.packages.latestVersion("@theholocron/cli"); // GET /@theholocron%2Fcli, dist-tags.latest
```

`latestVersion()` is `undefined` when the registry does not have the package (a 404). The token is sent as
`Authorization: Bearer`. npm does not expose a token's creation date, expiry or permissions to the token itself, so the
client has no call for them.
