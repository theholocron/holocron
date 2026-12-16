/** What `doctor.unusedTokens` says about one token, as `unusedToken()` reads it. */
export interface UnusedTokenDecision {
	/** Why it is skipped: the declared reason, else `not used by this repo`. */
	reason: string;
	/** The whole token is skipped. False when only some permission checks are. */
	whole: boolean;
	/** The permission checks skipped, empty when `whole`. */
	permissions: readonly string[];
}
