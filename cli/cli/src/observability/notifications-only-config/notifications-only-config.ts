import type { ResolvedHolocronConfig } from "../../config/index.js";

/** The providers a command record needs: the one that posts, and the ones that read this machine's tokens for it. */
const KEPT = ["notifications", "credentials"] as const;

/**
 * The config with every provider but the notifications and credentials ones left out, so a plugin loader built from it
 * imports only the plugins a command record uses. Loading all of them took about five seconds on a cold start, which is
 * longer than the record may wait; the two it needs take under two. Nothing else of the config changes.
 *
 * @param resolved - The resolved config.
 */
export function notificationsOnlyConfig(resolved: ResolvedHolocronConfig): ResolvedHolocronConfig {
	const providers: Partial<ResolvedHolocronConfig["providers"]> = {};
	for (const key of KEPT) {
		if (resolved.providers[key] !== undefined)
			(providers as Record<string, unknown>)[key] = resolved.providers[key];
	}
	return { ...resolved, providers: providers };
}
