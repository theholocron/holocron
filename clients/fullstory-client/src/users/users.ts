import { type RestClient, toQuery } from "../utils.js";

/** A user's declared field types, keyed by property name. */
export interface FullStorySchema {
	/** A mapping of property names to their types, overriding FullStory's own inference. */
	properties?: Record<string, unknown>;
}

/** The fields `users.create` and `users.update` send. */
export interface FullStoryUserInput {
	/** The application-specific id given to the user. */
	uid?: string;
	/** The name shown for the user. */
	display_name?: string;
	/** The user's email address. */
	email?: string;
	/** Custom properties for the user. */
	properties?: Record<string, unknown>;
	/** An optional schema that overrides the types FullStory infers for `properties`. */
	schema?: FullStorySchema;
}

/** A user as FullStory returns it. */
export interface FullStoryUser {
	/** The FullStory-assigned user id. */
	id: string;
	/** The application-specific id. */
	uid?: string;
	/** The name shown for the user. */
	display_name?: string;
	/** The user's email address. */
	email?: string;
	/** True while FullStory is deleting the user. */
	is_being_deleted?: boolean;
	/** Custom properties. */
	properties?: Record<string, unknown>;
	/** The property types, with `include_schema`. */
	schema?: FullStorySchema;
	/** Properties whose sent values conflict with their declared type. */
	type_conflicts?: FullStorySchema;
	/** A link to the user's profile in the FullStory app. */
	app_url?: string;
}

/** Filters for `users.list`. */
export interface FullStoryListUsersQuery {
	/** The application-specific id. */
	uid?: string;
	/** The email address. */
	email?: string;
	/** The display name. */
	display_name?: string;
	/** Only identified users (true) or only anonymous ones (false). */
	is_identified?: boolean;
	/** The `next_page_token` of the previous page; send the same filters. */
	page_token?: string;
	/** Include each user's schema. */
	include_schema?: boolean;
}

/** One page of users. */
export interface FullStoryUserPage {
	/** The users on this page. */
	results: FullStoryUser[];
	/** The total number of matching users, as a string. */
	total_records?: string;
	/** The token for the next page; absent on the last. */
	next_page_token?: string;
	/** A link to the matching users in the FullStory app. */
	app_url?: string;
}

/** The `users` group of the client. */
export function users(rest: RestClient) {
	return {
		/**
		 * Creates a user, or updates the one already identified by `uid` (an upsert). Standard key level.
		 * @see https://developer.fullstory.com/server/users/create-user
		 */
		create: (input: FullStoryUserInput): Promise<{ id: string }> =>
			rest.request<{ id: string }>("/v2/users", { method: "POST", body: input }),
		/**
		 * Reads one user by its FullStory id. Needs an Architect key.
		 * @see https://developer.fullstory.com/server/users/get-user
		 */
		get: (id: string, opts: { include_schema?: boolean } = {}): Promise<FullStoryUser> =>
			rest.request<FullStoryUser>(`/v2/users/${encodeURIComponent(id)}`, { query: toQuery(opts) }),
		/**
		 * Lists the users that match the filters, a page at a time. Needs an Architect key.
		 * @see https://developer.fullstory.com/server/users/list-users
		 */
		list: (query: FullStoryListUsersQuery = {}): Promise<FullStoryUserPage> =>
			rest.request<FullStoryUserPage>("/v2/users", { query: toQuery(query) }),
		/**
		 * Updates a user by its FullStory id. Standard key level.
		 * @see https://developer.fullstory.com/server/users/update-user
		 */
		update: (id: string, input: FullStoryUserInput): Promise<{ id: string }> =>
			rest.request<{ id: string }>(`/v2/users/${encodeURIComponent(id)}`, { method: "POST", body: input }),
		/**
		 * Deletes a user by its FullStory id. Needs an Architect key. Deleting by the application's `uid` (a query
		 * parameter the docs describe without saying which path it goes with) is not modelled.
		 * @see https://developer.fullstory.com/server/users/delete-user
		 */
		delete: async (id: string): Promise<void> => {
			await rest.request<void>(`/v2/users/${encodeURIComponent(id)}`, {
				method: "DELETE",
				expectNoContent: true,
			});
		},
	};
}
