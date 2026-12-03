/** What `holocron provider <name> revoke <id>` asks a plugin to revoke. */
export interface RevokeTokenInput {
	/** The vendor's id for the token (what minting and `whoami` print), never its value. Already checked to be a plain id. */
	id: string;
}

/** What a plugin did about a revoke. */
export interface RevokeTokenResult {
	/** `true` when the vendor deleted the token, `false` when it was already gone (nothing to do, not a failure). */
	revoked: boolean;
	/** Lines for the person: what to do next, what the vendor kept. Never a token value. */
	notes: string[];
}

/**
 * A plugin's way to delete a token through the vendor's own API (`holocron provider <name> revoke <id>`), with the
 * token the plugin already resolves. It fails closed: it refuses (throws) an id that is the token the call itself is
 * made with whenever the plugin can tell, because that would lock the run out, and it puts the id in the request path
 * only after `encodeURIComponent`. A token the vendor no longer has is `revoked: false`, not an error.
 */
export type RevokeToken = (input: RevokeTokenInput) => Promise<RevokeTokenResult>;
