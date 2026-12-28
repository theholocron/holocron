import { describeError } from "@theholocron/kyber/ui";

import type { AppConfig, LoadedConfig } from "../../config/index.js";
import { assertPluginsResolvable, type Flags, PluginLoader, type RuntimeContext } from "../../plugin/index.js";

/** The `flags` provider, or why there is none. */
export interface OpenedFlags {
	/** The loaded provider. */
	flags?: Flags;
	/** Why there is no provider, in a sentence a row can show. */
	reason?: string;
}

/**
 * Loads the `flags` provider for a command. With no `flags` entry in `providers` or a provider that did not load,
 * `reason` says so and `flags` is absent; the caller shows a skip, never an error.
 *
 * @param input.command - The command's name, for the plugin-resolution message.
 * @param input.loader - Defaults to a loader over the config.
 */
export async function openFlags(input: {
	loaded: LoadedConfig;
	context: RuntimeContext;
	command: string;
	loader?: PluginLoader;
}): Promise<OpenedFlags> {
	const resolved = input.loaded.resolved;
	if (resolved.providers.flags === undefined) {
		return { reason: "no `flags` provider is configured in holocron.config.ts" };
	}
	/* v8 ignore next -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, input.command);
	if (!loader.has("flags")) {
		const failure = loader.loadFailures().find((f) => f.key === "flags");
		return {
			reason: failure
				? `\`${failure.provider}\` failed to load: ${describeError(failure.error)}`
				: "the `flags` provider did not load",
		};
	}
	return { flags: loader.get("flags") };
}

/** The apps of the repository that declare flags. */
export function appsWithFlags(loaded: LoadedConfig): AppConfig[] {
	/* v8 ignore next -- a default or a case the callers never leave out */
	return (loaded.resolved.apps ?? []).filter((app) => (app.flags?.length ?? 0) > 0);
}

/** An app of the repository by name, declared flags or not. */
export function findApp(loaded: LoadedConfig, name: string): AppConfig | undefined {
	/* v8 ignore next -- a default or a case the callers never leave out */
	return (loaded.resolved.apps ?? []).find((app) => app.name === name);
}
