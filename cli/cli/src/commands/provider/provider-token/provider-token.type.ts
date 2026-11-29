import type { LoadedConfig, ProviderOptions } from "../../../config/index.js";
import type { PluginLoader, ProviderRow, RuntimeContext } from "../../../plugin/index.js";
import type { HandOffSecretInput, HandOffSecretResult } from "../../secret-handoff/index.js";

/** What `holocron provider <name> token` is run with. */
export interface RunProviderTokenInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** Which provider makes the token (`cloudflare`, `vercel`). */
	provider: string;
	/** The provider's options for one the config does not name (`--with`, a workspace package's), over its entry's. */
	options?: ProviderOptions;
	/** The layer that will hold it: `local`, `dev`, `ci`, `prod` or `preview`. The provider's declaration for the layer says what it may do. */
	layer: string;
	/** The name the vendor shows. Default `holocron-<provider>-<layer>-<yyyymmdd>`. */
	name?: string;
	/** Days until the token stops working, where the vendor enforces one. Default: the declared rotation's `maxAgeDays`. */
	expiresInDays?: number;
	/** Skip the question (required without a terminal). */
	yes?: boolean;
	loader?: PluginLoader;
	print?: (line: string) => void;
	/** Whether a person can answer. Defaults to whether stdin is a terminal. */
	interactive?: boolean;
	/** Asks the question; absent without a terminal, which then needs `yes`. */
	confirm?: (message: string) => Promise<boolean>;
	/** Test seam: the hand-off to the private import file. */
	handOff?: (input: HandOffSecretInput) => Promise<HandOffSecretResult>;
	/** Test seam: turns a layer word into its Environment name. */
	resolveEnvironment?: (layer: string, repoRoot: string) => Promise<string>;
	/** The clock, for tests. */
	now?: () => Date;
}

/** How a `provider token` run ended. */
export interface ProviderTokenReport {
	/** `fail` when a row failed, `cancelled` when the person said no, `dry-run` when nothing was made, else `ok`. */
	status: "ok" | "fail" | "cancelled" | "dry-run";
	/** What was done, one row per step. Never carries the token's value. */
	rows: ProviderRow[];
}
