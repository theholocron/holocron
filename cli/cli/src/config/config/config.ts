import { ConfigError } from "@theholocron/kyber/config";
import { resolvePluginPackage as resolvePackage } from "@theholocron/kyber/plugins";

import { derivesEnvironment } from "../../credentials-environments/derives-environment/index.js";
import {
	type CapabilityKey,
	CARDINALITY,
	type PagesConfig,
	REQUIRED_CAPABILITIES,
	type TeamEntry,
	type TeamPermission,
} from "../../plugin/capabilities/index.js";
import { splitAgent } from "../split-agent/index.js";
import { validateApps } from "../validate-apps/index.js";
import { validateCommandLog } from "../validate-command-log/index.js";
import { validateCommandThreads } from "../validate-command-threads/index.js";
import { validateEnvironmentChoice } from "../validate-environment-choice/index.js";
import { validateFlags } from "../validate-flags/index.js";
import { validateIssueTypes } from "../validate-issue-types/index.js";
import { validateNotificationsWorkflow } from "../validate-notifications-workflow/index.js";
import { validateRepoDependabot } from "../validate-repo-dependabot/index.js";
import { validateRepoEnvironments } from "../validate-repo-environments/index.js";
import { validateRepoLabels } from "../validate-repo-labels/index.js";
import { validateRepoPrettier } from "../validate-repo-prettier/index.js";
import { validateRepoProtectedBranches } from "../validate-repo-protected-branches/index.js";
import { validateRepoRuleset } from "../validate-repo-ruleset/index.js";
import { validateRepoViews } from "../validate-repo-views/index.js";
import { validateRequiredChecks } from "../validate-required-checks/index.js";
import { validateScreenshots } from "../validate-screenshots/index.js";
import { validateSecretsDeploy } from "../validate-secrets-deploy/index.js";
import { validateSecretsExpires } from "../validate-secrets-expires/index.js";
import { validateSecretsGrant } from "../validate-secrets-grant/index.js";
import { validateSecretsSync } from "../validate-secrets-sync/index.js";
import { validateVariablesSync } from "../validate-variables-sync/index.js";
import type {
	CredentialsConfig,
	DevConfig,
	GitHubAppConfig,
	HolocronConfig,
	IdeasConfig,
	ProviderOptions,
	RawProviderEntry,
	ResolvedHolocronConfig,
	ResolvedProviderEntry,
	ResolvedProvidersConfig,
	ResolvedTuple,
} from "./config.type.js";

export type { PagesConfig, TeamEntry, TeamPermission };

// ───────────────────────────────────────────────────────────────────────
// Errors
// ───────────────────────────────────────────────────────────────────────

export { ConfigError };

// ───────────────────────────────────────────────────────────────────────
// Helpers
// ───────────────────────────────────────────────────────────────────────

const PLUGIN_PREFIX = "@theholocron/holocron-plugin-";
const COMMUNITY_PREFIX = "holocron-plugin-";

/**
 * Resolve `"github"` → `"@theholocron/holocron-plugin-github"`.
 * Fully-qualified names (scoped or not) are honored verbatim, which
 * is how third-party plugins published outside the org work.
 */
export function resolvePluginPackage(provider: string): string {
	if (!provider) throw new ConfigError("provider name is empty");
	return resolvePackage(provider, PLUGIN_PREFIX, COMMUNITY_PREFIX);
}

/** A bare `[provider, options]` tuple, with both elements present? */
function isOptionsTuple(value: unknown): value is [string, ProviderOptions] {
	if (!Array.isArray(value)) return false;
	if (value.length !== 2) return false;
	if (typeof value[0] !== "string") return false;
	const opt: unknown = value[1];
	return typeof opt === "object" && opt !== null && !Array.isArray(opt);
}

function normalizeEntry(entry: string | [string, ProviderOptions]): ResolvedTuple {
	if (typeof entry === "string") {
		return { provider: entry, packageName: resolvePluginPackage(entry), options: {} };
	}
	const [provider, options] = entry;
	return { provider, packageName: resolvePluginPackage(provider), options };
}

// ───────────────────────────────────────────────────────────────────────
// Parse / resolve
// ───────────────────────────────────────────────────────────────────────

/** Resolves one capability's raw provider entry into single or multiple resolved tuples, checking it against the capability's cardinality. */
export function resolveEntry(key: CapabilityKey, raw: RawProviderEntry): ResolvedProviderEntry {
	const cardinality = CARDINALITY[key];

	// Single short form: "github"
	if (typeof raw === "string") {
		if (cardinality === "many") {
			throw new ConfigError(`\`${key}\` accepts multiple providers; wrap a single one in an array: ["${raw}"]`);
		}
		return { cardinality: "single", tuple: normalizeEntry(raw) };
	}

	if (!Array.isArray(raw)) {
		throw new ConfigError(`\`${key}\` entry must be a string or array, got ${typeof raw}`);
	}

	// Single options tuple: ["vercel", { team: "rando" }]
	if (isOptionsTuple(raw)) {
		if (cardinality === "many") {
			// Same shape, but cardinality forces multi — promote to one-element list
			return { cardinality: "many", tuples: [normalizeEntry(raw)] };
		}
		return { cardinality: "single", tuple: normalizeEntry(raw) };
	}

	// Multi list — array of strings, tuples, or a mix
	if (cardinality === "single") {
		throw new ConfigError(
			`\`${key}\` accepts exactly one provider; got a multi-provider list with ${raw.length} entries`
		);
	}

	const tuples = raw.map((entry, idx) => {
		if (typeof entry === "string") return normalizeEntry(entry);
		if (isOptionsTuple(entry)) return normalizeEntry(entry);
		throw new ConfigError(`\`${key}[${idx}]\` must be a provider string or [provider, options] tuple`);
	});

	return { cardinality: "many", tuples };
}

/** A DNS hostname of at least two labels: no scheme, port, path or space. */
const HOSTNAME = /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

/** Throws a {@link ConfigError} naming the first thing wrong with the `githubApps` list. */
function validateGitHubApps(apps: GitHubAppConfig[]): void {
	if (!Array.isArray(apps)) throw new ConfigError("`githubApps` must be a list of { name, manifest, environment }");
	apps.forEach((app, idx) => {
		for (const key of ["name", "manifest"] as const) {
			const value: unknown = app?.[key];
			if (typeof value !== "string" || value.trim() === "") {
				throw new ConfigError(`\`githubApps[${idx}].${key}\` must be a non-empty string`);
			}
		}
		for (const key of ["app", "label"] as const) {
			const value: unknown = app?.[key];
			if (value !== undefined && (typeof value !== "string" || value.trim() === "")) {
				throw new ConfigError(`\`githubApps[${idx}].${key}\` must be a non-empty string`);
			}
		}
		validateEnvironmentChoice(app, `\`githubApps[${idx}]\``);
	});
}

/** Throws a {@link ConfigError} naming the first thing wrong with the `ideas` block. */
function validateIdeas(ideas: IdeasConfig): void {
	const nonEmpty = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";
	const isObject = (value: unknown): boolean => typeof value === "object" && value !== null && !Array.isArray(value);
	if (!isObject(ideas)) throw new ConfigError("`ideas` must be an object: { states?, dir? (deprecated) }");
	if (ideas.dir !== undefined && !nonEmpty(ideas.dir))
		throw new ConfigError("`ideas.dir` must be the path of the notes folder, got an empty value");
	if (ideas.states !== undefined) {
		if (!isObject(ideas.states)) throw new ConfigError("`ideas.states` must be an object: { file? }");
		if (ideas.states.file !== undefined && !nonEmpty(ideas.states.file)) {
			throw new ConfigError("`ideas.states.file` must be a state name, got an empty value");
		}
	}
}

/** Throws a {@link ConfigError} naming the first thing wrong with the `dev` block. */
function validateDev(dev: DevConfig): void {
	const nonEmpty = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";
	validateEnvironmentChoice(dev, "`dev`", false);
	if (dev.tunnel !== undefined) {
		if (!nonEmpty(dev.tunnel.name)) throw new ConfigError("`dev.tunnel.name` must be a name, got an empty value");
		if (typeof dev.tunnel.hostname !== "string" || !HOSTNAME.test(dev.tunnel.hostname)) {
			throw new ConfigError(
				`\`dev.tunnel.hostname\` must be a hostname such as sentinel-dev.example.dev (no scheme or path), got ${JSON.stringify(dev.tunnel.hostname)}`
			);
		}
	}
	if (dev.port !== undefined && !(Number.isInteger(dev.port) && dev.port >= 1 && dev.port <= 65535)) {
		throw new ConfigError(`\`dev.port\` must be a port from 1 to 65535, got ${JSON.stringify(dev.port)}`);
	}
	if (
		dev.command !== undefined &&
		!(Array.isArray(dev.command) && dev.command.length > 0 && dev.command.every(nonEmpty))
	) {
		throw new ConfigError('`dev.command` must be the program and its arguments, e.g. ["pnpm", "run", "serve"]');
	}
	if (dev.suspendWhenIdle !== undefined && typeof dev.suspendWhenIdle !== "boolean") {
		throw new ConfigError(
			`\`dev.suspendWhenIdle\` must be true or false, got ${JSON.stringify(dev.suspendWhenIdle)}`
		);
	}
	if (dev.serve !== undefined) {
		const { serve } = dev;
		if (!nonEmpty(serve.handler)) {
			throw new ConfigError("`dev.serve.handler` must be the path of the module that exports the handler");
		}
		if (serve.export !== undefined && !nonEmpty(serve.export)) {
			throw new ConfigError("`dev.serve.export` must be the name of the handler's export, got an empty value");
		}
		if (serve.required !== undefined && !(Array.isArray(serve.required) && serve.required.every(nonEmpty))) {
			throw new ConfigError("`dev.serve.required` must be a list of variable names");
		}
		if (serve.logging !== undefined && !(nonEmpty(serve.logging.tokenVar) && nonEmpty(serve.logging.datasetVar))) {
			throw new ConfigError("`dev.serve.logging` needs a `tokenVar` and a `datasetVar`, both variable names");
		}
	}
}

/** Throws a {@link ConfigError} when the `vault` entry's options name an Environment two ways, or a `layer` that is no layer word. */
function validateVaultLayer(entry: ResolvedProviderEntry | undefined): void {
	if (entry?.cardinality !== "single") return;
	validateEnvironmentChoice(entry.tuple.options, "the `vault` provider's options", false);
}

/** The values `repoValidation.docsCoverage` accepts. */
const DOCS_COVERAGE_MODES: readonly string[] = ["off", "warn", "required"];

/** The values `ci.circleci.mode` accepts. */
const CIRCLECI_MODES: readonly string[] = ["fallback", "side-by-side", "primary"];

/** Throws a {@link ConfigError} when `ci.circleci` is not an object, its `mode` is unknown, or a list or text setting has the wrong type. */
function validateCircleci(circleci: unknown): void {
	if (circleci === undefined) return;
	if (typeof circleci !== "object" || circleci === null || Array.isArray(circleci)) {
		throw new ConfigError(`\`ci.circleci\` must be an object, got ${JSON.stringify(circleci)}`);
	}
	const { mode, tasks, backupTasks, prepare, image, resourceClass, report, aggregateStatuses } = circleci as Record<
		string,
		unknown
	>;
	if (aggregateStatuses !== undefined && typeof aggregateStatuses !== "boolean") {
		throw new ConfigError(
			`\`ci.circleci.aggregateStatuses\` must be true or false, got ${JSON.stringify(aggregateStatuses)}`
		);
	}
	if (mode !== undefined && !CIRCLECI_MODES.includes(mode as string)) {
		throw new ConfigError(
			`\`ci.circleci.mode\` must be one of ${CIRCLECI_MODES.map((m) => `"${m}"`).join(", ")}, got ${JSON.stringify(mode)}`
		);
	}
	for (const [key, list] of [
		["tasks", tasks],
		["backupTasks", backupTasks],
		["prepare", prepare],
	] as const) {
		if (list !== undefined && (!Array.isArray(list) || list.some((item) => typeof item !== "string"))) {
			throw new ConfigError(`\`ci.circleci.${key}\` must be a list of strings, got ${JSON.stringify(list)}`);
		}
	}
	if (backupTasks !== undefined && mode !== "side-by-side") {
		throw new ConfigError(
			'`ci.circleci.backupTasks` needs `ci.circleci.mode: "side-by-side"`: only it has a backup run'
		);
	}
	for (const [key, text] of [
		["image", image],
		["resourceClass", resourceClass],
	] as const) {
		if (text !== undefined && (typeof text !== "string" || text.trim() === "")) {
			throw new ConfigError(`\`ci.circleci.${key}\` must be a non-empty string, got ${JSON.stringify(text)}`);
		}
	}
	if (report !== undefined && typeof report !== "boolean") {
		throw new ConfigError(`\`ci.circleci.report\` must be true or false, got ${JSON.stringify(report)}`);
	}
}

/** The values `ci.aggregate` accepts. */
const CI_AGGREGATE_POSTERS: readonly string[] = ["actions", "sentinel", "none"];

/**
 * The environment a `credentials` provider reads: its own `environment` option when it has one, else the shared
 * `credentials.environment`, else `undefined`. The option lets each of several providers name its own (a 1Password
 * Environment and an AWS secret are not called the same thing) without the plugin storing the name.
 */
export function credentialsEnvironment(
	tuple: ResolvedTuple,
	config: { credentials?: CredentialsConfig }
): string | undefined {
	const own = tuple.options.environment;
	return typeof own === "string" && own.trim() !== "" ? own : config.credentials?.environment;
}

/** Validates a raw `holocron.config` and resolves its provider entries; throws `ConfigError` when `name` or `providers` is missing or an entry is malformed. */
export function resolveConfig(raw: HolocronConfig): ResolvedHolocronConfig {
	if (!raw.name) {
		throw new ConfigError("`name` is required");
	}
	if (!raw.providers || typeof raw.providers !== "object") {
		throw new ConfigError("`providers` block is required");
	}

	const providers: ResolvedProvidersConfig = {};
	for (const [key, entry] of Object.entries(raw.providers)) {
		if (entry === undefined) continue;
		providers[key as CapabilityKey] = resolveEntry(key as CapabilityKey, entry);
	}

	for (const required of REQUIRED_CAPABILITIES) {
		if (!providers[required]) {
			throw new ConfigError(`required capability \`${required}\` is missing from providers`);
		}
	}

	// Validate docs and narrow build to required
	let docs: PagesConfig | undefined;
	if (raw.docs !== undefined) {
		if (!raw.docs.build) {
			throw new ConfigError("`docs.build` is required when `docs` is set");
		}
		docs = raw.docs as PagesConfig;
	}

	const docsCoverage = raw.repoValidation?.docsCoverage;
	if (docsCoverage !== undefined && !DOCS_COVERAGE_MODES.includes(docsCoverage)) {
		throw new ConfigError(
			`\`repoValidation.docsCoverage\` must be one of ${DOCS_COVERAGE_MODES.map((m) => `"${m}"`).join(", ")}, got ${JSON.stringify(docsCoverage)}`
		);
	}

	const aggregate = raw.ci?.aggregate;
	if (aggregate !== undefined && !CI_AGGREGATE_POSTERS.includes(aggregate)) {
		throw new ConfigError(
			`\`ci.aggregate\` must be one of ${CI_AGGREGATE_POSTERS.map((m) => `"${m}"`).join(", ")}, got ${JSON.stringify(aggregate)}`
		);
	}

	const pin = raw.ci?.pin;
	if (
		pin !== undefined &&
		(typeof pin !== "object" || pin === null || !Number.isSafeInteger(pin.integrationId) || pin.integrationId <= 0)
	) {
		throw new ConfigError(
			`\`ci.pin.integrationId\` must be a positive integer (the GitHub App's id), got ${JSON.stringify(pin)}`
		);
	}

	validateCircleci(raw.ci?.circleci);
	if (raw.ci?.dco !== undefined && typeof raw.ci.dco !== "boolean") {
		throw new ConfigError(`\`ci.dco\` must be true or false, got ${JSON.stringify(raw.ci.dco)}`);
	}
	const circleci = raw.ci?.circleci;
	if (circleci?.aggregateStatuses === true) {
		// A status cannot satisfy a pinned `ci / Required checks`, and with `report: false` the job posts no status at all.
		if (raw.ci?.pin !== undefined) {
			throw new ConfigError(
				"`ci.circleci.aggregateStatuses` cannot be used with `ci.pin`: unpin the aggregate first"
			);
		}
		if (circleci.report === false) {
			throw new ConfigError(
				"`ci.circleci.aggregateStatuses` needs `ci.circleci.report` on: the jobs post the statuses"
			);
		}
	}

	if (raw.credentials !== undefined) {
		const environment = raw.credentials.environment;
		if (typeof environment !== "string" || environment.trim() === "") {
			throw new ConfigError("`credentials.environment` must be the name of an environment, got an empty value");
		}
	}
	if (raw.dev !== undefined) validateDev(raw.dev);
	if (raw.githubApps !== undefined) validateGitHubApps(raw.githubApps);
	if (raw.ideas !== undefined) validateIdeas(raw.ideas);
	if (raw.issueTypes !== undefined) validateIssueTypes(raw.issueTypes);
	validateRepoLabels(raw.repo?.labels);
	validateRepoViews(raw.repo?.views);
	validateCommandLog(raw.notifications);
	validateCommandThreads(raw.notifications);
	validateNotificationsWorkflow(raw.notifications);
	validateApps(raw.apps);
	validateFlags(raw.apps);
	validateScreenshots(raw.screenshots);
	validateRepoEnvironments(raw.repo?.environments);
	validateRepoDependabot(raw.repo?.dependabot);
	validateRepoPrettier(raw.repo?.prettier);
	validateRepoProtectedBranches(raw.repo?.protectedBranches, raw.repo?.defaultBranch);
	validateRepoRuleset(raw.repo?.ruleset);
	validateRequiredChecks(raw.repo?.requiredChecks);
	validateVariablesSync(raw.repo?.variables);
	validateSecretsDeploy(raw.repo?.secrets);
	validateSecretsExpires(raw.repo?.secrets?.expires);
	validateSecretsGrant(raw.repo?.secrets?.grant);
	validateSecretsSync(raw.repo?.secrets);
	validateVaultLayer(providers.vault);
	const credentialsEntry = providers.credentials;
	if (credentialsEntry?.cardinality === "many") {
		for (const tuple of credentialsEntry.tuples) {
			const own = tuple.options.environment;
			if (own !== undefined && (typeof own !== "string" || own.trim() === "")) {
				throw new ConfigError(
					`the \`environment\` option of the \`${tuple.provider}\` credentials provider must be the name of an environment, got an empty value`
				);
			}
			if (credentialsEnvironment(tuple, raw) === undefined && !derivesEnvironment(tuple.provider)) {
				throw new ConfigError(
					`the \`${tuple.provider}\` credentials provider has no environment to read: give it an \`environment\` option or set \`credentials.environment\``
				);
			}
		}
	}

	// Derive homepage from docs.domain when not explicitly set
	const homepage = raw.homepage ?? (docs?.domain ? `https://${docs.domain}/` : undefined);

	const { agent, agentOptions } = splitAgent(raw.agent);

	return {
		name: raw.name,
		description: raw.description,
		homepage,
		org: raw.org,
		domain: raw.domain,
		issueTypes: raw.issueTypes,
		repo: raw.repo,
		repoValidation: raw.repoValidation,
		tasks: raw.tasks,
		syncScripts: raw.syncScripts,
		holocronScript: raw.holocronScript,
		extraRequiredChecks: raw.extraRequiredChecks,
		ci: raw.ci,
		hooks: raw.hooks,
		providers,
		apps: raw.apps ?? [],
		doctor: raw.doctor ?? {},
		agent,
		...(agentOptions ? { agentOptions } : {}),
		skills: raw.skills,
		docs,
		env: raw.env,
		credentials: raw.credentials,
		dev: raw.dev,
		githubApps: raw.githubApps,
		ideas: raw.ideas,
		log: raw.log,
		telemetry: raw.telemetry,
		notifications: raw.notifications,
		screenshots: raw.screenshots,
		eslint: raw.eslint,
	};
}
