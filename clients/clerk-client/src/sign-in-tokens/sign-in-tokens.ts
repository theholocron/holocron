import type { RestClient } from "../utils.js";

/** A sign-in token as the Clerk Backend API returns it: a one-time ticket that signs a user in without a password. */
export interface ClerkSignInToken {
	/** The token record's identifier. */
	id: string;
	/** The object type, always `"sign_in_token"`. */
	object: "sign_in_token";
	/** The user the token signs in. */
	user_id: string;
	/** The state of the token: `pending`, `accepted` or `revoked`. */
	status: string;
	/** The ticket itself, redeemed by the browser as the `ticket` strategy. Treat it as a credential. */
	token: string;
	/** A URL that redeems the token, when the instance returns one. */
	url?: string;
	/** When the token was created, as a Unix timestamp in milliseconds. */
	created_at: number;
	/** When the token was last updated, as a Unix timestamp in milliseconds. */
	updated_at: number;
}

/** The fields `POST /sign_in_tokens` takes. */
export interface CreateClerkSignInTokenInput {
	/** The user to sign in. */
	user_id: string;
	/** How long the token stays valid, in seconds. Clerk's default is 30 days; keep it short. */
	expires_in_seconds?: number;
}

const PATH = "/sign_in_tokens";

export function signInTokens(rest: RestClient) {
	return {
		create: (data: CreateClerkSignInTokenInput): Promise<ClerkSignInToken> =>
			rest.request<ClerkSignInToken>(PATH, { method: "POST", body: data }),

		revoke: (id: string): Promise<ClerkSignInToken> =>
			rest.request<ClerkSignInToken>(`${PATH}/${id}/revoke`, { method: "POST" }),
	};
}
