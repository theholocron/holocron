import { ConfigError } from "@theholocron/kyber/config";

import type { RepoDependabot } from "../config/index.js";

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Checks `repo.dependabot` when the config loads (#3373): only `ignore` is known, a list of `{ name, versions? }`
 * where `name` is a non-empty string and `versions`, when given, is a list of non-empty strings.
 *
 * @param dependabot - `repo.dependabot`, if the config has it.
 * @throws {ConfigError} Naming the path of the first problem found.
 */
export function validateRepoDependabot(dependabot: RepoDependabot | undefined): void {
	if (dependabot === undefined) return;
	const value: unknown = dependabot;
	if (!isObject(value)) throw new ConfigError("`repo.dependabot` must be an object");
	const extra = Object.keys(value).find((key) => key !== "ignore");
	if (extra !== undefined) throw new ConfigError(`\`repo.dependabot\` has no \`${extra}\` (use \`ignore\`)`);
	const { ignore } = value;
	if (ignore === undefined) return;
	if (!Array.isArray(ignore)) throw new ConfigError("`repo.dependabot.ignore` must be a list");
	(ignore as unknown[]).forEach((entry, index) => {
		const at = `\`repo.dependabot.ignore[${index}]\``;
		if (!isObject(entry)) throw new ConfigError(`${at} must be an object`);
		const unknown = Object.keys(entry).find((key) => key !== "name" && key !== "versions");
		if (unknown !== undefined) throw new ConfigError(`${at} has no \`${unknown}\` (use \`name\`, \`versions\`)`);
		const { name, versions } = entry;
		if (typeof name !== "string" || name.trim() === "") throw new ConfigError(`${at} needs a \`name\``);
		if (versions === undefined) return;
		if (!Array.isArray(versions)) throw new ConfigError(`${at}: \`versions\` must be a list of strings`);
		for (const version of versions as unknown[]) {
			if (typeof version !== "string" || version.trim() === "") {
				throw new ConfigError(`${at}: each of \`versions\` must be a non-empty string`);
			}
		}
	});
}
