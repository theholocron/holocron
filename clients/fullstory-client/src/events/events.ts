import type { FullStorySchema } from "../users/users.js";
import type { RestClient } from "../utils.js";

/** Who an event belongs to: the application's `uid` or FullStory's `id`. */
export interface FullStoryEventUser {
	/** The application-specific id given to the user. */
	uid?: string;
	/** The FullStory-assigned user id, from `users.create`. */
	id?: string;
}

/** Which session an event attaches to. */
export interface FullStoryEventSession {
	/** The FullStory session id. With it, `user` is not accepted. */
	id?: string;
	/** A customer-defined session id. */
	uid?: string;
	/** Use the user's most recent session within 30 minutes; needs exactly one `user` field. */
	use_most_recent?: boolean;
}

/** The browser an event came from. */
export interface FullStoryBrowserContext {
	/** The page's URL. */
	url?: string;
	/** The browser's user agent. */
	user_agent?: string;
	/** The page that first referred the visitor. */
	initial_referrer?: string;
}

/** The mobile app an event came from. */
export interface FullStoryMobileContext {
	/** The app's id. */
	app_id?: string;
	/** The app's version. */
	app_version?: string;
	/** The app's name. */
	app_name?: string;
	/** The build variant. */
	build_variant?: string;
}

/** The device an event came from. */
export interface FullStoryDeviceContext {
	/** The device maker. */
	manufacturer?: string;
	/** The device model. */
	model?: string;
	/** The screen width in pixels. */
	screen_width?: number;
	/** The screen height in pixels. */
	screen_height?: number;
	/** The viewport width in pixels. */
	viewport_width?: number;
	/** The viewport height in pixels. */
	viewport_height?: number;
}

/** Where an event came from. */
export interface FullStoryLocationContext {
	/** The country. */
	country?: string;
	/** The region. */
	region?: string;
	/** The city. */
	city?: string;
	/** The latitude. */
	latitude?: number;
	/** The longitude. */
	longitude?: number;
	/** The IP address. */
	ip_address?: string;
}

/** The context an event is attached to. */
export interface FullStoryEventContext {
	/** The browser the event came from. */
	browser?: FullStoryBrowserContext;
	/** The mobile app the event came from. */
	mobile?: FullStoryMobileContext;
	/** The device the event came from. */
	device?: FullStoryDeviceContext;
	/** Where the event came from. */
	location?: FullStoryLocationContext;
}

/** The fields `events.create` sends. */
export interface FullStoryEventInput {
	/** The event's name. The only required field. */
	name: string;
	/** Who the event belongs to; leave out when `session.id` names the session. */
	user?: FullStoryEventUser;
	/** The session to attach the event to. */
	session?: FullStoryEventSession;
	/** The context the event is attached to. */
	context?: FullStoryEventContext;
	/** An ISO 8601 timestamp; FullStory's server time when left out, so always set it. */
	timestamp?: string;
	/** The custom event's payload. */
	properties?: Record<string, unknown>;
	/** An optional schema that overrides the types FullStory infers for `properties`. */
	schema?: FullStorySchema;
	/** Page-scoped properties copied onto every event on the page. */
	page_properties?: Record<string, unknown>;
	/** An optional schema for `page_properties`. */
	page_properties_schema?: FullStorySchema;
}

/** The `events` group of the client. */
export function events(rest: RestClient) {
	return {
		/**
		 * Sends one custom event. Standard key level. A 400 with `code: session_page_limit_exceeded` means the named
		 * session is full: send later events to a new session. A 429 with `code: quota_exceeded` means the plan's
		 * server event quota is used up.
		 * @see https://developer.fullstory.com/server/events/create-event
		 */
		create: async (input: FullStoryEventInput): Promise<void> => {
			await rest.request<unknown>("/v2/events", { method: "POST", body: input });
		},
	};
}
