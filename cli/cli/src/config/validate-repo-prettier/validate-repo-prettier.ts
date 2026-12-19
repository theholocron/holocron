import { ConfigError } from "@theholocron/kyber/config";

import type { RepoPrettier } from "../config/index.js";

/**
 * Checks `repo.prettier` when the config loads (#3335): an object whose only key, `reason`, is a non-empty string.
 *
 * @throws {ConfigError} Naming the path of the problem.
 */
export function validateRepoPrettier(prettier: RepoPrettier | undefined): void {
	if (prettier === undefined) return;
	const value: unknown = prettier;
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new ConfigError("`repo.prettier` must be an object");
	}
	const extra = Object.keys(value).find((key) => key !== "reason");
	if (extra !== undefined) throw new ConfigError(`\`repo.prettier\` has no \`${extra}\` (use \`reason\`)`);
	const { reason } = value as { reason?: unknown };
	if (reason !== undefined && (typeof reason !== "string" || reason.trim() === "")) {
		throw new ConfigError("`repo.prettier.reason` must be a non-empty string");
	}
}
