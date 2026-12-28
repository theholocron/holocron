import type { RestClient } from "../utils.js";

/** A user as the Better Auth admin plugin returns it. Only the fields every instance has are typed; the rest pass through. */
export interface BetterAuthUser {
	/** The user's identifier. */
	id: string;
	/** The user's email address. */
	email: string;
	/** The user's display name. */
	name: string;
	/** Whether the user's email address is verified. */
	emailVerified?: boolean;
	/** The user's role, or roles joined by commas; unset on an instance whose users have none. */
	role?: string | null;
	/** Whether the user is banned. */
	banned?: boolean | null;
	/** When the user was created, as an ISO 8601 string. */
	createdAt?: string;
	/** When the user was last updated, as an ISO 8601 string. */
	updatedAt?: string;
	/** Any field the application's own schema adds. */
	[field: string]: unknown;
}

/** One page of users, as `GET /admin/list-users` answers. */
export interface BetterAuthUsersPage {
	/** The users on this page. */
	users: BetterAuthUser[];
	/** How many users match, across every page. */
	total: number;
	/** The page size that was applied. */
	limit?: number;
	/** How many users were skipped. */
	offset?: number;
}

/** Filters and paging for listing users. */
export interface BetterAuthUsersListParams {
	/** A search term. */
	searchValue?: string;
	/** The field the term is matched against. */
	searchField?: "email" | "name";
	/** How the term is matched; the docs list `contains`, `starts_with` and `ends_with`. */
	searchOperator?: "contains" | "starts_with" | "ends_with";
	/** The maximum number of users to return. The server's default is 100. */
	limit?: number;
	/** How many users to skip. */
	offset?: number;
	/** The field to sort by. */
	sortBy?: string;
	/** The sort direction. */
	sortDirection?: "asc" | "desc";
}

/** The fields the admin plugin requires to create a user, and the two it accepts besides. */
export interface CreateBetterAuthUserInput {
	/** The new user's email address. */
	email: string;
	/** The new user's password. */
	password: string;
	/** The new user's display name. */
	name: string;
	/** A role, or several. */
	role?: string | string[];
	/** Values for fields the application's own schema adds. */
	data?: Record<string, unknown>;
}

/** What `POST /admin/create-user` answers: the docs show the call but not the response, so the user may sit under `user` or at the top. */
type CreateUserResponse = BetterAuthUser | { user: BetterAuthUser };

const PATH = "/admin";

/** Whether the server answered `{ user }` rather than the user itself. */
function isWrapped(result: CreateUserResponse): result is { user: BetterAuthUser } {
	const inner = (result as { user?: unknown }).user;
	return typeof inner === "object" && inner !== null;
}

function buildListQuery(params: BetterAuthUsersListParams): Record<string, string> {
	const query: Record<string, string> = {};
	if (params.searchValue !== undefined) query["searchValue"] = params.searchValue;
	if (params.searchField) query["searchField"] = params.searchField;
	if (params.searchOperator) query["searchOperator"] = params.searchOperator;
	if (params.limit !== undefined) query["limit"] = String(params.limit);
	if (params.offset !== undefined) query["offset"] = String(params.offset);
	if (params.sortBy) query["sortBy"] = params.sortBy;
	if (params.sortDirection) query["sortDirection"] = params.sortDirection;
	return query;
}

export function users(rest: RestClient) {
	return {
		list: (params: BetterAuthUsersListParams = {}): Promise<BetterAuthUsersPage> =>
			rest.request<BetterAuthUsersPage>(`${PATH}/list-users`, { query: buildListQuery(params) }),

		get: (id: string): Promise<BetterAuthUser> =>
			rest.request<BetterAuthUser>(`${PATH}/get-user`, { query: { id } }),

		create: async (data: CreateBetterAuthUserInput): Promise<BetterAuthUser> => {
			const result = await rest.request<CreateUserResponse>(`${PATH}/create-user`, {
				method: "POST",
				body: data,
			});
			return isWrapped(result) ? result.user : result;
		},

		remove: (id: string): Promise<{ success?: boolean }> =>
			rest.request<{ success?: boolean }>(`${PATH}/remove-user`, { method: "POST", body: { userId: id } }),
	};
}
