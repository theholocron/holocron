import { ConfigError } from "@theholocron/kyber/config";

import type { AppMigrate } from "./app-migrate.type.js";

/** What a variable name may be: the portable shell names. */
const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Reads the `migrate` option of an app's `deployment` entry: the command a deploy runs before it deploys (`run`) and the
 * variable that command reads its target from (`env`). The value of that variable comes from the environment of the
 * run, never from the config.
 *
 * @param app - The app folder's name, for the message.
 * @param options - The `deployment` provider's options from the app's config.
 * @returns The option, or `undefined` when the app sets none.
 * @throws {ConfigError} For a `migrate` that is not `{ run, env }` with a non-empty command and a variable name.
 */
export function appMigrate(app: string, options: Record<string, unknown>): AppMigrate | undefined {
	const migrate = options.migrate;
	if (migrate === undefined) return undefined;
	if (typeof migrate !== "object" || migrate === null || Array.isArray(migrate)) {
		throw new ConfigError(
			`${app}: \`deployment\` option \`migrate\` is { run, env }, got ${JSON.stringify(migrate)}`
		);
	}
	const { run, env } = migrate as Record<string, unknown>;
	if (typeof run !== "string" || run.trim() === "") {
		throw new ConfigError(
			`${app}: \`deployment\` option \`migrate.run\` is the command to run, a non-empty string`
		);
	}
	if (typeof env !== "string" || !ENV_NAME.test(env)) {
		throw new ConfigError(
			`${app}: \`deployment\` option \`migrate.env\` is the name of the variable the command reads (letters, digits and underscores), got ${JSON.stringify(env)}`
		);
	}
	return { run, env };
}
