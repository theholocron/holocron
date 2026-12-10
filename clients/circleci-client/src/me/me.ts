import type { RestClient } from "../utils.js";

/** The user a token belongs to, as `GET /me` reports it. */
export interface CircleciUser {
	/** The user's id. */
	id: string;
	/** The user's login. */
	login: string;
	/** The user's display name. */
	name?: string;
}

/** The `me` group of the CircleCI client. */
export function me(rest: RestClient) {
	return {
		/** Read the user the token belongs to: `GET /me`. Also the cheapest proof that a token is accepted. */
		get: (): Promise<CircleciUser> => rest.request<CircleciUser>("/me"),
	};
}
