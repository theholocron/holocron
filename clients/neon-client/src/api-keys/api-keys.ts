import type { RestClient } from "../utils.js";

/** What Neon returns when it makes a personal API key: the value comes back only in this response. */
export interface NeonApiKeyCreated {
	/** Neon's numeric id for the key (not the value). */
	id?: number;
	/** The key's value. Shown once, so the caller must keep it and never print it. */
	key?: string;
	/** The name the key was made with. */
	name?: string;
	/** When the key was made (ISO 8601). */
	created_at?: string;
}

/** What Neon returns when it revokes a personal API key. The value is never part of it. */
export interface NeonApiKeyRevoked {
	/** Neon's numeric id for the key. */
	id?: number;
	/** The name the key was made with. */
	name?: string;
	/** `true` once Neon has revoked the key. */
	revoked?: boolean;
	/** When the key was last used (ISO 8601), or `null`. */
	last_used_at?: string | null;
}

/** The `apiKeys` group of the Neon client. */
export function apiKeys(rest: RestClient) {
	return {
		/** Makes a personal API key for the user the calling key belongs to (`POST /api_keys`). Neon keys carry the user's full access and never expire. */
		create: (keyName: string): Promise<NeonApiKeyCreated> =>
			rest.request<NeonApiKeyCreated>("/api_keys", { method: "POST", body: { key_name: keyName } }),
		/** Revokes a personal API key by its id (`DELETE /api_keys/{key_id}`); the id goes through `encodeURIComponent`. A key Neon does not have is a `ProviderApiError`. */
		revoke: (keyId: string): Promise<NeonApiKeyRevoked> =>
			rest.request<NeonApiKeyRevoked>(`/api_keys/${encodeURIComponent(keyId)}`, { method: "DELETE" }),
	};
}
