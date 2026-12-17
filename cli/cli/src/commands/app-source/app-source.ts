import { ConfigError } from "@theholocron/kyber/config";

import type { AppSource } from "./app-source.type.js";

/**
 * Reads the `source` option of an app's `deployment` entry: `"git"` deploys a commit the provider builds from the linked
 * repository (`holocron deploy <app> --env production --ref <sha>`), `"files"` is the default and builds, stages and
 * uploads the app (Sentinel).
 *
 * @param app - The app folder's name, for the message.
 * @param options - The `deployment` provider's options from the app's config.
 * @throws {ConfigError} For a `source` that is neither `"files"` nor `"git"`.
 */
export function appSource(app: string, options: Record<string, unknown>): AppSource {
	const source = options.source ?? "files";
	if (source !== "files" && source !== "git") {
		throw new ConfigError(
			`${app}: \`deployment\` option \`source\` is "files" or "git", got ${JSON.stringify(source)}`
		);
	}
	return source;
}
