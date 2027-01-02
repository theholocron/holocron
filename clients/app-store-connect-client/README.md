# @theholocron/app-store-connect-client

A TypeScript client for the App Store Connect API — apps, builds, TestFlight groups, App Store versions, build uploads
and read-only provisioning.

## Installation

```bash
pnpm add @theholocron/app-store-connect-client
```

## Usage

```ts
import { createAppStoreConnectClient } from "@theholocron/app-store-connect-client";

const client = createAppStoreConnectClient({
  keyId: process.env.KEY_ID!, // the ten characters next to the key in App Store Connect
  issuerId: process.env.ISSUER_ID!, // the UUID above the list of keys
  privateKey: process.env.PRIVATE_KEY!, // the .p8 file's text (PEM, PKCS#8)
});

const app = await client.apps.findByBundleId("com.example.app");
const latest = await client.builds.latestNumber(app!.id, "IOS");
```

Every request carries a JWT signed with ES256 and the team's key (header `alg`, `kid`, `typ`; payload `iss`, `iat`,
`exp`, `aud: "appstoreconnect-v1"`). Apple does not accept a token that lasts more than 20 minutes, so the client signs one for 15,
reuses it until 2 minutes before it ends and then signs another: a long-lived client, or a list that spans two pages,
never sends one Apple would refuse. It uses Web Crypto, so it needs no JWT library and runs in Node and on an edge runtime.
Only a **team key** works: an individual key has a different payload and cannot use the provisioning endpoints.

## API

### `createAppStoreConnectClient(opts)`

| Option       | Type           | Default                                 | Description                                       |
| ------------ | -------------- | --------------------------------------- | ------------------------------------------------- |
| `keyId`      | `string`       | —                                       | The key's id (`kid`)                              |
| `issuerId`   | `string`       | —                                       | The team's issuer id (`iss`)                      |
| `privateKey` | `string`       | —                                       | The `.p8` file's text. Never printed or logged    |
| `baseUrl`    | `string`       | `https://api.appstoreconnect.apple.com` | Override base URL for testing                     |
| `fetch`      | `typeof fetch` | `globalThis.fetch`                      | Override fetch for testing                        |
| `now`        | `() => number` | `Date.now`                              | The clock, in milliseconds, for the token's times |
| `logger`     | `Logger`       | no-op                                   | Request and response diagnostics                  |
| `errors`     | `ErrorSink`    | no-op                                   | Reports transport failures and unexpected 5xx     |

Returns a client with six resource namespaces:

| Namespace                 | Method                                        | What it does                                                                                  |
| ------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `client.apps`             | `findByBundleId(bundleId)`                    | The app made for a bundle ID, or `undefined`                                                  |
| `client.builds`           | `list(appId, platform?)`                      | The app's builds, newest first, every page                                                    |
|                           | `latestNumber(appId, platform?)`              | The highest build number Apple has, comparing the dotted numbers as numbers                   |
|                           | `get(buildId)`                                | One build, for its `processingState`                                                          |
| `client.betaGroups`       | `list(appId)`                                 | The app's TestFlight groups, and whether each is internal                                     |
|                           | `hasBuild(groupId, buildId)`                  | Confirms the exact ID in the group, stopping at the match                                     |
|                           | `addBuild(groupId, buildId)`                  | Adds a build to a group; an external group still needs Apple's review, which is not asked for |
| `client.appStoreVersions` | `list(appId)` / `platforms(appId)`            | The versions, or the platforms the app has a version for                                      |
|                           | `findDraft(appId, platform)`                  | The version still being prepared (`PREPARE_FOR_SUBMISSION`), or `undefined`                   |
|                           | `createDraft(appId, platform, versionString)` | Makes a version to prepare                                                                    |
|                           | `attachBuild(versionId, buildId)`             | Attaches a build to a version. Submits nothing                                                |
| `client.buildUploads`     | `list(appId)` / `get(uploadId)`               | Apple's record of builds that were sent. Read only                                            |
| `client.provisioning`     | `hasBundleId(bundleId)`                       | Checks whether exactly one registered identifier matches the full bundle ID                   |
|                           | `readDistributionCertificates()`              | Checks read access to distribution certificate type metadata, not certificate contents        |

The provisioning methods are read-only. A complete, explicitly empty certificate list establishes read access only;
malformed pages or certificate types stop verification. Neither method proves Developer Team ID, certificate availability,
cloud signing, or upload permissions. They never create or modify profiles, certificates or identifiers.

Lists are JSON:API pages; the client follows `links.next`, and only a link on Apple's own host, so the token never goes
anywhere else. Every page must explicitly supply its resource list; an incomplete page or continuation throws a safe
list error. Build and upload histories and group membership use a separate two-minute, cancellation-aware scan with
repeated-link detection rather than a fixed page count. A positive membership check stops at the exact build ID;
a negative check requires the complete list. Upload records retain unknown platform as absent and accept both string
and nested state values; an unknown state is not treated as a completed upload. HTTP errors are `ProviderApiError` (from `@theholocron/http-client`) with Apple's `errors[].detail` in the
message and the raw body in `details`.

This client was written against Apple's documentation and is tested with a stubbed `fetch`; it has not been run against
the live API.

## License

MIT
