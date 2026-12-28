# Feature flags (`flags` capability)

Spec `tech-feature-flags`, issue #3484. The user-facing page is `docs/src/content/docs/commands/flags.mdx`.

## The rule

The config declares a flag and its **starting** value; the provider owns the current value. So `Flags.updateDefinition()`
takes only a description and the allowed values and has no parameter that can carry an environment value, and
`@theholocron/vercel-client`'s `flags.update()` has no `environments` field (a test asserts the request body never has
one). The one method that changes a live value is `Flags.setValue()`, called only by `update flag`, which always asks for
`production` (`--yes` does not skip it, no terminal refuses).

## Where things are

- `cli/cli/src/plugin/capabilities/capabilities.type.ts`: `Flags`, `ProviderFlag`, `NewFlag`, `FlagType`, `FlagValue`.
- `cli/cli/src/config/validate-flags/`: the declaration's checks at load; `AppConfig.flags` is `FlagConfig[]`.
- `cli/cli/src/flags/`: `planFlagSync()` (pure: create, update, ok, fail, info for one app), `flag-values/` (equality, allowed
  values, type match) and `parse-flag-value/` (the text of `--value`).
- `cli/cli/src/commands/`: `sync-flags`, `list-flags`, `show-flag`, `update-flag`, `doctor-flags`; `flags-target/` loads the
  provider and finds the apps; `repo-files/generate-flag-files.ts` writes each app's `flags.ts`.
- `clients/vercel-client/src/flags/` and `plugins/holocron-plugin-vercel/src/capabilities/flags.ts`: Vercel Flags. A flag's
  current value in an environment is its `fallthrough` variant (the `pausedOutcome` while the environment is off); a split
  or rollout has no single value and is left out of `current`. A variant is dropped only when no environment names it.
  `setFallthrough()` sends one environment with the revision it read.

## Not verified live

The Vercel REST paths and shapes are read from its documentation, not run. The token permission Vercel needs is not named
in the documentation. The `type` literals of an outcome in a request body are untyped in the schema; `"variant"` is the
literal in the response schema and is what is sent. A provider other than Vercel has no generator for the app's `flags.ts`.
