# `@theholocron/circleci-client`

TypeScript client for the [CircleCI API v2](https://circleci.com/docs/api/v2/index.html).

## Install

```bash
pnpm add @theholocron/circleci-client
```

## Usage

```ts
import { createCircleciClient } from "@theholocron/circleci-client";

const circleci = createCircleciClient({ token: process.env.CIRCLECI_TOKEN! });

// Start a pipeline on a branch with a pipeline parameter (a GitHub OAuth project's slug is gh/<org>/<repo>).
const pipeline = await circleci.pipelines.trigger("gh/theholocron/holocron", {
  branch: "main",
  parameters: { holocron_cutover: true },
});

// Read it back: the newest pipelines, a pipeline's workflows, a workflow's jobs.
const [latest] = await circleci.pipelines.list("gh/theholocron/holocron", { branch: "main" });
const workflows = await circleci.pipelines.workflows(pipeline.id);
const jobs = await circleci.workflows.jobs(workflows[0].id);

// Run a workflow again, from its failed job.
await circleci.workflows.rerun(workflows[0].id, { from_failed: true });
```

## Namespaces

| Namespace   | Covers                                                                                                                                  |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `me`        | `GET /me`                                                                                                                               |
| `pipelines` | `POST /project/{slug}/pipeline`, `GET /project/{slug}/pipeline`, `GET /project/{slug}/pipeline/{number}`, `GET /pipeline/{id}/workflow` |
| `workflows` | `GET /workflow/{id}`, `GET /workflow/{id}/job`, `POST /workflow/{id}/rerun`                                                             |
| `projects`  | `GET /project/{slug}`, `GET` and `PATCH /project/{slug}/settings`, pipeline definitions, `/envvar`                                      |

## Auth

A CircleCI personal API token, sent in the `Circle-Token` header (not as a bearer token).

CircleCI documents `POST /project/{slug}/pipeline` as not supporting a project integrated through the GitHub App or
GitLab; such a project uses the newer trigger API and a slug of `circleci/<org-id>/<project-id>`. This client covers the
GitHub OAuth form.

There is no documented endpoint here for a job's step output, so the client reads job status only.

`pipelines.run` starts a pipeline definition (the call a GitHub App project needs), and `projects` reads a project, its
pipeline definitions and its environment variables (`envVars`, `createEnvVar`, `deleteEnvVar`; values come back masked).
`projects.settings` and `projects.updateSettings` read and change the dynamic-configuration setting
(`advanced.setup_workflows`), the only advanced setting the client types.
