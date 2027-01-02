---
id: SPEC-0135
status: draft
issue: theholocron/holocron#3492
blocked-by: []
related:
  - theholocron/holocron#3466
  - rando-id/rando.id#1121
discussion:
  url: https://discord.com/channels/1303969001822486568/1588675450648002674
---

# Protected native Apple internal TestFlight CI

Status: draft. Tracking: #3492. First consumer: rando-id/rando.id#1121 (draft adoption PR rando-id/rando.id#1122).
This extends the existing Apple native capability (#3466), not web deployment. It makes internal TestFlight delivery
repeatable without hand-maintained workflows or secrets in application source. No CI upload is enabled by this draft.

## Increment 1: explicit internal-only export

The release provider has an explicit target. Preview exports set Xcode's `testFlightInternalTestingOnly=true`;
production exports omit it and still create an App Store draft without submitting. Both exports preserve the build
number selected before archiving (`manageAppVersionAndBuildNumber=false`). Internal TestFlight builds cannot be
promoted to external testing or an App Store release; archive again for production. Unit tests inspect both export
documents and verify that each target actually passes its document to Xcode. Keep existing private-key handling.

## Increment 2: preflight and native application contract (partially implemented)

The read-only probe checks key format, app, internal group, build-number access, the registered bundle identifier
and distribution certificate metadata on Linux. It normalizes the PEM for API and Xcode use and reports safe
diagnostics. An empty certificate list establishes only read access; it does not prove usable signing credentials.
Explicit release team selection is available through `apple.developerTeamId`. The optional `apple.release` block
selects a custom build-number alias, preview-only integer numbering and settings, and preview verification hooks.
Hooks use bounded process-group deadlines (`hookTimeoutMs`, default five minutes); failed archives and post-archive
hooks remove the cache archive. Version lookup and archive use the same restricted child environment. Releases with an explicit
Developer Team ID now check exact resolved marketing version, actual archived app identity/version/build and local
recursive code signature, including its signing team, after the consumer gate and before export. Each archive
validation capture has a two-minute deadline; failed checks remove the rejected archive. Production without an
explicit team retains the original default-build version lookup.

Continue extending the Apple provider, not consumer build scripts:

- Add a **read-only preflight** usable on Linux, using the App Store Connect client to authenticate, find the exact
  app and identify the intended internal group, check build readability, and read team provisioning access
  (bundle ID and distribution certificates). It never creates a profile, certificate, build, or group. It must fail
  closed on missing/malformed credentials, inaccessible resources, absent app/group/identifier or provider errors.
  Retain Apple's HTTP status and safe remediation without raw token, PEM or provider response. The team's App Store
  Connect issuer UUID and the bundle identifier's seed prefix cannot be treated as the Developer Team ID; verify
  the signing team separately during archive validation.
- Keep the existing `HOLOCRON_APP_STORE_CONNECT_KEY_ID`, `..._ISSUER_ID`, `..._PRIVATE_KEY` naming. Require a
  **team** API key, not an individual key. Require explicit Apple Developer Team ID in CI; do not confuse it with
  the issuer UUID. Normalize only recognized escaped newlines or CRLF, validate a PKCS#8 EC P-256 private key,
  and write it with mode 0600 to a temporary 0700 directory; remove it on success/failure/signal. Never put secret
  values in command arguments, outputs, caches or artifacts.
- Extend the Apple block with validated optional release configuration: build-number-setting alias, preview-only
  non-signing build settings, an argv pre-archive verification hook, and an argv post-archive validation hook.
  Disallow malformed keys/values, flags, reserved signing/version overrides and shell interpolation. Hooks run
  only from the trusted checkout and receive explicit app/temporary archive path, not credentials. Propagate
  nonzero exit before upload. Avoid arbitrary script interpolation at the workflow level.
- Verify the archive matches the configured app, marketing/build number, embedded targets, signing team and expected
  application-specific requirements; validate it with Xcode before export. An upload is not successful delivery until
  confirmed processed and in the named internal group; a processing timeout should be distinguishable from a
  completed group assignment. The provider now checks existing app/platform upload records before a preview archive,
  includes unknown-platform records conservatively, refuses unresolved uploads, and reads the exact build ID back
  from the named internal group after assignment. History and group scans have bounded cancellable deadlines,
  follow same-origin links with cycle detection, and do not impose an arbitrary page count.
  An unconfirmed preview is a nonzero result; do not automatically retry an upload. The API cannot identify the
  source commit of an earlier successfully processed build; full commit-level idempotency is not implemented.
- Export compliance is app-specific: never set a blanket exemption. The owner must confirm and declare the correct
  Info.plist value or complete App Store Connect compliance; surface the unresolved status.

## Increment 3: generated protected CI task (implemented in draft; not activated)

Declare a single opt-in native TestFlight task in the Holocron/Astromech registry and generated workflow templates.
Reuse the standard task-manifest generation; for cross-organization consumers use the registry's **inline**
generation path to run in the caller repository. This is not a hand-maintained application workflow. Cross-org
reusable workflow calls do not carry caller environment credentials as documented in
[task manifest architecture](../docs/agents/architecture/task-manifest-astromech.md).

The draft accepts a `deploy-testflight` task with `inline: true` and `with` fields `app`, `ref`, `environment`, `runner`, `xcode-version` and `node-version`. The task derives the platform, bundle identifier, internal group and developer team from the root Apple app, not caller overrides. The app must match exactly one root declaration. The GitHub Environment and exact branch protection must already exist before opt-in; generation cannot create or change them.

| Setting                             | Required behavior                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| app                                 | Resolve exactly one root Apple app with bundle ID, platform, internal group and Apple developer team.        |
| ref                                 | Explicit protected branch; restrict push and dispatch to the latest exact branch revision.                   |
| environment                         | Explicit GitHub Environment restricted to that branch.                                                       |
| runner, xcode-version, node-version | Explicit macOS runner label and exact Xcode and Node versions; pin pnpm through packageManager.              |
| delivery                            | Internal preview only; no alternate delivery mode or arbitrary command.                                      |
| concurrency                         | Serialize per repository and bundle ID, independent of task, branch or Environment; preserve active uploads. |

GitHub concurrency has repository scope. Use one publisher and repository per bundle identifier, with no parallel direct CLI delivery. New pending runs may replace earlier pending runs; the active run continues.

The source workflow is available to the inline generator but omitted from the generic starter templates. No repository receives the task until opted in. See the task-manifest architecture for the exact example and owner setup. Local tests of generation, YAML and shell guards use fixtures only; live Apple and Xcode verification has yet to happen.

Workflow generation and security tests must prove:

- A read-only preflight (no signing or upload) runs before a macOS allocation using the same immutable revision and environment
  credential names; secrets are scoped only to the ASC preflight and authenticated Xcode operations.
- No pull request, fork, arbitrary dispatch ref, untrusted checkout, `pull_request_target`, or unreviewed input can
  execute a credentialed job. Explicitly verify the protected ref and exact commit; checkout without persisting
  tokens and use only minimum permissions (`contents: read`).
- Install lockfile-frozen dependencies and signed/pinned toolchain inputs without signing credentials in scope.
  Pin action revisions and Holocron release; do not run dependency lifecycle scripts. Capture runner tool paths before checkout or setup, use those paths for later token-bearing checks, and override Bash startup with an empty file. Only the CLI checks the Apple key values. The owner must trust the checked-out code and pinned packages, and must not configure an alternate Apple credential source. Credentialed jobs only run after prerequisites and owner setup.
- Keep archive and export in a single macOS job; no key, unredacted distribution log, archive or exported package in
  CI artifacts. Print non-secret version/build number, stage and result with the App Store Connect link.
- Separate run status from installability. Missing groups, signing permission, provisioning, export compliance and
  processing timeout must yield actionable diagnostics. Never change environment protection/permissions automatically.
- Cover generated positive paths plus refusal of missing config, wrong refs, PRs, bad credentials and failing
  validation. Regeneration should be deterministic and only explicitly opted-in consumers get the task.

## Consumer rollout after release

Each consumer must preserve all existing app-specific release gates, custom build-number handling, preview branding,
embedded targets and archive validation. Do not replace them with a generic build that happens to upload. Owner-specific
export compliance declarations, Apple capabilities and schema checks remain consumer responsibility.

Pin a released compatible CLI/plugin version and regenerate the inline workflow via Holocron, keeping normal PR CI
unsigned. Verify generated configuration and negative paths first. Only after both repositories' checks pass and owner
approval, use the protected branch for an end-to-end verification run and verify the expected internal group shows the exact build.
Never run live publishing from this draft.

## Verification

Increment 1: XML/boolean unit tests, provider fake-machine integration tests, no network or Xcode required.
Increment 2: malformed/valid credential fixtures, fake ASC HTTP status matrix, archive-validation failure and
cleanup tests. Increment 3: generator snapshots and workflow event/ref/credential assertions, dry run on Linux,
then an owner-approved macOS/ASC end-to-end verification. A passing unit test is not proof of successful Apple delivery.
