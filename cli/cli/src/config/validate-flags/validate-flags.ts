import { ConfigError } from "@theholocron/kyber/config";

import { allowedFlagValues, hasFlagValue, matchesFlagType } from "../../flags/flag-values/index.js";
import type { AppConfig } from "../config/index.js";

const KEY = /^[a-zA-Z0-9_-]{1,512}$/;
const TYPES = ["boolean", "string", "number", "json"] as const;

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Check every app's `flags` list: a key in the allowed pattern, used once in the app; a known type; allowed values
 * that match it (a `boolean` takes none, any other type lists some); a starting value for at least one environment,
 * each of the type and among the allowed values; a `fallback` of the same kind. Which environments a provider has is
 * not known here, so `sync flags` checks that every one is named.
 *
 * @param apps - The config's top-level `apps` list, if it has one.
 * @throws {ConfigError} Naming the path of the first problem.
 */
export function validateFlags(apps: AppConfig[] | undefined): void {
	if (!Array.isArray(apps)) return;
	apps.forEach((app, appIndex) => {
		if (!isObject(app) || app.flags === undefined) return;
		const at = `apps[${appIndex}].flags`;
		if (!Array.isArray(app.flags)) throw new ConfigError(`\`${at}\` must be a list of flags`);
		const seen = new Set<string>();
		app.flags.forEach((flag, index) => {
			const where = `${at}[${index}]`;
			if (!isObject(flag))
				throw new ConfigError(`\`${where}\` must be an object with a \`key\`, \`type\` and \`initial\``);
			if (typeof flag.key !== "string" || !KEY.test(flag.key)) {
				throw new ConfigError(
					`\`${where}.key\` must be letters, digits, dashes and underscores (1 to 512 characters), got ${JSON.stringify(flag.key)}`
				);
			}
			if (seen.has(flag.key))
				throw new ConfigError(`\`${where}.key\` "${flag.key}" is used by another flag of this app`);
			seen.add(flag.key);
			if (!TYPES.includes(flag.type)) {
				throw new ConfigError(
					`\`${where}.type\` must be one of ${TYPES.join(", ")}, got ${JSON.stringify(flag.type)}`
				);
			}
			if (flag.description !== undefined && typeof flag.description !== "string") {
				throw new ConfigError(`\`${where}.description\` must be a string`);
			}
			if (flag.type === "boolean" && flag.values !== undefined) {
				throw new ConfigError(`\`${where}.values\` is not allowed on a boolean flag: it takes false and true`);
			}
			if (flag.type !== "boolean" && (!Array.isArray(flag.values) || flag.values.length === 0)) {
				throw new ConfigError(`\`${where}.values\` must list the allowed values of a ${flag.type} flag`);
			}
			const allowed = allowedFlagValues(flag);
			allowed.forEach((value, v) => {
				if (!matchesFlagType(flag.type, value)) {
					throw new ConfigError(`\`${where}.values[${v}]\` is not a ${flag.type}: ${JSON.stringify(value)}`);
				}
			});
			if (!isObject(flag.initial) || Object.keys(flag.initial).length === 0) {
				throw new ConfigError(`\`${where}.initial\` must give the starting value of each environment`);
			}
			for (const [environment, value] of Object.entries(flag.initial)) {
				if (!hasFlagValue(allowed, value)) {
					throw new ConfigError(
						`\`${where}.initial.${environment}\` is ${JSON.stringify(value)}, which is not one of the allowed values`
					);
				}
			}
			if (flag.fallback !== undefined && !hasFlagValue(allowed, flag.fallback)) {
				throw new ConfigError(
					`\`${where}.fallback\` is ${JSON.stringify(flag.fallback)}, which is not one of the allowed values`
				);
			}
		});
	});
}
