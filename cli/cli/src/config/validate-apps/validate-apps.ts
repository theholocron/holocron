import { ConfigError } from "@theholocron/kyber/config";

import type { AppConfig } from "../config/index.js";

/**
 * The words that are subcommands of a verb that also takes an app's name (`install skills`, `open requests`,
 * `deploy stage`), by verb. An app of that name could never be reached, so the name is refused at load.
 * `validate-apps.test.ts` compares this with the command registry and fails when a subcommand is missing here.
 */
export const RESERVED_APP_NAMES = {
	install: ["skills"],
	open: ["requests"],
	deploy: ["cleanup-preview", "on-release", "stage"],
} as const satisfies Record<string, readonly string[]>;

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Check the root `apps` list: every entry has a name and a folder, names are used once, and a name is not a
 * subcommand of `install`, `open` or `deploy` (those verbs take an app's name beside their subcommands).
 *
 * @param apps - The config's top-level `apps` list, if it has one.
 * @throws {ConfigError} Naming the path of the first problem.
 */
export function validateApps(apps: AppConfig[] | undefined): void {
	if (apps === undefined) return;
	if (!Array.isArray(apps)) throw new ConfigError("`apps` must be a list of `{ name, path }` entries");
	const reserved = new Map<string, string>();
	for (const [verb, words] of Object.entries(RESERVED_APP_NAMES)) {
		for (const word of words) reserved.set(word, verb);
	}
	const seen = new Set<string>();
	apps.forEach((app, index) => {
		const at = `apps[${index}]`;
		if (!isObject(app)) throw new ConfigError(`\`${at}\` must be an object with a \`name\` and a \`path\``);
		if (typeof app.name !== "string" || app.name.trim() === "") {
			throw new ConfigError(`\`${at}.name\` must be a non-empty string`);
		}
		if (typeof app.path !== "string" || app.path.trim() === "") {
			throw new ConfigError(`\`${at}.path\` must be the app's folder, got an empty value`);
		}
		if (app.kind !== undefined && typeof app.kind !== "string") {
			throw new ConfigError(`\`${at}.kind\` must be a string, got ${JSON.stringify(app.kind)}`);
		}
		if (app.apple !== undefined && !isObject(app.apple)) {
			throw new ConfigError(`\`${at}.apple\` must be an object`);
		}
		if (seen.has(app.name)) throw new ConfigError(`\`${at}.name\` "${app.name}" is used by another app`);
		seen.add(app.name);
		const verb = reserved.get(app.name);
		if (verb !== undefined) {
			throw new ConfigError(
				`\`${at}.name\` "${app.name}" is a subcommand of \`${verb}\`, so \`${verb} ${app.name}\` could not mean the app; pick another name`
			);
		}
	});
}
