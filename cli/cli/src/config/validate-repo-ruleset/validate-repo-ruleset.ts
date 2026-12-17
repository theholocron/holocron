import { ConfigError } from "@theholocron/kyber/config";

import type { RepoRuleset } from "../config/index.js";

const ACTOR_TYPES = ["RepositoryRole", "Team", "Integration", "OrganizationAdmin", "DeployKey", "User"];
const BYPASS_MODES = ["always", "pull_request", "exempt"];
const KNOWN = [
	"requireExtraApprovalForUnattributedChanges",
	"dismissalRestriction",
	"strictRequiredStatusChecks",
	"dismissStaleReviewsOnPush",
	"bypassActors",
	"mergeMethods",
];
const MERGE_METHODS = ["merge", "squash", "rebase"];

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/** Throws unless `value` is a positive integer id. */
function checkId(value: unknown, at: string): void {
	if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
		throw new ConfigError(`${at} must be a whole number (the actor's id)`);
	}
}

/** Throws unless `value` is one of `allowed`. */
function checkOneOf(value: unknown, allowed: readonly string[], at: string): void {
	if (typeof value !== "string" || !allowed.includes(value)) {
		throw new ConfigError(`${at} must be one of ${allowed.map((a) => JSON.stringify(a)).join(", ")}`);
	}
}

/**
 * Checks `repo.ruleset` when the config loads (#3293): the booleans are booleans, `dismissalRestriction` has `enabled`
 * and a list of `allowedActors`, and each bypass actor has a known type and mode (and an id, except an organization
 * admin's), once, and `mergeMethods` is a non-empty list of `merge`, `squash` and `rebase`, each once (#3348). No key outside the list is accepted, so a misspelling is not silently ignored.
 *
 * @param ruleset - `repo.ruleset`, if the config has it.
 * @throws {ConfigError} Naming the path of the first problem found.
 */
export function validateRepoRuleset(ruleset: RepoRuleset | undefined): void {
	if (ruleset === undefined) return;
	const value: unknown = ruleset;
	if (!isObject(value)) throw new ConfigError("`repo.ruleset` must be an object");
	for (const key of Object.keys(value)) {
		if (!KNOWN.includes(key)) {
			throw new ConfigError(`\`repo.ruleset.${key}\` is not a ruleset setting (known: ${KNOWN.join(", ")})`);
		}
	}
	for (const key of [
		"requireExtraApprovalForUnattributedChanges",
		"strictRequiredStatusChecks",
		"dismissStaleReviewsOnPush",
	]) {
		const setting = value[key];
		if (setting !== undefined && typeof setting !== "boolean") {
			throw new ConfigError(`\`repo.ruleset.${key}\` must be true or false`);
		}
	}
	const restriction = value.dismissalRestriction;
	if (restriction !== undefined) {
		const at = "`repo.ruleset.dismissalRestriction`";
		if (!isObject(restriction))
			throw new ConfigError(`${at} must be an object with \`enabled\` and \`allowedActors\``);
		if (typeof restriction.enabled !== "boolean") throw new ConfigError(`${at}.enabled must be true or false`);
		if (!Array.isArray(restriction.allowedActors)) {
			throw new ConfigError(`${at}.allowedActors must be a list (empty for none)`);
		}
		(restriction.allowedActors as unknown[]).forEach((actor, index) => {
			const where = `\`repo.ruleset.dismissalRestriction.allowedActors[${index}]\``;
			if (!isObject(actor))
				throw new ConfigError(`${where} must be an object with \`actorId\` and \`actorType\``);
			checkId(actor.actorId, `${where}.actorId`);
			checkOneOf(actor.actorType, ACTOR_TYPES, `${where}.actorType`);
		});
	}
	const methods = value.mergeMethods;
	if (methods !== undefined) {
		const at = "`repo.ruleset.mergeMethods`";
		if (!Array.isArray(methods) || methods.length === 0) {
			throw new ConfigError(
				`${at} must be a list of at least one of ${MERGE_METHODS.map((m) => JSON.stringify(m)).join(", ")}`
			);
		}
		(methods as unknown[]).forEach((method, index) => {
			checkOneOf(method, MERGE_METHODS, `${at}[${index}]`);
		});
		if (new Set(methods).size !== methods.length) throw new ConfigError(`${at} lists a method twice`);
	}
	const bypass = value.bypassActors;
	if (bypass !== undefined) {
		if (!Array.isArray(bypass))
			throw new ConfigError("`repo.ruleset.bypassActors` must be a list (empty for none)");
		const seen = new Set<string>();
		(bypass as unknown[]).forEach((actor, index) => {
			const where = `\`repo.ruleset.bypassActors[${index}]\``;
			if (!isObject(actor)) {
				throw new ConfigError(`${where} must be an object with \`actorId\`, \`actorType\` and \`bypassMode\``);
			}
			checkOneOf(actor.actorType, ACTOR_TYPES, `${where}.actorType`);
			checkOneOf(actor.bypassMode, BYPASS_MODES, `${where}.bypassMode`);
			if (actor.actorId === undefined) {
				if (actor.actorType !== "OrganizationAdmin") {
					throw new ConfigError(`${where}.actorId is required for ${JSON.stringify(actor.actorType)}`);
				}
			} else {
				checkId(actor.actorId, `${where}.actorId`);
			}
			const key = `${String(actor.actorType)}:${String(actor.actorId)}`;
			if (seen.has(key)) throw new ConfigError(`${where}: ${key} is listed twice`);
			seen.add(key);
		});
	}
}
