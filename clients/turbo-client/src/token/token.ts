import type { RestClient } from "../utils.js";

/** The token Vercel describes on `token.current()`. Times are milliseconds since the epoch. */
export interface TurboTokenInfo {
	/** When the token was made. */
	createdAt?: number;
	/** When the token stops working, absent when it never does. */
	expiresAt?: number;
}

/** The response of `token.current()`. */
export interface TurboTokenResponse {
	/** The token the request was made with, when Vercel describes one. */
	token?: TurboTokenInfo;
}

export function token(rest: RestClient) {
	return {
		/** `GET /v5/user/tokens/current`: when the token in use was made and when it stops working. */
		current: (): Promise<TurboTokenResponse> => rest.request<TurboTokenResponse>("/v5/user/tokens/current"),
	};
}
