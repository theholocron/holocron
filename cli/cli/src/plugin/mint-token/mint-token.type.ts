import type { EnvironmentLayer } from "../../credentials-environments/index.js";

/** What `holocron provider <name> token` asks a plugin to make. */
export interface MintTokenInput {
	/** The name the token is made with, as the vendor shows it (`holocron-cloudflare-ci-20261128`). */
	name: string;
	/** The layer that will hold the token: the plugin's declaration for it (`PluginToken.expect`) says what the token may do. */
	layer: EnvironmentLayer;
	/** Days until the token stops working, when the vendor can enforce one. Default: the declared rotation's `maxAgeDays`. */
	expiresInDays?: number;
	/** The clock, for tests. Defaults to now. */
	now?: () => Date;
}

/** A token a plugin made. The value is the only copy: it goes to the private import file and is never printed. */
export interface MintTokenResult {
	/** The token's value. Handed over once, never printed, logged or put in a row. */
	value: string;
	/** The plugin's environment variable the value is stored under (`PluginToken.envName`). */
	envName: string;
	/** The vendor's id for the token (not the value), so it can be found and revoked in the vendor's UI. */
	id?: string;
	/** When the token stops working (ISO 8601), when the vendor enforces one. */
	expiresAt?: string;
	/** Lines for the person: what the token reaches, what the vendor could not scope. Never a value. */
	notes: string[];
}

/**
 * A plugin's way to make a token through the vendor's own API (`holocron provider <name> token`), with a more
 * powerful bootstrap token it already resolves. It fails closed: a layer with no declared permissions is refused, never
 * answered with an unscoped token.
 */
export type MintToken = (input: MintTokenInput) => Promise<MintTokenResult>;
