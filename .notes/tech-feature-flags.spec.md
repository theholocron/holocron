---
id: SPEC-0134
status: draft
issue: theholocron/holocron#3484
blocked-by: []
related: []
discussion:
  url: https://discord.com/channels/1303969001822486568/1586996674096533515
---

# A provider-neutral `flags` capability, Vercel Flags first and PostHog second

## Problem

An app that ships behind a switch (a new page, a risky change) has nowhere in Holocron to say which switches exist. Today a switch is made by hand in a vendor's dashboard, nothing in the repo remembers it, and a typo in a key is found in production. The same pattern as DNS records (`tech-new-domain-command`) and the auth provider: the repo should declare it, a command should make it, and a doctor row should say when the two differ.

One thing is different from those: **the value of a flag is not configuration.** People switch it in the dashboard while the app runs, and a sync that put it back would undo a rollout. So the config declares the flag and its _starting_ value, and the provider owns the value after that.

## What was checked, and what was not

Read on 2026-12-27 from vendor documentation. Anything I could not read on a vendor page is marked **unverified** and nothing below states it as fact.

### The free options

| Option           | Free allowance                                                                                                                | Fit                                                                                                                                                                                                                                                         | Source                                                                                                                                          |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vercel Flags** | Hobby: 100 flags, 100 segments, **10,000 flag requests a month, and no overage on Hobby**. Pro: $0.03 per 1,000 requests.     | Where the apps already run. Three fixed environments (`production`, `preview`, `development`) that match Vercel's own. Authenticates with the deployment's own OIDC token, so the runtime needs no secret. The 10,000 ceiling is low (see billed requests). | [limits and pricing](https://vercel.com/docs/flags/vercel-flags/limits-and-pricing), [Vercel Flags](https://vercel.com/docs/flags/vercel-flags) |
| **PostHog**      | 1,000,000 flag requests a month, shared by every project in the organization; then $0.0001 each up to 2M, then cheaper tiers. | Analytics already uses it. **No environments**: the nearest thing is "evaluation contexts", documented for app or platform isolation, not for dev/staging/production. A flag has one state, so an environment is a separate PostHog project.                | [pricing](https://posthog.com/pricing), [evaluation contexts](https://posthog.com/docs/feature-flags/evaluation-contexts)                       |
| ConfigCat        | 10 flags and 2 environments (third-party summaries; one says 5M config downloads a month, one says 10M).                      | The flag cap is the tightest of the six.                                                                                                                                                                                                                    | Third-party articles only; the vendor page was not read                                                                                         |
| Flagsmith        | Cloud free: 50,000 requests a month, 1 team member, unlimited flags and environments.                                         | Fine for one person; the request cap is the lowest.                                                                                                                                                                                                         | Third-party articles only                                                                                                                       |
| GrowthBook       | Cloud Starter: up to 3 users and 1 project, unlimited flags; the open-source edition can be self-hosted.                      | A real candidate, but one project means one app.                                                                                                                                                                                                            | Third-party articles only                                                                                                                       |
| Statsig          | Developer plan: unlimited flag checks, 1M or 2M metered events a month (sources disagree).                                    | Built for experimentation, more than this needs.                                                                                                                                                                                                            | Third-party articles only                                                                                                                       |

**I agree with Vercel first and PostHog second**, with one reason to watch for: Vercel Hobby stops at 10,000 flag requests a month with no way to pay for more without Pro, and PostHog's allowance is a hundred times larger. For a repo on Vercel Hobby with real traffic, PostHog is the safer default; for one on Pro, Vercel Flags costs $0.30 per 10,000 requests and needs no secret at runtime. The capability is provider-neutral, so the choice is one line of config. ConfigCat, Flagsmith, GrowthBook and Statsig were compared on third-party summaries only and are not built.

### What I could read about the two APIs

| Question                            | Vercel                                                                                                                                                                                                                                                                                              | PostHog                                                                                                                                                                                                                        |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Create a flag                       | `PUT /v1/projects/{projectIdOrName}/feature-flags/flags`, body `slug`, `kind` (`boolean`, `string`, `number`, `json`), `variants` (`id`, `value`, `label`, `description`), `environments` (all three, each with `active`, `pausedOutcome`, `rules`, `fallthrough`), `description`, `state`, `tags`. | Not read. The reference page returned only navigation and the OpenAPI file is over the size the reader allows. **Unverified:** path, body, multivariate shape.                                                                 |
| Update, get, list                   | The Vercel MCP tools mirror a partial update (`update_flag`, omitted properties unchanged), `get_flag`, and a paginated `list_flags_v2`. The REST paths for these three were **not read**.                                                                                                          | Not read.                                                                                                                                                                                                                      |
| Token for the management API        | The reference page says "HTTP bearer" and names **no scope or permission**. **Unverified.**                                                                                                                                                                                                         | A personal API key (`Authorization: Bearer`) with scope `feature_flag:write` (includes `feature_flag:read`), limited to one project. 480 writes a minute.                                                                      |
| Token the app reads flags with      | OIDC on Vercel (automatic), or an SDK key (a credential made in the dashboard, for code outside Vercel). Env var `FLAGS` replaces OIDC when set.                                                                                                                                                    | The public project token for remote evaluation. Local evaluation needs a secret key with the "Local feature flag evaluation" preset.                                                                                           |
| When the provider cannot be reached | The SDK serves the definitions it holds in memory, and otherwise the snapshot embedded in the deployment at build time (pnpm only), so rules still apply; the `defaultValue` is used only for a flag that does not exist or a failed evaluation.                                                    | Remote evaluation waits 3 seconds by default and goes on; local evaluation keeps the cached definitions. A value that never loaded is `undefined`, so the code needs a `??` default. An exhausted quota answers with no flags. |

## Billed requests per page view

The point of this section is the number a page view costs, since both free allowances are request counts.

**Vercel Flags.** A flag request is one _application request_ that reads the project's flag configuration. Evaluating five flags in one request is one; evaluating the same flag ten times is one; a read of cached configuration still counts.

| What happens                                                | Billed                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------ |
| A server-rendered page view that evaluates any flag         | **1**                                                  |
| The same page, five flags, each read several times          | **1**                                                  |
| A server action, API route or data fetch the page makes     | **1 each**, when it reads flags                        |
| A page that reads no flag                                   | 0                                                      |
| A page served from a static or cached copy without a render | 0 for the hit, **unverified** whether the build counts |

So a page view costs 1, and more when it triggers other flag-reading requests. At 10,000 a month, Hobby covers about 330 flag-reading requests a day. The generated code evaluates every flag once per request, and reuses one client per project, as the docs ask.

**PostHog.**

| What happens                                                    | Billed                                                                                                          |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Browser SDK loads on a page view                                | **1** (`/flags` call at start), another on each `identify()` or reload                                          |
| Server, remote evaluation, one call that returns every flag     | **1 per request**                                                                                               |
| Server, one `getFeatureFlag` call per flag, no local evaluation | **1 per call**, so five flags cost 5                                                                            |
| Server, local evaluation, definitions unchanged                 | **1 per poll** (a 304), not per page view: about 86,400 a month per always-on instance at the 30-second default |
| Server, local evaluation, a new instance or changed definitions | **10 per poll**                                                                                                 |
| `$feature_flag_called` events, in-memory local evaluations      | 0                                                                                                               |

Local evaluation looks cheap, but on a serverless platform each cold instance starts with a 10-request poll, so a busy site can cost more than 1 per page view. The generated PostHog code therefore uses **remote evaluation, one call for all flags, once per request**: 1 billed request per page view, so 1,000,000 page views a month are free.

## Design

### Declaring flags

Flags belong to an app, so they sit on the app entry in `holocron.config.ts` (and may live in `.holocron/flags.ts` as an area file, `tech-holocron-directory`):

```ts
apps: [
  {
    name: "web",
    flags: [
      {
        key: "new-checkout", // letters, digits, dash, underscore
        type: "boolean", // boolean | string | number | json
        description: "The rebuilt checkout",
        initial: { production: false, preview: true, development: true },
      },
      {
        key: "hero-copy",
        type: "string",
        values: ["control", "short", "long"], // allowed values; a boolean needs none
        description: "Which headline the home page shows",
        initial: { production: "control", preview: "short", development: "short" },
        fallback: "control", // what the code serves when the provider cannot be reached; defaults to initial.production
      },
    ],
  },
];
providers: {
  flags: "vercel";
}
```

`validateFlags()` refuses, at load, a duplicate key, a key outside the pattern, an `initial` value that is not one of `values` (or the right type), and a `values` list on a `boolean`. `holocron_capabilities` gains `flags`, which the maintainer allows with `holocron apply properties`.

### The capability

`flags` is **single**: one provider per repo. Methods, all taking the app:

- `describe()` and `whoami()` as the other capabilities have.
- `listFlags(app)`: key, type, values, description, and the current value per environment (never printed with a secret, flags carry none).
- `createFlag(app, def)`: makes the flag with `initial` values. A key that exists is not an error and is not changed.
- `updateDefinition(app, key, { description?, values? })`: **only** these two. It has no parameter that can carry an environment value.
- `setValue(app, key, environment, value)`: the one method that changes a live value, called only by `update flag`.
- Optional `environments()`: the environments the provider has. A provider with none (PostHog) maps each Holocron environment to a project it names in its options.

### `holocron sync flags [--dry-run] [--yes]`

For each declared flag, against `listFlags()`:

| State                                                         | What sync does                                                                                                                                                  |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| In the config, not at the provider                            | `createFlag` with the starting values.                                                                                                                          |
| At the provider, description differs                          | `updateDefinition` with the description.                                                                                                                        |
| At the provider, allowed values differ                        | Adds a missing value. Removes a value only when no environment currently serves it; otherwise reports a failing row naming the environment and changes nothing. |
| At the provider, a different type                             | Failing row, no change. A type cannot be changed without losing values.                                                                                         |
| At the provider, **the current value differs from `initial`** | Nothing. Never read as a difference.                                                                                                                            |
| At the provider, not in the config                            | An `info` row ("`old-banner` is not declared"). Never deleted, never archived.                                                                                  |

Running it twice changes nothing the second time. `--dry-run` prints each row as "would create" or "would update" and calls no mutating method. On Vercel the update sends a partial update that **omits `environments` entirely**, so a value cannot be touched by accident; a test asserts the request body has no `environments` key.

### `list`, `show` and `update`

- `holocron list flags [app]`: key, type, and each environment's value.
- `holocron show flag <app> <key>`: one flag, with its description and allowed values.
- `holocron update flag <app> <key> --env <environment> --value <value> [--yes]`: checks the value against the allowed values, prints old and new, and asks. For `production` it **always asks, and `--yes` does not skip it**; with no terminal it refuses with a message rather than going ahead. For `preview` and `development`, `--yes` skips the question. `--dry-run` prints the change and writes nothing. `list` and `show` are existing verbs; `update flag` joins `update issue` and `update work`.

### `holocron doctor flags`

Read-only, one row per step, non-zero exit on a failure: the token reads the project's flags (a 401 or 403 is a row naming the permission to add, never the token), Flags is set up for the project, each declared flag exists, its type, allowed values and description match, a provider flag not in the config (`info`), and a current value outside the allowed values. A current value that differs from `initial` is **not** a row.

### What `setup` writes into an app

For an app with `flags`, `setup` writes one generated file (`flags.ts` in the app's source, with the `AUTO-GENERATED` header, from `generateRepoFiles()` so `probe generated check` covers it) and names the dependencies the app needs (it does not edit the app's `package.json`, which is the app's own):

- **Vercel, Next.js:** `flags` and `@flags-sdk/vercel`; one `flag({ key, adapter: vercelAdapter(), defaultValue })` per declared flag, where `defaultValue` is the flag's `fallback`. With the embedded definitions (pnpm) an unreachable service serves the last snapshot, and `defaultValue` covers a flag that is missing.
- **PostHog, Next.js:** `posthog-node`; one function that makes a single remote call for all flags per request and reads each as `flags[key] ?? fallback`, with a short timeout.
- Any other framework: a `skip` row saying so. Only Next.js is built first.

The runtime reads no value from the config at run time; the file carries the keys and fallbacks. No token is written. On Vercel the deployment's OIDC token is used; outside Vercel the app needs the SDK key as the `FLAGS` variable, which `setup` names in a row and never creates or prints. Tokens are never printed or logged anywhere; the provider row shows only which variable holds it.

### Safety while building

Tests use `stubFetch`, as the other plugins do. **No live flag is created, changed or deleted by this work**: the live check is a `probe` that only lists, and the maintainer runs `sync flags` and `update flag` against a throwaway flag when they choose to.

## Token permissions

What the maintainer has to add. Nothing is changed until they do.

| Provider | For                                        | What                                                                                                                                                                                                                                                               |
| -------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vercel   | `sync`, `update`, `doctor`, `list`, `show` | The existing `HOLOCRON_VERCEL_TOKEN`, for the team that owns the projects. Vercel's docs name **no flags scope**, so I cannot say which permission it needs; the first `doctor flags` run says. Also: Flags must be switched on for each project in the dashboard. |
| Vercel   | The app at run time                        | None on Vercel (OIDC). Outside Vercel, an SDK key made in the dashboard, held as `FLAGS`.                                                                                                                                                                          |
| PostHog  | `sync`, `update`, `doctor`, `list`, `show` | The existing `HOLOCRON_POSTHOG_TOKEN` personal API key with the scope **`feature_flag:write`** (includes read), limited to the project, for the region the project is in.                                                                                          |
| PostHog  | The app at run time                        | The public project token only (remote evaluation). A secret key is needed only for local evaluation, which this does not use.                                                                                                                                      |

## Delivery

Status, 2026-12-27: the spec is merged. Vercel is being built first because the maintainer is on Vercel Pro; PostHog waits until it is needed, and its open questions below stay open.

Three pull requests, none merged by me:

1. **This spec** (`#3484`).
2. **The capability and Vercel:** `Flags` in `capabilities.type.ts` and `CARDINALITY`, the config validation, `sync flags`, `list flags`, `show flag`, `update flag`, `doctor flags`, the `setup` file, a `flags` group in `@theholocron/vercel-client`, the capability in `@theholocron/holocron-plugin-vercel`, docs, `AGENTS.md`, and the interactive-menu entries.
3. **PostHog:** feature-flag methods in `@theholocron/posthog-client`, the capability in `@theholocron/holocron-plugin-posthog` (which has only `analytics` today), and the generated code for it.

## Not verified

- The Vercel REST paths for list, get and update, the `type` values inside an outcome (`fallthrough`, `pausedOutcome`), and the token permission. The first is read from the OpenAPI source before the second pull request is written; the others only a real call answers.
- PostHog's management paths and body for a multivariate flag; the OpenAPI file has to be read directly.
- Whether Vercel counts a build-time or static render as a flag request.
- Everything against a live provider.

## Open questions

- **Should `--yes` ever skip the production question?** I wrote that it does not. A script that must set production would then need a terminal.
- **One PostHog project per environment**, or a single project and no environments for PostHog? I assumed a project per environment, named in the plugin's options. A single project would make every environment's value the same.
- **Are the flags of an app a list on the app, or a separate file for every app?** I chose the app entry so the key and the app stay together.
