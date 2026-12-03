import type { GitExec } from "@theholocron/git-utils";

import type { LoadedConfig, ResolvedTuple } from "../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../plugin/index.js";
import type { PluginToken } from "../auth/index.js";

/** What to read the id of: the token one layer holds for one provider. */
export interface ReadLayerTokenIdInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** The loader the run already built; only its `vault` is used. */
	loader: PluginLoader;
	/** The provider that issued the token. */
	provider: string;
	/** The layer that holds it (`ci`, `prod`, ...). */
	layer: string;
	/** The variable it is held under (`HOLOCRON_CLOUDFLARE_TOKEN`). */
	envName: string;
	/** Providers a workspace app names that the config does not, loaded by name beside the configured ones. */
	extraProviders?: readonly ResolvedTuple[];
	/** The tokens a provider's plugin lists. Defaults to importing the plugin package. */
	providerTokens?: (provider: string) => Promise<readonly PluginToken[]>;
	/** Builds the loader again for a context with the token in it. Defaults to a loader over the config. */
	makeLoader?: (context: RuntimeContext) => PluginLoader;
	/** Reads the remote a layer word is resolved from; tests inject one. */
	gitExec?: GitExec;
}

/** The vendor's id for a token, or why it could not be read. Never carries the token's value. */
export type TokenIdResult = { id: string } | { reason: string };
