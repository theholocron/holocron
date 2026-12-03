import type { RestClient } from "../utils.js";

/** What a token may do with one capability of a dataset: `Access` is always `allow`, `Actions` the verbs. */
export interface AxiomCapability {
	/** Always `allow`: a token is only ever granted capabilities, never denied them. */
	Access: "allow";
	/** The verbs the token may use: `create` for ingest, `read` for query, and so on. */
	Actions: ("create" | "read" | "update" | "delete")[];
}

/** What to make an API token with (`POST /v2/tokens`). */
export interface CreateAxiomTokenInput {
	/** The token's name. */
	name: string;
	/** A description for the token. */
	description?: string;
	/** When the token stops working (ISO 8601). Omitted, the token never expires. */
	expiresAt?: string;
	/** Dataset name to capability name (`ingest`, `query`) to what the token may do with it. */
	datasetCapabilities?: Record<string, Record<string, AxiomCapability>>;
	/** Organization capabilities (`dashboards`, `monitors`, ...). Omit to grant none. */
	orgCapabilities?: Record<string, AxiomCapability>;
}

/** A token Axiom made. `token` is its secret, returned once. */
export interface AxiomCreatedToken {
	/** The token's id (not its value). */
	id: string;
	/** The token's name. */
	name: string;
	/** When the token stops working, when it has an expiry. */
	expiresAt?: string;
	/** The secret value. Axiom returns it only on creation and cannot show it again. */
	token?: string;
}

export function tokens(rest: RestClient) {
	return {
		/**
		 * Make an API token (`POST /v2/tokens`). The caller needs a personal access token and the organization id
		 * (`orgId` on the client), and can grant only capabilities it holds itself. The secret `token` is in the answer once.
		 */
		create: (input: CreateAxiomTokenInput): Promise<AxiomCreatedToken> =>
			rest.request<AxiomCreatedToken>("/v2/tokens", { method: "POST", body: input }),
		/**
		 * Delete an API token (`DELETE /v2/tokens/{id}`, answers 204). The id goes in the path through
		 * `encodeURIComponent`. Axiom answers 404 for an id it does not have or one that has expired, which this throws as a
		 * `ProviderApiError` for the caller to read.
		 */
		delete: (id: string): Promise<void> =>
			rest.request<void>(`/v2/tokens/${encodeURIComponent(id)}`, { method: "DELETE" }),
	};
}
