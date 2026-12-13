import { events } from "./events/events.js";
import { organization } from "./organization/organization.js";
import { sessions } from "./sessions/sessions.js";
import { users } from "./users/users.js";
import { createFullStoryRestClient, type FullStoryClientOptions } from "./utils.js";

export type {
	FullStoryBrowserContext,
	FullStoryDeviceContext,
	FullStoryEventContext,
	FullStoryEventInput,
	FullStoryEventSession,
	FullStoryEventUser,
	FullStoryLocationContext,
	FullStoryMobileContext,
} from "./events/events.js";
export type { FullStoryQuota, FullStoryQuotas } from "./organization/organization.js";
export type { FullStoryListSessionsQuery, FullStorySession } from "./sessions/sessions.js";
export type {
	FullStoryListUsersQuery,
	FullStorySchema,
	FullStoryUser,
	FullStoryUserInput,
	FullStoryUserPage,
} from "./users/users.js";
export type { FullStoryClientOptions } from "./utils.js";
export { FULLSTORY_API_URL } from "./utils.js";

/** Creates a FullStory server API client with `organization`, `users`, `events` and `sessions` groups, sharing one REST client. */
export function createFullStoryClient(opts: FullStoryClientOptions) {
	const rest = createFullStoryRestClient(opts);
	return {
		organization: organization(rest),
		users: users(rest),
		events: events(rest),
		sessions: sessions(rest),
	};
}

/** The client `createFullStoryClient` returns. */
export type FullStoryClient = ReturnType<typeof createFullStoryClient>;
