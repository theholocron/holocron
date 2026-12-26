import { join } from "node:path";

import type { ResolvedHolocronConfig } from "../../../config/index.js";
import type { NativeAppMatch } from "./find-native-app.type.js";

/**
 * Finds the app of the repository that the `native` provider builds, by the name a command was given. An app is the
 * provider's when its `kind` is the provider's name (`"apple"`), so an app of any other kind is left alone and the
 * command goes on as it always has. With no `native` provider nothing is found.
 *
 * @param config - The repo's resolved config.
 * @param name - The word the command was given where an app's name may stand.
 * @param repoRoot - The repository root, absolute; the app's `path` is relative to it.
 */
export function findNativeApp(
	config: Pick<ResolvedHolocronConfig, "apps" | "providers">,
	name: string | undefined,
	repoRoot: string
): NativeAppMatch | undefined {
	const entry = config.providers.native;
	if (name === undefined || entry === undefined) return undefined;
	const provider = entry.cardinality === "single" ? entry.tuple.provider : entry.tuples[0]?.provider;
	if (provider === undefined) return undefined;
	const app = config.apps.find((candidate) => candidate.name === name && candidate.kind === provider);
	if (!app) return undefined;
	const block: unknown = (app as unknown as Record<string, unknown>)[provider];
	return {
		provider,
		app: {
			name: app.name,
			dir: join(repoRoot, app.path),
			repoRoot,
			options:
				typeof block === "object" && block !== null && !Array.isArray(block)
					? (block as Record<string, unknown>)
					: {},
		},
	};
}
