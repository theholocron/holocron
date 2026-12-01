# A stage-only npm token for `publish package --initial`

Part 1 of SPEC-0119 (`.notes/tech-npm-token-and-release-announcements.spec.md`, #2777).

npm needs a package to exist before Trusted Publishing can be set up on it, so the first publish of a new package cannot
use OIDC. npm is ending direct publishing with granular tokens, so the token this path takes cannot publish: it can only
stage. `npm stage publish` (npm CLI 11.15 or later) uploads a version that stays private until a maintainer approves it
with 2FA (`npm stage approve <id>`, or the Staged Packages tab on npmjs.com).

## What the command does

- `runPublish()` (`cli/cli/src/commands/publish/run-publish/`) reads the token with
  `resolveValue(["NPM_TOKEN"], env, { prefix: PREFIX })`: `HOLOCRON_NPM_TOKEN`, then `NPM_TOKEN`, then the `credentials`
  providers' variables, so a 1Password Environment (`local` or `dev`) supplies it. No bare `process.env` read.
- With a token: `npm --version` must be 11.15.0 or later and `node --version` 22.14.0 or later (else the command stops and
  names the version; it never fetches either), `npm whoami` runs with the token (an `E401` is reported as an expired or revoked `HOLOCRON_NPM_TOKEN`), no
  `npm login` runs, and `stagePackages()` (`publish/stage-packages/`) stages each package that does not yet exist on npm.
- Each package is packed with `pnpm pack` (npm does not rewrite `workspace:` ranges) and the tarball is staged:
  `npm stage publish <tarball> --access public --tag <tag>`. The stage id is read from
  `+ <name>@<version> (staged with id <uuid>)` (`parseStageId()`).
- The command prints one `npm stage approve <id>` line per package, says that approving asks for 2FA (`--otp <code>`),
  and names the Staged Packages tab. It never approves and never publishes.
- **Partial runs and reruns.** `stagePackages()` first reads `npm stage list` (`parseStageList()`: id, package name, version,
  status) and reports a stage already pending for the same name and version again (`resumed: true`) instead of uploading
  it. When a later package fails, the ones staged before it are still printed with their approve lines and the run exits
  as a failure. `filterNewPackages()` treats a package whose only version is npm's `0.0.0-stage` placeholder as not
  bootstrapped, so a rerun reaches it.
- With no token the behaviour is unchanged (web login, direct `pnpm publish`).

## `publish approve` (#2803)

`holocron publish approve [--otp] [--yes] [--dry-run]` (`publish/approve-stages/`, `approveStages()`) is the approving
half. It checks `npm --version` (`npmVersionSupportsStage`), reads `npm stage list` with the maintainer's own npm
session, keeps the stages (`parseStageList()`) whose name is a discovered public package of this repository
(`discoverPublicPackageEntries()`, the same `--group`/`--exclude-group`/`--package` scope as `publish package`) and
whose status is pending, then runs `npm stage approve <id>` for each after one question (`--yes`, else a
`NonInteractiveError` without a terminal). Pending means not `approved`, `rejected`, `published`, `cancelled`,
`canceled` or `expired` (`isPendingStage()`): the one status seen by hand is `validating`, and an unknown or empty
status counts as pending. With `--otp` the code goes to every approval and is redacted from every printed line
(`redactOtp()`, and the code is cut from npm's output); without it the approval inherits the terminal's stdio so npm can
prompt. `defaultApproveExec` drops `HOLOCRON_NPM_TOKEN`, `NPM_TOKEN`, npm's registry auth variable and `HOLOCRON_OTP`
from the child's environment, and the command never calls `resolveValue()`. A failed approval is a row and the rest
still run (exit non-zero); nothing pending is a success; `--dry-run` approves nothing. Not run against real npm.

## The token never leaks

It reaches `npm` only as `npm_config_//registry.npmjs.org/:_authToken` in that child's environment (`exec`'s `env`
option, merged over the inherited environment by `defaultExec`). No `.npmrc` is written. The structured log never gets it,
the dry run prints no token, and every failure message goes through `redactToken()`.

## Not built, not verified

- **`doctor tokens` / `rotate tokens`.** The token model (`PluginToken.expect`, `tokenExpectations()`, the per-provider
  `token` probe) is declared by provider plugins and npm has none, so the npm token is not an expectation yet. The
  remaining work is a way to declare a token with no plugin (or an `npm` plugin) with `rotation` and a `rotate tokens`
  pointer to <https://www.npmjs.com/settings/~/tokens>. The `print-next-steps.ts` reminder (revoke the short-lived token)
  stands in for it.
- Staging a packed tarball (`npm stage publish <tarball>`) and `npm stage approve --otp` were not run against npm here.
  The `0.0.0-stage` placeholder's effect on a real package name is not looked at, and neither is whether `npm view <name> version`
  returns it for a package with a pending stage (the filter treats it as not bootstrapped if it does). The `npm stage list`
  parser is written against the one output seen by hand.
