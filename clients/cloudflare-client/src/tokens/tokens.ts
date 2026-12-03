import { cfRequest, type RestClient } from "../utils.js";

/** The result of verifying the API token in use. */
export interface CfTokenVerification {
	/** The token's identifier. */
	id: string;
	/** Whether the token is active, disabled or expired. */
	status: "active" | "disabled" | "expired";
	/** When the token expires (ISO 8601), absent for a token that never does. */
	expires_on?: string;
	/** When the token becomes valid (ISO 8601), absent when it was not set. Not the creation time, but where it starts. */
	not_before?: string;
}

/** One permission an API token can be given, as Cloudflare lists it (`Zone Read`, `DNS Write`). */
export interface CfPermissionGroup {
	/** The group's id, which a token policy names. */
	id: string;
	/** The group's name. */
	name: string;
	/** The resource scopes the group applies to (`com.cloudflare.api.account`, `com.cloudflare.api.account.zone`). */
	scopes?: string[];
}

/** One policy of a token: which permission groups it grants on which resources. */
export interface CfTokenPolicy {
	/** Always `allow`: a token policy only grants. */
	effect: "allow";
	/** The resources the policy covers, by resource name (`com.cloudflare.api.account.<id>`), each `"*"` for all of its kind. */
	resources: Record<string, string>;
	/** The permission groups granted, by id. */
	permission_groups: { id: string }[];
}

/** What `tokens.create()` sends. */
export interface CfCreateTokenInput {
	/** The name the token is shown under. */
	name: string;
	/** What the token may do. */
	policies: CfTokenPolicy[];
	/** When the token stops working (ISO 8601). Left out: it never does. */
	expires_on?: string;
	/** When the token becomes valid (ISO 8601). */
	not_before?: string;
}

/** A token Cloudflare made. The value is given only in this response. */
export interface CfCreatedToken {
	/** The token's identifier (not its value). */
	id: string;
	/** The name it was made with. */
	name?: string;
	/** The token's value. Shown once; never log it. */
	value: string;
	/** When it expires (ISO 8601), absent when it never does. */
	expires_on?: string;
}

/** What `tokens.delete()` returns: the id of the token Cloudflare destroyed. */
export interface CfDeletedToken {
	/** The destroyed token's identifier. */
	id: string;
}

export function tokens(rest: RestClient) {
	return {
		verify: (): Promise<CfTokenVerification> => cfRequest<CfTokenVerification>(rest, "GET", "/user/tokens/verify"),
		/** `GET /user/tokens/permission_groups`: every permission a token can be given, with its id. */
		permissionGroups: (): Promise<CfPermissionGroup[]> =>
			cfRequest<CfPermissionGroup[]>(rest, "GET", "/user/tokens/permission_groups"),
		/** `POST /user/tokens`: makes an API token and returns its value, once. Needs a token with `API Tokens: Edit`. */
		create: (input: CfCreateTokenInput): Promise<CfCreatedToken> =>
			cfRequest<CfCreatedToken>(rest, "POST", "/user/tokens", input),
		/**
		 * `DELETE /user/tokens/{token_id}`: destroys an API token. Needs a token with `API Tokens: Write`. The id goes into the
		 * path through `encodeURIComponent`. An unknown id is a `ProviderApiError` (404) the caller decides about.
		 */
		delete: (id: string): Promise<CfDeletedToken> =>
			cfRequest<CfDeletedToken>(rest, "DELETE", `/user/tokens/${encodeURIComponent(id)}`),
	};
}
