import type { LoadedConfig, ProviderOptions } from "../../../config/index.js";
import type { PluginLoader, ProviderRow, RuntimeContext } from "../../../plugin/index.js";

/** What `holocron provider <name> revoke <id>` is run with. */
export interface RunProviderRevokeInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** Which provider deletes the token (`cloudflare`, `vercel`, `neon`, `axiom`). */
	provider: string;
	/** The vendor's id for the token, as minting and `whoami` print it: never the token's value. */
	id: string;
	/** The provider's options for one the config does not name (`--with`, a workspace package's), over its entry's. */
	options?: ProviderOptions;
	/** Skip the question (required without a terminal). */
	yes?: boolean;
	loader?: PluginLoader;
	print?: (line: string) => void;
	/** Asks the question; absent without a terminal, which then needs `yes`. */
	confirm?: (message: string) => Promise<boolean>;
}

/** How a `provider <name> revoke` run ended. */
export interface ProviderRevokeReport {
	/** `fail` when a row failed, `cancelled` when the person said no, `dry-run` when nothing was called, else `ok`. */
	status: "ok" | "fail" | "cancelled" | "dry-run";
	/** What was done, one row per step. Never carries a token's value. */
	rows: ProviderRow[];
}
