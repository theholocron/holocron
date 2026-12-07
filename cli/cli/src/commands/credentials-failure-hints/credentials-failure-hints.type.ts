/** The part of a plugin load failure `credentialsFailureNote()` reads: which capability and provider failed, and with what. */
export interface CredentialsLoadFailure {
	/** The capability that failed to load, `credentials` for a vault read. */
	key: string;
	/** The provider that failed, such as `1password`. */
	provider: string;
	/** What it threw; only the message is read. */
	error: { message: string };
}
