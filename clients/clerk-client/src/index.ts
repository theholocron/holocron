import { instance } from "./instance/instance.js";
import { signInTokens } from "./sign-in-tokens/sign-in-tokens.js";
import { users } from "./users/users.js";
import { type ClerkClientOptions, createClerkRestClient } from "./utils.js";
import { webhooks } from "./webhooks/webhooks.js";

export type { ClerkInstance } from "./instance/instance.js";
export type { ClerkSignInToken, CreateClerkSignInTokenInput } from "./sign-in-tokens/sign-in-tokens.js";
export type {
	ClerkDeletedObject,
	ClerkEmailAddress,
	ClerkPhoneNumber,
	ClerkUser,
	ClerkUserCount,
	ClerkUsersListParams,
	CreateClerkUserInput,
	UpdateClerkUserInput,
} from "./users/users.js";
export type { ClerkClientOptions } from "./utils.js";
export type {
	ClerkOtherEvent,
	ClerkUserCreatedEvent,
	ClerkUserDeletedEvent,
	ClerkUserUpdatedEvent,
	ClerkWebhookDeleted,
	ClerkWebhookErrorCode,
	ClerkWebhookEvent,
	ClerkWebhookEventOf,
	ClerkWebhookHeaders,
	ClerkWebhookUser,
	VerifyWebhookOptions,
} from "./webhooks/verify.js";
export { ClerkWebhookVerificationError, verifyWebhook } from "./webhooks/verify.js";
export type { ClerkSvixApp, ClerkSvixUrl } from "./webhooks/webhooks.js";

/** Creates a Clerk Backend API client with `instance`, `signInTokens`, `users` and `webhooks` groups, all sharing one REST transport. */
export function createClerkClient(opts: ClerkClientOptions) {
	const rest = createClerkRestClient(opts);
	return {
		instance: instance(rest),
		signInTokens: signInTokens(rest),
		users: users(rest),
		webhooks: webhooks(rest),
	};
}

/** The client returned by `createClerkClient`. */
export type ClerkClient = ReturnType<typeof createClerkClient>;
