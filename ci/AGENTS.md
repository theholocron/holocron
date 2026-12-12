<!-- editorconfig-checker-disable-file -->

# ci — agent operating contract

`CLAUDE.md` is a symlink to this file. These rules apply to the reusable workflows and composite actions in this folder
(`@theholocron/ci`, private). Repo-wide rules are in the root `AGENTS.md` and `.holocron/org.md`.

- **`ci/workflows` is the source.** The reusables in `.github/workflows` are generated from it under flat names
  (`workflowFile()`), and each repository's `ci.<id>.yml` callers are generated from the `tasks` array. Edit the source,
  run `holocron sync`, and check with `pnpm exec holocron probe generated check`. A workflow that is not generated
  carries `# HAND-MAINTAINED` on its first line.
- **Callers pin `ci-v1`**, for example `theholocron/holocron/ci/actions/setup@ci-v1`. The group is tag-only: a release
  bumps the private package, tags `ci-vX.Y.Z`, moves `ci-v1` and publishes nothing to npm, from `main` only.
- **Release workflows**: never run `npm config set prefix`, never cache an npm global directory and never set
  `registry-url` in the shared setup action (the reasons are in `.holocron/org.md`). npm checks the calling workflow's
  filename, `ci.release.yml`.
- **Pin third-party actions** (Dependabot also watches `ci/workflows` and `ci/actions`); if a pull request bumps only
  `.github/workflows`, copy the pin into the source by hand.
- **Secret scanning**: `scan:secrets` gates and betterleaks is advisory only (root `AGENTS.md`).
- Tests for the workflows sit in `ci/src/*.test.ts`; run `pnpm --filter @theholocron/ci run test:unit`.
