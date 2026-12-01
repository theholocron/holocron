import type { EnvironmentLayer } from "../../credentials-environments/index.js";

/** A layer whose Environment must not hold a token at all, as `forbiddenTokenLayers()` reads it from `expect`. */
export interface ForbiddenTokenLayer {
	/** The token's plugin environment variable (`PluginToken.envName`). */
	envName: string;
	/** The layer that must not hold it. */
	layer: EnvironmentLayer;
	/** The layers the token is declared for, to say where it belongs. In `ENVIRONMENT_LAYERS` order. */
	declaredFor: readonly EnvironmentLayer[];
}
