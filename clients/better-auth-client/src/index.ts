import { users } from "./users/users.js";
import { type BetterAuthClientOptions, createBetterAuthRestClient } from "./utils.js";

export type {
	BetterAuthUser,
	BetterAuthUsersListParams,
	BetterAuthUsersPage,
	CreateBetterAuthUserInput,
} from "./users/users.js";
export type { BetterAuthClientOptions } from "./utils.js";
export { authBaseUrl, DEFAULT_BASE_PATH } from "./utils.js";

/** Creates a client for one application's Better Auth admin routes, with a `users` group sharing one REST transport. */
export function createBetterAuthClient(opts: BetterAuthClientOptions) {
	const rest = createBetterAuthRestClient(opts);
	return {
		users: users(rest),
	};
}

/** The client returned by `createBetterAuthClient`. */
export type BetterAuthClient = ReturnType<typeof createBetterAuthClient>;
