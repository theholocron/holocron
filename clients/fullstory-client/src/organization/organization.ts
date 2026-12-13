import type { RestClient } from "../utils.js";

/** One quota's usage in the current period; FullStory sends the numbers as strings. */
export interface FullStoryQuota {
	/** How much of the quota the organization has used. */
	usage: string;
	/** The quota's limit. */
	limit: string;
	/** Start of the period, an ISO 8601 timestamp. */
	period_start: string;
	/** End of the period, an ISO 8601 timestamp. */
	period_end: string;
}

/** The quotas of the organization an API key belongs to. */
export interface FullStoryQuotas {
	/** Recorded sessions. */
	session_quota: FullStoryQuota;
	/** Events sent through the server API. */
	server_event_quota: FullStoryQuota;
}

/** The `organization` group of the client. */
export function organization(rest: RestClient) {
	return {
		/**
		 * Returns the quota usage of the key's organization. A read the lowest (Standard) key level may make, so it is
		 * the cheapest authenticated call that proves a key. It names no organization.
		 * @see https://developer.fullstory.com/server/organization/get-quotas
		 */
		quotas: (): Promise<FullStoryQuotas> => rest.request<FullStoryQuotas>("/v2/organization/quotas"),
	};
}
