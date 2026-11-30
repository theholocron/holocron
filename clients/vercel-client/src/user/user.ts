import type { RestClient } from "../utils.js";

/** The authenticated Vercel user. */
export interface VercelUser {
	/** The user id. */
	id?: string;
	/** The user's username. */
	username?: string;
	/** The user's email address. */
	email?: string;
	/** The user's display name. */
	name?: string;
}

/** The response of `user.get()`. */
export interface VercelUserResponse {
	/** The authenticated user. */
	user?: VercelUser;
}

/** One API token as Vercel describes it. Times are milliseconds since the epoch. */
export interface VercelToken {
	/** The token's id (not its value). */
	id?: string;
	/** The name the token was made with. */
	name?: string;
	/** What kind of token it is (`oauth2-token`, `personal-access-token`, ...). */
	type?: string;
	/** The teams the token reaches, when it is limited to some. */
	scopes?: { type?: string; teamId?: string; origin?: string; expiresAt?: number; createdAt?: number }[];
	/** When the token stops working, absent when it never does. */
	expiresAt?: number;
	/** When the token was made. */
	createdAt?: number;
	/** When the token was last used. */
	activeAt?: number;
}

/** The response of `user.currentToken()`. */
export interface VercelTokenResponse {
	/** The token the request was made with. */
	token?: VercelToken;
}

/** What `user.createToken()` sends. */
export interface VercelCreateTokenInput {
	/** The name the token is shown under. */
	name: string;
	/** When the token stops working, in milliseconds since the epoch. Left out: it never does. */
	expiresAt?: number;
}

/** The response of `user.createToken()`: the token's description and its value, which Vercel gives once. */
export interface VercelCreatedToken {
	/** The token's description. */
	token?: VercelToken;
	/** The token's value. Shown only in this response; never log it. */
	bearerToken?: string;
}

/** The response of `user.deleteToken()`. */
export interface VercelDeletedToken {
	/** The id of the token Vercel deleted. */
	tokenId?: string;
}

export function user(rest: RestClient) {
	return {
		get: (): Promise<VercelUserResponse> => rest.request<VercelUserResponse>("/v2/user"),
		/** Describes the token this client was made with: its name, kind, when it was made and when it expires. Never returns the token's value. */
		currentToken: (): Promise<VercelTokenResponse> => rest.request<VercelTokenResponse>("/v5/user/tokens/current"),
		/** `POST /v3/user/tokens`: makes an account token and returns its value (`bearerToken`), once. */
		createToken: (input: VercelCreateTokenInput): Promise<VercelCreatedToken> =>
			rest.request<VercelCreatedToken>("/v3/user/tokens", { method: "POST", body: input }),
		/**
		 * `DELETE /v3/user/tokens/{tokenId}`: invalidates a token. The id goes in the path through `encodeURIComponent`.
		 * Vercel reads the special id `current` as the token making the request, so a caller that must not delete its own
		 * token has to refuse that word itself. A token Vercel does not have is a 404 `ProviderApiError`.
		 */
		deleteToken: (tokenId: string): Promise<VercelDeletedToken> =>
			rest.request<VercelDeletedToken>(`/v3/user/tokens/${encodeURIComponent(tokenId)}`, { method: "DELETE" }),
	};
}
