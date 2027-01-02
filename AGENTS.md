<!-- editorconfig-checker-disable-file -->

# theholocron/holocron — agent operating contract

`CLAUDE.md` is a symlink to this file, so Claude, Codex, and every other agent
read the same rules. Put durable, repo-wide agent guidance here.

@.holocron/org.md

## Where code lives (org-wide rule)

One rule per concern (the shared-code groups are folders in this monorepo, formerly separate repos):

- **Shareable tool config (ESLint, Prettier, TSConfig, Vitest, …)** → `configs/`. If you find yourself copy-pasting a tool config across repos, it belongs there as a `@theholocron/*-config` package.
- **HTTP clients and API wrappers** → `clients/`. REST clients for third-party services and shared HTTP primitives live there.
- **Generic, dependency-light helpers (path walking, git remote parsing, JSON formatting, …)** → `utils/` as a `@theholocron/*-utils` package, consumed here as workspace packages (`workspace:^`). If the same helper is written twice in this repo, it belongs there.
- **Anything that can be automated** → `theholocron/holocron` (this repo). Infrastructure commands (`setup`, `upgrade`, `doctor`, `sync secrets`), CI orchestration, and repo lifecycle automation belong here in the Holocron CLI.
- **`holocron.config` format** — use `holocron.config.ts` with `defineConfig` in any repo that has a `package.json` (the CLI must be resolvable at runtime). Use `holocron.config.json` in content-only repos with no Node.js infrastructure (e.g., `.github`, `.github-private`).

## Architecture

Each entry below is a summary. Where it ends with `Details:`, the full text is the linked file in
`docs/agents/architecture/`; read it before changing that area, and put new detail there, not here. Claude Code warns
when this file passes 150k characters, so keep an entry here to a few sentences.

- **Capability/provider model.** 27 capabilities defined in
  `cli/cli/src/plugin/capabilities/capabilities.type.ts`. Vendors implement N
  capabilities; ESLint-style `holocron.config.{json,js,ts}` wires them
  up. Use `defineConfig` from `@theholocron/cli` in JS/TS configs for
  typed autocomplete. `vault` is no longer required (removed constraint).
- **Server as code** (`notifications`, holocron#1098). A provider's `layout` in `holocron.config.ts` declares the server; `setup notifications` applies it and `doctor notifications` checks it. Names stay provider-neutral and no hosting is assumed (the hosted sign-in route is one web-standard handler, Vercel-specific only in its thin entry file). Details: [server-as-code](docs/agents/architecture/server-as-code.md).
- **Monitoring dashboards** (`monitoring`, #2302, spec `tech-monitoring-dashboards-status-pages`, part 2). Details: [monitoring-dashboards](docs/agents/architecture/monitoring-dashboards.md).
- **Credentials** (`credentials` capability, #1606). Where this machine reads its own tokens, ahead of the keyring: a provider that needs no token of its own (1Password, through `op`) returns the variables of the environment named by its own `environment` option in `providers.credentials` or, for a provider with none, by the shared `credentials.environment` (`credentialsEnvironment()` picks it). Details: [credentials](docs/agents/architecture/credentials.md).
- **`.holocron/` area files** (epic #1747, SPEC-0069, `docs/wiki/specifications/tech-holocron-directory.spec.md`). The big declarations of `holocron.config` can sit in `.holocron/<area>.{ts,js,mjs,cjs,json}`, read by name from a closed list. Details: [holocron-area-files](docs/agents/architecture/holocron-area-files.md).
- **Claude Code settings** (#374, spec `tech-claude-dcg-settings`). Opt-in with `agent: ["claude", { dcg: true }]` in `holocron.config.ts` (the form providers use: `agent` is a name or a name with options, `AgentName` and `AgentOptions`; `splitAgent()` in `config/split-agent/` keeps the name in `config.agent`, so everything that installs skills is unchanged, and puts the options in `config.agentOptions`, a `ConfigError` for an ... Details: [claude-code-settings](docs/agents/architecture/claude-code-settings.md).
- **Private directory** (#2078, spec `tech-holocron-private-directory`). `.holocron/.private/` holds files that carry secrets: a tracked `.gitkeep` and a `.gitignore` managed block (`.holocron/.private/*`, `!.holocron/.private/.gitkeep`) written by `generatePrivateDirFiles()` (inside `generateRepoFiles()`, so `setup`, `sync private` and `probe generated check` share it). The path lives in the CLI (`cli/cli/src/private-dir/`: `PRIVATE_CREDENTIALS_FILE`, `resolveCredentialsFile()`, which makes the directory, and `ignoreAdvice()`), because kyber carries no Holocron names; `export tokens` and `new github-app` default to `.holocron/.private/.credentials` (`--file` wins) and keep every refusal.
- **A stage-only npm token for `publish package --initial`** (#2777, SPEC-0119 part 1). With `HOLOCRON_NPM_TOKEN` (bare `NPM_TOKEN` as fallback, read by `resolveValue()`), `--initial` stages each new package with `npm stage publish` (npm 11.15 or later; the token only in the child's environment, no `.npmrc`, never printed) instead of the web login and prints `npm stage approve <id>` per package; it never approves or publishes (`holocron publish approve` approves with the maintainer's own npm session, #2803). With no token it is unchanged. The `registry` capability and `@theholocron/holocron-plugin-npm` now check the token (`doctor tokens`, `probe npm token`, `provider npm whoami`): present and valid (`whoami`); npm exposes neither its lifetime nor its permissions, so the probe cannot tell a stage-only token from one that can publish, and `publish package` is not rewired to the capability. The token declares `forbiddenLayers` (every layer but `agent`, #2825), so `doctor tokens` fails a copy held in another layer's Environment. Details: [npm-stage-token](docs/agents/architecture/npm-stage-token.md).
- **Custom-property sync can be off** (#3311). `repo.properties.sync: false` (a key of the existing `repo.properties`, so `compose` merges it unchanged) makes `setup` and `sync` skip the "sync properties" step and `doctor repo` skip its three property rows, each with a reason; with it unset, `propertySyncSkip()` (`commands/property-sync-skip/`) also skips when the optional `Source.orgHasPropertyDefinitions()` answers `false` (the organization defines none; `undefined`, unreadable, runs as before). A refused value of a defined property still fails.
- **Probes** (`holocron probe <provider> <probe>`, epic #1166). A plugin may return `probes` from `createPlugin` next to `capabilities`: named, on-demand pokes at a live provider (inspect, or prove something end to end). Details: [probes](docs/agents/architecture/probes.md).
- **Provider setup and doctor** (`holocron provider [name] [setup|doctor|whoami|token]`, SPEC-0071, #1859). Details: [provider-setup-and-doctor](docs/agents/architecture/provider-setup-and-doctor.md).
- **The `ci` aggregate from Sentinel** (#2426, spec `process-sentinel-posts-ci`, SPEC-0099, built in phases; the polling job in `ci/workflows/ci.yml` stays the poster until phase 9). Details: [the-ci-aggregate-from-sentinel](docs/agents/architecture/the-ci-aggregate-from-sentinel.md).
- **Sentinel keeps a quota reserve for the checks that gate a merge** (#2426, attempt 3 on the cost of the aggregate). The first shadow run spent the installation's 5,000 calls in 28 minutes (1,496 `check_run.leaf` deliveries, 3,649 calls, 47% of them cold reads of the `.holocron/` tree on new serverless instances) and Sentinel then posted no DCO, commits or config check on any pull request. `loggedFetch()` records each of the installation's own calls' `x-ratelimit-remaining` and `-reset` (`utils/github-quota/`: `recordQuota()`, `quotaIsLow()`, `QUOTA_RESERVE` 1,500; the App-level token call is left out); `dispatch()` below the reserve answers a finished check run, Re-run, status, feed-only delivery or an issue's area labels `handled: false` and runs only the gating checks of a pull request, never the feed, board, labels or aggregate, until the window resets. `AGGREGATE_CHECKS_TTL_MS` is 30 minutes. If a shadow burst still costs more than about 3,000 calls an hour, stop: the fallback is to drop the aggregate and require each check in the ruleset (`requiredChecks()` already lists them when no aggregate caller is generated). Not verified live: the reserve under a real burst.
- **Sentinel answers the webhook before it works** (prod deliveries timed out: GitHub waits about 10 seconds, a pull request's work takes tens). `handleWebhookRequest(request, env, { waitUntil })` verifies the signature, reads the event and answers `202` at once; `dispatch()` (role sync, feed, board, labels, aggregate, checks) then runs inside `waitUntil` (`runDeferred()`, which logs and sends to the error tracker an error or a 5xx answer and then `finishDelivery()`: the `githubDelivery` line and the logger and error-sink flushes). `apps/sentinel/api/webhook.mjs` reads Vercel's `waitUntil` from the `Symbol.for("@vercel/request-context")` global (what `@vercel/functions` does, no dependency added) and `vercel.json` sets `maxDuration` 300. With no `waitUntil` (tests, `holocron dev serve`) the work is awaited and its status is the response, as before. Consequence: a run that returns an error is `202` in GitHub's deliveries, so `doctor github-app`'s `deliveries` row and `redeliver webhooks` no longer see it; the log lines and the tracker do. Not verified on the live deployment: that the request-context global is present in the Node runtime and that the plan allows `maxDuration` 300.
- **Sentinel starts scheduled workflows** (#2609, spec `tech-sentinel-scheduled-dispatch`). Details: [sentinel-starts-scheduled-workflows](docs/agents/architecture/sentinel-starts-scheduled-workflows.md).
- **A Sentinel instance serves the repositories whose default branch it names** (`SENTINEL_DEFAULT_BRANCH`, spec `tech-sentinel-preview-instance`, epic #2203). Production, the preview instance and the dev one are each installed on every repository (GitHub cannot install an App on "all but one"), so `handle()` calls `servesDefaultBranch()` (`apps/sentinel/src/utils/serves-default-branch/`) on the verified delivery: a repository whose `raw.repository.default_branch` is not the one named is answered `handled: false`, logged, and does nothing (no client, no work). A delivery with no repository (role sync's organization events) or no payload is always served; unset, everything is. The preview instance sets `alpha` (this repository's default branch, so its pull requests are judged by the `alpha` registry) and production `main`; both are `SENTINEL_` names, so the existing deploy filter and `sync sentinel --env <layer>` carry them. **Order:** production gets `main` and is redeployed before the preview App is installed on this repository, or both judge it. `holocron update github-app (--layer <layer> | --app <name>) (--suspend | --resume)` (#3277, `commands/update-github-app/`) switches an instance's installations off and on through `setInstallationsSuspended()`, the switch `holocron dev` uses for the dev App, so the preview instance can sit suspended until it is needed.
- **A Sentinel instance serves only the accounts `SENTINEL_ALLOWED_OWNERS` names** (#3322). A comma-separated list of logins, trimmed and case-insensitive; `handle()` calls `servesOwner()` (`apps/sentinel/src/utils/serves-owner/`) first, even for installation events, on `repository.owner.login`, `organization.login` and `installation.account.login` (every named account must be listed; none named is refused once a list is set), and answers `handled: false` with no client, config read or check. An `installation.created` by an unlisted account is a warn log with the login. Unset serves everyone (fail-open, so private, preview and dev instances keep working): **set it before the App is made public**. `doctor github-app` has an `allowed-owners` row (a skip while unset).
- **Area labels on Sentinel** (#2430 rollout item 3, spec `tech-github-area-labels`). Details: [area-labels-on-sentinel](docs/agents/architecture/area-labels-on-sentinel.md).
- **Monitoring tags** (`monitoring` capability, #2302, spec `tech-monitoring-dashboards-status-pages`). `MonitoringCheckInput.tags` is the join a dashboard and a status page use to pick checks: `ensureCheck` sends them (an existing check's tags become exactly the declared list), `listChecks` reads them back, and `doctor monitoring` fails on a declared tag the check lacks and ignores an extra one. Every check carries the tag of its component: `sentinel` (the two in `apps/sentinel`), `comlink` (the two in `apps/comlink`, a GET answers 405 and an unsigned POST 401, from its README) and `docs` (the one in `.holocron/monitoring.ts`, a GET of `docs.<domain>/holocron/` answers 200). Every check declares its `frequency` (#3283): Checkly's free plan counts about 10,000 runs a month and the default is every 10 minutes, so the two uptime checks run every 15 minutes and the other three hourly (about 7,900 runs a month); `doctor monitoring` fails a check whose frequency differs from the declared one. A check stays in the config of the app that owns its hostname; the whole `monitoring` declaration lives in `.holocron/monitoring.ts` (#2372, imported by name, not an area), which keeps `holocron.config.ts` under its cap of 240 lines.
- **DNS records kept in the repo** (`holocron new domain`, #2352, spec `tech-new-domain-command`). A vendor that serves a hostname of ours asks for a CNAME and a TXT, and some (a Checkly dashboard's domain) show them only in their UI. `new domain` (`commands/new-domain/`, a `workspace` command; `--type`, `--name`, `--value`, `--note`, `--proxied`, `--yes`, `--dry-run`, a terminal asks for a missing flag) calls the provider-neutral `dns` capability's `upsertRecord` (DNS only unless `--proxied`; a TXT record is added next to the values the name holds through the optional `addRecord`, `--no-add` replaces, #3480), previews what the zone holds, asks first, never deletes, and adds the record to `.holocron/dns-records.json` (`dns-records/`: `readDnsRecords()`, `upsertDnsEntry()`, `writeDnsRecords()`, `parseDnsRecords()`; JSON so it can be rewritten, public DNS data, read by the CLI from the repo root, not a config key or an area). `setup` re-applies the whole list (`dnsRecordsStep()`, a `dns` section; with no `dns` provider each record is a failing `todo`), and `doctor dns` expects each listed record in its zone's row.
- **Before and after UI screenshots** (`holocron screenshot`, #3401, spec `tool-screenshot-command`). A top-level `screenshots` config block (by app; only web is built) names each page's `<name>.screenshot.png`, committed beside the source it shows. The author runs it: capture writes the pictures that changed (Playwright, loaded from the repository that runs the command, so the CLI has no dependency on it), then `--body` puts the committed ones into the open pull request's body between markers (`upsertManagedBlock()`; "before" is the file at the merge base). CI never pushes a commit for it; `--check` fails on a stale file. A page with `auth: true` signs in as the app's test user through the `auth` capability's optional `createSignInToken()` (Clerk: a Backend API sign-in token, revoked afterwards, never printed); `data-redacted="true"` elements are masked in the picture. `Source`'s `PullRequest` gained an optional `body`. Not verified: a real browser, Clerk or pull request run. Details: [screenshot](docs/agents/architecture/screenshot.md).
- **Tunnels** (`tunnels` capability, #1678). A named tunnel with a stable public hostname to a port on this machine, for a webhook that has to find a development instance. `Tunnels.ensureTunnel()` finds the tunnel by name or makes it and makes it serve a hostname (other hostnames' rules kept, the `http_status:404` catch-all last, nothing rewritten when it is already right); `tunnelToken()` is a credential and is never printed. Details: [tunnels](docs/agents/architecture/tunnels.md).
- **Coverage** (`coverage` capability, #2167, spec `tech-coverage-and-cache-providers`). Single, optional: the service that holds the repository's coverage, so a swap for another is a provider entry and a plugin. The required statuses are the ones the repo's `codecov.yml` posts, or exactly the plugin option `requiredStatuses` (#3331), so a repo is never made to wait on a status that does not post. Details: [coverage](docs/agents/architecture/coverage.md).
- **Projects** (`projects` capability, spec `command-project`, SPEC-0020, #1744). The boards that plan work, in a vocabulary no tracker owns: board, item (an `issues` key), status with a category (`BoardStatusCategory`: `backlog`, `planned`, `active`, `review`, `blocked`, `done`), blocker, rule, template. Details: [projects](docs/agents/architecture/projects.md).
- **The organization's `holocron_capabilities` property** (#1862). Its allowed values are an organization setting, not code, so a capability added to the CLI (`CARDINALITY` in `plugin/capabilities`) is a value somebody has to allow before any repo can declare it. `doctor repo` checks every capability the CLI defines against the property (`repo-capabilities-allowed`, `Source.getOrgPropertyValues`) and names `holocron apply properties`, the separate command that adds the missing ones (`Source.addOrgPropertyValues`; GitHub replaces the whole definition on a write, so the current one is read and sent back extended, never reduced). The doctor never writes; `setup` does not write the schema. `capabilityValues()` is the one list both use.
- **Migrating between trackers** (`holocron migrate`, `commands/migrate/`). The optional `Issues.export(selector)` and `Issues.import(records, options)` exchange `IssueRecord`s (title, body, state, `IssuePriority`, labels, `kind` (#2485, spec `tech-issue-kind-on-record`: an optional `IssueKind`; GitHub `export` fills it from the issue Type, else the one kind label `bug`/`enhancement`/`chore`, and `import`/`sync` write it as the ... Details: [migrating-between-trackers](docs/agents/architecture/migrating-between-trackers.md).
- **Pull request methods on `Source`** (#2429, part 2 of `tool-work-commands`). Optional: `createPullRequest(input, repo?)` (a draft by default, `link: { issue, keyword }` adds the `Closes`/`Refs` line, an open pull request for the same head is reused with `created: false`), `updatePullRequest(number, patch, repo?)` and `markReady(number, repo?)` (`true` only when a draft was taken out of draft). Details: [pull-request-methods-on-source](docs/agents/architecture/pull-request-methods-on-source.md).
- **Create a repository from a template** (`Source.createRepoFromTemplate()`, #3053, epic #3051, spec `tech-new-repo-from-token`). Optional: `{ template, owner, name, private?, description? }` in, `{ fullName, cloneUrl, created }` out, `POST /repos/{template}/generate` with `HOLOCRON_ADMIN_TOKEN` (Administration write on the organization's repositories, Contents read on the template). A taken name is an error, never an overwrite. `new repo` calls it (#3054). Details: [pull-request-methods-on-source](docs/agents/architecture/pull-request-methods-on-source.md).
- **Syncing issues** (`holocron sync issues --from <a> --to <b> [--since] [--yes]`, `commands/sync-issues/`, SPEC-0071 section 4, #1859). One direction of a sync; the other direction is the same command with the ends swapped, and the two never share state. Details: [syncing-issues](docs/agents/architecture/syncing-issues.md).
- **Issue fields and `update issue`** (`holocron new issue`, `holocron update issue`, `commands/issue-create/`, `commands/issue-update/`, `commands/issue-fields/`, #2429, part 1 of spec `tool-work-commands`). Details: [issue-fields-and-update-issue](docs/agents/architecture/issue-fields-and-update-issue.md).
- **`new work`** (`holocron new work <title>`, `commands/new-work/`, #2429, part 4 of spec `tool-work-commands`). Details: [new-work](docs/agents/architecture/new-work.md).
- **The organization's issue Types** (`issueTypes`, #2512, SPEC-0106, `tech-org-issue-types`; part 1, the declaration and the open kind, no GitHub call). Details: [issue-types](docs/agents/architecture/issue-types.md).
- **`start work`** (`holocron start work <issue>`, `commands/start-work/`, `commands/start/`, #2429, part 3 of spec `tool-work-commands`; the verb group `start` is new). Details: [start-work](docs/agents/architecture/start-work.md).
- **`update work`** (`holocron update work <issue>`, `commands/update-work/`, `commands/update/`, #2429, part 5 of spec `tool-work-commands`). Details: [update-work](docs/agents/architecture/update-work.md).
- **`close work`** (`holocron close work <issue>`, `commands/close-work/`, `commands/close/`, #2429, part 6 of spec `tool-work-commands`). `runCloseWork()` (`run-close-work/`) never merges. It finds the open pull request (`findWorkPullRequests()`; `--pr` names one) or, for a rerun, the merged one (`findClosedWorkPullRequests()`). Details: [close-work](docs/agents/architecture/close-work.md).
- **Ideas vault** (`holocron sync ideas [--dry-run] [--yes]`, `commands/sync-ideas/`, SPEC-0072, #1994, #2022). Details: [ideas-vault](docs/agents/architecture/ideas-vault.md). `holocron setup council` installs the Council plugin into a vault (#2775, same page).
- **`new repo` renames in one pass** (#3050). `replaceVariants()` (`commands/replace-variants/`) swaps every slug, scope and casing variant in one regex pass, longest first, so a name containing the template's slug is not doubled. Details: [new-repo](docs/agents/architecture/new-repo.md).
- **`new repo` runs `sync` after it renames the template** (#2924, rollout step 2 of `tech-template-repos`). After `pnpm install` it runs `holocron sync` with the CLI that was started (`selfCommand`, default `process.execPath` and `process.argv[1]`) in the new repo; the admin token is resolved first (#3052): with none it exits 1 before anything is created, on a dry run too; a failing sync prints `cd <repo> && holocron sync` and the creation stays `ok`. #3054: it makes the repository with `Source.createRepoFromTemplate()` (visibility and description in the call, no `gh` preflight) and clones with `git clone` over HTTPS, the token only in the child's environment, `origin` the plain URL, into `--dir` (never inside another checkout). Details: [new-repo](docs/agents/architecture/new-repo.md).
- **Making a secret and handing it to a vault** (`holocron new secret <name> --generate --target file [--env <layer>]`, `commands/secret-set/`, #2629, spec `tech-rotate-generated-secrets`). `--target` is `github` (the `secrets` capability, the old behaviour and the default) or `file`. Details: [making-a-secret-and-handing-it-to-a-vault](docs/agents/architecture/making-a-secret-and-handing-it-to-a-vault.md).
- **Exporting request collections** (`holocron export requests [--to] [--out] [--dry-run] [--yes]`, `commands/requests-export/`, #2189, spec `tech-requests-export`). Details: [exporting-request-collections](docs/agents/architecture/exporting-request-collections.md).
- **Status page** (`monitoring`, part 3 of #2302, spec `tech-monitoring-dashboards-status-pages`). Details: [status-page](docs/agents/architecture/status-page.md).
- **Heartbeats** (`monitoring`, #2302 part 4, spec `tech-monitoring-dashboards-status-pages`). Details: [heartbeats](docs/agents/architecture/heartbeats.md).
- **Pull request posts kept in step** (`holocron sync prs`, #2853, spec `tech-discord-notifications-v2` step 3). The second adapter over the one decision Sentinel's feed makes (`renderPullRequest()`, `pullRequestTag()`, `prKey()` in `cli/cli/src/pull-request-post/`): it puts each post's tag, title and first message right and archives finished ones, never sets a pull request's state from Discord, and deletes a closed post past `feeds.prs.retainDays` only when no person wrote in it. Task `sync-prs` is built but not listed in `tasks:` yet (follow-up, with its heartbeat). Details: [sync-prs](docs/agents/architecture/sync-prs.md).
- **The deploy post links what was deployed** (#2855, spec `tech-discord-notifications-v2` step 5). `platform.notifications.yml`'s `deployed` job (`deployments: read` on that job only) adds `· deployed to <url>` from the newest successful deployment status of the commit that has an environment URL, and posts as before when there is none; the URL is untrusted text and is checked before use. Details: [server-as-code](docs/agents/architecture/server-as-code.md).
- **Release announcements** (`holocron sync releases`, #2777, SPEC-0119 part 2). One message in `#releases` and a thread of the public packages whose version changed, idempotent by a marker, with up to eight lines of what changed read from local git (`release-changes/`, escaped by `change-line/`); run by the reusable `release.yml`'s `announce` job. Details: [sync-releases](docs/agents/architecture/sync-releases.md).
- **Publishing templates** (`holocron sync templates [--dry-run] [--yes]`, `commands/sync-templates/`, #2926, spec `tech-template-repos` step 3). Publishes each `templates/<type>/` folder to `<org>/<type>-template` through the `source` capability (only the difference: create, replace, and remove what the folder dropped) and tags the repo `templates-v<version>` (the group version in `templates/package.json`) and moves its major tag `templates-v<major>`, idempotent, never creating or deleting a repo. Adds the optional `Source.listFiles`, `deleteFile`, `ensureTag` and `moveTag`. The `templates` release group runs it (`--yes`, `--dry-run` on a dry run) after `publish tag templates` (#2934), with the CI-only secret `HOLOCRON_TEMPLATES_TOKEN`; read the first release with `dry_run=true`, since a group with no reachable tag computes 1.0.0. Details: [sync-templates](docs/agents/architecture/sync-templates.md).
- **Status page incidents to Discord** (`holocron sync incidents`, #2366, spec `tech-incidents-to-discord`, SPEC-0100). Polling is the only trigger (Checkly offers no push for an incident) and the bot posts into a forum. Details: [status-page-incidents-to-discord](docs/agents/architecture/status-page-incidents-to-discord.md).
- **Opening status page incidents** (`holocron new incident`, `update incident`, `close incident`, #2591, spec `tech-open-status-page-incidents`). Details: [opening-status-page-incidents](docs/agents/architecture/opening-status-page-incidents.md).
- **Apple apps** (`native` capability, spec `tech-apple-apps`, #3466; built in four phases). A repository declares Xcode apps in the root `apps` list (`kind: "apple"` and an `apple` block, typed as an open record in the CLI and checked by `@theholocron/holocron-plugin-apple`), and `holocron run build <app>` and `holocron run test:unit <app>` build and test them unsigned with Xcode's own tools (`runNativeApp()`, `commands/native-app/`; the word is looked up before turbo and before the `[job]` argument, anything else goes on as before). `validateApps()` refuses a name that is a subcommand of `install`, `open` or `deploy`. The plugin needs no token and runs the tools with an argument list, never a shell; off a Mac a real run is `skip`, a dry run prints the commands anywhere. `holocron install <app>` builds signed and installs over the copy that is there (never uninstalls, leaves the installed app alone when a build fails, asks first and needs `--yes` without a terminal, registers a device only with `--register`), `holocron open <app>` opens the project in Xcode, and `doctor native` and `probe apple devices` read what this Mac has; the provider, not the CLI, chooses the device. `@theholocron/app-store-connect-client` (`clients/`) signs its own ES256 tokens with Web Crypto (15 minutes, renewed before they end, through `http-client`'s `token` function) and covers apps, builds, TestFlight groups, App Store versions and build uploads; it has not been run against the live API. `holocron deploy <app> --env preview|production` releases (`Native.release`, `release.ts` in the plugin): it refuses a checkout with uncommitted changes (`--allow-dirty`), takes the next build number from App Store Connect for the archive only (a build setting, no file changes), reconciles unresolved and unknown-platform uploads before preview, archives, checks the actual archived bundle identity/version/build and recursive code signature/team when `apple.developerTeamId` is explicit (bounded local captures, rejected archive removed), and exports with options whose destination is `upload`, waits for Apple to process the build (30 minutes, with progress) and then adds it to the internal TestFlight group the app names (`apple.testflightGroup`) with exact nonexpired build and group read-back proof (bounded history scans), or attaches it to the App Store draft; previews fail if confirmation is absent. The bundle lock is local; generated CI must serialize by bundle across the repository, and publishers must serialize separate repositories or manual runs. It never submits, releases or answers Apple's questions. The team key (`HOLOCRON_APP_STORE_CONNECT_*`) is read only by `deploy`, the App Store Connect rows of `doctor native`, and the named read-only `probe apple testflight-preflight` (#3492). Only `deploy` writes it to a private folder for the run and removes it after (also on a stop signal); the probe performs only bounded authenticated reads and never writes the key to disk. None of these commands prints the key. Not verified: a real TestFlight upload. Details: [apple-apps](docs/agents/architecture/apple-apps.md).
- **Release threads on Discord** (`holocron sync releases`, #2777, SPEC-0119 part 2). The optional `Notifications` methods `sendWithId`, `findMessage`, `startThread`, `postToThread` and `readThread` post a release message through the webhook, find it again by marker and thread on it as the bot; `doctor notifications` has a `release-threads` row. Details: [release-threads-on-discord](docs/agents/architecture/release-threads-on-discord.md).
- **The command run log** (#2856, step 6 of spec `tech-discord-notifications-v2`). Every command run is one `command_run` log event (command, flag names, repo, exit code, duration, `agent` or `human`), and an agent's run is also one line in `#agent-log` (`notifications.commandLog`: `agents`, `all`, `off`). `notifications.commandThreads` (`off` default, `agents`, `all`, #521, step 7) also opens a thread in `#agent-log` per run and streams the CLI logger's lines into it, the run's line being its last post. Details: [command-run-log](docs/agents/architecture/command-run-log.md).
- **`check release`** (`holocron check release`, `commands/check-release/`, #3380). Where each release line is after a merge: `nothing`, `not started`, `pending`, `released`, `failed` or `skipped`, with the version and the commits that count (the org's semantic-release rules written again in `commit-bump/`). Reads git, npm and, through the `ci` capability (`listRuns`, `listJobs`, the GitHub plugin gained the latter), the latest `release` run and its `release <group> / Semantic release` job; `--watch` reads again until every line is done. Details: [check-release](docs/agents/architecture/check-release.md).
- **Doctor** (`holocron doctor`, epic #1162, spec `tech-doctor-deep-checks`). `doctor` is the shallow smoke check; `doctor <capability>` is a deep, read-only comparison of what the config declares with what exists, one row per step, non-zero exit on a failure. Details: [doctor](docs/agents/architecture/doctor.md).
- **Deploy and sync an app by name** (`holocron deploy <app> --env <environment>...`, #2608, spec `tool-app-deploy-sync`). Details: [deploy-and-sync-an-app-by-name](docs/agents/architecture/deploy-and-sync-an-app-by-name.md).
- **`sync <app>`** (#2608, the second half of the bullet above). `sync` takes an app's name as its first step (a step name is never an app) and `--env`/`--environment` (the same array with `nargs: 1` as `deploy`'s, not global, because `sync secrets` has its own required `--env`); `syncApp()` (`commands/sync/sync-app.ts`) returns `false` when the value is no app and no `--env` was given. `runAppSync()` (`app-sync/`) classifies the app with `appPlan()`, runs `checkProjectDomain()` for a `deployment` app, resolves the `prod` layer with `resolveEnvironmentId()` and calls `runSecretsSync()` with `projectId` and `targets` (a `deployment`), `workerScript` (a `workers` provider), and the same `secretRoutes()`, `variableRoutes()` and `deployFilter()` that `sync secrets` reads from the config, so the allow-list of spec `tech-deployment-key-allowlist` still applies. Both names are the app folder's. An app with no destination is a `nothing` report (exit 0); one with a destination and no `repo.secrets.deploy` fails. Not verified against live Vercel or Cloudflare: the sync itself is `runSecretsSync()`, unchanged.
- **Apps the provider builds from git** (`holocron deploy <apps> --env production|preview --ref <sha>`, the `deploy-app` and `deploy-main` tasks, #3355). A `deployment` option `source: "git"` (default `"files"`, Sentinel's upload untouched) makes `runAppDeploy()` skip the build and stage and call `runAppDeployGit()`, one `runDeploy()` per target (full SHA pinned, waits for ready, prints the URL); `--ref` is required for `git` and refused for `files`, and several apps may be named in one run. `ci/workflows/deploy-app.yml` has a `plan` job (no Environment) that decides the commit, after a `release` run only when the commit right after the release's own is a `chore(release):` one, and a `deploy` job in `environment: ${{ inputs.environment }}` so the Environment's reviewer approves once for every app. Two tasks, one caller file each: `deploy-app` (by hand with a required `ref`, and after a release) and `deploy-main` (every push to `main`, `environment: preview`). A `deployment` option `migrate: { run, env }` (#3383) runs a migration command first, once per app, with the target in the variable `env` names (`HOLOCRON_MIGRATE_VALUE` in CI, from the reusable's `migrate-secret`); a failure deploys nothing, `--no-migrate` skips it. A ready production deployment whose custom `domain` a deployment check that did not pass held back fails the app, naming the check and the deployment page, and never promotes (`checkDeployedDomains()`, #3388); a run of several apps ends with a summary and a mixed-releases line; `--no-cache` skips Vercel's build cache for a `git` app. A web or admin preview can call its pull request's own API preview (#3420): `deploy-preview`'s `api-label`, `api-url-env` and `api-app` inputs become `HOLOCRON_PREVIEW_API_ENV`/`_APP`, and `runAppDeployGit()` sets that Preview variable for the branch only (`Deployment.setBranchEnvVar()`) to the API app's `previewDomain` host before the build; it is removed by `cleanup-preview --api-env` on close and on the next deploy without the label. Details: [deploy-app](docs/agents/architecture/deploy-app.md).
- **The `templates` release group** (#2925, spec `tech-template-repos`, epic #2906). `templates/` is a tag-only group like `ci`: a private package (`@theholocron/templates`, version line from 1.0.0), tags `templates-v1.x.y`, moves `templates-v1`, from `main` only, and only a change under `templates/**` counts. It is in `release.config.ts` (`tagOnly`, `tagOnlyPaths`), the `release` task's `groups` (`run-build: false`) and `pnpm-workspace.yaml`; the generated `ci.release.yml` and `ci.test-unit.yml` list it. Area `area:templates` in `.holocron/repo.ts`. Details: [task-manifest-astromech](docs/agents/architecture/task-manifest-astromech.md).
- **A repo made from a template reads the organization's secrets** (#3093). `repo.secrets.grant` (`{ org, keys }`) names organization secrets another repo's sync writes; `setup` adds the repo to their readers through the optional `Secrets.grantSecretAccess()` (no value read or written; a `repo.secrets.sync` entry with `keepReaders: true` keeps those readers on `sync secrets` and `doctor secrets` accepts them; `templates/node` declares `HOLOCRON_FERN_TOKEN` and `HOLOCRON_CLOUDFLARE_TOKEN`). Details: [templates](docs/agents/architecture/templates.md).
- **A template is source plus a config** (#2927, spec `tech-template-repos`). `templates/<type>/` keeps what a person writes (package files, source, `holocron.config.ts` on `@theholocron/cli/presets` with `scan:secrets` and the `<description>` and `<homepage>` placeholders, `README.md`, `LICENSE`, the `AGENTS.md` text, tool configs nothing generates) and none of what `generateRepoFiles()` writes; `templates/node` is the first. The root ESLint and knip configs ignore `templates/*/`, and `cli/cli/src/commands/templates/` holds the test (config loads, no generated file kept, the `new repo` rename). Details: [templates](docs/agents/architecture/templates.md).
- **The CircleCI fallback** (`ci.circleci`, #3157, spec `tech-circleci-ci-provider`, SPEC-0122). Opt-in: `circleciConfig()` writes `.circleci/config.yml` from the `tasks` manifest, one job per runnable task running `holocron run <task>`, gated on a `holocron_cutover` pipeline parameter in the default `fallback` mode, and each job posts the task's required check as a commit status. `side-by-side` is CircleCI dynamic configuration (#3193): a `decide` job continues with `.circleci/continue.yml` as not running, backup or primary. `side-by-side` adds a shadow workflow that posts nothing and halts unless `holocron update ci --shadow on` (#3176). Survives an Actions outage, not a git or API one; no release. `sync secrets` writes the `scope: "circleci"` entries of `repo.secrets.sync` as CircleCI project variables (#3160). `holocron cutover ci --to circleci` (#3158; `--from` is only checked, nothing is turned off) starts the pipeline with that parameter through the `ci` capability of `@theholocron/holocron-plugin-circleci` (over `@theholocron/circleci-client`), which the command loads by name so the repo keeps GitHub as its `ci` provider; the capability gained the optional `startRun`, `rerun`, `listJobs` and `describeStartRun`. Details: [circleci-fallback](docs/agents/architecture/circleci-fallback.md).
- **The UI groups** (`components/`, `icons/`, `adapters/`, with the tokens in `themes/design-tokens`; the move of `theholocron/components`, #3214). Four release groups on their own version lines: `components` (tags `components-v*`), `icons` (`icons-v*`), `adapters` (`adapters-v*`) and `themes` (`themes-v*`, the tokens join the docs theme's line). They are entries of the `release` task's `groups` in `astromech.config.ts`, in the direction packages depend on each other (`adapters` on `themes`, `components` on `adapters` and `utils`; `icons` on no UI library), and each is a plain group like `utils`: a commit counts for a group when it touches the group's folder, and only `feat`, `fix`, `perf`, `refactor` and `chore(deps)` release, so a `chore` that moves code releases nothing. A group with no tag to start from computes 1.0.0, so a maintainer plants a stand-in tag on `main` (for example `components-v1.9.0`) before the first release. The UI packages (`components/*`, `icons/*`) have no `test:unit` script: their stories and unit tests, which run in a browser, go through `test:storybook` (one coverage report each), because the generic unit job installs no browser. Tamagui must resolve to one copy for the adapter and the components, so the root `package.json` lists `@react-native/metro-config` (which pnpm reads optional peers from); drop it only after checking `readlink` of each package's `node_modules/tamagui` agree. Their browser checks are path-filtered (`.holocron/tests.ts`: `uiPaths`): `test:unit` runs `pnpm test:storybook` and the Cypress specs (`components/cypress.config.ts`, against the dev apps) and `test:visual` runs one Chromatic project per component package, each only for a pull request that changes `components/`, `icons/`, `adapters/` or `themes/design-tokens/`, through the `paths` input of the reusables (a relevance job reads the diff). Chromatic's free plan is 5,000 snapshots a month, so `test:visual` sets `only-changed` (TurboSnap; each project's `externals` lists `adapters/`, `icons/`, `themes/design-tokens/` and `utils/`, which the stories import from `dist/` and a trace cannot follow) and `skip-dependabot` (#3281). A Chromatic project without its `HOLOCRON_CHROMATIC_PROJECT_TOKEN_<NAME>` secret (the project's `secret`) is skipped with a notice, and Cypress runs unrecorded without `HOLOCRON_CYPRESS_RECORD_KEY`, which the job maps onto the `CYPRESS_RECORD_KEY` Cypress reads; the Chromatic statuses are not required checks, and a build that only waits for review does not fail the job (the reusable's `exitZeroOnChanges` defaults to true, a project sets `false` to opt out, #3341; an error, a missing token or a quota stop still fails). Area labels: `area:components`, `area:icons`, `area:adapters`; the tokens are `area:themes`.
- **`lint:openapi`** (#3346). An opt-in leaf of the `lint` suite (in no preset) that runs Spectral over the spec its `with:` names (`spec`, `ruleset`, `prepare`, `fail-severity`, `paths`); check `lint:openapi / Run spectral`, fail-closed, the local run planned from the same inputs (`spectralPlan()`, a registry `localFromWith`). Details: [lint-openapi](docs/agents/architecture/lint-openapi.md).
- **Holocron's Prettier config decides** (#3335). Generated files are formatted for `@theholocron/prettier-config`; a repo with no Prettier config at all gets `"prettier": "@theholocron/prettier-config"` and the devDependency from `setup` and `sync` (`generatePrettierFiles()`, a `prettier` sync step), and an existing config is never replaced. `doctor repo` has a `repo-prettier-config` row, a warning (not a failure) for a config that does not name the package; `repo.prettier.reason` records why a repo overrides and the row shows it. Details: [prettier-config](docs/agents/architecture/prettier-config.md).
- **Better Auth as the `auth` provider** (#3463, spec `tech-better-auth-provider`, SPEC-0133). `providers.auth: "better-auth"` (`@theholocron/holocron-plugin-better-auth` over `@theholocron/better-auth-client`). Better Auth is self-hosted, so there is no vendor API: the client talks to the application's own `<BETTER_AUTH_URL>/api/auth` admin routes with an admin user's API key (`x-api-key`; `HOLOCRON_BETTER_AUTH_API_KEY`, `BETTER_AUTH_API_KEY`, keyring `better-auth`) and the address from the `baseUrl` option, `HOLOCRON_BETTER_AUTH_URL` or `BETTER_AUTH_URL`. `BETTER_AUTH_SECRET` signs sessions and is never read or sent. Implemented: `describe`, `whoami` (the admin list), `createUser` (check, then create). Not implemented, with no equivalent: the webhook, relay-source and sign-in-ticket methods (`setup` records a skip). Not verified against a live instance: that `x-api-key` authorises `/admin/*`, the `create-user` response and its answer for an existing email.
- **Feature flags** (`flags` capability, #3484, spec `tech-feature-flags`). Optional. A repo declares each app's flags in `apps[].flags` (key, type, allowed values, description, a starting value per environment); `holocron sync flags` makes what is missing and keeps descriptions and allowed values, and **never changes a current value** (the provider owns it, people switch it in a dashboard), never deletes. `list flags`, `show flag`, `update flag` (production always asks, `--yes` does not skip it) and `doctor flags` read and set; `setup` writes each app's `flags.ts` (Vercel and Next.js only). Vercel Flags is built; PostHog is not. Not verified live: the Vercel REST calls and the token permission. Details: [feature-flags](docs/agents/architecture/feature-flags.md).
- **Plugin packages** are named `@theholocron/holocron-plugin-<provider>`.
  Each follows the proven template: `auth.ts` + `rest.ts` (or `shell.ts`
  for CLI-transport) + `capabilities/<key>.ts` + `index.ts` exporting
  `createPlugin()`.
- **Task manifest → `@theholocron/astromech`** (ADR-0009, epic #581). One `tasks` array in `holocron.config` drives every workflow surface: `holocron run` / `holocron run ci`, each repo's `.github/workflows/*.yml` thin callers (`astromech.thinCallers()`, consumed by `holocron sync` / `holocron setup`), `package.json` scripts, the linter set, the branch-protection required checks (the aggregate and `DCO` in a repo with `ci.aggregate: actions|sentinel`, each required check as its own entry with `ci.aggregate: none`, as in holocron, #2748 ... Details: [task-manifest-astromech](docs/agents/architecture/task-manifest-astromech.md).
- **The `ci` aggregate check** (#1613, spec `ci-flat-task-vocabulary`, epic #1612). One stable required check: the reusable `ci/workflows/ci.yml` has one job, `Required checks` (called from the caller job `ci`, so the context is `ci / Required checks`), that polls the Checks API for the PR's head commit until every `expected` id has a check run named `<id> / ...` and has completed, and every `statuses` entry (the coverage ... Details: [the-ci-aggregate-check](docs/agents/architecture/the-ci-aggregate-check.md).
- **Tasks Sentinel runs** (#2263, spec `process-sentinel-and-actions-roles`). Sentinel posts the checks that need only a pull request's diff and the API (`lint:commits`, `lint:editorconfig`, `lint:markdown`, `validate:specs`, `validate:docs`, `format`, `validate:config`, `validate:dco`, `lint:language`) under the bare task id (the temporary `sentinel:` prefix is gone); Actions owns everything that needs a checkout or a ... Details: [tasks-sentinel-runs](docs/agents/architecture/tasks-sentinel-runs.md).
- **`annotate` is opt-in** (#2317, #2331). The registry task, its reusable (`ci/workflows/annotate.yml`) and the frozen thin caller stay, but the `node` preset (so `docsPreset()` and the others) no longer lists it: `lint:code` registers the eslint and actionlint problem matchers where `ci/matchers/` exists (this repo; the reusable skips them elsewhere). A repo that still wants ReviewDog lists `annotate` in its own `tasks:`. Repos that spread a preset and relied on it lose the task, its workflow and its check (it was never required) on their next `holocron sync`, and `holocron sync` and `holocron setup` remove the old generated caller (`.github/workflows/ci.annotate.yml`, or `annotate.yml` on the legacy gate) for them (#2338, #2466; `setup` lists and removes through `Source.listWorkflowFiles`/`readWorkflowFile`/`removeWorkflowFile`): `findObsoleteWorkflows()` (`commands/obsolete-workflows/`) names a file only when it has the `AUTO-GENERATED` header, is not `# HAND-MAINTAINED`, carries this run's `# Source package:` and is not written by this run; a run with no tasks or with a task that has no template removes nothing, and `--dry-run` lists the removal.
- **Secret scanning: betterleaks is the scanner** (#1573, ADR-0033; gitleaks is gone). `scan:secrets` is betterleaks v2, the required check `scan:secrets / Run betterleaks`. Its reusable (`ci/workflows/scan/secrets.yml`) installs one pinned, SHA-256-checked release (betterleaks has no GitHub Action; #2452: an unchecked download once left CI with no scanner) and runs `betterleaks git --no-banner [--config betterleaks.toml] --confidence=medium --redact .` over the whole history. It fails closed: any non-zero exit (a finding or a broken scan) fails the job, and nothing in it has `continue-on-error`. `betterleaks.toml` is the repo's config (`[extend] useDefault = true`, a global `filter` that discards a finding by `finding["rule_id"]`, `finding["secret"]` and `attributes["path"]`, a `prefilter` by path); keep each suppression to one rule and one path. Betterleaks does not find a config by itself, so every caller names it. A local `scan:secrets` (so `holocron run ci`) runs `betterleaks fs` and passes with no binary on PATH, CI enforces it; it scans only what git would contain (#3292): the `gitScoped` linter flag makes `runLinterGroup()` pass `BETTERLEAKS_CONFIG_TOML` from `betterleaksScopeConfig()` (`cli/astromech/src/tasks/run/betterleaks-scope/`), which extends the repo's `betterleaks.toml` and adds a `prefilter` for what `RunDeps.listIgnored` returns (with `CI` or `GITHUB_ACTIONS` set only the repo config is passed). The pre-commit hook pipes `git diff --cached` into `betterleaks stdin --git-diff`. An inline `betterleaks:allow` (or the old `betterleaks:allow`, which betterleaks also honors) on a line suppresses it. Not verified: the history scan against this repo's config until CI runs it; renaming the required check needs the repository ruleset re-applied (`holocron setup`).
- **Flat task ids** (#1615, phase A of epic #1612, spec `ci-flat-task-vocabulary`). The astromech registry (`TASKS`) is keyed by flat, verb-first ids: `<verb>`, `<verb>-<object>` or `<suite>:<leaf>` (`typecheck`, `build`, `test:unit`, `lint:code`, `deploy-preview`, `release`). Details: [flat-task-ids](docs/agents/architecture/flat-task-ids.md).
- **Area labels** (`repo.labels`, #2430, spec `tech-github-area-labels`, rollout item 2). `repo.labels.areas` (name to folder patterns, a `!` pattern excludes) and `repo.labels.scopes` (title scope to area) live in `.holocron/repo.ts` and are validated at load by `validateRepoLabels()` (a `ConfigError` naming the path). `cli/cli/src/area-labels/` is the one mapping, exported from `@theholocron/cli`: `areaLabelsForFiles()`, `areaLabelsForTitle()`, `areaForScope()`, `titleScopes()`, `pathMatches()`, `areaLabelDefs()`, `AREA_PREFIX`; Sentinel's labeling (item 3) and the backfill probe (item 5) import them, never a second copy. `holocron setup` makes the declared `area:<name>` labels through the optional `Source.ensureLabels()` (create only; never in `CANONICAL_LABELS`, never in `STALE_LABELS`), and `doctor repo` has a `repo-area-labels` row (missing fails, an undeclared `area:` label is `info`). The old `cli` label is renamed to `area:cli` by hand.
- **Preview labels** (#3423). The `label` input of every `deploy-preview` task in `tasks` is a label the repo owns: `previewLabelDefs()` (`cli/cli/src/preview-labels/`) reads them (one label can serve several tasks, its description lists their `app` inputs), `setup` makes a missing one through `Source.ensureLabels()` (step `ensure preview labels`; never patched, never deleted) and `doctor repo` has a `repo-preview-labels` row (a missing label fails, a changed description is an `info` note). Without a `label` input a task previews every pull request and needs none. Not verified live: a real `setup` run.
- **Issue views** (`repo.views`, #2733, spec `tech-issue-views`). The saved views of the Issues page (Blocked, Epics, No Epic, Backlog, ...) have no API (the GraphQL view mutations are for a Projects board), so they cannot be made or read. Details: [issue-views](docs/agents/architecture/issue-views.md).
- **Protected branches** (`repo.protectedBranches`, #2894, spec `tech-protected-branches`). Names in `.holocron/repo.ts` that `setup` protects with one ruleset each, `holocron-branch-<name>`, built by the same `buildRulesetPayload()` as the default branch's; `doctor repo` checks each; this repo lists `alpha`. Squash only is the default merge policy of every generated ruleset and of the repository settings (`repo.ruleset.mergeMethods`, #3348). Details: [protected-branches](docs/agents/architecture/protected-branches.md).
- **GitHub Environments in `repo.environments`** (#2674, epic #2203). A list of `{ name, reviewers?, waitTimer?, preventSelfReview? }` in `.holocron/repo.ts` (`RepoEnvironment`, validated at load by `validateRepoEnvironments()`: names once ignoring case, at most six reviewers, each a `User` or `Team` with GitHub's numeric `id`, because a login is silently ignored; `waitTimer` 0 to 43200 minutes). Details: [github-environments-in-repo-environments](docs/agents/architecture/github-environments-in-repo-environments.md).
- **A person's own `--dry-run` offers the real run** (`commands/offer-real-run/`). After a clean dry run of a command whose registry entry has `supportsDryRun`, `cli.ts` calls `offerRealRun()`, which asks "Dry run complete — run it for real?" (default no) and, on yes, runs the CLI again with `--dry-run` taken out (`withoutDryRun()`, anything after a bare `--` untouched) through kyber's `spawnChild()`. It asks nothing without a terminal on both input and output, in CI, in the menu's own preview child (`HOLOCRON_DRY_RUN_PREVIEW`, which asks its own question), after a non-zero exit, or for `--help`/`--version`. The command is found by `commandSupportsDryRun()`: the longest leading words (up to three) that name a registry entry. Not verified against a real terminal.
- **Standards (codified in `.claude/skills/holocron-skill-plugin/`):** - `--dry-run` global flag flows through `RuntimeContext.dryRun`; commands branch at the orchestrator layer, not in capabilities. - `--token` global flag is repeatable. Bare form (`--token <value>`) sets `RuntimeContext.cliToken` as fallback for all plugins. Details: [standards](docs/agents/architecture/standards.md).

## Dependencies and catalogs

Every third-party dependency version lives in a catalog in `pnpm-workspace.yaml`,
so that one file shows what the repo uses. A manifest's `dependencies`,
`devDependencies` and `optionalDependencies` never carry a version of their own:

- used by **two or more groups** (a top-level folder: `cli`, `clients`,
  `configs`, `plugins`, ...) → the default `catalog:`
- used by **one group** → that group's named catalog, e.g. `catalog:configs`
- **The root is no group.** A dependency that only the root `package.json` uses may sit in the one named catalog all its
  entries name (`catalog:holocron` for the CLI and its plugins, `catalog:configs`), so a repo made from a template, which
  has no group folders, passes `probe deps check`. Any use from a workspace package goes by the rules above.
- **`peerDependencies` stay out of catalogs.** A peer range is a compatibility
  range for consumers, and `catalog:` would publish one pinned version in its
  place.
- Our own packages in this repo are always `workspace:^`, never a catalog (the
  CLI and the plugins' peer on it is `workspace:*`).
  The one exception is the root `package.json`, which lists the workspace packages the
  root's tooling and `holocron.config.ts` load as `link:./<path>` (#2407): turbo gives the
  root an edge to every package that has no internal dependency, so a `workspace:` entry
  there made every package affected by a change to any of them (a CLI change selected 88
  of 88 packages, 25 with `link:`). `probe deps check` accepts `link:` only in the root. The one catalog of our
  own packages is `peers`: the minimum client and util versions the plugins
  accept as peers. A package that is not in this repo, such as
  `vitest`, is an ordinary dependency in its group's catalog.
- **Dependabot does not bump the `peers` floors.** It reads every catalog entry
  as a dependency, so `holocron setup` writes a name-only `ignore` entry
  (`.github/dependabot.yml`, never edited by hand) for each workspace package
  that a catalog lists. Security updates are not affected. To raise a floor,
  edit its line in `pnpm-workspace.yaml` by hand, in the PR that needs the newer
  version, then run `pnpm install`.
  In a repo that contains the reusables (`hostsReusables()`), the github-actions entry also watches `/ci/workflows`, `/ci/workflows/*` and `/ci/actions/*` (`sources` in `createDependabot()`), so a pin bump reaches the generator sources and not only the `.github/workflows` copies; otherwise `validate:generated` fails on every action bump. Whether Dependabot reads workflow files from those paths is taken from reports, not its documentation: if a PR bumps only `.github/workflows`, copy the pins into the sources by hand.
  The same file sets `labels: [dependencies]` on both update entries, so Dependabot adds no ecosystem label
  (`javascript`, `github_actions`), which `setup` removes as stale (#1967).

`holocron probe deps report` (`pnpm deps`) prints every dependency with its
range and how widely it is used; `holocron probe deps who <name>` lists the
packages that use a dependency, by group; `holocron probe deps check`
(`pnpm deps:check`) fails on a hard-coded version, a workspace package pinned
to a version, a dependency in the wrong catalog or an unused catalog entry.
They read the manifests and `pnpm-workspace.yaml` live on each run (nothing is
cached), from the built CLI (`pnpm build` first). Run the check after adding or
moving a dependency; CI runs it on every pull request as the required check
`validate:deps / Check dependency catalogs` (the `validate:deps` task, `.github/workflows/ci.validate-deps.yml`).

## Consuming packages from `clients/`

The `@theholocron/*-client` packages are workspace packages in `clients/*`
(formerly a separate repo, now archived). They release on
their own version line (tags `clients-v*`), and the CLI and plugins depend on
them with `workspace:^`. When a plugin or the CLI gains a dependency on one of
them:

1. **Add it with `workspace:^`** in the consuming `package.json`, e.g.
   `"@theholocron/github-client": "workspace:^"` (as `cli/cli/package.json` and
   `plugins/holocron-plugin-github/package.json` do). A plugin that also lists
   it as a **peer** sets the minimum version it accepts in the `peers` catalog
   (`"@theholocron/github-client": "catalog:peers"`).
2. **Single-instance pins** live in the `overrides:` block of
   `pnpm-workspace.yaml`. `@theholocron/http-client` is no longer pinned there:
   with every consumer on the workspace the lockfile resolves one copy.
   `@sentry/node` and `posthog-node` are pinned exactly because `http-client`
   peers on them. If a bump ever splits `http-client` again, pin it there
   (exactly, no caret).

**Why a single instance matters:** `@theholocron/github-client` and
`@theholocron/cli` both depend on `@theholocron/http-client`. If pnpm resolves
them to different versions (or peer-resolved variants), two separate module
instances exist and `instanceof ProviderApiError` silently returns `false` — the
same class from different instances is never equal. Resolving the clients from
the workspace plus the exact pins above keep resolution to one instance.

**`ProviderApiError.details` is a raw string**, not parsed JSON.
When checking error body content use `String(err.details).includes(...)`,
not object destructuring.

## Code patterns

- **Setting up a clone: `./.humans/setup.sh`** (`doctor` only reports; #1704). `.humans/Brewfile` is the one list of the non-Node tools the repo needs (`cloudflared`, `op`, `gh`, the CI linters); add a tool there, with `# bin: <command>` when the command differs, rather than in a README or an error message alone.
- **Package manager: pnpm only.** Never use `npm` or `yarn`. Run workspace-wide tasks through Turbo (`pnpm test`, `pnpm build`, etc.); run single-package tasks with `pnpm --filter <name> <script>`.
- **No `any` in TypeScript.** Use `unknown` for values of genuinely unknown shape and narrow with type guards. Use generics instead of `any` in function signatures. `as never` and `as unknown as T` are acceptable for internal casts where the type system can't follow; `any` is not. ESLint is type-aware for TypeScript source (`typescript()` in `@theholocron/eslint-config`, #851): `eslint --fix` removes casts that do nothing, and the unsafe-`any` rules flag a value read from `JSON.parse` or a stream (give it a type with a cast, `as { name?: string }`, or annotate it `unknown`). Tests, tool config files (`*.config.ts`, `vitest.*.ts`), `.holocron/` files and declaration files are linted without type information, so a new package needs no `tsconfig` entry for them.
- **One function per file, types in `*.type.ts`.** In `cli/*` (`cli`,
  `astromech`, `datapad`, `dagobah`, `kyber`, and `apps/sentinel`), exported
  `interface` / `type` declarations live in `<name>.type.ts`, not in the
  implementation file. A module sits in a folder named after it, holding the
  implementation, its test and, when it declares types, the type file
  (`commands/auth/auth.ts`, `auth.type.ts`, `auth.test.ts`). Types shared by
  several functions in one folder stay in that folder's own `*.type.ts`
  (`commands/publish/publish.type.ts`). Each such folder has an `index.ts`
  barrel that re-exports the implementation and the types
  (`export * from "./auth.js"; export type * from "./auth.type.js";`), and code
  outside the folder imports through it (`../commands/auth/index.js`); files
  inside the folder import their siblings directly. The `config/`
  and `plugin/` directories also have a root `index.ts` that re-exports
  their folders, and code outside the directory imports through it
  (`../config/index.js`). `config/` and `plugin/` import each other, so between
  those two the specific folder barrels are used (`config/config/index.js`,
  or the `config/config-system.js` file for `defineConfig`/`loadConfig`/`compose`);
  going through both root barrels would create a runtime import cycle. `src/index.ts` keeps its own
  curated exports and does not use the root barrels. Modules with no types
  still get their own folder (implementation, test, `index.ts`) so a directory is
  consistently folders; no empty `*.type.ts`. In `astromech`, `config/` and
  `lint/` keep their curated public `index.ts` (the `./config` and `./lint`
  subpath exports), `tasks/run/index.ts` stays curated too, and
  `templates/` keeps its one-folder-per-generator layout beside the template
  data files that the build turns into strings.
- **No third-party observability / telemetry SDK is imported in this repo.**
  `pino`, `@sentry/node`, `posthog-node` (and, for a browser or edge runtime, `@sentry/browser`, `@sentry/vercel-edge`,
  `posthog-js`, behind `/browser/*` and `/edge/*`, one subpath per adapter; the `/react-native` sinks take the vendor SDK as an injected dependency and import none, so they add no call site) live behind
  `@theholocron/observability` — the `Logger` / `ErrorSink` / `AnalyticsSink`
  interfaces (with `Noop*` for the opted-out / no-credentials path) come from
  `@theholocron/observability/core`; the `PinoLogger` / `SentrySink` /
  `PostHogSink` adapters — the sole vendor call sites — from
  `/logger`, `/errors`, `/analytics`. `git grep -nE "from \"(@sentry/node|posthog-node|pino)\"" cli/ plugins/
apps/` must return **nothing** (source). The CLI's
  orchestration lives in `@theholocron/kyber/observability`
  (`createCliLogger`, `createCliTelemetry`); the CLI's `observability/` is the thin Holocron binding (`logger.ts`,
  `telemetry.ts`) plus `observability/resolve-telemetry.ts` (the Holocron-specific DSN / key resolution, the
  keyring lookup, which stay here). A vendor swap or a
  test fake is one file — in `observability/`.
- **Read env through `@theholocron/env-utils/lookup`, never the package entry.** The entry also exports `DotenvLoader`, whose
  module runs `import "dotenv/config"` and so loads the working directory's `.env` into `process.env` on import. `/lookup` has
  `createEnvLookup`, `firstEnv` and `withEnvPrefix` with no side effects; the root ESLint config forbids the bare import
  (`no-restricted-imports`, #1640).
- **Non-token values go through the same chain as tokens: `resolveValue(names, env?)`** (`@theholocron/kyber/secrets`, re-exported by `@theholocron/cli`). It is the environment, then the `credentials` providers' variables, so a plain value (the Cloudflare account id) held in a 1Password Environment reaches a plugin with no `process.env` copy. `resolveValue(names, env?, { prefix })` builds the `<prefix>_<name>` then bare `<name>` pair for each name, so a caller passes `PREFIX` (`@theholocron/env-utils/lookup`, `"HOLOCRON"`) instead of listing both. The Cloudflare plugin reads `CLOUDFLARE_ACCOUNT_ID` as `accountId` option, then `resolveValue`. A plugin's `src` (non-test) reads other environment variables through `createEnvLookup` / `firstEnv` from `@theholocron/env-utils/lookup`, never `process.env`; the `noProcessEnv` config exported by the root `eslint.config.ts` (added to every `plugins/*/eslint.config.ts`) enforces it.
- **A variable Holocron owns is `HOLOCRON_<NAME>`, with the bare `<NAME>` kept as a fallback** (#1864). `PREFIX` and `holocronEnv(source?)` (`@theholocron/env-utils/lookup`) are the one definition and the one lookup; a name a third party reads itself (`GITHUB_TOKEN`, `CI`, `NO_UPDATE_NOTIFIER`) stays bare. The list of every variable, by group, is `docs/src/content/docs/environment-variables.mdx`. `cli/cli/src/env-prefix-guard` fails the CLI's tests when source reads a bare name that is not owned by a prefix, not in its allowlist (`env-allowlist.ts`: third-party names, and `RELEASE_GROUP`, the one group 1 name still deferred until the template repos move) and not read through the prefix helper; the same folder's second check (`scanPrefixedOnlyReads()`, `GROUP_ONE_ENV_NAMES` in `env-allowlist.ts`) fails when a group 1 name is read only as `HOLOCRON_<NAME>` with no bare spelling in the file, which would lose the fallback. Sentinel's own bindings use `SENTINEL_<NAME>` first with the bare name as the fallback (`SENTINEL_GITHUB_APP_ID`, `SENTINEL_AXIOM_DATASET`). One owner per variable (#1672): `SENTINEL_<NAME>` (`COMLINK_<NAME>`) names the app whose own Environment holds the variable's source of truth, not its only reader (`doctor github-app` and a workflow read copies), so a synced Actions secret or variable of the same name stays as it was until `holocron sync secrets` runs for the Environment that feeds it (sometimes a second entry to change as well), and an app never gets a copy of a CLI credential under the CLI's name; a name specific to the organization that several things read (`HOLOCRON_DISCORD_BOT_TOKEN`, `HOLOCRON_USER_SYNC_TOKEN`, `HOLOCRON_AXIOM_ORG`, `HOLOCRON_ENVIRONMENT`) stays `HOLOCRON_<NAME>` and shared on purpose, though the value of `HOLOCRON_ENVIRONMENT` is set per deployment; Comlink's `COMLINK_<SOURCE>_WEBHOOK` is no Environment value (`setup notifications` writes it to the Worker); a bare name stays only where a tool reads it itself.
- **One definition of the environment names and of CI detection: `@theholocron/env-utils/lookup`** (`ENVIRONMENTS`, `environment`, `detectEnvironment()`, `isCI()`; `local | development | ci | test | preview | production`, with `dev`, `prod`, `stage`, `staging` and `qa` read as aliases; `preview` (#2608) is a deployed environment that reads no vault Environment, like `test`). The observability logger binds `detectEnvironment()` as `env` on every line, `detectEnvironment()` reads `HOLOCRON_ENVIRONMENT` and then `ENVIRONMENT`, and `holocron dev` hands its application both as `development`, and Sentinel's scripts read their settings through `createEnvLookup()`, not `process.env`. Do not write a second list of the names or a second CI check.
- **Adapter pattern for new vendors.** New plugins use the
  `/holocron-skill-plugin` skill at `.claude/skills/holocron-skill-plugin/`. The
  skill produces ~14 files in the right shape; only the capability
  method bodies need to be filled in (REST calls / shell-outs).
- **REST clients (`rest.ts`):** bearer auth + `accept: application/json`
  headers, transport-failure wrapping (`ProviderApiError` with
  `status: 0` for a `TypeError` thrown by `fetch`, and so on). Always returns
  `undefined` on 204 or when `expectNoContent: true`. A client opts in to
  sending a read again on a transient HTTP status with `retryStatuses` (the
  Cloudflare client does, for 500/502/503/504); a write is never repeated.
- **CLI-transport clients (`shell.ts`):** `spawnSync` wrapper with
  `stdio: ['inherit', 'pipe', 'pipe']` (the inherit stdin matters —
  it gives the vendor CLI a TTY signal so biometric / interactive
  prompts work locally; CI sees no TTY and behaves accordingly).
- **Soft-skip over hard-fail when a capability fails.** Orchestrator
  commands (`setup`, `sync secrets`, `doctor`) wrap each step in
  `try/catch` and continue; final summary reports `ok / fail / skip`
  counts. Per-step failure does not abort the run. A failing or skipped step's row also carries what the provider said (`describeProviderError()`, over kyber's `describeError()`: the message, then the response's own `message` or `error` field, else the start of its text, with control characters stripped and cut to 200 characters), so a 400 or 402 names its field or plan limit (#2314); the structured log gets only the error's own message, never the response text.
- **Idempotent capability operations.** Probe-then-act, treat
  "already exists" / 409 / EPRECONDITION as success, never break
  on re-runs.
- **A generated file is the same bytes whichever command writes it, and, in a repo that uses the shared Prettier config, passes its formatting check.**
  `holocron setup` and `holocron sync` both write the thin-caller workflows and `turbo.json`; running
  either on an up-to-date checkout must leave `git diff` empty. So: a file both commands write goes through one
  function (`thinCallerFile()` in `cli/cli/src/commands/thin-caller-file/`, whose header names `holocron sync`
  for either command); a generator that writes JSON uses `formatJson()` (`cli/astromech/src/utils/format-json/`),
  which lays the file out the way Prettier does (an array that fits in 120 columns stays on one line), not
  `JSON.stringify`; and a managed block (`.gitignore` skills) lists its entries in the configured order, not the
  order the installs happened to finish in. A test for a new generated file should check Prettier leaves it as it is.
  The files `setup` writes from the config alone come from `generateRepoFiles()`
  (`cli/cli/src/commands/repo-files/`), which needs no provider (the `coverage` provider's `codecov.yml` comes in through an optional `coverageConfigFiles` argument; with none it is a skipped step): `setup` writes what it returns through the
  source, `sync` takes its workflows, its `config` step's files (hooks, Dependabot, lint and editor configs, #3009) and `turbo.json` from the same functions, and `holocron probe generated
check` (`pnpm exec holocron probe generated check`, the required check `validate:generated / Check generated files`) generates them
  twice and fails on a file that differs from the committed copy. A new file `setup` writes belongs in that
  function, not in `run-setup.ts`; one that needs the provider (CODEOWNERS) stays in `run-setup.ts`. A workflow
  that is not generated carries `# HAND-MAINTAINED` on its first line. The check also generates the thin callers of
  every workspace package with a `holocron.config.*` of its own (`apps/sentinel`; `generatePackageWorkflows()` in
  `probe/generated/`, the same `generateWorkflowFiles()` `sync --cwd <package>` uses) and compares them the same
  way, so a package's `paths:` list cannot go stale unseen; a failure names the package. A file the root and a package
  both generate is checked once, as the root's, and shown as an `info` row.
- **The org agent instructions live in `.holocron/org.md`** (the one copy; the CLI embeds it at build time). This file
  imports it with `@.holocron/org.md`. Every other repo gets it as a generated block between
  markers in its `AGENTS.md`, written by `holocron sync` (the `agents` step, `generateAgentFiles()` in
  `repo-files/`) and checked by `holocron probe generated check`; the rest of that file is the repo's own. Edit the
  org rules in `.holocron/org.md`, never in a repo's block. `theholocron/.github-private/AGENTS.md` is the old home and
  stays until every consumer is repointed (#1217, #1229).
- **`holocron.config.json` is the contract.** No hardcoded vendor
  lists, no hardcoded paths, no implicit assumptions. Config drives
  loader; loader drives commands.

## Workflow

- **Discuss → `.notes/<topic>.spec.md` → issue.** Non-trivial
  decisions get a spec file in `.notes/` before acting. Lifecycle:
  `draft → proposed → accepted → archived` (or `superseded`). Spec name
  prefixes: `tech-` / `tool-` / `process-` / `ci-` / `security-`.
  Once the design is settled the spec **moves to
  `docs/wiki/specifications/`** (`accepted` for living reference docs,
  `archived`/`superseded` for shipped or dropped work); `.notes/` holds
  only in-progress specs. `holocron probe specs check` checks both dirs.
- **File issues for non-trivial work** and reference in commits/PRs
  (`Closes #N` / `Refs #N`). File the issue and write the spec first, in the
  tracker the config's `issues` provider names (GitHub when none is set), with
  `holocron new issue` (#2134) rather than a tracker's own CLI, and
  reference it in that tracker's syntax (`Closes ENG-42` for Linear). Cross-check against `.notes/*.spec.md`
  before starting; several already have design docs. Skip for typo fixes.

## Quality

- **Definition of done: code + tests + docs + green checks.** A change
  is not done until all four are true:
  1. `holocron run ci` passes — it runs exactly the merge-gating checks, in
     CI order, one non-zero exit on the first failure. (Equivalent:
     `pnpm typecheck && pnpm lint && pnpm test && pnpm build` — the same
     set CI runs. Finding failures after pushing wastes a round trip.)
  2. Tests cover the new behavior (new path → new test; bug fix → test
     that would have caught it).
  3. Docs are updated: `cli/cli/README.md` for any public API or
     config shape change; `AGENTS.md` (and `docs/agents/architecture/` for detail) for any architectural or workflow
     change; the relevant `.notes/*.spec.md` spec for any design
     decision or roadmap item resolved. Stale docs that contradict the
     code are bugs.
  4. Commit message follows Conventional Commits and references the
     issue (`Closes #N` / `Refs #N`).
- **Test patterns:** vitest across all packages. REST plugins import
  `stubFetch` from `@theholocron/http-client/testing` (published,
  originally ported from rando-id/rando.id `__tests__/helpers.ts` —
  every package hand-copied its own until this shared subpath replaced
  them). CLI-transport plugins (currently only `holocron-plugin-1password`)
  use their own local `stubSpawn` — no shared equivalent exists yet, it's
  a one-off. Per-plugin coverage floor: 90%+ lines on the auth +
  REST/shell + capability surface.
- **Don't call `expect(...).toThrow()` twice on the same stubbed call.**
  The stub queue advances per call; second invocation gets the default
  empty response. For multi-property error checks use the `.catch` capture
  pattern instead — it avoids both the double-call and `vitest/no-conditional-expect`:

  ```ts
  // async
  const err = await fn().catch((e: unknown) => e);
  expect(err).toBeInstanceOf(SomeError);
  expect((err as SomeError).message).toMatch(/pattern/);

  // sync
  const err = (() => {
    try {
      fn();
    } catch (e) {
      return e;
    }
  })();
  expect(err).toBeInstanceOf(SomeError);
  ```

- **Discriminated union results** (`{ ok: true; subject } | { ok: false; message }`):
  assert the branch with `expect(result.ok).toBe(true)` then access the
  narrowed field via a cast — never use `if (result.ok)` with `expect`
  inside, as `vitest/no-conditional-expect` correctly flags that:
  ```ts
  expect(result.ok).toBe(true);
  expect((result as { ok: boolean; subject?: string }).subject).toMatch(/pattern/);
  ```
- **`holocron upgrade node` pattern registry.** When you introduce a
  new file type that pins the Node.js version (e.g., a new CI platform's
  config, an `.engines` file, a custom script), add a `Pattern` entry to
  the `PATTERNS` array in
  `cli/astromech/src/upgrade/upgrade-node/upgrade-node.ts` (`@theholocron/astromech/upgrade`; the CLI command
  only binds its logger) — a `matches` predicate
  on the filename and a `patch` function that replaces the old major with
  the new one. The `upgrade.node.extra` field in `holocron.config.json`
  is only for non-conventional _file paths_ (unusual locations for known
  file types); it is not a substitute for adding a new pattern.
- **PR checks must be green before merge.** `pnpm typecheck`,
  `pnpm lint`, `pnpm test`, `pnpm build` all run in CI, behind the required checks (each its own ruleset entry here, `ci.aggregate: none`; a repo with `ci.aggregate: actions|sentinel` has the one `ci / Required checks`). Run
  `holocron run ci` as the local pre-flight (a `pre-push` hook runs it
  automatically in `protection: "strict"` repos; `git push --no-verify`
  bypasses one push). CodeQL runs separately. DCO checks the Signed-off-by
  trailer per commit (use `-s`). Don't merge through red checks.

## Releases (automated)

- **Two release branches.** `main` is the **stable-release branch**
  (publishes to npm's `latest` dist-tag); `alpha` is the
  **prerelease branch** (publishes to the `alpha` dist-tag). All v2
  alpha work happens on `alpha`; merge `alpha → main` only when
  cutting a stable release. A `feat`/`fix`/`refactor`/`perf` landing
  directly on main will publish stable, so keep those PRs targeted at
  `alpha`. Docs, chore, ci, test are safe on either.
- **semantic-release on push to main or alpha.** Walks Conventional
  Commits since the last tag on the branch's channel, computes the
  next version, bumps all 9 public packages in lockstep via
  `scripts/bump-versions.mjs`, publishes via OIDC, creates a GitHub
  Release, commits `CHANGELOG.md`. semantic-release 26 needs Node 26.13 or later, so CI runs
  Node 26 (`.node-version`, and the `22.x` default of the setup actions is now `26.x`); the
  packages' `engines.node` stays `>=22`, so a consumer on an older Node is not cut off.
- **npm Trusted Publishing.** OIDC token exchange at publish time —
  no `NPM_TOKEN` secret anywhere. Each package has a Trusted
  Publisher registered on npmjs.com (Publisher: GitHub Actions,
  Repo: theholocron/holocron, Workflow: ci.release.yml). npm checks the
  _calling_ workflow's filename, so it is `ci.release.yml`, the entry that
  calls the reusable `release.yml`; registering the reusable fails with
  `ENEEDAUTH`. A renamed entry needs `holocron publish package --sync-trust`.
- **First publish for a new package** uses `holocron publish package --initial`
  (chicken-and-egg: trusted publishing needs the package to exist
  first). The command runs `npm login --auth-type=web` itself when
  `npm whoami` shows no session. Workflow: `pnpm install && pnpm build`
  → `pnpm --filter @theholocron/cli run start:source publish package --initial --otp <code>`. `start:source` runs
  the CLI from source through `tsx`, with `src/source-run/register.ts` preloaded so the source can import `.holocron/org.md`
  (the build inlines it with `transformTemplate`; the hook reuses that plugin; Node 22.15+). It is used because a fresh
  clone has neither `tsx` nor a `holocron` bin at the root until a second `pnpm install` after the build.
  Self-narrowing: it checks every publicly publishable package against the
  npm registry (existence, not version) and only targets the ones that
  don't exist on npm yet — re-running it after adding one new package to an
  already-bootstrapped monorepo only publishes that one, not all of them
  again. Nothing new to bootstrap is a success, not a failure.

## Repo layout

<!-- prettier-ignore -->
```text
cli/                              — core infrastructure (the CLI and its runtime)
  cli/                            — @theholocron/cli                       (binary + runtime + 27 capability interfaces)
  astromech/                      — @theholocron/astromech                 (task runner: holocron run / ci, thin callers, package scripts, linters, required checks, reusable workflows — ADR-0009, epic #581)
  datapad/                        — @theholocron/datapad                   (generic holocron.config loader — ADR-0010)
  dagobah/                        — @theholocron/dagobah                   (the local dev server behind `holocron dev serve` — env loading, a loopback handler server, request logging, and `superviseProcesses()`, the two-process foreground supervisor behind `holocron dev`, and the GitHub App manifest flow behind `holocron new github-app`; a published dependency of the CLI, #1714)
  kyber/                          — @theholocron/kyber                     (the reusable parts of a CLI, all twelve subpaths moved — terminal output (`/ui`), the update notifier (`/notifier`) and token handling (`/secrets`: owner-only files, shredding, git-ignore check, dotenv, clipboard, keyring, credential store, `--token` parsing) prompts (`/prompts`: the searchable menu and the positional and option prompts) the test harness (`/testing`: `createCliRunner`, `runCommand`, `ensureBuilt`, `hermeticCreateRequire`) the logger and telemetry orchestration (`/observability`: `createCliLogger`, `createCliTelemetry`; `@theholocron/observability` is an optional peer) the plugin loader (`/plugins`: `createPluginSystem` builds a typed single/many capability registry from a package prefix and a config's providers; the CLI's `PluginLoader` binds it and passes in the Holocron prefix, plugin options and the credentials / `.env` preload step) and the global flags (`/flags`: `addGlobalOptions` declares `--dry-run`, `--token` and `--cwd`; `tokenContext`, `groupMenu`, `InferArgs`), HTTP checks and the connection probe (`/checks`: `runCheckAgainstUrl`, `connectionProbe`) and the major-tag mover (`/git`: `moveMajorTag`, `runGit`); a published dependency of the CLI that a new CLI can import, spec `tech-kyber`, #1727)
apps/                             — deployable applications (not published to npm; private, version 0.0.0 — deployed, not versioned: the deploy-on-release job deploys the commit, and their changes land in the root CHANGELOG)
  council/                        — @theholocron/council                  (private Obsidian plugin for the ideas vault: File this idea and Set idea status; builds to dist/main.js + manifest.json, installed by hand, #2016)
  sentinel/                       — @theholocron/sentinel                  (minimal GitHub App — webhook receiver, scaffolding only, docs/wiki/specifications/tech-sentinel-v1.spec.md)
observability/                    — @theholocron/observability             (logging, errors and analytics behind one interface; releases on its own version line, tags `observability-v*`)
skills/                           — @theholocron/skills                    (shared agent skill registry; releases on its own version line, tags `skills-v*`)
clients/                          — @theholocron/*-client                  (25 API clients: axiom, checkly, clerk, cloudflare, codecov, confluence, discord, doppler, fullstory, github, google, http, infisical, jira, linear, maps, neon, netlify, npm, posthog, postman, sentry, slack, vercel and zendesk; release on their own version line, tags `clients-v*`)
utils/                            — @theholocron/*-utils                   (13 small libraries: array, date-time, env, fs, git, json, location, misc, object, pkg, storage, string and uri utils; release on their own version line, tags `utils-v*`)
configs/                          — @theholocron/*-config                  (17 shareable config packages: eslint, prettier, tsconfig, vitest, tsdown, commitlint, ...; release on their own version line, tags `configs-v*`)
templates/                        — @theholocron/templates                 (the repository templates `new repo` copies; a private, tag-only release group, tags `templates-v*`)
adapters/                         — @theholocron/holocron-adapter-*         (adapters from the design tokens to one UI library each; Tamagui first; releases on its own version line, tags `adapters-v*`)
icons/                            — @theholocron/symbolset-icons                   (the licensed Symbolset icon sets as plain data, no UI library and no React; own version line, tags `icons-v*`)
components/                       — @theholocron/*-component                (the React component packages, each with its own Storybook; own version line, tags `components-v*`)
themes/                           — @theholocron/docs-theme, @theholocron/design-tokens (the Starlight docs theme the templates and `astro-config` use, and the design tokens, plain data with no UI library; releases on its own version line, tags `themes-v*`)
plugins/                          — vendor capability providers, one package per provider (split from cli/ as the count grew)
  holocron-plugin-github/         — source / ci / secrets / environments / issues
  holocron-plugin-linear/         — issues / projects (+ export and import for `holocron migrate`)
  holocron-plugin-vercel/         — deployment
  holocron-plugin-netlify/        — deployment
  holocron-plugin-neon/           — storage
  holocron-plugin-npm/            — registry (REST; the stage-only npm token)
  holocron-plugin-clerk/          — auth (+ parseWebhook utility)
  holocron-plugin-cloudflare/     — dns
  holocron-plugin-codecov/        — coverage (REST)
  holocron-plugin-1password/      — vault (CLI shell-out — only non-REST plugin)
  holocron-plugin-doppler/        — vault (REST)
  holocron-plugin-fullstory/      — analytics (REST)
  holocron-plugin-infisical/      — vault (REST)
  holocron-plugin-discord/        — notifications
  holocron-plugin-slack/          — notifications
  holocron-plugin-axiom/          — logs (REST)
  holocron-plugin-fern/           — wiki
  holocron-plugin-obsidian/       — ideas (files only: no token, no network)
  holocron-plugin-postman/        — tooling
  holocron-plugin-bruno/          — tooling (files only: no token, no network; `export requests` writes Bruno JSON, `sync requests` keeps the `.bruno/` workspace)
  holocron-plugin-apple/          — native (Xcode apps: `build` and `test` run Xcode's tools on this Mac; no token, no network)
  holocron-plugin-posthog/        — analytics
  holocron-plugin-sentry/         — errors
  holocron-plugin-checkly/        — monitoring (REST)
holocron.config.ts                — this repo's own config (self-hosted)
.notes/                           — in-progress design specs (settled ones move to docs/wiki/specifications/)
.claude/skills/holocron-skill-plugin/ — scaffolding skill for new plugins
.github/workflows/                — `ci.<id>.yml` callers (one per task, each a required check of its own), the reusables they call (`<id>.yml`), release.yml, etc.
scripts/bump-versions.mjs         — lockstep version bump invoked by semantic-release

```

## Backlog

Scheduled-but-not-started work lives on the **[`v4.0` milestone](https://github.com/theholocron/holocron/milestone/3)**
as tracking issues — DO NOT build them speculatively; pick up an issue when
ready. Several have a design doc in `docs/wiki/specifications/` (status
`proposed` there, or `.notes/` while still being drafted) — cross-check
before starting.

In-progress specs (`draft` / `proposed`) sit in `.notes/`; once settled they
move to `docs/wiki/specifications/`. The entire v2-alpha issue backlog
(#74–#96) shipped; the specs that drove it are archived there for reference.

## Group rules

Each group folder that was a separate repo keeps its own rules in an `AGENTS.md` (with a `CLAUDE.md` symlink) next to
its packages: [`utils/`](utils/AGENTS.md), [`clients/`](clients/AGENTS.md), [`configs/`](configs/AGENTS.md) and
[`observability/`](observability/AGENTS.md), and the UI groups [`components/`](components/AGENTS.md),
[`icons/`](icons/AGENTS.md) and [`adapters/`](adapters/AGENTS.md). They cover only what is specific to the group; this file covers the rest.
To add a package to a group, use that group's `holocron-skill-*` skill rather than a list of steps in prose.

Rules that hold for every published package outside `cli/`:

- **`tsdown` and `vitest` are direct `devDependencies`** of each package that builds or tests (pnpm does not expose a
  transitive binary), as `catalog:` entries.
- **`n/no-unpublished-import` is off in the shared `library()` ESLint bundle** (`configs/eslint-config/bundles/library.ts`),
  because `files` lists `dist/` while the source imports `src/`. Do not re-enable it or turn it off again per package.
- **A new package in a release group** starts at the group's current version and needs no release-config edit (the
  folder is a release group); run `holocron sync` to add its codecov flag and component.
- **`skills/`** needs no rules of its own: a new skill is a `src/<name>/SKILL.md` (use `holocron-skill-skill`), a row in
  the README table and a `feat:` commit; the unit test fails on a folder with no `SKILL.md`.
