<!-- editorconfig-checker-disable-file -->

# plugins — agent operating contract

`CLAUDE.md` is a symlink to this file. These rules apply to the `@theholocron/holocron-plugin-<provider>` packages in
this folder. Repo-wide rules are in the root `AGENTS.md`. To add a plugin, use the `holocron-skill-plugin` skill.

- **One package per provider**, with the shape `auth.ts`, `rest.ts` (or `shell.ts` for a CLI transport),
  `capabilities/<key>.ts` and an `index.ts` exporting `createPlugin()`. Capability interfaces live in `cli/cli`.
- **REST goes through a client** from `clients/` (`workspace:^`; the minimum version a plugin accepts as a peer is in the
  `peers` catalog). The plugin peers on `@theholocron/cli` as `workspace:*`.
- **A plugin's non-test `src` reads the environment through `createEnvLookup` / `firstEnv`** from
  `@theholocron/env-utils/lookup`, never `process.env`; the `noProcessEnv` config in each plugin's `eslint.config.ts`
  enforces it. Values that are not tokens go through `resolveValue()` from `@theholocron/kyber/secrets`.
- **Soft-skip, idempotent.** A capability that fails is reported and the run goes on; "already exists", 409 and
  `EPRECONDITION` are success.
- **Tests** inject fetch with `stubFetch` from `@theholocron/http-client/testing` (the 1Password plugin has its own
  `stubSpawn`). Coverage floor: 90% lines on the auth, transport and capability surface.
- Plugins release with the repo-wide release (tags `v*`), not as a group.
