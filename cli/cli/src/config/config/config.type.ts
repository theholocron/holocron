import type { DocsCoverageMode } from "@theholocron/astromech";
import type { CiConfig } from "@theholocron/astromech/config";
import type { LogLevel } from "@theholocron/observability/core";

import type { EnvironmentLayer } from "../../credentials-environments/layer-environment/index.js";
import type { CapabilityKey, FlagType, FlagValue, PagesConfig, TeamEntry } from "../../plugin/capabilities/index.js";

/** Structured-logging config. The Axiom **token** never lives here — only in
 *  env vars or the OS keyring — but the non-secret dataset name may. */
export interface LogConfig {
	/**
	 * Default log level. The lowest-priority level source: `--verbose` /
	 * `--quiet` and `HOLOCRON_LOG_LEVEL` both outrank it.
	 */
	level?: LogLevel;
	/**
	 * Axiom log-shipping. The CLI has one dataset for all its environments, told apart by
	 * the `env` field on each line, and that dataset normally comes from the
	 * `HOLOCRON_AXIOM_DATASET` variable (`holocron`, synced from 1Password) with no config at all.
	 * Set `axiom.dataset` only for a repo that keeps its own dataset: the CLI
	 * pairs it with the token from `HOLOCRON_AXIOM_TOKEN` / `AXIOM_TOKEN` or the
	 * OS keyring (`holocron new token axiom[.<org>] <TOKEN>`). Env vars still
	 * win, and a `global`-context command ignores it.
	 */
	axiom?: {
		/** Target Axiom dataset for this repo, e.g. `"my-repo"`. */
		dataset?: string;
	};
}

/**
 * CLI self-telemetry config — the committed, reviewable override layer over the
 * env-var + shipped-fallback activation (ADR-0007 / ADR-0008). No secret lives
 * here; the Sentry DSN and PostHog key come from env vars or ship as fallbacks.
 *
 * Precedence: `HOLOCRON_TELEMETRY=false` (env) → `telemetry.enabled` (this) →
 * default on. `enabled` never *re-enables* what the env var turned off.
 */
export interface TelemetryConfig {
	/**
	 * Repo-level opt-out — the committed peer of `HOLOCRON_TELEMETRY=false`.
	 * `false` installs the no-op sinks for the whole run. Default on.
	 */
	enabled?: boolean;
	/**
	 * Usage-analytics provider. `"none"` disables PostHog usage analytics while
	 * leaving error reporting (Sentry) untouched. Default `"posthog"`.
	 */
	analytics?: "posthog" | "none";
}

/** Who has a command run posted to the `agent-log` channel: `agents` (default), `all` runs, or `off`. */
export type CommandLogMode = "agents" | "all" | "off";

/**
 * Whose command runs get a Discord thread that streams their log lines as they run (spec
 * `tech-discord-notifications-v2`, step 7): `"off"` (default) none, `"agents"` agent runs only, `"all"` every run.
 */
export type CommandThreadsMode = "agents" | "all" | "off";

/**
 * Where a command run is told to people (spec `tech-discord-notifications-v2`, step 6). Every run is always one
 * `command_run` log event; this block only decides the Discord post.
 */
export interface NotificationsConfig {
	/**
	 * Which runs are posted, as one line each, to the `agent-log` channel: `"agents"` (default) posts agent runs only,
	 * `"all"` posts human runs too and `"off"` posts nothing. The log event is not affected.
	 */
	commandLog?: CommandLogMode;
	/**
	 * Which runs open a thread in the `agent-log` channel and stream their log lines (`info` and above, names and numbers
	 * only) into it as they run, ending with the status and exit code: `"off"` (default), `"agents"` or `"all"`. When the
	 * thread is open, the `commandLog` line is its last post instead of a second message.
	 */
	commandThreads?: CommandThreadsMode;
	/**
	 * Whether `setup` and `sync` write `.github/workflows/platform.notifications.yml` (#1579): the workflow that posts a
	 * failed run on the default branch and a deploy to Discord through the org's `HOLOCRON_NOTIFY_WEBHOOK_*` secrets
	 * (a missing secret skips the post and never fails the run). Default `true`; `false` writes none, and a copy
	 * written earlier is removed as an obsolete generated workflow.
	 */
	workflow?: boolean;
	/**
	 * The workflows the generated notifications workflow watches, by their `name:` (a task id). When set it replaces the
	 * default, which is the workflow of every task in the manifest, so a repo can watch fewer runs (or one that is not
	 * generated, such as a package's own deploy). Each must be a workflow name, with no space, so a typo is caught at
	 * load.
	 */
	workflows?: string[];
}

/** One page `holocron screenshot` captures, and the file its picture is kept in (spec `tool-screenshot-command`). */
export interface ScreenshotPage {
	/** The picture's file, from the repository root: `<name>.screenshot.png`, kept beside the page or component it shows. */
	file: string;
	/** The path on the app, from its base URL (`/favorites`). */
	path: string;
	/** Sign in as the app's test user first (see {@link ScreenshotApp.user}). Default `false`. */
	auth?: boolean;
	/** The page shows personal data and must have at least one element marked `data-redacted="true"`; a page with none fails the run. */
	redacts?: boolean;
}

/** A browser viewport in CSS pixels. */
export interface ScreenshotViewport {
	/** The width in CSS pixels. */
	width: number;
	/** The height in CSS pixels. */
	height: number;
}

/** One app whose pages are captured. Only a web app is built so far. */
export interface ScreenshotApp {
	/** The pages to capture. */
	pages: ScreenshotPage[];
	/** Where the app runs (default `http://localhost:3000`). A `--base-url` flag overrides it. */
	baseUrl?: string;
	/** The browser viewport (default 1280 by 800). */
	viewport?: ScreenshotViewport;
	/** The app's sign-in page, where the sign-in ticket is redeemed (default `/login`). */
	signInPath?: string;
	/** The auth provider's id for the test user an `auth` page signs in as (a Clerk `user_...` id; not a secret). */
	user?: string;
}

/**
 * Before and after UI screenshots in a pull request (spec `tool-screenshot-command`, issue #3401). Keyed by app so
 * more can be added; only a web app is built.
 */
export interface ScreenshotsConfig {
	/** The apps whose pages are captured, by name (`web`). */
	apps: Record<string, ScreenshotApp>;
}

// ───────────────────────────────────────────────────────────────────────
// Raw config (what users write in holocron.config.json)
// ───────────────────────────────────────────────────────────────────────

/** Options a provider plugin receives; their shape is the plugin's own. */
export type ProviderOptions = Record<string, unknown>;

/**
 * The shape a capability config package's default export must satisfy.
 * Config packages let teams share a pre-bundled provider + options across
 * repos (Level 1 of the shareable-configs story, issue #75).
 *
 * @example
 * // @acme/holocron-vault/index.ts
 * import type { CapabilityConfigPackage } from '@theholocron/cli'
 * export default {
 *   provider: '1password',
 *   options: { vault: 'acme-app' },
 * } satisfies CapabilityConfigPackage
 */
export interface CapabilityConfigPackage {
	/** The provider's short name or package. */
	provider: string;
	/** Options passed to the provider. */
	options?: ProviderOptions;
}

/** A single provider: a name, or a `[provider, options]` tuple. */
export type SingleEntry = string | [provider: string, options: ProviderOptions];

/** Several providers: a list of names or `[provider, options]` tuples. */
export type MultiEntry = Array<string | [provider: string, options: ProviderOptions]>;

/** A capability's provider entry as written in the config. */
export type RawProviderEntry = SingleEntry | MultiEntry;

/** The `providers` block as written in the config. */
export type RawProvidersConfig = Partial<Record<CapabilityKey, RawProviderEntry>>;

/** A branch-protection preset: `balanced`, `strict` or `none`. */
export type RepoProtection = "balanced" | "strict" | "none";

/** The kinds of actor GitHub lets a ruleset name (a bypass actor, a dismissal actor). */
export type RulesetActorType = "RepositoryRole" | "Team" | "Integration" | "OrganizationAdmin" | "DeployKey" | "User";

/** When a bypass actor may skip the ruleset. */
export type RulesetBypassMode = "always" | "pull_request" | "exempt";

/** One actor that may bypass a ruleset (`bypass_actors` on the ruleset). */
export interface RulesetBypassActor {
	/** The actor's numeric id (a repository role's id, a team's, an app's); left out for `OrganizationAdmin`. */
	actorId?: number;
	/** What kind of actor it is. */
	actorType: RulesetActorType;
	/** When it may bypass. */
	bypassMode: RulesetBypassMode;
}

/** One actor allowed to dismiss a pull request review. */
export interface RulesetDismissalActor {
	/** The actor's numeric id. */
	actorId: number;
	/** What kind of actor it is. */
	actorType: RulesetActorType;
}

/** A way a pull request can be merged: `merge` (a merge commit), `squash` or `rebase`. */
export type MergeMethod = "merge" | "squash" | "rebase";

/**
 * The settings of the ruleset `holocron setup` writes (`repo.ruleset`, #3293), each defaulting to what `setup` has
 * always written, so leaving the block out changes nothing. `holocron doctor repo` compares them with the live ruleset.
 */
export interface RepoRuleset {
	/**
	 * `require_extra_approval_for_unattributed_changes` on the pull request rule. Default `false`: GitHub's own default,
	 * `true`, makes a pull request with unattributed commits need one approval a single maintainer cannot give.
	 */
	requireExtraApprovalForUnattributedChanges?: boolean;
	/**
	 * `dismissal_restriction` on the pull request rule. Default: not written. Set it to write it, for a repo whose live
	 * ruleset has one (Rando's is `{ enabled: false, allowedActors: [] }`).
	 */
	dismissalRestriction?: {
		/** Whether only the allowed actors may dismiss a review. */
		enabled: boolean;
		/** The actors that may dismiss one. */
		allowedActors: RulesetDismissalActor[];
	};
	/** `strict_required_status_checks_policy`: a branch must be up to date before it merges. Default `false`. */
	strictRequiredStatusChecks?: boolean;
	/** `dismiss_stale_reviews_on_push`. Default `false`. */
	dismissStaleReviewsOnPush?: boolean;
	/**
	 * The actors that may bypass the ruleset. Default: repository admins (`{ actorId: 4, actorType: "RepositoryRole",
	 * bypassMode: "always" }`), which semantic-release and other automation need. `[]` allows no bypass.
	 */
	bypassActors?: RulesetBypassActor[];
	/**
	 * The ways a pull request may be merged (#3348): the pull request rule's `allowed_merge_methods` and, to match, the
	 * repository's `allow_squash_merge`, `allow_merge_commit` and `allow_rebase_merge`. Default `["squash"]`, Holocron's
	 * policy (the pull request title becomes the squashed commit subject semantic-release reads). List more only for a repo
	 * that really needs a merge commit or a rebase merge; at least one, each once.
	 */
	mergeMethods?: MergeMethod[];
}

/**
 * Raw `docs` config as written by the user. `build` is optional so the
 * field can be declared without committing to a build type yet; setup
 * will error if `docs` is present but `build` is absent.
 */
export interface DocsConfig {
	/**
	 * GitHub Pages build source.
	 * "workflow" → GitHub Actions  (PUT { build_type: "workflow" })
	 * "branch"   → classic gh-pages branch (PUT { build_type: "legacy", source: { branch: "gh-pages", path: "/" } })
	 * When absent, Pages is not managed by `holocron setup`.
	 */
	build?: "workflow" | "branch";
	/**
	 * Custom domain / CNAME (e.g. "docs.theholocron.dev").
	 * When set and `homepage` is not explicitly provided, setup derives
	 * `homepage` as `https://{domain}/` for package.json and the repo website field.
	 */
	domain?: string;
	/** Enforce HTTPS. Only effective once the custom domain is DNS-verified. */
	https?: boolean;
}

/** GitHub custom properties synced to the org dashboard. */
export interface RepoProperties {
	/**
	 * Set `false` to turn custom-property sync off: `setup` and `sync` skip the step and `doctor repo` skips the
	 * property rows, each with that reason. For a repository whose organization defines no custom properties.
	 * Default `true`.
	 */
	sync?: boolean;
	/** The repo's lifecycle stage. */
	lifecycle?: "active" | "experimental" | "deprecated";
	/** Whether the repo is open source. */
	open_source?: boolean;
	/** Where the code runs. */
	runtime_environment?: "node" | "browser" | "universal" | "none";
	/** Whether the repo depends on external packages. */
	uses_external_packages?: boolean;
}

/**
 * GitHub Actions variables, declared so a workflow that reads `vars.NAME` finds it. Values are plain text, so
 * never put a secret here; secrets go through the `secrets` capability.
 */
export interface RepoVariables {
	/** Repository-level variables. */
	repo?: Record<string, string>;
	/**
	 * Organization-level variables. A bare string is visible to every repository; `visibility: "private"` limits it
	 * to private ones. Declare these in one repo only (the one that owns the org's configuration).
	 */
	org?: Record<string, string | { value: string; visibility?: "all" | "private" }>;
	/**
	 * The vault environments `holocron sync secrets` fills variables from, so one 1Password Environment is the only
	 * place they are edited. Names only. A name here must not also be a literal value in `repo` or `org`, and `prune`
	 * cannot be combined with it; either is a config error.
	 */
	sync?: RepoVariablesSync[];
	/** Delete variables that exist but are not declared here. Off by default: they are left alone. */
	prune?: boolean;
}

/**
 * One vault environment that `holocron sync secrets` pushes into GitHub Actions variables. Not secrets: a variable is
 * readable in GitHub afterwards, so keep it in an environment of its own, apart from the one that fills secrets.
 */
export interface RepoVariablesSync {
	/** The vault environment id, as given to `holocron sync secrets --env <environment>`. */
	environment?: string;
	/**
	 * The layer to name instead of `environment`: the Environment is `<org/repo> - <layer>`, from the repository's
	 * `origin` remote (spec `tech-environment-layers`, #2069). Set one of `layer` and `environment`, never both.
	 */
	layer?: EnvironmentLayer;
	/** The vault keys written as variables, by name. Required: a key the environment gains by mistake is never published. */
	keys: string[];
	/** Where the variables land: `"repo"` (the default) or `"org=<name>"`. */
	scope?: string;
	/** Organization variables only: which repositories can read them. `"all"` by default. */
	visibility?: "all" | "private";
}

/**
 * The names of the secrets that must exist for this repository's workflows to work, so `holocron doctor secrets`
 * can say which are missing. Only names go here, never values; `holocron new secret` and `sync secrets` write
 * them. The secrets the config already implies (the notification layout's webhooks and roles, a Chromatic project
 * token) are expected without being listed again. A secret that exists but is not listed is never a problem.
 */
export interface RepoSecrets {
	/** Repository secrets. */
	repo?: string[];
	/** Organization secrets. Declare these in one repo only (the one that owns the org's configuration). */
	org?: string[];
	/** Environment secrets, by environment name. */
	environments?: Record<string, string[]>;
	/**
	 * The vault environments `holocron sync secrets` fills secrets from. `holocron doctor secrets` expects the
	 * keys each one holds (or lists) at its scope. Names only; the doctor never reads or prints a value.
	 */
	sync?: RepoSecretsSync[];
	/**
	 * Organization secrets this repository must be able to read, though another repository's `sync` writes them
	 * (a repository made from a template reads the organization's `HOLOCRON_FERN_TOKEN`, #3093). `holocron setup` adds
	 * this repository to each secret's readers (`Secrets.grantSecretAccess`), never changing a value and never making a
	 * secret readable by more than the list it has; a secret that is not `selected` or does not exist is a skip row.
	 */
	grant?: RepoSecretGrant[];
	/**
	 * The day each named token stops working (`YYYY-MM-DD`), for a provider that reports no expiry itself (CircleCI).
	 * `holocron doctor secrets --verify` fails the name's row from 7 days before that day. No value is read, so the name
	 * need not be one a configured provider lists. Change the date when the token is renewed.
	 */
	expires?: Record<string, string>;
	/**
	 * The names `holocron sync secrets` may send to a deployment (`--project-id`) or a Worker (`--worker`), per vault
	 * environment. Required for such a sync: an environment with no entry sends nothing and the command stops with a
	 * `ConfigError`. Names and prefixes only (spec `tech-deployment-key-allowlist`, #2061).
	 */
	deploy?: RepoSecretsDeploy[];
}

/**
 * The keys of one vault environment that a deployment or a Worker receives. A key is sent when it is in `keys` or
 * starts with `prefix`; every other key of the environment stays where it is. An entry with neither is a
 * `ConfigError`: there is no "all keys".
 */
export interface RepoSecretsDeploy {
	/** The vault environment id, as given to `holocron sync secrets --env <environment>`. */
	environment?: string;
	/**
	 * The layer to name instead of `environment`: the Environment is `<org/repo> - <layer>`, from the repository's
	 * `origin` remote (spec `tech-environment-layers`, #2069). Set one of `layer` and `environment`, never both.
	 */
	layer?: EnvironmentLayer;
	/** Exact key names to send. */
	keys?: string[];
	/** A name prefix to send, such as `SENTINEL_` or `COMLINK_`. Case-sensitive. */
	prefix?: string;
}

/** Organization secrets this repository is to read, whose reader lists are kept elsewhere (#3093). */
export interface RepoSecretGrant {
	/** The organization that owns the secrets. */
	org: string;
	/** The secret names, as they are in the organization. Names only, never a value. */
	keys: string[];
}

/** One vault environment that `holocron sync secrets` pushes into GitHub secrets, declared so the doctor can check them. */
export interface RepoSecretsSync {
	/** The vault environment id, as given to `holocron sync secrets --env <environment>`. */
	environment?: string;
	/**
	 * The layer to name instead of `environment`: the Environment is `<org/repo> - <layer>`, from the repository's
	 * `origin` remote (spec `tech-environment-layers`, #2069). Set one of `layer` and `environment`, never both.
	 */
	layer?: EnvironmentLayer;
	/**
	 * The vault keys pushed to GitHub (the `--github-secret` allowlist). Omit it for every key the vault
	 * environment holds, which the doctor then asks the `vault` provider to list.
	 */
	keys?: string[];
	/**
	 * Where the secrets land, as `--github-secret-scope` words it: `"repo"` (the default), `"env=<name>"` or
	 * `"org=<name>"`. `"circleci"` makes them CircleCI project environment variables instead (#3160): `keys` is then
	 * required, and every job of the CircleCI project reads them.
	 */
	scope?: string;
	/**
	 * Organization scope only: who can read the secrets. Only `"selected"` is accepted for a secret (`"all"` and
	 * `"private"` are a `ConfigError`); it may be left out when `repos` is given.
	 */
	visibility?: "all" | "private" | "selected";
	/**
	 * Organization scope only, and required there: the repositories that can read the secrets, by name in the
	 * organization (`"holocron"`, or `"theholocron/holocron"`). A secret is never readable by every repository (spec
	 * `tech-org-secret-visibility`, #2062).
	 */
	repos?: string[];
	/**
	 * Organization scope only: keep the repositories that already read these secrets and are not in `repos`. The
	 * sync adds the missing ones to the current readers instead of replacing the list, and `doctor secrets` does not
	 * report an extra reader (a missing one still fails). For secrets a repository made from a template joins through
	 * `repo.secrets.grant` (#3093), which this repo cannot list by name.
	 */
	keepReaders?: boolean;
}

/** The agent runtimes a repo can name in `agent`. */
export type AgentName = "claude" | "codex" | "gemini";

/** What `holocron setup` and `holocron sync` do for the agent beyond installing its skills; nothing is written unless an option opts in. */
export interface AgentOptions {
	/**
	 * Wire the destructive command guard (`dcg`) into `.claude/settings.json` as a `PreToolUse` hook on Bash calls. Only
	 * for `"claude"` (any other agent with `dcg` is a `ConfigError`). Needs the `dcg` binary on each machine.
	 */
	dcg?: boolean;
	/**
	 * Paths the agent is refused when it asks to read them, written into `.claude/settings.json` as `permissions.deny`
	 * rules (`Read(<path>)`), for the file that holds the agent's Service Account token (`~/.config/holocron/**`; spec
	 * `tech-agent-secrets`). Only for `"claude"`. A second layer, not a boundary: it stops Claude's own read tool, not a
	 * shell command run as the same user.
	 */
	denyRead?: string[];
}

/** Per-repo switches for the repo-validation checks (spec `tech-api-docs`, #1368). */
export interface RepoValidationConfig {
	/**
	 * How strictly this repo enforces doc-comment coverage of its public API (`holocron probe docs patch` and
	 * the `documentation` Codecov flag). `"off"` (the default) does nothing; `"warn"`
	 * reports without failing and posts informational Codecov statuses; `"required"` fails the check and posts statuses
	 * that are not informational. It never adds a status to the branch-protection required checks: that stays in
	 * `extraRequiredChecks`.
	 */
	docsCoverage?: DocsCoverageMode;
}

/**
 * The `.holocron/org.*` area: the organization's non-CI constants that are provider options. The loader fills an
 * option a provider entry leaves out from here; the same option set inline and here is a `ConfigError`. Identifiers
 * only, never a secret, and nothing CI needs (those live in 1Password and sync to a GitHub variable). A key a provider
 * does not use is ignored; a provider or option not listed here is an error.
 */
export interface OrgConfig {
	/**
	 * The organization's issue Types (spec `tech-org-issue-types`, #2512): the one declaration of what the tracker's
	 * Types are. The loader sets `issueTypes` on a config that leaves it out (set in both is a `ConfigError`) and hands
	 * it to the issues plugins as the option `issueTypes`; a kind that `--type` accepts is the core three plus these
	 * names in lower case.
	 */
	issueTypes?: OrgIssueType[];
	/**
	 * The organization's DNS zone (`theholocron.dev`). The loader sets `domain` on a config that leaves it out; a
	 * config that sets it too is a `ConfigError`. A file that must build a hostname before the loader runs imports
	 * this area file instead (`import org from "./org.js"`).
	 */
	domain?: string;
	/** Options filled into every `cloudflare` provider entry. */
	cloudflare?: {
		/** The Cloudflare account id (an identifier, not a credential). */
		accountId?: string;
		/**
		 * The zone the organization's own DNS lives in (`theholocron.dev`). The `token` probe reads this zone's DNS and
		 * Workers routes instead of the first few zones of the account, so a token rightly scoped to it is not judged on
		 * zones it was never meant to reach.
		 */
		zone?: string;
	};
	/** Options filled into every `vercel` provider entry. */
	vercel?: {
		/** The Vercel team id (an identifier, not a credential). */
		teamId?: string;
	};
	/** Options filled into every `checkly` provider entry. */
	checkly?: {
		/** The Checkly account id (an identifier, not a credential). */
		accountId?: string;
	};
	/** Options filled into every `sentry` provider entry. */
	sentry?: {
		/** The Sentry organization slug (an identifier, not a credential). */
		org?: string;
	};
}

/**
 * One of the organization's issue Types (spec `tech-org-issue-types`, #2512). A tracker with no Type (Linear) carries
 * the kind as a label, which is `label`. Names and words only; no secret.
 */
export interface OrgIssueType {
	/** The Type's name, the key. Unique ignoring case. */
	name: string;
	/** One line, shown in GitHub's settings. */
	description?: string;
	/** GitHub's colour word: `gray`, `blue`, `green`, `yellow`, `orange`, `red`, `pink` or `purple`. */
	color?: string;
	/** Whether new issues may take it. Default `true`. */
	enabled?: boolean;
	/** The Linear label that stands for it. Default: the name in lower case. */
	label?: string;
	/** The Conventional Commit type `start work` uses for it. Default: none, so `start work` falls back to `chore`. */
	commit?: string;
}

/**
 * One saved view of the repository's Issues page (spec `tech-issue-views`, #2733). GitHub has no API for these, so the
 * declaration only feeds the rows `setup` and `doctor repo` print; checked at load by `validateRepoViews()`.
 */
export interface RepoView {
	/** The view's name in GitHub. */
	name: string;
	/** The search text as typed in the filter box, such as `is:issue state:open is:blocked`. */
	filter: string;
	/** One line shown in the view's settings. */
	description?: string;
	/** The icon to pick in the view's settings. GitHub does not document the set, so any non-empty text is accepted. */
	icon?: string;
	/** The icon colour to pick. GitHub does not document the set, so any non-empty text is accepted. */
	color?: string;
	/** `private` (only the person who saves it) or `public` (everyone with access). A recommendation: the saver chooses. */
	visibility?: "private" | "public";
}

/**
 * The label map of the `repo` block (spec `tech-github-area-labels`, #2430). Names only, checked when the config loads
 * (`validateRepoLabels()`). `holocron setup` makes the `area:<name>` labels, `doctor repo` checks them, `--area` on
 * `new issue` and `update issue` takes the names, and `areaLabelsForFiles()` / `areaLabelsForTitle()` (exported from
 * `@theholocron/cli`) are the one mapping Sentinel and the backfill probe use.
 */
export interface RepoLabels {
	/**
	 * Area name to the folder patterns it covers; the label is `area:<name>`. A pattern is a glob (`cli/**`), a file or a
	 * folder; one starting with `!` takes a path out of the area. At least one pattern must include a path.
	 */
	areas?: Record<string, string[]>;
	/** A title scope (`feat(sentinel)`) to the area it means; every value must be a declared area. */
	scopes?: Record<string, string>;
	/**
	 * Kind label name to the issue Type it means (`bug: "Bug"`), for `holocron probe github issue-types` (spec
	 * `tech-backfill-config-mapping`, #2495). These always win over `fallbackKinds`. Left out, it is `bug` Bug,
	 * `enhancement` Feature, `chore` Task; setting it replaces the table. Type names are checked against the organization
	 * when the probe runs.
	 */
	kinds?: Record<string, string>;
	/**
	 * Kind labels used only when an issue has none of `kinds` (default: `ci`, `documentation`, `refactor`, `test`,
	 * `performance`, `dependencies`, each to Task; #2494). Setting it replaces the table; `{}` turns it off.
	 */
	fallbackKinds?: Record<string, string>;
	/** The repositories (`owner/name`) the backfill probe works on when `--repo` is not given; default, this repository. */
	repos?: string[];
}

/** Someone whose approval a deployment to a declared Environment needs (`repo.environments[].reviewers`). */
export interface RepoEnvironmentReviewer {
	/** A person (`User`) or a team (`Team`). */
	type: "User" | "Team";
	/**
	 * The numeric id, which is all GitHub's API honours (a login string is silently ignored). A person's is
	 * `gh api users/<login> --jq .id`, a team's `gh api orgs/<org>/teams/<slug> --jq .id`. Not a secret.
	 */
	id: number;
}

/**
 * One GitHub deployment Environment `holocron setup` makes and `holocron doctor environments` checks (`repo.environments`,
 * #2674): a job that names it as `environment:` waits for its reviewers. Only the settings written here are applied and
 * compared; one left out is left as it is.
 */
export interface RepoEnvironment {
	/** The Environment's name, as a workflow's `environment:` spells it (names ignore case). */
	name: string;
	/** Who must approve a deployment to it, at most six. */
	reviewers?: RepoEnvironmentReviewer[];
	/** Minutes a deployment waits before it proceeds, 0 to 43200 (30 days). */
	waitTimer?: number;
	/** Whether the person who started a deployment may not approve it. */
	preventSelfReview?: boolean;
}

/** The `repo` block: how the GitHub repository is set up and kept in sync by `holocron setup`. */
export interface RepoConfig {
	/** "owner/name" — the GitHub repository coordinate. Derived from the git remote when absent. */
	name?: string;
	/**
	 * GitHub's repo-level default branch (`HEAD`) — what a fresh clone checks
	 * out, what `gh pr create`/the compare UI target by default, and what
	 * Sentinel's `validateConfig()` reads (D6: the App only ever reads config
	 * from the repo's default branch, never a PR ref, as a security boundary
	 * — never widen that to read PR branches instead of fixing this field).
	 * Synced by `holocron setup`. Omit to leave GitHub's current setting
	 * untouched — most repos never need this. Exists for a repo using a
	 * `main`/`alpha` prerelease-channel split (CLAUDE.md's Releases section)
	 * where active development happens on a non-`main` branch: set this to
	 * that branch so Sentinel validates against what's actually being
	 * developed, then change it back once that branch merges to `main` for a
	 * stable cut and stops being the active branch.
	 */
	defaultBranch?: string;
	/**
	 * Branch protection preset applied by `holocron setup`. When omitted,
	 * no protection is applied and no `branch_protection_level` property is set.
	 * Required-status-check contexts for `"strict"` are derived from the task
	 * manifest — `{ required: true }` tasks + top-level `extraRequiredChecks`
	 * (see `astromech.requiredChecks()`).
	 */
	protection?: RepoProtection;
	/** The settings of the ruleset `setup` writes, each with today's value as the default (#3293). */
	ruleset?: RepoRuleset;
	/**
	 * The status-check contexts a `strict` ruleset requires, written down (in `.holocron/repo.ts`) instead of derived from
	 * the tasks. When set it is the whole list: `holocron setup` writes exactly these and `holocron doctor repo` compares the
	 * ruleset with them, so nothing is added (not the DCO check, not a task's context) and a task that is not listed is not
	 * required. Each entry is the context as GitHub shows it, `<workflow or task> / <job>`. Leave it out and the list is
	 * derived from `{ required: true }` tasks and `extraRequiredChecks` (`astromech.requiredChecks()`), as it was.
	 */
	requiredChecks?: string[];
	/**
	 * GitHub teams granted repository access. Synced by `holocron setup`, which
	 * also writes `.github/CODEOWNERS` for teams with write-or-higher permission.
	 * String shorthand defaults to `push` (Write).
	 */
	teams?: TeamEntry[];
	/** GitHub topics set on the repository. */
	topics?: string[];
	/** GitHub custom properties synced to the org dashboard. */
	properties?: RepoProperties;
	/** GitHub Actions variables reconciled by `holocron setup`. */
	variables?: RepoVariables;
	/** The secrets that must exist, checked by `holocron doctor secrets`. Names only; nothing writes them. */
	secrets?: RepoSecrets;
	/** The area labels of this repository, from folders and title scopes. */
	labels?: RepoLabels;
	/** Saved views of the Issues page, by slug. Reported by `setup` and `doctor repo`; GitHub has no API to make them. */
	views?: Record<string, RepoView>;
	/** The deployment Environments `holocron setup` makes, with their reviewers (#2674). */
	environments?: RepoEnvironment[];
	/** What the generated `.github/dependabot.yml` is told (#3373). */
	dependabot?: RepoDependabot;
	/** Why this repo's Prettier config differs from `@theholocron/prettier-config` (#3335); `doctor repo` shows it. */
	prettier?: RepoPrettier;
	/**
	 * Branches other than the default one that `holocron setup` protects (#2894, spec `tech-protected-branches`): the
	 * prerelease branch of a `main`/`alpha` split, a long-lived release branch. Plain branch names, none by default, each
	 * once and no wildcard. Each gets a ruleset `holocron-branch-<name>` with the default branch's rules, required checks
	 * and bypass; `holocron doctor repo` compares each. Only with a `protection` preset. A branch is never unprotected by
	 * leaving it out: setup deletes no ruleset.
	 */
	protectedBranches?: string[];
}

/** One package Dependabot must not raise version updates for (`repo.dependabot.ignore`, #3373). */
export interface RepoDependabotIgnore {
	/** The exact npm package name. */
	name: string;
	/** Versions to skip, as Dependabot writes them (`"4.0.3"`, `">=4"`); none ignores every update of the package. */
	versions?: string[];
}

/** `repo.prettier` (#3335): the record of an override of the shared Prettier config. */
export interface RepoPrettier {
	/** Why the repo's Prettier config does not just use `@theholocron/prettier-config`. Shown by `doctor repo`. */
	reason?: string;
}

/** `repo.dependabot` (#3373): settings for the generated `.github/dependabot.yml`. */
export interface RepoDependabot {
	/**
	 * Packages to ignore on the npm ecosystem, beside the name-only entries written for the workspace's own catalog
	 * packages. A name-only entry for a package wins over a versioned one. Written in sorted order, with no repeats.
	 */
	ignore?: RepoDependabotIgnore[];
}

/** A feature flag an app reads, declared in the app's `flags` list (spec `tech-feature-flags`). */
export interface FlagConfig {
	/** The flag's key: letters, digits, dash and underscore, at most 512 characters. */
	key: string;
	/** The value type. */
	type: FlagType;
	/** The allowed values. A `boolean` has `false` and `true` and needs none; every other type must list them. */
	values?: FlagValue[];
	/** What the flag is for. Sync keeps the provider's description equal to this. */
	description?: string;
	/**
	 * The value each environment starts on, by environment name (`production`, `preview`, `development` for Vercel).
	 * Used only when the flag is made: sync never changes the value of a flag that exists.
	 */
	initial: Record<string, FlagValue>;
	/**
	 * What the app serves when the provider cannot be reached or does not know the flag. Defaults to the `production`
	 * starting value.
	 */
	fallback?: FlagValue;
}

/** An application in the repo. */
export interface AppConfig {
	/** The feature flags the app reads (`holocron sync flags` makes them through the `flags` provider). */
	flags?: FlagConfig[];
	/** The application's name. */
	name: string;
	/** The application's directory. */
	path: string;
	/**
	 * What kind of application it is. An app whose `kind` is the name of the `native` provider (`"apple"`) is built by
	 * that provider; any other kind is left alone by the commands that take an app's name.
	 */
	kind?: string;
	/**
	 * The `apple` provider's block (project, scheme, bundle ID, ...). The CLI passes it on unread and the provider
	 * validates it, so the CLI never learns what an Xcode project is. See spec `tech-apple-apps`.
	 */
	apple?: Record<string, unknown>;
}

/** One entry of `doctor.unusedTokens`. */
export interface UnusedToken {
	/** Why, shown on the skipped row. Default `not used by this repo`. */
	reason?: string;
	/** Only these permission checks are skipped; left out, the whole token is. */
	permissions?: string[];
}

/** The `doctor` block. */
export interface DoctorConfig {
	/** Names of the checks `doctor` runs. */
	checks?: string[];
	/**
	 * The mail provider that serves the apex of `domain`. `holocron doctor dns` then expects that provider's MX and SPF
	 * records in the zone, so a change that would break mail is caught. Nothing writes them; they are set up by hand.
	 */
	mail?: "icloud";
	/**
	 * Variable names that live in more than one place on purpose (an Environment's entry and the one a second
	 * Environment holds), which `holocron doctor secrets --shared` does not report. Names only. The copy a
	 * `repo.secrets.sync` or `repo.variables.sync` entry makes is never reported, so it needs no entry here.
	 * `holocron doctor secrets --shared` leaves out the same names: a secret two layers hold the same value of on purpose.
	 */
	sharedVariables?: string[];
	/**
	 * Secret names that are set by hand on purpose (a repository that runs Lighthouse stores `HOLOCRON_LIGHTHOUSE_TOKEN`
	 * at repository scope). `holocron doctor secrets` never reports one as `extra`. Names only, beside `sharedVariables`.
	 */
	manualSecrets?: string[];
	/**
	 * Tokens this repository does not use, by the token's `envName` (`HOLOCRON_ISSUES_TOKEN`), so the doctor shows them
	 * as `skip` with a reason instead of `fail`. `true` skips the whole token; `{ reason }` says why in its own words;
	 * `{ permissions: ["pages", "notifications"] }` skips only those permission checks of the token's `token` probe
	 * (the names its `expect.permissions` declare; only the Cloudflare probe reads them so far) and judges the rest as
	 * before. One declaration drives `holocron doctor tokens`, `holocron doctor secrets` (the row and the
	 * `N of M tokens present` count) and `holocron probe <provider> token --environment <layer>`. Nothing is skipped
	 * by default.
	 */
	unusedTokens?: Record<string, true | UnusedToken>;
	/**
	 * GitHub Environments that exist on purpose with no `repo.environments` entry (a workflow posts its deployments to
	 * `github-pages`, or a preview step names one `<project> (Preview)`). `holocron doctor environments` lists every
	 * other Environment it finds as information; a name here is left out of that list. Names only, compared without
	 * regard to case.
	 */
	manualEnvironments?: string[];
	/**
	 * Team slugs that have access to the repository on purpose with no `repo.teams` entry (an organization-wide team
	 * GitHub or an admin added). `holocron doctor repo` notes every other team with access as information on the
	 * `repo-teams` row; a slug here is left out. Names only, compared without regard to case.
	 */
	manualTeams?: string[];
	/**
	 * DNS records that exist in a zone on purpose with nothing in the config listing them (a vendor's verification
	 * `TXT`, a mail `MX`). `holocron doctor dns` lists every other record it finds as information; an entry here is
	 * left out. `"<TYPE> <name>"` (`"TXT _vercel.example.com"`) names one type, a bare name (`"mail.example.com"`)
	 * every record of that name. Names only, compared without regard to case or a final dot.
	 */
	manualDnsRecords?: string[];
}

/** The `credentials` block: which environment the `credentials` providers read this machine's tokens from. */
export interface CredentialsConfig {
	/**
	 * The name of the environment the `credentials` providers read (a 1Password Environment, for 1Password), for
	 * every provider that does not give its own with an `environment` option
	 * (`credentials: ["1password", { environment: "Demo" }]`). It is a name, not a secret, so it is committed. A provider that matches names exactly may be tried with other
	 * letter cases of it; see the provider's page.
	 */
	environment: string;
}

/** One entry of `githubApps`: a registered GitHub App instance `holocron doctor github-app` compares with its manifest. */
export interface GitHubAppConfig {
	/** The instance's name in the report, e.g. `"acme/app - dev"`. */
	name: string;
	/**
	 * The heading `doctor github-app` prints this instance under, e.g. `"Sentinel"`; instances that share one are
	 * listed together. Left out, the instance has no heading and is printed flat, as before.
	 */
	app?: string;
	/**
	 * The subheading under the `app` heading, e.g. `"Dev"` or `"Prod"`. Display only: the `name` stays the key
	 * (`holocron redeliver webhooks --app <name>`).
	 */
	label?: string;
	/**
	 * The App manifest file, relative to the directory: `default_permissions` (name to `read`, `write` or
	 * `admin`) and `default_events` (names), as in `apps/sentinel/github-app.manifest.json`.
	 */
	manifest: string;
	/**
	 * The vault environment (a 1Password Environment) that holds the instance's `SENTINEL_GITHUB_APP_ID` and
	 * `SENTINEL_GITHUB_APP_PRIVATE_KEY` (or the older bare `GITHUB_APP_ID` and `GITHUB_APP_PRIVATE_KEY`). A name, not a secret, so it is committed.
	 */
	environment?: string;
	/**
	 * The layer to name instead of `environment`: the Environment is `<org/repo> - <layer>`, from the repository's
	 * `origin` remote (spec `tech-environment-layers`, #2069). Set one of `layer` and `environment`, never both.
	 */
	layer?: EnvironmentLayer;
}

/**
 * The `ideas` block: the state that files an idea as an issue. Where the ideas are kept is the `ideas` provider's
 * (`providers.ideas: ["obsidian", { dir }]`), not this block's.
 */
export interface IdeasConfig {
	/**
	 * The folder of Markdown notes (an Obsidian vault). May start with `~` for the home folder. `HOLOCRON_IDEAS_DIR`
	 * overrides it, since the path differs per machine.
	 *
	 * @deprecated Set `dir` on the provider instead: `providers: { ideas: ["obsidian", { dir }] }`. Read only when
	 * `providers.ideas` is absent, as if it were `["obsidian", { dir }]`; `providers.ideas` wins when both are set.
	 */
	dir?: string;
	/** The names of the note states, so a repo can use its own words. */
	states?: {
		/** The `status:` that means "file this idea" (default `in-progress`). */
		file?: string;
	};
}

/** The `dev` block: how `holocron dev` runs this directory's application locally behind a development tunnel. */
export interface DevConfig {
	/**
	 * The vault environment whose variables the application runs with, e.g. `"acme/app - dev"`. A name, not a
	 * secret, so it is committed.
	 */
	environment?: string;
	/**
	 * The layer to name instead of `environment`: the Environment is `<org/repo> - <layer>`, from the repository's
	 * `origin` remote (spec `tech-environment-layers`, #2069). Set one of `layer` and `environment`, never both.
	 */
	layer?: EnvironmentLayer;
	/** The named tunnel to the application: its name, and the public hostname it serves (not a secret). */
	tunnel?: {
		/** The tunnel's name. A second run finds the first one's tunnel by it. */
		name: string;
		/** The public hostname, e.g. `sentinel-dev.theholocron.dev`. One level under a zone the DNS provider manages. */
		hostname: string;
	};
	/** The port the application listens on, and the tunnel sends requests to. Defaults to 3000. */
	port?: number;
	/** The application's command and arguments, e.g. `["pnpm", "run", "serve"]`. */
	command?: string[];
	/**
	 * A web-standard handler for `holocron dev` to serve itself, in place of `command`: the application is then
	 * `holocron dev serve`, which loads the handler and serves it on `PORT`. `command` and a command after `--` win.
	 */
	serve?: DevServeConfig;
	/**
	 * Keep the development GitHub App's installations suspended except while `holocron dev` runs: it unsuspends them
	 * when it starts and suspends them again when it ends, so GitHub sends the tunnel no webhooks (and sees no 530s)
	 * while nothing listens. The App's id and key are read from the `dev` environment's `SENTINEL_GITHUB_APP_ID` and
	 * `SENTINEL_GITHUB_APP_PRIVATE_KEY` (or the older bare names), the ones the application already needs. A suspended
	 * installation also has its tokens refused. Default `false`.
	 */
	suspendWhenIdle?: boolean;
}

/** The `dev.serve` block: the handler `holocron dev` serves, and the variables it needs. */
export interface DevServeConfig {
	/** The module that exports the handler, relative to the directory, e.g. `./src/handler/index.ts`. TypeScript is loaded as is. */
	handler: string;
	/** The name of the handler's export. Defaults to `default`. */
	export?: string;
	/** The variables the handler cannot run without. Missing ones are named; nothing starts. */
	required?: string[];
	/** The variables holding the Axiom ingest token and dataset, to say where this run's logs go. */
	logging?: {
		/** The variable holding the Axiom ingest token. Only its presence is reported, never its value. */
		tokenVar: string;
		/** The variable holding the Axiom dataset the app's logs go to. */
		datasetVar: string;
	};
}

/** The `env` block: how the project's environment variables are named and documented. */
export interface EnvConfig {
	/**
	 * Namespace prefixes used by this project's env vars.
	 * Listed from least- to most-specific (cascade model — last wins).
	 * Tooling reads this to generate `.env.example`, validate required
	 * vars, and produce documentation.
	 *
	 * @example
	 * // Project-only prefix
	 * namespaces: ["CLI_TEMPLATE"]
	 *
	 * // Org-wide defaults + project-specific overrides
	 * namespaces: ["HOLOCRON", "MY_CLI"]
	 */
	namespaces?: string[];
}

/**
 * A single Chromatic project entry in a `test:visual`
 * task's `chromatic-projects` config.
 * Each entry produces one matrix job in CI, publishing to a separate Chromatic project.
 *
 * The `tokenName` maps to a repository secret named `CHROMATIC_PROJECT_TOKEN_<TOKENNAME>`.
 * Additional fields correspond to chromaui/action inputs and are passed through directly.
 *
 * @see https://www.chromatic.com/docs/monorepos/
 */
export interface ChromaticProjectConfig {
	/**
	 * Secret suffix. The CI job reads `CHROMATIC_PROJECT_TOKEN_<tokenName>`.
	 * Must be uppercase (e.g. `"WEB"`, `"UI"`).
	 */
	tokenName: string;
	/**
	 * The repository secret that holds the project token, by its full name (for example
	 * `HOLOCRON_CHROMATIC_PROJECT_TOKEN_WEB`). Wins over `tokenName`'s `CHROMATIC_PROJECT_TOKEN_<tokenName>`, and is
	 * what `doctor secrets` expects. Omit it to keep that name.
	 */
	secret?: string;
	/**
	 * Path to run the Chromatic build from, relative to the repo root.
	 * Typically the package directory (e.g. `"apps/web"`, `"packages/ui"`).
	 */
	workingDir: string;
	/**
	 * Script name to build Storybook. Defaults to `"build:storybook"`.
	 * Must accept `--output-dir` pass-through (use `turbo run … --` at root).
	 */
	buildScript?: string;
	/**
	 * Path to the Storybook folder relative to `workingDir`, for TurboSnap.
	 * Tells Chromatic where to find `.storybook/` when the Storybook config
	 * is in a subdirectory. Corresponds to `--storybook-base-dir`.
	 */
	storybookBaseDir?: string;
	/**
	 * Glob patterns of files/dirs that should NOT trigger a TurboSnap bailout
	 * when changed. Useful for ignoring non-UI changes in a monorepo
	 * (e.g. `"./packages/!(ui)/**"` to focus TurboSnap on the UI package).
	 * Corresponds to `--untraced`. Accepts a single glob string or array.
	 */
	untraced?: string | string[];
	/**
	 * Glob patterns of files whose change turns TurboSnap off for that build, so every story is snapshotted. Use it for
	 * what the trace cannot follow, such as a workspace package the stories import from its built `dist/`.
	 * Corresponds to `--externals`. Accepts a single glob string or array.
	 */
	externals?: string | string[];
	/**
	 * Glob patterns matching story files to snapshot. When set, only matching
	 * stories are captured. Corresponds to `--only-story-files`.
	 * Cannot be combined with `onlyStoryNames`.
	 */
	onlyStoryFiles?: string;
	/**
	 * Exit with code 0 even when visual changes are detected, so a build that only waits for review does not fail
	 * the job (Chromatic's own "UI Tests" status tracks the review). The `test:visual` reusable treats an absent
	 * value as `true`; set `false` to fail the job on unreviewed changes. Corresponds to `--exit-zero-on-changes`.
	 */
	exitZeroOnChanges?: boolean;
}

/**
 * A single Storybook app in a deploy workflow config.
 * `name` becomes the sandbox sub-path (`_site/sandbox/<name>/`).
 * `path` is the working directory relative to the repo root; defaults to `"."` (repo root) when omitted.
 */
export interface StorybookDeployProject {
	/** The sub-path under `_site/sandbox/` the Storybook app is published to. */
	name?: string;
	/** The app's working directory relative to the repo root; defaults to `"."`. */
	path?: string;
}

/**
 * Typed `with:` inputs for reusable workflows.
 *
 * `chromatic-projects` (on the `test:visual` task) takes a
 * `ChromaticProjectConfig[]` directly; each entry's `untraced` glob list may
 * be authored as an array and is newline-joined for you.
 *
 * `docs` / `storybook` are high-level deploy shorthand that `holocron setup`
 * translates to `type` / `storybook-projects` before writing the thin caller.
 * They also drive automatic `paths:` derivation so you never need to write
 * `paths:` manually for deploy entries.
 */
export type WorkflowWithConfig = Record<string, unknown> & {
	"chromatic-projects"?: ChromaticProjectConfig[];
	/**
	 * Docs deployment shorthand. `true` uses the org-standard `docs/` directory;
	 * `{ path: "custom" }` uses a custom directory. Both derive a `paths:` entry automatically.
	 */
	docs?: true | { path: string };
	/** Storybook apps to deploy alongside docs. Each entry's `path` is appended to `paths:`. */
	storybook?: StorybookDeployProject[];
};

/**
 * A `tasks` manifest entry in object form. A bare string entry is shorthand
 * for `{ name, ci: true, local: true }`.
 */
export interface TaskEntryConfig {
	/** The task's name. */
	name: string;
	/** Inputs passed to the task's reusable workflow. */
	with?: WorkflowWithConfig;
	/** Path filters for the generated workflow's triggers. */
	paths?: string[];
	/** Linters this task runs. */
	linters?: string[];
	/** Emit a `.github/workflows/<name>.yml` thin caller + include in `holocron run ci`. Default `true`. */
	ci?: boolean;
	/**
	 * Sentinel posts this task's check, so no Actions workflow does (#2263): no thin caller is written, but the task stays
	 * in `holocron run ci` and, with `required: true`, in the `ci` aggregate's expected checks. Default `false`.
	 */
	sentinel?: boolean;
	/**
	 * Write the whole workflow into this repository instead of a thin caller of Holocron's reusable (#3368): the reusable's
	 * jobs with the task's `with:` values filled in, kept in step by `holocron sync` and checked by `probe generated check`.
	 * For a repository outside the `theholocron` organization, where GitHub passes a reusable workflow no secrets (`secrets:
	 * inherit` carries nothing, and the called job's `environment:` secrets arrive empty); the jobs then run here and read
	 * this repository's own secrets and Environments. Default `false`.
	 */
	inline?: boolean;
	/**
	 * The caller's own name (#3375): the file is `<id>.yml` and the workflow is named `<id>`, so one task can have several
	 * callers (a pull request preview for each app of a repository, each with its own `with:`). Lowercase letters, digits and
	 * hyphens; it must differ from every other entry's id and file. Default: the task's own name.
	 */
	id?: string;
	/** Write a `package.json` script + let `holocron run <name>` resolve the task. Default `true`. */
	local?: boolean;
	/** The task's CI check context is a required status check + part of `holocron run ci`'s default run. */
	required?: boolean;
	/**
	 * Per-repo additions to this task's generated `turbo.json` entry —
	 * a separate channel from `with:` (that's the reusable *workflow's*
	 * inputs; this is local turbo cache config, unrelated). No-op for a
	 * task with no turbo fan-out config in the registry. Mirrors
	 * astromech's own `TaskEntry["turbo"]` — kept in sync by hand, since
	 * this package doesn't depend on astromech directly.
	 */
	turbo?: {
		/** Extra env vars turbo hashes into this task's cache key, appended to the registry default. */
		passThroughEnv?: string[];
		/**
		 * Extra input globs appended to the registry default's `inputs`
		 * (holocron#845) — for a package whose layout the registry
		 * default doesn't cover (e.g. a flat-layout package with no
		 * `src/` directory at all).
		 */
		inputs?: string[];
		/** Extra tasks this one waits for, appended to the registry default's `dependsOn` (turbo syntax: `"<package>#<task>"`). */
		dependsOn?: string[];
	};
}

/** A `holocron.config` as a user writes it; `defineConfig` types it. */
export interface HolocronConfig {
	/** Project name. Derived from package.json when absent. */
	name?: string;
	/** A one-line description of the project. */
	description?: string;
	/** Project homepage URL. Synced to package.json#homepage and the GitHub repo's website field by `holocron sync`. */
	homepage?: string;
	/**
	 * Active org name for namespaced keyring lookup. When set, token resolution
	 * tries `<service>.<org>` before the unnamespaced `<service>` fallback, so
	 * a single machine can hold credentials for multiple GitHub orgs without
	 * collision. Overridden by `--org` CLI flag or `HOLOCRON_ORG` env var.
	 */
	org?: string;
	/**
	 * Org canonical domain (e.g. `"theholocron.dev"`). Subdomains are derived
	 * from this — `preview: true` on a deploy workflow resolves the preview base
	 * domain as `preview.<domain>`, giving URLs like `<repo>-pr-<n>.<domain>`.
	 */
	domain?: string;
	/** The organization's issue Types, from `.holocron/org.*` (`OrgConfig.issueTypes`) or set here. */
	issueTypes?: OrgIssueType[];
	/**
	 * Repository identity and metadata. When set, `PluginLoader` injects
	 * `repo.name` into every plugin's `RuntimeContext.repo` so plugins that
	 * need a repo (github, etc.) don't require `--repo` on every invocation.
	 * `--repo` on the command line still overrides.
	 */
	repo?: RepoConfig;
	/** Per-repo switches for the repo-validation checks. */
	repoValidation?: RepoValidationConfig;
	/**
	 * The task manifest — what this repo runs. Each entry is a task name
	 * (backed by a reusable workflow in `theholocron/.github`), or the object
	 * form to pass `with:` inputs. `@theholocron/astromech` reads this as the
	 * single source for `holocron run` / `holocron run ci` / the generated CI
	 * workflows / `package.json` scripts.
	 *
	 * Supported values: the flat task ids of astromech's registry (`test:unit`, `lint:code`, `typecheck`, `build`,
	 * `release`, `deploy`, `deploy-docs`, `deploy-components`, ...; `holocron run --help` lists them) and the workflow-only
	 * ids `label`, `greet`, `mark-stale`, `update-deps` and `annotate`. The old dotted names (`verification.unitTests`, ...)
	 * are no longer accepted.
	 *
	 * `holocron setup` writes `.github/workflows/<name>.yml` for each entry,
	 * calling the corresponding reusable workflow in `theholocron/.github`.
	 * Files are overwritten on each run — they are generated artifacts.
	 *
	 * ### deploy / deploy-docs / deploy-components
	 * `deploy` uses `docs` and/or `storybook` in `with:` — setup
	 * derives `paths:` automatically. `docs: true` uses the org-standard
	 * `docs/` directory; `docs: { path: "custom" }` overrides it.
	 * `deploy-docs` / `deploy-components` are the same underlying
	 * mechanism, each dedicated to exactly one type — they imply the
	 * corresponding shorthand, so a repo using them never has to spell out
	 * `docs: true` / `storybook: […]` itself.
	 *
	 * ```ts
	 * // Docs only (standard layout)
	 * { name: "deploy", with: { docs: true } }
	 * // …or equivalently, the dedicated task:
	 * "deploy-docs"
	 *
	 * // Docs + monorepo storybooks
	 * {
	 *   name: "deploy",
	 *   with: {
	 *     docs: true,
	 *     storybook: [
	 *       { name: "web", path: "apps/web" },
	 *       { name: "ui", path: "packages/ui" },
	 *     ],
	 *   },
	 * }
	 *
	 * // Non-standard docs location
	 * { name: "deploy", with: { docs: { path: "packages/site" } } }
	 * ```
	 *
	 * ### test:visual
	 * Its own task, not a `test:unit` sub-job (holocron#394/#1062)
	 * — GitHub evaluates a job's `if:` before expanding its `strategy.matrix`,
	 * so no `chromatic-projects` default can make a *disabled* Chromatic job
	 * disappear from PR checks; only not generating the job at all does. Omit
	 * this task entirely for a repo that doesn't use Chromatic — no workflow,
	 * no job, no check, not even a skipped one.
	 *
	 * For a single-project repo, use a `CHROMATIC_PROJECT_TOKEN` repository
	 * secret with `tokenName: "default"`:
	 * ```ts
	 * {
	 *   name: "test:visual",
	 *   with: { "chromatic-projects": [{ tokenName: "default", workingDir: "." }] },
	 * }
	 * ```
	 *
	 * For monorepos with multiple Storybooks, list one entry per project:
	 * ```ts
	 * {
	 *   name: "test:visual",
	 *   with: {
	 *     "chromatic-projects": [
	 *       { tokenName: "WEB", workingDir: "apps/web" },
	 *       { tokenName: "UI",  workingDir: "packages/ui" },
	 *     ],
	 *   },
	 * }
	 * ```
	 * Each `tokenName` maps to a repository secret named
	 * `CHROMATIC_PROJECT_TOKEN_<TOKENNAME>`.
	 *
	 * @example
	 * ["lint:code", { "name": "release", "with": { "run-build": false } }]
	 * { "name": "deploy", "with": { "docs": true } }
	 */
	tasks?: Array<string | TaskEntryConfig>;
	/**
	 * Opt out of `holocron sync`'s `package.json` script writes. Default `true`.
	 */
	syncScripts?: boolean;
	/**
	 * The command the synced `"holocron"` `package.json` script runs. Default
	 * `"holocron"` (the installed bin). This repo overrides it to run its own
	 * build (`"node cli/cli/dist/cli.mjs"`).
	 */
	holocronScript?: string;
	/**
	 * Required status-check contexts not backed by a `required` task (codecov
	 * gates, the bundle-build check, …). `holocron setup` appends these to the
	 * task-derived list from `astromech.requiredChecks()`.
	 */
	extraRequiredChecks?: string[];
	/**
	 * Settings of the repo's CI as a whole. `ci.aggregate` (`"actions"`, the default, or `"sentinel"`) says who posts the
	 * required `ci / Required checks`: with `"sentinel"` no `ci.ci.yml` caller and no `ci.yml` reusable are generated,
	 * because Sentinel posts the check for a commit whose own config says so (spec `process-sentinel-posts-ci`, SPEC-0099).
	 * Flip it in one pull request, after Sentinel's shadow agrees with the Actions aggregate (`holocron doctor ci --shadow`).
	 */
	ci?: CiConfig;
	/**
	 * Git hooks `holocron setup` installs. `true` / `{ prePush: true }` writes
	 * `.husky/pre-push` (runs `holocron run ci` before every push); `false` /
	 * `{ prePush: false }` opts out. Omitted → on for `protection: "strict"`,
	 * off otherwise. `--hooks` / `--no-hooks` on `holocron setup` override.
	 */
	hooks?: boolean | { prePush?: boolean };
	/** Which provider backs each capability. */
	providers: RawProvidersConfig;
	/** Applications in the repo. */
	apps?: AppConfig[];
	/** Settings for `holocron doctor`. */
	doctor?: DoctorConfig;
	/**
	 * Agent runtime that determines where skills are installed by `holocron setup`.
	 * Skills are installed to `.agents/skills/<name>/` (canonical) with a
	 * relative symlink at the agent-specific path:
	 * - `"claude"` → `.claude/skills/<name>` → `../../.agents/skills/<name>`
	 * - `"codex"` | `"gemini"` → logged as unsupported; skipped gracefully.
	 *
	 * A name, or a name with options in the form providers use: `["claude", { dcg: true }]`. `dcg: true` makes `setup` and
	 * `sync` merge a `PreToolUse` hook that runs the destructive command guard into `.claude/settings.json`, and
	 * `probe generated check` fails when it is missing. With no options nothing is written.
	 */
	agent?: AgentName | [AgentName, AgentOptions];
	/**
	 * Skill names from `@theholocron/skills` to install during `holocron setup`.
	 * Installed paths are gitignored and managed by setup — do not commit them.
	 *
	 * @example
	 * ["git-safety", "pr-workflow", "commit-standards"]
	 */
	skills?: string[];
	/**
	 * GitHub Pages configuration. When present, `holocron setup` calls the
	 * Pages API using `HOLOCRON_DEPLOY_TOKEN` (requires `pages:write` + `repo` scope).
	 * When absent, Pages is left as-is.
	 *
	 * @example
	 * { build: "workflow", domain: "docs.theholocron.dev", https: true }
	 */
	docs?: DocsConfig;
	/**
	 * Environment variable namespace configuration.
	 * Declares the prefix(es) this project uses for its env vars so that
	 * tooling can generate `.env.example`, validate required vars, and
	 * produce accurate documentation without hard-coding prefix strings.
	 *
	 * @example
	 * { namespaces: ["HOLOCRON", "MY_CLI"] }
	 */
	env?: EnvConfig;
	/**
	 * Which environment the `credentials` providers (`providers.credentials`) read this machine's tokens from.
	 * The default for every provider; one provider can name its own with an `environment` option in its
	 * `providers.credentials` entry, which wins. The plugin never stores the name: the CLI passes it to `read`.
	 * Each provider needs one or the other when `providers.credentials` is set.
	 *
	 * @example
	 * { environment: "Demo" }
	 */
	credentials?: CredentialsConfig;
	/**
	 * How `holocron dev` runs this directory's application locally behind a development tunnel: the vault
	 * environment its variables come from, the tunnel's name and hostname, the port and the command. Every field is
	 * optional here and can be given as a flag instead (a flag wins); `holocron dev` says which one is missing.
	 *
	 * @example
	 * { environment: "acme/app - dev", tunnel: { name: "sentinel-dev", hostname: "sentinel-dev.theholocron.dev" } }
	 */
	dev?: DevConfig;
	/**
	 * The registered GitHub App instances `holocron doctor github-app` checks: GitHub cannot change an existing App's
	 * permissions or event subscriptions, so each instance is changed by hand and compared with its manifest here.
	 *
	 * @example
	 * [{ name: "Sentinel", manifest: "apps/sentinel/github-app.manifest.json", environment: "Sentinel" }]
	 */
	githubApps?: GitHubAppConfig[];
	/**
	 * The state that files an idea as an issue, for `holocron sync ideas`. Where the ideas are kept is
	 * `providers.ideas`; the older `ideas.dir` is deprecated and still read when `providers.ideas` is absent.
	 *
	 * @example
	 * { states: { file: "in-progress" } }
	 */
	ideas?: IdeasConfig;
	/**
	 * Structured-logging config. Only the level belongs here — Axiom
	 * credentials come from env vars, never a committed file.
	 *
	 * @example
	 * { level: "debug" }
	 */
	log?: LogConfig;
	/**
	 * CLI self-telemetry override layer. Env var (`HOLOCRON_TELEMETRY=false`)
	 * still wins; this is the committed way to opt a repo out or drop usage
	 * analytics while keeping error reporting.
	 *
	 * @example
	 * { enabled: false }
	 * { analytics: "none" }
	 */
	telemetry?: TelemetryConfig;
	/**
	 * Notification settings that are not a provider's: `commandLog` sets whether a command run is posted to Discord.
	 *
	 * @example
	 * { commandLog: "all" }
	 */
	notifications?: NotificationsConfig;
	/**
	 * ESLint bundle option overrides that Sentinel's centralized static-
	 * analysis check (holocron#849) can't otherwise see. Bucket 1 checks
	 * never read a PR's own committed files for config — this is the
	 * declared source of truth Sentinel reads instead, so its check stays
	 * in sync with what each package's own `eslint.config.ts` already
	 * enforces locally and in CI.
	 */
	eslint?: EslintConfig;
	/**
	 * The pages `holocron screenshot` captures, by app (spec `tool-screenshot-command`). Each page names the
	 * `<name>.screenshot.png` committed beside the source it shows.
	 *
	 * @example
	 * { screenshots: { apps: { web: { pages: [{ file: "apps/web/app/login/login.screenshot.png", path: "/login" }] } } } }
	 */
	screenshots?: ScreenshotsConfig;
}

/**
 * Repo-root-relative directories treated as browser-targeted for eslint's
 * node-builtins compatibility checks — mirrors
 * `@theholocron/eslint-config`'s `library({ browserPackages })` option.
 * Only needed for a package whose own `eslint.config.ts` already declares
 * `browserPackages` (a deliberate outlier, not the norm — see that
 * package's own config file for why).
 *
 * @example
 * { browserPackages: ["packages/github-client/src/app-auth"] }
 */
export interface EslintConfig {
	/** Repo-root-relative directories treated as browser-targeted. */
	browserPackages?: string[];
}

// ───────────────────────────────────────────────────────────────────────
// Resolved config (what the runtime sees after parsing)
// ───────────────────────────────────────────────────────────────────────

/** A provider with its plugin package resolved. */
export interface ResolvedTuple {
	/** The provider's short name, e.g. `github`. */
	provider: string;
	/** Resolved package name (`@theholocron/holocron-plugin-<provider>` for short refs). */
	packageName: string;
	/** Options passed to the plugin. */
	options: ProviderOptions;
}

/** A capability's resolved entry: one provider, or a list of providers. */
export type ResolvedProviderEntry =
	{ cardinality: "single"; tuple: ResolvedTuple } | { cardinality: "many"; tuples: ResolvedTuple[] };

/** Resolved entries by capability. */
export type ResolvedProvidersConfig = Partial<Record<CapabilityKey, ResolvedProviderEntry>>;

/** A `holocron.config` after `resolveConfig`: defaults applied and provider entries resolved. */
export interface ResolvedHolocronConfig {
	/** Project name. */
	name: string;
	/** A one-line description of the project. */
	description?: string;
	/** Project homepage URL. */
	homepage?: string;
	/** Org name. */
	org?: string;
	/** Org canonical domain. */
	domain?: string;
	/** The organization's issue Types. */
	issueTypes?: OrgIssueType[];
	/** Repository settings. */
	repo?: RepoConfig;
	/** Which repo-wide checks this repo turns on (`docsCoverage`), validated by `resolveConfig`. */
	repoValidation?: RepoValidationConfig;
	/** The task manifest. */
	tasks?: Array<string | TaskEntryConfig>;
	/** Whether to sync the generated `package.json` scripts. */
	syncScripts?: boolean;
	/** The script used to invoke the `holocron` binary. */
	holocronScript?: string;
	/** Required status checks not backed by a task. */
	extraRequiredChecks?: string[];
	/** Who posts the `ci / Required checks` check (`ci.aggregate`); not set means the Actions poller. */
	ci?: CiConfig;
	/** Git hooks `holocron setup` installs. */
	hooks?: boolean | { prePush?: boolean };
	/** Resolved provider entries by capability. */
	providers: ResolvedProvidersConfig;
	/** Applications in the repo; empty when none are declared. */
	apps: AppConfig[];
	/** Settings for `holocron doctor`; empty when none are declared. */
	doctor: DoctorConfig;
	/** The agent runtime skills are installed for (the name, whichever form `agent` was written in). */
	agent?: AgentName;
	/** The options given with the agent, when it was written as `[name, options]`. */
	agentOptions?: AgentOptions;
	/** Names of the agent skills to install. */
	skills?: string[];
	/** Resolved Pages config. `build` is guaranteed present when this field exists. */
	docs?: PagesConfig;
	/** Environment-variable settings. */
	env?: EnvConfig;
	/** The environment the `credentials` providers read, validated by `resolveConfig`. */
	credentials?: CredentialsConfig;
	/** How `holocron dev` runs the application, validated by `resolveConfig`. */
	dev?: DevConfig;
	/** The GitHub App instances `doctor github-app` checks, validated by `resolveConfig`. */
	githubApps?: GitHubAppConfig[];
	/** The idea notes folder and filing state, validated by `resolveConfig`. */
	ideas?: IdeasConfig;
	/** Logging settings. */
	log?: LogConfig;
	/** Telemetry settings. */
	telemetry?: TelemetryConfig;
	/** Notification settings that are not a provider's (`commandLog`), validated by `resolveConfig`. */
	notifications?: NotificationsConfig;
	/** ESLint settings. */
	eslint?: EslintConfig;
	/** The pages `holocron screenshot` captures, validated by `resolveConfig`. */
	screenshots?: ScreenshotsConfig;
}
