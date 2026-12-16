# Architectural Decision Records

ADRs live here. Each file captures one architectural decision, the options
that were considered, and the rationale for the choice made.

## Format

Use the [MADR](https://adr.github.io/madr/) format. To create a new ADR,
copy `template.md` and number it sequentially (`0001-…`, `0002-…`):

```sh
cp docs/wiki/decisions/template.md docs/wiki/decisions/000N-short-title.md
```

`madr` has no CLI — creation is manual. Frontmatter is validated automatically
in CI via `holocron probe specs check` (the `validate:specs` task).

## Status values

| Status       | Meaning                                       |
| ------------ | --------------------------------------------- |
| `proposed`   | Under discussion — not yet accepted           |
| `accepted`   | In effect                                     |
| `rejected`   | Considered and declined                       |
| `deprecated` | Was accepted; no longer relevant              |
| `superseded` | Replaced by a later ADR (link in frontmatter) |

## Index

| ID                                                                        | Title                                                                                    | Status     |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------- |
| [ADR-0001](0001-vault-provider-doppler-and-infisical.md)                  | Vault provider — Doppler and Infisical over 1Password                                    | accepted   |
| [ADR-0002](0002-interactive-menu-spawn-over-reparse.md)                   | Interactive CLI menu — spawn over re-parse                                               | accepted   |
| [ADR-0003](0003-auth-bootstrap-keyring-token-precedence.md)               | Auth bootstrap — OS keyring as fourth-precedence token layer                             | accepted   |
| [ADR-0004](0004-adr-home-repo-over-wiki.md)                               | ADR home — Git repository over GitHub Wiki                                               | accepted   |
| [ADR-0005](0005-npm-publishing-strategy-oidc-over-staged.md)              | npm publishing strategy — OIDC Trusted Publishers over staged publishing                 | accepted   |
| [ADR-0006](0006-wiki-navbar-auto-broadcast.md)                            | Auto-broadcast wiki navbar sync on push                                                  | accepted   |
| [ADR-0007](0007-structured-logging-pino-axiom.md)                         | Structured logging — Pino + Axiom                                                        | accepted   |
| [ADR-0008](0008-cli-usage-telemetry-posthog.md)                           | CLI usage telemetry — PostHog                                                            | accepted   |
| [ADR-0009](0009-astromech-task-runner-package.md)                         | Astromech — the task-runner + CI-parity package (`@theholocron/astromech`)               | accepted   |
| [ADR-0010](0010-datapad-config-loader.md)                                 | Datapad — the shared config loader (`@theholocron/datapad`)                              | accepted   |
| [ADR-0011](0011-sentinel-deploy-target-vercel-over-cloudflare-workers.md) | Sentinel's deploy target — Vercel Functions over Cloudflare Workers                      | accepted   |
| [ADR-0012](0012-axiom-dataset-scoping-execution-context.md)               | Axiom dataset scoping — execution context over blanket local/CI (superseded by ADR-0019) | superseded |
| [ADR-0013](0013-checkly-monitoring-holocron-plugin.md)                    | Checkly uptime monitoring — holocron plugin over monitoring-as-code CLI                  | accepted   |
| [ADR-0014](0014-sourcery-github-app-no-plugin.md)                         | Sourcery AI PR review — GitHub App install, not a holocron plugin                        | accepted   |
| [ADR-0015](0015-postman-tooling-plugin-over-bruno-insomnia-stoplight.md)  | Tooling capability — Postman over Bruno, Insomnia, and Stoplight Elements                | accepted   |
| [ADR-0016](0016-mit-as-the-unified-license.md)                            | License — MIT for the whole monorepo                                                     | accepted   |
| [ADR-0017](0017-holocron-config-preset-system.md)                         | Holocron config preset system (superseded by ADR-0018)                                   | superseded |
| [ADR-0018](0018-composable-preset-system.md)                              | Composable preset system                                                                 | accepted   |
| [ADR-0019](0019-axiom-dataset-per-service-split-by-env.md)                | Axiom dataset per service, split by the env tag                                          | accepted   |
| [ADR-0020](0020-capability-provider-plugin-model.md)                      | Capability and provider plugin model                                                     | accepted   |
| [ADR-0021](0021-one-monorepo-with-per-folder-release-groups.md)           | One monorepo with per-folder release groups                                              | accepted   |
| [ADR-0022](0022-secrets-by-layer-in-1password-environments.md)            | Secrets by layer in 1Password Environments, with an agent layer that is never synced     | accepted   |
| [ADR-0023](0023-sentinel-and-actions-split-by-what-a-check-needs.md)      | Sentinel and GitHub Actions split by what a check needs                                  | accepted   |
| [ADR-0024](0024-no-ci-aggregate-required-check.md)                        | No `ci / Required checks` aggregate in this repo; each check is required on its own      | accepted   |
| [ADR-0025](0025-sentinel-answers-the-webhook-before-it-works.md)          | Sentinel answers the webhook before it works                                             | accepted   |
| [ADR-0026](0026-sentinel-starts-scheduled-workflows.md)                   | Sentinel starts scheduled workflows                                                      | accepted   |
| [ADR-0027](0027-secret-destinations-fail-closed.md)                       | Secret destinations fail closed: allow-lists for deployments and organization secrets    | accepted   |
| [ADR-0028](0028-holocron-directory-for-big-declarations.md)               | A `.holocron/` directory of area files for the big declarations                          | accepted   |
| [ADR-0029](0029-holocron-prefix-for-owned-variables.md)                   | A variable Holocron owns is `HOLOCRON_<NAME>`, with the bare name as a fallback          | accepted   |
| [ADR-0030](0030-gitleaks-gates-betterleaks-advises.md)                    | Gitleaks gates secret scanning; betterleaks only advises                                 | superseded |
| [ADR-0031](0031-flat-verb-first-task-ids.md)                              | Flat, verb-first task ids                                                                | accepted   |
| [ADR-0032](0032-github-tokens-rotate-by-expiry.md)                        | GitHub tokens rotate by their 366-day expiry                                             | accepted   |
| [ADR-0033](0033-betterleaks-is-the-secret-scanner.md)                     | Betterleaks is the secret scanner                                                        | accepted   |
