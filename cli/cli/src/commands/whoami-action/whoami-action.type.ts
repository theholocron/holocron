import type { PluginToken, VerifyTokenResult } from "../auth/index.js";
import type { TokenLifetime } from "../token-rotation/index.js";

/** What a plugin hands `whoamiAction()` to build its `whoami`. */
export interface WhoamiInput {
	/** The provider's name, as `holocron provider <name> whoami` calls it (`vercel`). */
	provider: string;
	/** The token in use, by the plugin's own resolver; throws (an `AuthError`) when none is set. */
	token: () => string;
	/** The plugin's `verifyToken`: who the vendor says the token belongs to, or why it refused it. */
	verify: (token: string) => Promise<VerifyTokenResult>;
	/** The plugin's `tokens` declaration, for the permissions and the rotation policy it declares per layer. */
	tokens: readonly PluginToken[];
	/**
	 * Reads when the token was made and when it stops working, for a vendor that says. Left out (or `undefined` back):
	 * the rotation row says the provider does not expose it. A throw is a skipped row, never a failure of the run.
	 */
	lifetime?: (token: string) => Promise<TokenLifetime | undefined>;
	/** The command that proves the permissions, e.g. `holocron probe vercel token --environment <layer>`. Default: built from `provider`. */
	proveWith?: string;
	/** The clock, for tests. Defaults to now. */
	now?: () => Date;
}
