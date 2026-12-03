/** One token `doctor tokens` reports as due, found from its row. */
export interface DueToken {
	/** The layer that holds it (`ci`, `prod`, ...). */
	layer: string;
	/** The provider that issued it. */
	provider: string;
	/** The environment variable it is held under (`HOLOCRON_CLOUDFLARE_TOKEN`). */
	envName: string;
	/** Why it is due, as the doctor said it: `expired on 2026-11-01`, `91 days old ...`. */
	problems: string[];
}
