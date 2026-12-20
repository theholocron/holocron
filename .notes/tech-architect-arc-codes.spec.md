---
id: SPEC-0123
status: draft
issue: theholocron/holocron#3134
blocked-by: []
related:
  - theholocron/holocron#2950
  - theholocron/holocron#2608
  - theholocron/holocron#945
  - theholocron/holocron#3133
  - theholocron/holocron#3135
discussion:
  url: https://discord.com/channels/1303969001822486568/1580307600317222962
---

# Architect (arc.codes): replacement, addition, or leave it?

A spike. It writes no plugin, template or application code. Its output is this analysis and a recommendation.

**Recommendation: defer.** Architect works, is small and is open, but nothing we run today is broken in a way it fixes,
it would be our fourth platform with no AWS account, token or vault entry behind it, and the project itself is close to
dormant. Section 10 names what would reopen the question and the one small experiment to run first if it does.

Web pages were read on 2026-12-09 (dates and URLs are given where a number is used). A statement marked _inference_ is
reasoning from those sources and the repo, not something a page said. Section 12 lists what was not verified.

## 1. What Architect is, and how it compares to what we use

Architect is an open-source framework (Apache-2.0, `github.com/architect/architect`, under the OpenJS Foundation's
open governance per [arc.codes](https://arc.codes)) that describes a serverless app on AWS in one small manifest, `app.arc`:
HTTP routes (`@http`), WebSockets, queues (`@queues`, SQS), events (`@events`, SNS), scheduled functions (`@scheduled`),
DynamoDB tables (`@tables`), static assets (`@static`) and plugins. `arc deploy` compiles the manifest to
CloudFormation (arc.codes shows a four-line manifest becoming about 369 lines of CloudFormation), makes a deployment
bucket and deploys code and infrastructure; `arc sandbox` runs a local, production-like copy on `localhost:3333`. Local,
staging and production are the three environments, and `arc deploy --name <x>` makes extra named stacks.

How it compares to what we use:

| Concern               | Today                                                                                                        | With Architect                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| What describes an app | `holocron.config.ts` (provider, secrets, monitoring) plus `vercel.json` or a Worker's own settings           | `holocron.config.ts` as now, plus `app.arc` for the infrastructure                                                    |
| Where it runs         | Sentinel on Vercel Functions, Comlink on a Cloudflare Worker, Council on a person's Mac                      | Lambda behind API Gateway (or a Function URL), SQS, SNS, DynamoDB, EventBridge, in one AWS account                    |
| Deploy                | `holocron deploy <app> --env <env>` through the `deployment` or `workers` capability, over a vendor REST API | `arc deploy`, which talks to CloudFormation with AWS credentials                                                      |
| Local run             | `holocron dev` / `dev serve` on dagobah's loopback handler server                                            | `arc sandbox`, which also emulates tables, queues and events                                                          |
| Secrets               | `sync secrets` writes a Vercel project's variables or a Worker's secrets                                     | `arc env` writes SSM Parameter Store entries for staging and production (arc.codes `env` docs, via search 2026-12-09) |
| Server-side state     | None needed (Sentinel keeps a quota counter in memory)                                                       | DynamoDB, native                                                                                                      |

Architect is a thin generator over AWS, not a platform. Everything it makes is a plain CloudFormation stack, so what it
sells is a short manifest and a sandbox. What we would be adopting is mostly AWS.

## 2. What a maintainer needs to know and what it costs

- **AWS knowledge.** An IAM role for deploys with enough permission to make CloudFormation stacks, S3 buckets, IAM
  roles, Lambda functions and API Gateway (_inference_: the deploy role is broad, close to administrator for the
  stack's resources), a region, CloudWatch Logs for logs, and the CloudFormation console for a stuck stack. This is a new
  skill set against Vercel's and Cloudflare's, which our CLI hides behind REST clients.
- **Setup.** An AWS account (none exists in the org's vault, `doctor tokens` or `repo.secrets`), an OIDC identity
  provider and role for GitHub Actions ([GitHub docs, read 2026-12-09](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws):
  the `https://token.actions.githubusercontent.com` provider, a trust policy on the `sub` claim, `id-token: write`,
  `aws-actions/configure-aws-credentials`). The OIDC part removes stored keys, which is the better option than anything
  we hold for Vercel (a long-lived token) and is a real point in AWS's favour. That `arc deploy` accepts the standard
  AWS credential chain, and so OIDC credentials, is _inference_ (it uses the AWS SDK).
- **A deploy** took about 59 seconds for the hello-world on arc.codes. A Vercel deploy of Sentinel is of the same order.

### Cost for something Sentinel-sized

No request count for Sentinel exists in the repo. What exists: the first shadow run of the `ci` aggregate delivered 1,496
`check_run.leaf` events in 28 minutes (a burst, see AGENTS.md), and Vercel's Hobby Active CPU meter reached 75% of its
4 hours in a month before the work moved to Actions (SPEC-0038). So the figures below are **assumptions**:

- Deliveries a month: 30,000 (quiet), 150,000 (typical), 600,000 (busy).
- Average work per delivery: 3 GB-seconds (most deliveries are a fast feed or label update, a pull request's gating
  checks are several seconds at 2 GB).
- Queue and table writes: one SQS message and one DynamoDB conditional write per delivery (idempotency on
  `X-GitHub-Delivery`), plus the five scheduled tasks in `vercel.json` (about 8,800 invocations a month, negligible).
- Region us-east-1, x86, logs shipped to Axiom as now (CloudWatch Logs ingestion, which is not in this table, is an extra
  per-GB charge; its price was not read).

Prices read on 2026-12-09: Lambda $0.20 per million requests and $0.0000166667 per GB-second with 1M requests and 400,000
GB-seconds free each month ([aws.amazon.com/lambda/pricing](https://aws.amazon.com/lambda/pricing/)); API Gateway HTTP API
$1.00 per million requests, its free tier only 12 months for new accounts
([pricing](https://aws.amazon.com/api-gateway/pricing/)); DynamoDB on-demand $0.625 per million writes, $0.125 per
million reads ([pricing](https://aws.amazon.com/dynamodb/pricing/on-demand/)). SQS was not read; it is left out
(a few cents at these volumes, _inference_).

| Deliveries a month | GB-seconds | Lambda compute (after free tier) | Lambda + API Gateway requests | DynamoDB writes | About a month |
| ------------------ | ---------- | -------------------------------- | ----------------------------- | --------------- | ------------- |
| 30,000             | 90,000     | $0                               | $0.04                         | $0.02           | **$0.1**      |
| 150,000            | 450,000    | $0.83                            | $0.18                         | $0.09           | **$1.1**      |
| 600,000            | 1,800,000  | $23.33                           | $0.72                         | $0.38           | **$24.4**     |

Against today (prices read 2026-12-09):

- **Vercel.** Hobby is $0 with 4 Active CPU hours and 1M invocations; Pro is $20 a month, Active CPU from $0.128 an
  hour, $0.60 per million invocations ([vercel.com/pricing](https://vercel.com/pricing)). Which plan the org is on now is
  not in the repo (SPEC-0038 and SPEC-0037 record Hobby in November 2026); not verified. At the busy scenario, if
  deliveries use about 1.5 CPU-seconds each, that is about 250 CPU hours, about $32 on Pro (_inference_). So Lambda
  is cheaper or equal at every volume and free at the quiet one, but the difference is dollars, not a reason.
- **Cloudflare.** Workers are $0 up to 100,000 requests a day and 10 ms CPU, or $5 a month for 10M requests and 30M CPU
  ms ([developers.cloudflare.com](https://developers.cloudflare.com/workers/platform/pricing/)). Comlink's volume is a
  few alerts a day (_inference_ from what it relays), so it is $0 today.

The operating cost is the larger one: a new account to secure (root user, MFA, billing alarm, a budget), IAM and
CloudFormation to learn, and a stack that can be stuck in `UPDATE_ROLLBACK_FAILED` (a known CloudFormation state,
_inference_ that it applies here). Against that, Vercel and Cloudflare need nothing.

## 3. Sentinel: replace, add, or leave

What Sentinel is: a GitHub App webhook receiver on Vercel (`apps/sentinel/api/webhook.mjs`). `handleWebhookRequest()`
verifies the signature, answers `202`, and runs `dispatch()` inside `waitUntil`; `vercel.json` gives it
`maxDuration` 300 and five crons for `api/scheduled.mjs`. The bundle is one 712 KB file (`dist/index.mjs`). ADR-0011
chose Vercel over Cloudflare Workers because `validateConfig()` writes a fetched `holocron.config.*` to a temporary file
and `import()`s it, which a Worker cannot do.

**Replace?** Technically viable. Lambda has a writable `/tmp` (512 MB to 10 GB), up to 30 minutes of run time (the
quota page's current figure, read 2026-12-09, was 1,800 seconds), a 6 MB synchronous payload (a webhook is well under
it) and a 250 MB unzipped package limit, which a 712 KB bundle meets. The dynamic `import()` works. So the ADR's blocker
does not apply to Lambda, and ADR-0011 rejected "Lambda" only for having no plugin and being a new vendor, not on
technical grounds.

What changes:

| Concern                        | Vercel now                                                                                                                | Lambda with Architect                                                                                                                                                                                                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Answer in 10 s, work after     | `waitUntil` from `Symbol.for("@vercel/request-context")`                                                                  | No `waitUntil`: a Lambda freezes when it returns. The ingress function verifies, writes the delivery id to DynamoDB (idempotency) and puts the event on an SQS queue (`@queues`); a second function does the work. A real improvement: work is retried (queue visibility timeout, dead-letter queue) instead of lost on a crash. |
| Time limit                     | `maxDuration` 300                                                                                                         | up to 30 minutes on the worker; API Gateway's own limit (about 30 s, not read) applies only to the ingress, which is fast                                                                                                                                                                                                        |
| Cold starts                    | A Fluid instance, short                                                                                                   | A Node Lambda cold start is a few hundred ms for a small bundle (_inference_, not measured); fine for a 10 s window, and the ingress can be a tiny function                                                                                                                                                                      |
| Retries                        | None of our own; a failed run is `202` in GitHub's list (documented in AGENTS.md)                                         | SQS retries and a dead-letter queue, which would fix that documented gap                                                                                                                                                                                                                                                         |
| Crons                          | `vercel.json` `crons`                                                                                                     | `@scheduled` (EventBridge), one entry per task, same `cron()` expressions                                                                                                                                                                                                                                                        |
| Quota reserve (`quotaIsLow()`) | In-memory per instance                                                                                                    | Could move to a DynamoDB item, so it is shared across instances (today it is per instance, a known limit of "cold reads on new serverless instances")                                                                                                                                                                            |
| Logging to Axiom               | `@theholocron/observability` sinks                                                                                        | Unchanged; Lambda adds a CloudWatch group by default                                                                                                                                                                                                                                                                             |
| Secrets                        | `sync secrets --project-id ... --target production` writes Vercel variables                                               | `arc env` to SSM, or Lambda environment variables; a new target for `runSecretsSync()`                                                                                                                                                                                                                                           |
| Deploys                        | `holocron deploy sentinel --env production` (a staged `.vercel-deploy`)                                                   | `arc deploy` from Actions over OIDC                                                                                                                                                                                                                                                                                              |
| Preview instance               | A second Vercel project with `SENTINEL_DEFAULT_BRANCH=alpha` (spec `tech-sentinel-preview-instance`), a second GitHub App | A named stack (`arc deploy --name preview`) in the same account, same variable, same second App; no gain beyond tidier names                                                                                                                                                                                                     |

The core handler is already a web-standard `fetch(Request)`, so the Lambda adapter is about 40 lines (API Gateway event
to `Request`, `Response` to result). Architect is not needed for that: a plain Lambda Function URL would do. Architect
earns its place only in the queue, table and schedule wiring.

**Add (mirror)?** Running a second copy on Lambda alongside Vercel is the worst of both: two GitHub Apps, two sets of
secrets, a double-posting risk on every check, and `servesDefaultBranch()` is built to keep instances from overlapping.
Not recommended.

**Leave.** Sentinel works, its cost problem was Vercel's CPU meter, since eased by moving the toolchain checks to Actions
(`process-sentinel-and-actions-roles`), and SPEC-0038 was archived with "revisit only if Vercel's cost becomes a problem
again". The reliability gap (a failed run is invisible) is real but fixable on Vercel too (a queue provider, or a
retry from the scheduled `sync-prs` task).

**Verdict: leave; the one thing Lambda would do better is retries, and that is not worth a platform.**

## 4. Comlink: replace, add, or leave

Comlink is a Cloudflare Worker that verifies a signed webhook (HMAC with Web Crypto), formats a Discord embed and posts it
(`apps/comlink/README.md`). It is stateless, has no CPU-heavy work, and a delivery is a few milliseconds.

- **Cost.** $0 on Workers today; on Lambda also about $0 (a few thousand requests a month, inside the free tier).
- **Latency.** A Worker has no cold start in the usual sense (V8 isolates, _inference_); a Lambda has one. Alert relay is
  not latency-sensitive.
- **Fit.** `setup notifications` makes the Worker's route, its `COMLINK_<SOURCE>_WEBHOOK` bindings and each vendor's
  webhook through the `workers` and `relay` capabilities (`ensureRelaySource`, spec `tech-relay-sources`). A Lambda would
  need an equivalent for each of them. Comlink is also the case that proves the Worker model: Web Crypto only, no files.

**Verdict: leave.** Replacing it is the same work as a move of Sentinel for no benefit, and the Worker is the better fit.

## 5. Council: replace, add, or leave

Council is not a deployed service. `apps/council` is a private Obsidian plugin (builds to `dist/main.js` and
`manifest.json`, installed by hand or by `holocron setup council`). Its two commands (File this idea, Set idea status)
edit a note's front matter and, on desktop, run `holocron sync ideas --yes` in the person's own checkout through a login
shell. There is no server, no port and no webhook.

**Architect has no role in Council.** The only thing worth saying is about a limit in its README: filing works on desktop
only, because iOS has no checkout, shell or git. A remote endpoint that filed an idea would need the note's text sent to
it, a GitHub token held server-side, and a way to write back the `issue:` key into an iCloud vault, which a server
cannot reach. That is a design problem about the vault, not about where code runs, and it would be the same on Lambda,
a Worker or Vercel. Leave Council out of any decision on Architect.

## 6. Fit with how we work

| Question                              | Answer                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript                            | `@architect/plugin-typescript` 2.1.0 (npm, last modified 2026-03-03; its repo's last push 2025-12-24; about 4,400 npm downloads in the month to 2026-12-08). It compiles functions with esbuild (_inference_ from the plugin's purpose). We already build with `tsdown`; a Lambda adapter in `.mjs` over the built `dist/index.mjs` needs no plugin. |
| ESM                                   | Function runtimes follow the Lambda list (arc.codes cites `nodejs20.x`); Lambda Node supports ESM `.mjs`. Not verified end to end.                                                                                                                                                                                                                   |
| pnpm monorepo                         | Architect copies each function's `node_modules` into its deployment package (_inference_ from how `arc deploy` works). pnpm's symlinked store and workspace links need a pre-bundle step; the Sentinel `dist/index.mjs` bundle sidesteps it. Not verified.                                                                                           |
| vitest                                | `@architect/sandbox` can be started and ended from a test (arc.codes testing guide). Workable; not tried.                                                                                                                                                                                                                                            |
| `holocron dev`                        | dagobah serves a web-standard handler on loopback; `superviseProcesses()` can run `arc sandbox` as one of two processes. The better choice is to keep dagobah and run the same core handler, since the adapter is thin. Sandbox is then used only for queue and table behaviour.                                                                     |
| Secrets from our `secrets` capability | `arc env` writes SSM SecureString parameters for staging and production (via search 2026-12-09; the Lambda role needs `ssm:GetParameter` and `kms:Decrypt`). `sync secrets` would need a new target (AWS SSM) beside Vercel and Workers, and `repo.secrets.deploy` would name it.                                                                    |
| OIDC to AWS                           | Supported and documented by GitHub (section 2). `doctor tokens` would gain a row that checks the role exists, not a token.                                                                                                                                                                                                                           |
| Overlap with a `deployment` provider  | Partial and awkward. `Deployment` is Vercel-shaped (projects, env scopes, a `DeployFunctionConfig` of files in, a URL out). `arc deploy` deploys a whole stack and returns outputs, not a deployment record. A plugin would run the `arc` binary through a CLI-transport shell like `holocron-plugin-1password` does.                                |

## 7. Maintenance, usage and bus factor

Read from `gh api` and npm on 2026-12-09:

- `architect/architect`: 2,635 stars, 62 open issues, not archived, last push 2026-09-05. 35 contributors in all, the top
  three by commits being `ryanblock` (1,025), `brianleroux` (768) and a dependency bot (485).
- **Activity is low.** Six commits on `main` since 2025-12-01 (from four people: `brianleroux`, `filmaj`, `macdonst`,
  `ryanbethel`) and 28 in the year before. npm releases: 11.2.0 on 2025-03-18, 12.0.0 on 2025-12-01 (after RC builds in
  late November), 12.0.1 on 2026-09-05. So a stable release roughly every 9 months. GitHub's Releases list is stale (its
  latest entry is v5.8.6 from 2019), so the tags and npm are the source of truth.
- **Downloads.** About 20,900 a month for `@architect/architect` and 30,000 for `@architect/sandbox` (month to
  2026-12-08). Small next to the tools we use, but not abandoned.
- **Begin.** arc.codes says Begin is a sponsor of Architect's development. `begin.com` now answers with a redirect to an
  unrelated domain-sales form, which suggests the Begin hosting service is gone (_inference_, not confirmed; no
  announcement was found). We would not use it, so the effect is only that the sponsor may no longer fund the project.
- **Bus factor.** Two or three people do the work, and the framework is a thin layer where most changes track AWS (new
  Lambda runtimes, SDK versions). A Node runtime AWS retires needs an Architect release to deploy new functions
  (_inference_).

The honest reading: stable and small, with a real chance that a runtime or SDK change waits on one person. That is the
dependency risk the issue asks about. It is limited because the output is plain CloudFormation: leaving Architect later
means keeping the generated template (`arc deploy --dry-run`-style output, _not verified_) and dropping the manifest.

## 8. What each viable option would change

Sizes: S is under a day, M a few days, L one to two weeks, XL more.

### Option A: do nothing (leave, defer)

One file in this repo: this spec, moved to `docs/wiki/specifications/` as `archived` when the issue closes. S.

### Option B: a `holocron-plugin-architect` that runs `arc deploy`

| Package                                           | Change                                                                                                                                                                                                                                                                         | Size                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- |
| `plugins/holocron-plugin-architect` (new)         | `shell.ts` (spawn `arc`, inherit stdin, as the 1Password plugin does), `capabilities/deployment.ts` (a thin map: `triggerDeployment` is `arc deploy`, `listDeployments` reads CloudFormation stack events), `index.ts` with `createPlugin()`, tests with a `stubSpawn`, README | L                               |
| `cli/cli`                                         | The `Deployment` capability's vocabulary (project id, `DeploymentTarget`, `DeployFunctionConfig`) is Vercel-shaped, so either widen it or add an optional method; `doctor tokens` and `provider setup` rows for the AWS role                                                   | M                               |
| `clients/`                                        | None if the plugin shells out to `arc` and `aws`. An AWS REST client with SigV4 signing would be a new client (L) and is not needed                                                                                                                                            | 0                               |
| `cli/astromech` and workflows                     | A reusable `deploy` workflow with the OIDC step (`id-token: write`, `configure-aws-credentials`)                                                                                                                                                                               | M                               |
| `docs/`, `AGENTS.md`, `docs/agents/architecture/` | Capability and plugin pages, environment variables page (no `AWS_*` tokens if OIDC is used)                                                                                                                                                                                    | S                               |
| `.holocron/repo.ts`, the vault                    | An AWS account and role, a variable for the account id and region                                                                                                                                                                                                              | S, plus the manual account work |

Total: about 2 to 3 weeks. Value on its own: none until there is an Architect app to deploy.

### Option C: an `arc` template (`templates/arc`)

| Package               | Change                                                                                                                                                                                   | Size |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `templates/arc` (new) | `app.arc`, `package.json`, a handler under `src/http/`, a vitest test over `@architect/sandbox`, `holocron.config.ts` on the preset, README, an OIDC deploy workflow, no generated files | M    |
| `cli/cli` `new repo`  | The type list and the rename test in `commands/templates/`                                                                                                                               | S    |
| `sync templates`      | Picks the folder up with no change (it publishes each `templates/<type>/`)                                                                                                               | 0    |
| Docs                  | A template page                                                                                                                                                                          | S    |

Total: about 1 week. Needs Option B or hand deploys to be useful, and there is no repo asking for it.

### Option D: move Sentinel onto Lambda with Architect

| Package                                   | Change                                                                                                                                                                                                                                                                                                                   | Size      |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| `apps/sentinel`                           | `app.arc` (`@http`, `@queues`, `@tables`, `@scheduled` for the five tasks), a Lambda adapter beside `api/webhook.mjs`, a queue worker, delivery-id idempotency, `vercel.json` retired, `holocron.config.ts` provider and `repo.secrets.deploy` re-pointed, monitoring check URLs, `github-app.manifest.json` webhook URL | L         |
| `apps/sentinel/src/handler`               | Replace `waitUntil` with an enqueue; keep `handleWebhookRequest()` for tests and `dev serve`; move the quota counter to the table                                                                                                                                                                                        | M         |
| `plugins/holocron-plugin-architect` (new) | As in option B                                                                                                                                                                                                                                                                                                           | L         |
| `cli/cli`                                 | `sync secrets` gains an SSM target; `deploy <app>` and `sync <app>` (spec `tool-app-deploy-sync`, `app-sync/`) learn a Lambda app plan; `doctor github-app` and `doctor monitoring` rows for the new URL                                                                                                                 | L         |
| `cli/astromech`                           | Reusable workflow for the deploy over OIDC; `deploy-on-release` path logic                                                                                                                                                                                                                                               | M         |
| `.holocron/`, vault                       | AWS account, two stacks (production, preview), the second GitHub App's webhook URL                                                                                                                                                                                                                                       | M, manual |
| Docs                                      | ADR superseding ADR-0011's consequence, Sentinel README, `docs/agents/architecture/` pages                                                                                                                                                                                                                               | M         |

Total: 4 to 6 weeks, and every pull request in the org is gated by the thing being moved. A rollback is a GitHub App
webhook URL change back to Vercel, which is cheap, if Vercel is kept deployable during the move.

### Option E: a new, small, AWS-only app we do not yet have

Where Architect fits best: something that needs a queue and a table, which neither Vercel nor Workers give us as
primitives (though Cloudflare has Queues and D1). We have no such app. Zero today.

## 9. Risks

- **A fourth platform.** Vercel, Cloudflare and GitHub already need their own tokens, doctor rows, secrets routes and
  monitoring. AWS adds IAM, billing, a region and CloudFormation, with none of it modelled in the CLI today.
- **Lock-in.** To AWS and CloudFormation, not to Architect: the manifest compiles to ordinary stacks. Moving off Lambda
  later means rewriting the queue and table wiring. The web-standard core handler keeps compute portable.
- **Maintenance of Architect itself.** Section 7: low activity, two or three active people, releases about 9 months
  apart, the sponsor's service apparently gone.
- **Learning cost.** One maintainer, no AWS background in the repo's docs. CloudFormation errors are slow and opaque
  compared with a Vercel deploy log (_inference_).
- **Security surface.** A deploy role that can create IAM roles is a high-value target; an OIDC trust policy that names the
  wrong `sub` is a common mistake. Mitigation: pin the trust to the repo and the `production` environment.
- **Cost surprise.** AWS bills with no hard stop by default. A budget alarm is needed; Vercel Hobby and Workers Free stop at
  their limits, which is a stricter guard than anything AWS gives by default.
- **Churn.** Moving Sentinel on an uncertain benefit during the rollout of the `ci` aggregate (#2426) adds risk to the
  checks that gate merges.

## 10. Recommendation: defer

**Do not build now; do not drop.**

Reasons:

1. **There is no problem for it to solve.** Sentinel runs, its cost problem (Vercel's CPU meter) was addressed by moving
   toolchain work to Actions, and SPEC-0038 was archived on exactly that basis. Comlink is better on Workers. Council is
   not a service.
2. **The one real gain is retries**, a queue between the webhook and the work. That is worth having, but it is a design
   change (idempotency, a queue) that can be made on the platform we already run, or tried first on a throwaway.
3. **AWS is a large, unmodelled commitment**: an account, an OIDC role, a secrets target, a plugin, doctor rows. The
   repo's own rule of thumb (`Where code lives`) is to put each concern in one place; a fourth deploy platform is the
   opposite.
4. **Architect is a thin, slow-moving dependency.** We would be betting a merge gate on a project with six commits in nine
   months on its main branch.
5. **Costs are not a reason either way.** The estimate is about a dollar a month at a typical volume, and $0 today.

Reasons to revisit, any one of which reopens it:

- Vercel's cost becomes a problem again (the trigger SPEC-0038 named).
- Sentinel needs durable retries or shared state (a queue, a table) and Vercel's answer is poor.
- A second app needs queues, tables or WebSockets together and a template would serve it.
- AWS credits or an AWS account become available for another reason, so the account cost is already paid.

### First small experiment (if the maintainer wants evidence before deciding)

A one-day spike on a **personal, throwaway AWS account** (not the org's), with no change to this repo's code:

1. `npm init @architect` hello world with `@architect/plugin-typescript`; time `arc deploy` and measure a cold and a warm
   request.
2. Port a webhook receiver the shape of Sentinel's ingress: HMAC verify, write the delivery id to a table with a
   condition, put the event on a queue, a worker that reads a saved GitHub delivery and runs for 5 seconds at 2 GB. Replay
   a recorded delivery 1,000 times.
3. A scratch GitHub repo that deploys with OIDC and no stored keys; note the role's actual permissions.
4. `vitest` against `@architect/sandbox`.
5. Read the AWS bill after a day.

Success: cold start under 1 second on the ingress, queue retries visible on a forced error, deploy under 3 minutes,
OIDC working, a bill under $1. If those hold and a trigger above has occurred, write the plugin spec (option B) before
anything in option D.

## 11. The five "Done when" items

1. **What Architect is for, and how it compares:** section 1.
2. **What a plugin, template or app move needs, per package, with sizes:** section 8.
3. **Cost and operating burden against today:** section 2 (and sections 3 and 4 for each app).
4. **Risk (maintenance, lock-in, learning):** sections 7 and 9.
5. **Recommendation:** section 10: defer, with the reasoning and what reopens it.

## 12. What was and was not verified

Verified by reading (2026-12-09): arc.codes home page; Architect's GitHub and npm statistics (`gh api`, `npm view`,
npm download counts); AWS pricing pages for Lambda, API Gateway and DynamoDB; Lambda quotas; Cloudflare Workers and
Vercel pricing pages; GitHub's OIDC-to-AWS guide; the `arc env` and SSM behaviour through a search summary; the repo's
Sentinel, Comlink and Council code and docs.

Not verified:

- Anything about Sentinel's real traffic: the volumes are assumptions. Axiom holds the real count and would replace them.
- Which Vercel plan the org is on today.
- That `arc deploy` works with OIDC credentials, that TypeScript, ESM and pnpm work together, and `arc deploy`'s
  generated template being usable without Architect.
- Lambda cold-start figures and the CloudWatch Logs, SQS and API Gateway timeout numbers (not read).
- That Begin is closed (only that its address no longer serves a hosting page).
- No AWS or Begin account was opened and no AWS call was made.
