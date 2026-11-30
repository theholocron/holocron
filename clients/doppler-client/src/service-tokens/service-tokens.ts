import type { RestClient } from "../utils.js";

/** What making a service token takes (`POST /v3/configs/config/tokens`). */
export interface DopplerServiceTokenInput {
	/** The project the token is scoped to. */
	project: string;
	/** The config of that project the token is scoped to. */
	config: string;
	/** The name the token is shown under. */
	name: string;
	/** What the token may do. Doppler's default is `read`. */
	access?: "read" | "read/write";
	/** When the token stops working, as an ISO 8601 time. Omitted, the token never expires. */
	expireAt?: string;
}

/** A service token as the create call returns it. `key` (the secret) is returned only then. */
export interface DopplerServiceToken {
	/** The token's value (`dp.st.…`). A credential, shown once. */
	key?: string;
	/** The token's unique id, what a delete takes. */
	slug?: string;
	/** The token's name. */
	name?: string;
	/** The project the token is scoped to. */
	project?: string;
	/** The config the token is scoped to. */
	config?: string;
	/** `read` or `read/write`. */
	access?: string;
	/** When the token expires, `null` when it never does. */
	expires_at?: string | null;
}

/** The response of deleting a service token. */
export interface DopplerDeleteResponse {
	/** `true` when Doppler deleted it. */
	success?: boolean;
}

/** The service-token calls: scoped to one project and one config, unlike the caller's own token. */
export function serviceTokens(rest: RestClient) {
	return {
		/** Makes a service token for one project and config; the response carries its value once. */
		create: (input: DopplerServiceTokenInput): Promise<DopplerServiceToken> =>
			rest.request<DopplerServiceToken>("/configs/config/tokens", {
				method: "POST",
				body: {
					project: input.project,
					config: input.config,
					name: input.name,
					access: input.access,
					expire_at: input.expireAt,
				},
			}),

		/** Deletes a service token by its `slug`, in the project and config it lives in. */
		delete: (project: string, config: string, slug: string): Promise<DopplerDeleteResponse> =>
			rest.request<DopplerDeleteResponse>("/configs/config/tokens/token", {
				method: "DELETE",
				body: { project, config, slug },
			}),
	};
}
