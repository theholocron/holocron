import type { RestClient } from "../utils.js";

/** Who an npm token belongs to, as `GET /-/whoami` reports it. */
export interface NpmWhoami {
	/** The npm user name the token acts as. */
	username: string;
}

/** Asks the registry who the token is: `GET /-/whoami`. A token the registry refuses rejects with a 401 `ProviderApiError`. */
export function whoami(rest: RestClient): () => Promise<NpmWhoami> {
	return () => rest.request<NpmWhoami>("/-/whoami");
}
