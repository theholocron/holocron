# CI

The reusable GitHub Actions workflows and the composite actions that every repository of the organisation calls.

## What is in this folder

`@theholocron/ci` (private, version 1.6.0 when this was written) is the one package here. It is not published to npm: it is versioned and tagged as a group.

| Path                        | What it holds                                                                                                                                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`workflows/`](./workflows) | The reusable workflows, one per task: `lint/`, `validate/`, `test/`, `measure/` and `scan/` folders for the suite tasks, and flat files such as `build.yml`, `typecheck.yml`, `release.yml`, `deploy.yml` and `ci.yml` (the aggregate). |
| [`actions/`](./actions)     | The composite actions the workflows share: `setup`, `setup-node`, `install`, `holocron`, `format`, `auto-commit`, `git-identity`, `codecov-upload`, `notify` and `op-env`.                                                              |
| [`matchers/`](./matchers)   | The ESLint and actionlint problem matchers that `lint:code` registers.                                                                                                                                                                  |
| [`src/`](./src)             | The tests that check the workflows (the aggregate, notifications, secret scanning and others) and the id-to-file naming.                                                                                                                |

The workflows are the source: the callers in each repository's `.github/workflows/` are thin files generated from the `tasks` array of the config (`holocron sync`), and they call a reusable workflow here. This repository's own `.github/workflows/<id>.yml` copies are generated from these files under flat names.

## The `op-env` action

`ci/actions/op-env` reads a 1Password Environment into the job's environment (`op environment read` into `$GITHUB_ENV`), masking every value of 8 characters or more first (`min-mask-length`). The calling workflow passes the token and names the Environment:

```yaml
- uses: theholocron/holocron/ci/actions/op-env@ci-v1
  with:
    service-account-token: ${{ secrets.OP_SERVICE_ACCOUNT_TOKEN }}
    environment-id: ${{ vars.OP_ENVIRONMENT_ID }}
```

`op environment read` exists only in the beta channel of `op`, so the `version` input defaults to `2.35.0-beta.01`, the one place the pin is written. When a stable `op` release ships the command, change the default to `latest` and drop the comment (issue #3442; Rando's TODO #73). A value shorter than the mask length is treated as a setting, not a secret.

## The `ci-v1` tag

Callers pin the group's major tag, for example `uses: theholocron/holocron/ci/actions/setup@ci-v1`. A release of the group tags the exact version (`ci-v1.x.y`) and moves `ci-v1`. The group releases from `main` only, so a prerelease never moves a tag outside callers follow. Docs on the generated callers: [the Astromech page](https://docs.theholocron.dev/holocron/astromech/).

## What goes here and what does not

A reusable workflow or composite action that more than one repository calls. Not here: a workflow only this repository uses (that is a hand-maintained file in `.github/workflows/` with `# HAND-MAINTAINED` on its first line), and the logic of a check that the CLI can run (that is `cli/`; a workflow should call `holocron`). The org-wide rules are in the root [`AGENTS.md`](../AGENTS.md) and [`.holocron/org.md`](../.holocron/org.md); this folder's own rules are in [`AGENTS.md`](./AGENTS.md).

## Releases

`ci/` is a tag-only release group (see `release.config.ts`): a release bumps the private package, records the release, tags `ci-v*` and moves `ci-v1`; it publishes nothing to npm. Only a change under `ci/` or to the generated reusables counts.

## Development

Run from the repository root after `./.humans/setup.sh`:

```bash
pnpm --filter @theholocron/ci run test:unit
pnpm --filter @theholocron/ci run typecheck
pnpm --filter @theholocron/ci run lint:code
```

After you change a workflow, run `pnpm exec holocron sync` so the generated copies in `.github/workflows` follow, and check with `pnpm exec holocron probe generated check`.

## Dependencies

Callers (every repository, this one included) depend on `ci/`; `ci/` calls the `holocron` CLI through its `holocron` action and depends on nothing else here at run time.
