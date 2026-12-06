import type { ResolvedHolocronConfig } from "../../../config/index.js";

/**
 * The config with every provider but the `credentials` ones left out, so a plugin loader built from it imports only the
 * plugins that read this machine's tokens (1Password) and fills the credential store from them. Nothing else changes.
 *
 * @param resolved - The resolved config.
 */
export function credentialsOnlyConfig(resolved: ResolvedHolocronConfig): ResolvedHolocronConfig {
	const providers: Partial<ResolvedHolocronConfig["providers"]> = {};
	if (resolved.providers.credentials !== undefined) providers.credentials = resolved.providers.credentials;
	return { ...resolved, providers };
}
