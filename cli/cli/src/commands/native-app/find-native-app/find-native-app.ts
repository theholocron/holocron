import { join } from "node:path";

import type { ResolvedHolocronConfig } from "../../../config/index.js";
import type { NativeApp } from "../../../plugin/index.js";
import type { NativeAppMatch } from "./find-native-app.type.js";

type Config = Pick<ResolvedHolocronConfig, "apps" | "providers">;

/**
 * The name of the repository's `native` provider (`"apple"`), which is also the `kind` its apps declare and the key of
 * their own config block; `undefined` with no `native` provider.
 *
 * @param config - The repo's resolved config.
 */
export function nativeProviderName(config: Pick<ResolvedHolocronConfig, "providers">): string | undefined {
	const entry = config.providers.native;
	if (entry === undefined) return undefined;
	return entry.cardinality === "single" ? entry.tuple.provider : entry.tuples[0]?.provider;
}

/** The app as the provider is told about it: where it is, and its own block of the config, unread. */
function toNativeApp(app: Config["apps"][number], provider: string, repoRoot: string): NativeApp {
	const block: unknown = (app as unknown as Record<string, unknown>)[provider];
	return {
		name: app.name,
		dir: join(repoRoot, app.path),
		repoRoot,
		options:
			typeof block === "object" && block !== null && !Array.isArray(block)
				? (block as Record<string, unknown>)
				: {},
	};
}

/**
 * Every app of the repository that the `native` provider builds: an app is the provider's when its `kind` is the
 * provider's name. With no `native` provider there are none.
 *
 * @param config - The repo's resolved config.
 * @param repoRoot - The repository root, absolute; each app's `path` is relative to it.
 */
export function nativeApps(config: Config, repoRoot: string): NativeApp[] {
	const provider = nativeProviderName(config);
	if (provider === undefined) return [];
	return config.apps.filter((app) => app.kind === provider).map((app) => toNativeApp(app, provider, repoRoot));
}

/**
 * Finds the app of the repository that the `native` provider builds, by the name a command was given. An app of any
 * other kind is left alone and the command goes on as it always has. With no `native` provider nothing is found.
 *
 * @param config - The repo's resolved config.
 * @param name - The word the command was given where an app's name may stand.
 * @param repoRoot - The repository root, absolute; the app's `path` is relative to it.
 */
export function findNativeApp(config: Config, name: string | undefined, repoRoot: string): NativeAppMatch | undefined {
	const provider = nativeProviderName(config);
	if (name === undefined || provider === undefined) return undefined;
	const app = config.apps.find((candidate) => candidate.name === name && candidate.kind === provider);
	return app ? { provider, app: toNativeApp(app, provider, repoRoot) } : undefined;
}
