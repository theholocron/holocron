/**
 * `auth` capability for Clerk.
 *
 * Ported from rando-id/rando.id `adapters/clerk-cli.ts`, swapped from
 * shell-out (`npx clerk@latest api ...`) to direct REST against
 * api.clerk.com/v1.
 *
 * Surface mirrors the Rando shape:
 *
 *  - `whoami` — `GET /users/count`. Cheap reachability probe; the user
 *    count doubles as a sanity signal for the operator.
 *  - `ensureWebhookApp` — `POST /webhooks/svix`. Idempotent — an instance
 *    that has its Svix app answers `400` with code `svix_app_exists`
 *    ("Only one Svix app is allowed per instance."); we suppress it and
 *    return `{ alreadyExists: true }`, so a repeat `setup` passes.
 *  - `getWebhookDashboardUrl` — `POST /webhooks/svix_url`. Returns a
 *    one-time admin login URL to Svix's dashboard so the operator can
 *    finish endpoint config there.
 *  - `createUser` — `POST /users`. Used for seeding test users into
 *    staging without touching the dashboard.
 *  - `describe` — declares the runtime env keys a Clerk-using app needs.
 *
 * The configured secret key (`sk_test_*` vs `sk_live_*`) decides which
 * Clerk instance (Development vs Production) every call hits — there's
 * no per-call instance switch.
 */

import type {
	Auth,
	AuthDescription,
	AuthIdentity,
	AuthSignInToken,
	AuthUser,
	CreateAuthSignInTokenInput,
	CreateAuthUserInput,
	EnsureRelaySourceInput,
	EnsureRelaySourceResult,
	WebhookDashboardInfo,
} from "@theholocron/cli";
import { ProviderApiError } from "@theholocron/cli";

import type { ClerkClient } from "../rest.js";

export type ClerkAuthOptions = Record<string, never>;

/** `auth` capability for Clerk, backed by Clerk's Backend REST API. */
export class ClerkAuth implements Auth {
	/** Capability key; always `"auth"`. */
	readonly key = "auth" as const;
	/** Provider name; always `"clerk"`. */
	readonly providerName = "clerk";

	constructor(
		private readonly client: () => ClerkClient,
		_opts: ClerkAuthOptions = {}
	) {}

	// ── describe ────────────────────────────────────────────────────────

	async describe(): Promise<AuthDescription> {
		return {
			provider: "clerk",
			envKeys: ["CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"],
		};
	}

	// ── whoami ──────────────────────────────────────────────────────────

	async whoami(): Promise<AuthIdentity> {
		const result = await this.client().users.count();
		return {
			provider: "clerk",
			details: { userCount: result.total_count },
		};
	}

	// ── webhook (Svix) ──────────────────────────────────────────────────

	async ensureWebhookApp(): Promise<{ alreadyExists: boolean }> {
		try {
			await this.client().webhooks.ensureSvixApp();
			return { alreadyExists: false };
		} catch (err) {
			if (err instanceof ProviderApiError && isAlreadyExistsError(err)) {
				return { alreadyExists: true };
			}
			throw err;
		}
	}

	async getWebhookDashboardUrl(): Promise<WebhookDashboardInfo> {
		const body = await this.client().webhooks.getSvixUrl();
		const url = body.url ?? body.svix_url;
		if (!url) {
			throw new ProviderApiError("Clerk POST /webhooks/svix_url returned 200 but no `url` field", 500, undefined);
		}
		return { url };
	}

	// ── relay source ────────────────────────────────────────────────────

	/**
	 * Clerk is the one relay source with a manual step (spec `tech-relay-sources`). Clerk delivers through Svix and
	 * neither the Backend API nor the Platform API has a route that makes an endpoint, lists them or returns a `whsec_`
	 * signing secret (checked 2026-11-19: `POST`/`DELETE /webhooks/svix` and `POST /webhooks/svix_url` are the only
	 * webhook routes). So this makes sure the instance's Svix app exists (idempotent) and returns a `todo` naming the
	 * dashboard steps; it never returns a secret and never creates an endpoint. Once the endpoint is made and
	 * `COMLINK_CLERK_SECRET` is synced, set `options.confirmed: true` on the source in the layout to stop the `todo`.
	 */
	async ensureRelaySource(input: EnsureRelaySourceInput): Promise<EnsureRelaySourceResult> {
		await this.ensureWebhookApp();
		if (input.options?.["confirmed"] === true) return { created: false, updated: [] };
		const events = input.events?.length ? input.events.join(", ") : "the events the Comlink clerk source carries";
		const binding = `COMLINK_${input.source.toUpperCase()}_SECRET`;
		return {
			created: false,
			updated: [],
			todo: [
				`Clerk has no API to make a webhook endpoint: in the Clerk Dashboard open Configure, Webhooks, Add Endpoint, set the URL to ${input.url}, tick ${events}, and save.`,
				`Copy the endpoint's Signing Secret (whsec_...) from its page into the prod 1Password Environment as ${binding}, run \`holocron sync secrets --env prod --cwd apps/comlink --worker comlink\`, then set \`options: { confirmed: true }\` on the \`${input.source}\` relay source to clear this step.`,
			],
		};
	}

	// ── users ───────────────────────────────────────────────────────────

	async createUser(input: CreateAuthUserInput): Promise<AuthUser> {
		const user = await this.client().users.create({
			email_address: [input.email],
			password: input.password,
			...(input.firstName ? { first_name: input.firstName } : {}),
			...(input.lastName ? { last_name: input.lastName } : {}),
		});
		const email = user.email_addresses[0]?.email_address ?? input.email;
		return { id: user.id, email };
	}

	// ── sign-in tokens ──────────────────────────────────────────────────

	/**
	 * `POST /sign_in_tokens`: a one-time ticket for an existing user. The browser redeems it as the `ticket` strategy
	 * by opening the app's sign-in page with `?__clerk_ticket=<token>`, so no password or sign-in form is involved
	 * (`holocron screenshot`). The ticket is a credential and is returned, never logged. It lives two minutes unless
	 * the caller asks for another lifetime. Not verified against a live instance.
	 */
	async createSignInToken(input: CreateAuthSignInTokenInput): Promise<AuthSignInToken> {
		const result = await this.client().signInTokens.create({
			user_id: input.userId,
			expires_in_seconds: input.expiresInSeconds ?? 120,
		});
		return { id: result.id, token: result.token, queryParam: "__clerk_ticket" };
	}

	/** `POST /sign_in_tokens/{id}/revoke`, so a ticket nobody redeemed cannot be used later. */
	async revokeSignInToken(id: string): Promise<void> {
		await this.client().signInTokens.revoke(id);
	}
}

/**
 * Clerk answers a repeat `POST /webhooks/svix` for an instance that has its Svix app with
 * `400 {"errors":[{"message":"Only one Svix app is allowed per instance.","code":"svix_app_exists"}]}` (#3309).
 * Older answers carried "already" in the text, and a 409 is also taken as "there". Treat each as a successful no-op
 * so `ensureWebhookApp` is idempotent. Any other 400 (another `code`, even one that contains "exists") and every
 * other status is a failure. `details` is the raw response text.
 */
function isAlreadyExistsError(err: ProviderApiError): boolean {
	if (err.status === 409) return true;
	if (typeof err.details !== "string") return false;
	const text = err.details.toLowerCase();
	return text.includes("svix_app_exists") || text.includes("only one svix app") || text.includes("already");
}
