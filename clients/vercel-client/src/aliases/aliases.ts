import type { RestClient } from "../utils.js";

/** A domain alias as the API returns it: the hostname and the deployment it serves. */
export interface VercelAlias {
	/** The alias hostname, such as `rando.id`. */
	alias: string;
	/** The id of the deployment the alias serves; `null` when it points at none. */
	deploymentId: string | null;
}

export function aliases(rest: RestClient) {
	return {
		/**
		 * One alias by hostname or id (`GET /v4/aliases/{idOrAlias}`): the deployment the hostname serves right now. An
		 * alias that does not exist is a `ProviderApiError` with status 404.
		 */
		get: (idOrAlias: string): Promise<VercelAlias> =>
			rest.request<VercelAlias>(`/v4/aliases/${encodeURIComponent(idOrAlias)}`),
	};
}
