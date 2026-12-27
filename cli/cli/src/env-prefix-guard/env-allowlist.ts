/**
 * Bare environment variable names source may read without the `HOLOCRON_` prefix (#1864). A name is here because a
 * third party reads it itself (group 2 of `docs/src/content/docs/environment-variables.mdx`), so the bare name is the
 * contract, or because its move to the prefix is deferred (the list below). Add a name only for one of those reasons;
 * a name Holocron chooses is read through `holocronEnv()` or `resolveValue(names, env, { prefix })`.
 */
export const THIRD_PARTY_ENV_NAMES: ReadonlySet<string> = new Set([
	"CI",
	// What Codecov's own uploader reads; the vite-config preset falls back to it after `HOLOCRON_CODECOV_UPLOAD_TOKEN`.
	// It cannot go through `holocronEnv()`, which would also read the prefixed name of a different credential.
	"CODECOV_TOKEN",
	// The secret a Vercel project's Deployment Protection Bypass is configured with; `fetchSpecToFile` (astromech) sends it
	// as `x-vercel-protection-bypass` to a live spec URL. A consuming repo names it, so it has no Holocron prefix.
	"VERCEL_AUTOMATION_BYPASS_SECRET",
	// Set in the processes Claude Code, Codex and Gemini CLI start; `detectActor()` reads only whether one is present.
	"CLAUDECODE",
	"CODEX_SANDBOX",
	"GEMINI_CLI",
	// What Vercel sends as `Authorization: Bearer <value>` on a cron call when the project has the variable; Sentinel's `/api/scheduled` checks it.
	"CRON_SECRET",
	"DEBUG",
	// Read bare by `components/bootstrap`, a published library that does not depend on the CLI (see `NEXT_PUBLIC_ENVIRONMENT`).
	"ENVIRONMENT",
	// A convention many tools set for their own reasons; `environment.get()` reads it only after the Holocron names.
	"ENV",
	"GH_TOKEN",
	// Set by GitHub Actions; a local scan:secrets scans only what git contains, CI the whole checkout (#3292).
	"GITHUB_ACTIONS",
	"GITHUB_EVENT_NAME",
	// The file GitHub Actions names for a step's outputs; `upload coverage` appends `uploaded=<n>` to it.
	"GITHUB_OUTPUT",
	"GITHUB_REF_NAME",
	// The id GitHub Actions gives a run; the logger binds it as `github_run_id` in CI (`logBase()`).
	"GITHUB_RUN_ID",
	// The file GitHub Actions names for a job's Markdown summary; `publish package` appends the packages that did not publish.
	"GITHUB_STEP_SUMMARY",
	"GITHUB_TOKEN",
	"NO_UPDATE_NOTIFIER",
	// The XDG Base Directory variable for the cache folder; the Apple plugin puts a build's products under it when it is set.
	"XDG_CACHE_HOME",
	// Next inlines `NEXT_PUBLIC_*` itself; the bootstrap demo (`components/bootstrap`) reads its environment from it, then `NODE_ENV`, then `ENVIRONMENT`.
	"NEXT_PUBLIC_ENVIRONMENT",
	"NODE_ENV",
	"NPM_TOKEN",
	// What the 1Password CLI reads to sign in as a Service Account. `start agent` sets it in its own process for one read
	// of the `agent` Environment and takes it out again; the agent's process is never given it.
	"OP_SERVICE_ACCOUNT_TOKEN",
	"PATH",
	"PATHEXT",
	// Where the icons generator (`icons/symbolset-icons`) finds the licensed Symbolset download; a name of that package, not Holocron's.
	"SYMBOLSET_SOURCE",
	// The user's login shell, set by the system; the Council plugin reads it as a fallback (apps/council).
	"SHELL",
	"TURBO_HASH",
	"TURBO_SCM_BASE",
]);

/**
 * Group 1 names whose move to the prefix is deferred. Only `RELEASE_GROUP` is left: the root `release.config.ts` reads it
 * raw on purpose (semantic-release loads it before a build) and each consumer repo's own release config reads it, so it
 * moves with the eight `*-template` repos. `ENVIRONMENT`, `AXIOM_ORG` and the GitHub App bindings (`SENTINEL_GITHUB_APP_ID`,
 * `SENTINEL_GITHUB_APP_PRIVATE_KEY`) have moved: they are read prefixed first, with the bare name as the fallback.
 */
export const DEFERRED_ENV_NAMES: ReadonlySet<string> = new Set(["RELEASE_GROUP"]);

/**
 * The bare names of group 1 of `docs/src/content/docs/environment-variables.mdx`: Holocron's own variables, read as
 * `HOLOCRON_<NAME>` and then `<NAME>`. `scanPrefixedOnlyReads()` fails a source file that reads one of them in its
 * prefixed spelling only, because that drops the bare fallback. `RELEASE_GROUP` is left out (deferred, read bare), and
 * the `GOOGLE_*` names are not listed one by one: google-client reads them through the prefix helper.
 */
export const GROUP_ONE_ENV_NAMES: ReadonlySet<string> = new Set([
	"AXIOM_DATASET",
	"AXIOM_ORG",
	"BASE_SHA",
	"CLOUDFLARE_ACCOUNT_ID",
	"ENVIRONMENT",
	"IDEAS_DIR",
	"PORT",
	"POSTHOG_HOST",
	"POSTHOG_PROJECT_TOKEN",
	"PR_BODY",
	"PR_TITLE",
	"SENTRY_DSN",
	"VERCEL_PROTECTION_BYPASS_SECRET",
	"VERCEL_TEAM_ID",
]);
