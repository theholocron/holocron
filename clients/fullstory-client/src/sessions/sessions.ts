import { type RestClient, toQuery } from "../utils.js";

/** The filters for `sessions.list`; `uid`, `email` or `session_uid` is needed. */
export interface FullStoryListSessionsQuery {
	/** The application-specific user id (the value passed to `FS('setIdentity')`). */
	uid?: string;
	/** The user's email address. */
	email?: string;
	/** The most sessions to return; FullStory defaults to 20. */
	limit?: number;
	/** A customer-defined session id. */
	session_uid?: string;
}

/** A session with the link to its replay. */
export interface FullStorySession {
	/** The FullStory session id. */
	id: string;
	/** A link that opens the replay in the FullStory app. */
	app_url: string;
	/** When the session was created, an ISO 8601 timestamp. */
	created_time: string;
}

/** The `sessions` group of the client. */
export function sessions(rest: RestClient) {
	return {
		/**
		 * Lists the most recent sessions (with replay links) of a user, found by `uid`, `email` or a session's own
		 * `session_uid`. Standard key level.
		 * @see https://developer.fullstory.com/server/sessions/list-sessions
		 */
		list: (query: FullStoryListSessionsQuery): Promise<{ results: FullStorySession[] }> =>
			rest.request<{ results: FullStorySession[] }>("/v2/sessions", { query: toQuery(query) }),
	};
}
