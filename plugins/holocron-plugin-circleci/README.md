<!-- editorconfig-checker-disable-file -->

# `@theholocron/holocron-plugin-circleci`

CircleCI plugin for [Holocron](../../cli/cli). Implements the `ci` and `secrets` capabilities against CircleCI's
[API v2](https://circleci.com/docs/api/v2/index.html) over [`@theholocron/circleci-client`](../../clients/circleci-client).
It is the provider behind `holocron cutover ci --to circleci` (spec `tech-circleci-ci-provider`, #3158).

## What it does

| `Ci` method | CircleCI call                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------- |
| `startRun`  | `POST /project/gh/{org}/{repo}/pipeline` with `branch` or `tag` and `parameters`                   |
| `listRuns`  | `GET /project/{slug}/pipeline` then `GET /pipeline/{id}/workflow` for each of the newest pipelines |
| `getRun`    | `GET /workflow/{id}` then `GET /project/{slug}/pipeline/{number}` for the branch and commit        |
| `rerun`     | `POST /workflow/{id}/rerun` (`from_failed` for `fromFailed`)                                       |
| `listJobs`  | `GET /workflow/{id}/job`                                                                           |

`getDynamicConfig` and `enableDynamicConfig` are `GET` and `PATCH /project/{slug}/settings`, field
`advanced.setup_workflows`, the one setting ever written. `holocron setup` and `doctor ci` use them for a
`side-by-side` config, whose setup workflow runs nothing with the setting off.

A "run" is a workflow, as it is for GitHub. `startRun`, `rerun` and `listJobs` are optional methods of the capability:
the GitHub plugin does not have them and is unchanged. There is no job log reader, because CircleCI's API v2 documents
no endpoint for a job's step output.

## Secrets

The `secrets` capability writes **project environment variables** (never contexts) for the names of a `scope: "circleci"`
entry of `repo.secrets.sync`, through `holocron sync secrets`. It only creates or replaces, lists names, and refuses to
delete. Every job of the project reads these variables, backup jobs that run a branch's code included. CircleCI
documents [its defaults for pull requests from forks](https://circleci.com/docs/guides/integration/pull-request-build-settings/) and says those settings are not supported for a
`circleci/<UUID>` organisation.

## Config

The repo keeps GitHub as its `ci` provider (`ci` takes one provider). The CLI loads this plugin by name, so nothing in
`providers` changes:

```ts
// holocron.config.ts: the CircleCI fallback is opt-in
ci: { circleci: {} },
```

The project is `gh/<owner>/<repo>`, from the config's `repo.name` and the active `org`. A plugin option `repo`, `owner` or
`vcs` overrides them.

## Auth

A CircleCI personal API token, sent in the `Circle-Token` header: `--token circleci=<TOKEN>`, `HOLOCRON_CIRCLECI_TOKEN`,
`CIRCLECI_TOKEN` or the keyring entry `circleci` (`holocron new token circleci <TOKEN>`). It is declared optional for the
`dev` layer in `doctor tokens`: only a person who cuts a repo over needs it. CircleCI reports no scope or expiry for it,
so `provider circleci whoami` proves only that `GET /me` answers.

`POST /project/{slug}/pipeline` is documented as not supporting a project integrated through the GitHub App or GitLab.
Such a project needs CircleCI's newer trigger API; this plugin covers the GitHub OAuth form.

## The backup switch and GitHub App projects

`getVariable`, `setVariable` and `deleteVariable` read and change a project environment variable, which
`holocron update ci` uses for `HOLOCRON_CIRCLECI_BACKUP`. The slug is read from `.circleci/info.yml`; without that file, set `HOLOCRON_CIRCLECI_PROJECT` to the slug from Project Settings: a
GitHub App project's is `circleci/<org-id>/<project-id>`, and its pipelines start through `pipeline/run`
(`HOLOCRON_CIRCLECI_PIPELINE_DEFINITION` picks the definition when there are several).
