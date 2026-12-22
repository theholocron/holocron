---
id: SPEC-0130
status: draft
issue: theholocron/holocron#3352
blocked-by: []
related:
  - theholocron/holocron#3354
  - theholocron/holocron#3355
  - theholocron/holocron#3042
discussion:
  url: https://discord.com/channels/1303969001822486568/1583905447688147075
---

# A custom address for each pull request's preview

## Question

Vercel gives a preview the branch URL `<project>-git-<branch>-<team>.vercel.app`. rando-id/rando.id had a stable,
readable one, `<branch-slug>-<app>.rando-id.dev`: a Vercel domain assigned to the pull request's branch plus a DNS
record, removed when the pull request closed. How does a repository ask for that, and who removes it?

## Decision

**The option.** The `deployment` provider takes `previewDomain`, a pattern for one host:
`<branch-slug>-<app>.preview.example.dev`.

- The first label holds `<branch-slug>` once and may hold `<app>` and literal `a-z0-9-` text. Every other label is
  literal and there are at least two of them: that is the **zone**, and it is the only place the feature ever writes.
- It is checked when the plugin loads and again where it is used, a `ConfigError` naming the option and the reason.
  Any other `<...>` is refused.
- `<branch-slug>` is the branch lowercased, every run of characters outside `a-z0-9` made one `-`, trimmed. A label is
  at most 63 characters and a host at most 253: a slug that does not fit is cut and ends in `-` and eight hex digits of
  the branch's SHA-1, so two long branches stay apart. A pattern whose other text leaves no room is a `ConfigError`.

**Making it.** `holocron deploy <app> --env preview --ref <sha>` of an app whose `source` is `git`, with
`HOLOCRON_PREVIEW_BRANCH` set (the `deploy-preview` workflow sets it to the head branch), asks the provider to
`ensureCustomDomain(project, host, { gitBranch })` and hands the record it returns to the `dns` provider as a DNS-only
`upsertRecord`. Both are probe-then-act, so a second push changes nothing. The deployment itself is labelled with the
branch, so the host serves it. A failure is reported and fails the run, but the deployment is still made. A `dns` provider with no token (an `AuthError`) is not a failure: the step is a `skip` that warns, names `HOLOCRON_CLOUDFLARE_TOKEN` and leaves the record alone, in the cleanup too. The reusable `deploy-preview.yml` passes `HOLOCRON_CLOUDFLARE_TOKEN` (else `CLOUDFLARE_API_TOKEN`) to both steps; scope it to DNS edit on the preview zone only, never the production zone, since the deploy step runs the pull request's build scripts (the same exposure as `VERCEL_TOKEN`). A live check (rando-id PR 622) found the token was never passed, so both steps failed.

**Removing it.** The existing teardown on close (`deploy cleanup-preview ... --closed --yes`, #3042) removes the host
after the previews. It deletes only when all of these hold: the host is the one the pattern gives for this app and
branch, it is attached to this project, and the project says it is assigned to this branch; then it deletes the
domain and the one `CNAME` record of that exact name in the zone. Anything else is left alone and said.

**Not written by the provider-neutral code.** `Deployment.previewDomain`, `Deployment.listBranchDomains()` and
`Deployment.removeCustomDomain()` are optional capability members; the Vercel calls live in the plugin.

## A web preview that calls the pull request's own API (#3420)

A web or admin preview bakes the API's address in at build time (`NEXT_PUBLIC_*`), and the project's one Preview-scope
value points every pull request at the preview of `main`. The per-branch host above makes the API's address a function of
the branch: the same pattern with the API app's name in `<app>`, so it is known before the API is deployed.

**Decision.** Before a web or admin preview is triggered, the CLI sets the project's Preview-scope variable for that
pull request's branch only (a Vercel `gitBranch` on the variable), to `https://<that host>`; the API need not exist, so
nothing waits for it, and a web preview built first answers once the API preview is deployed. It lives in the CLI, beside
the host, because the CLI already has the branch (`HOLOCRON_PREVIEW_BRANCH`), the pattern and the provider; the workflow
only says whether the pull request asked for it: `deploy-preview`'s `api-label`, `api-url-env` and `api-app` inputs become
`HOLOCRON_PREVIEW_API_ENV` and `HOLOCRON_PREVIEW_API_APP`, the app only while the pull request carries the API label.

**Removing it.** On close, `cleanup-preview --api-env <name>` removes the branch's variable (and nothing else). When the
API label is removed the variable is **not** removed on `unlabeled`: the thin callers do not listen for it, and a rebuild
on removal would be its own trigger. It is removed on the next deploy of the app (a push, or `labeled` of another label),
before the build, which is also when the preview stops calling the PR's API. Adding the API label does deploy again at
once, because `deploy-preview.yml` accepts a `labeled` event of `api-label` for a pull request that has `label`.

**Refused.** A pattern with no `<app>` (the API's host would be the app's own). A failure to set or remove the variable
fails the run, and the deployment is still made, as for the host. No call touches production or an unscoped value.

## Left behind

`holocron doctor dns` lists the domains that match the pattern, are assigned to a branch, and whose branch has no open
pull request, as an information row (`dns-preview-domains`, a skip, never a failure): a closed pull request's cleanup
that did not run (a fork, a missing token) leaves them. It deletes nothing.

## Not verified

The live Vercel API (a domain with `gitBranch` serving an API-triggered deployment, `DELETE` of a project domain) and a
live Cloudflare zone. The tests use stubs. For #3420: that a deployment made from a commit SHA with `gitSource.ref` set
to the pull request's branch gets the Preview variable scoped to that branch, that the `PATCH`/`DELETE` of a project
variable and a `gitBranch` on a `POST` behave as the client sends them, and that a token that can deploy can also edit
the project's variables.
