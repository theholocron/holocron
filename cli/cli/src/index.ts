export * from "./auth/index.js";
export type {
	PermissionRule,
	PluginToken,
	TokenExpectation,
	TokenRotation,
	VerifyTokenFailure,
	VerifyTokenResult,
	VerifyTokenSuccess,
} from "./commands/auth/index.js";
// What `holocron sync` writes to `codecov.yml`, by name, for a coverage provider's `checkRepo()` (#2167).
export * from "./commands/coverage-expectations/index.js";
export * from "./commands/notifications-reaction/index.js";
export * from "./commands/notifications-sync-roles/public.js";
// Sentinel's board handler reads `providers.projects` and the built-in templates the way `reconcile project` does (#2388).
export * from "./commands/project/plan-pull-request-status/index.js";
export * from "./commands/project/plan-reconcile/index.js";
export * from "./commands/project/project-options/index.js";
export { BUILTIN_TEMPLATES } from "./commands/project/templates/builtin-templates/index.js";
export * from "./commands/setup/derived-properties/index.js";
export { CANONICAL_LABELS } from "./commands/setup/labels.js";
// The one rule for "the required checks of a commit are green" (astromech's, spec `tech-checks-without-aggregate`), for
// a provider that answers `Source.getPullRequestChecks()` with no aggregate (#2755).
export type {
	RequiredChecksFailure,
	RequiredChecksInput,
	RequiredChecksState,
	RequiredChecksVerdict,
} from "@theholocron/astromech";
export { AGGREGATE_CHECK_NAME, AGGREGATE_SHADOW_CHECK_NAME, requiredChecksVerdict } from "@theholocron/astromech";
// The list of required checks a repo's ruleset or config gives, and the ruleset's name, for Sentinel's board and feed
// in a repo with no aggregate (#2757); the CLI's `resolveRequiredChecks()` reads the same two.
export { RULESET_NAME } from "./commands/setup/branch-protection.js";
export { configRequiredContexts, requiredFromContexts } from "./required-checks/index.js";
// The one mapping from changed folders and title scopes to `area:<name>` labels (spec `tech-github-area-labels`, #2430),
// for Sentinel's area labeling and the backfill probe.
export * from "./area-labels/index.js";
// What a pull request's post in the PR forum must look like (tag, title, first message), one function for Sentinel's feed
// and `holocron sync prs` (#2853).
export type { EnvironmentLayer } from "./credentials-environments/index.js";
export * from "./pull-request-post/index.js";
// `tokenExpectations()` is the one reader of what a plugin's tokens declare (`PluginToken.expect`), for the token
// probes, the doctor and the docs check (#2149).
export * from "./commands/forbidden-token-layers/index.js";
export * from "./commands/token-expectations/index.js";
// How old or how near expiry a token is, as probe rows, for any provider's token probe (#2157).
export * from "./commands/token-rotation/index.js";
// A provider's `whoami` (who its token is, when it expires, what it may do) built from its `verifyToken` and `tokens` (#2682).
export * from "./commands/whoami-action/index.js";
// The 1Password plugin's `export-environment` probe resolves a layer word and decides where secrets may be written
// with the same pieces `sync secrets` and `export tokens` use.
export type { AuthExportOutKind } from "./commands/auth-export/auth-export.type.js";
export { stdoutKind } from "./commands/auth-export/stdout-kind/index.js";
export { resolveEnvironmentId } from "./commands/secrets-sync/resolve-environment-id/index.js";
// The private directory every command that writes a secret-bearing file shares (#2078).
export * from "./config/compose/index.js";
export * from "./config/config/index.js";
export * from "./config/config-system.js";
export { ignoreAdvice, PRIVATE_CREDENTIALS_FILE, resolveCredentialsFile } from "./private-dir/index.js";
// Sentinel loads a repo's `.holocron/` from the GitHub API and applies it with the same rules `loadConfig` uses.
export * from "./config/load-config/holocron-areas/index.js";
export * from "./config/load-config/place-areas/index.js";
// The Vercel plugin checks a `previewDomain` pattern when it loads, with the rule the deploy and the cleanup use.
export { previewDomainPattern } from "./commands/preview-domain-pattern/index.js";
export * from "./plugin/capabilities/index.js";
export * from "./plugin/issues-provider/index.js";
export type * from "./plugin/mint-token/index.js";
export * from "./plugin/probes/index.js";
export type * from "./plugin/provider-actions/index.js";
export type * from "./plugin/revoke-token/index.js";
export type * from "./plugin/token-id/index.js";
export type * from "./plugin/usage/index.js";
// Plugins build their REST clients with the shared HTTP primitives; `plugin-create` scaffolds import them from here.
export {
	createRestClient,
	type RequestOptions,
	type RestClient,
	type RestClientConfig,
} from "@theholocron/http-client";
