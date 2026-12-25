/**
 * `auth` capability for Better Auth (spec `tech-better-auth-provider`).
 *
 * Better Auth is a library the application hosts itself, so there is no vendor API: every call goes to the
 * application's own `<BETTER_AUTH_URL>/api/auth` admin routes with an admin user's API key.
 *
 *  - `describe` — declares the runtime env keys an app using Better Auth with Apple sign-in needs. No call.
 *  - `whoami` — `GET /admin/list-users?limit=1`. Proves the key reaches the admin routes; the total is the user count.
 *  - `createUser` — check, then create (`GET /admin/list-users`, then `POST /admin/create-user`); an existing user is
 *    returned as it is. The docs do not say what create-user answers for an existing email, so it is never relied on.
 *
 * Not implemented, on purpose: `ensureWebhookApp`, `getWebhookDashboardUrl`, `ensureRelaySource`, `syncWebhook`
 * (Better Auth has no webhook service; the application writes its own users), `createSignInToken` and
 * `revokeSignInToken` (no one-time sign-in ticket in the docs read). `setup` records a skip for the missing ones.
 */

import type { Auth, AuthDescription, AuthIdentity, AuthUser, CreateAuthUserInput } from "@theholocron/cli";
import { ProviderApiError } from "@theholocron/cli";

import type { BetterAuthClient } from "../rest.js";

export type BetterAuthAuthOptions = Record<string, never>;

/** The runtime variables an application using Better Auth, its admin routes and Sign in with Apple reads. */
export const ENV_KEYS = [
	"BETTER_AUTH_SECRET",
	"BETTER_AUTH_URL",
	"APPLE_CLIENT_ID",
	"APPLE_TEAM_ID",
	"APPLE_KEY_ID",
	"APPLE_PRIVATE_KEY",
];

/** `auth` capability for Better Auth, backed by an application's own admin routes. */
export class BetterAuthAuth implements Auth {
	/** Capability key; always `"auth"`. */
	readonly key = "auth" as const;
	/** Provider name; always `"better-auth"`. */
	readonly providerName = "better-auth";

	constructor(
		private readonly client: () => BetterAuthClient,
		private readonly baseUrl: () => string = () => "",
		_opts: BetterAuthAuthOptions = {}
	) {}

	// ── describe ────────────────────────────────────────────────────────

	async describe(): Promise<AuthDescription> {
		return { provider: "better-auth", envKeys: [...ENV_KEYS] };
	}

	// ── whoami ──────────────────────────────────────────────────────────

	async whoami(): Promise<AuthIdentity> {
		const page = await this.client().users.list({ limit: 1 });
		return {
			provider: "better-auth",
			details: { userCount: page.total, baseUrl: this.baseUrl() },
		};
	}

	// ── users ───────────────────────────────────────────────────────────

	async createUser(input: CreateAuthUserInput): Promise<AuthUser> {
		const existing = await this.findByEmail(input.email);
		if (existing) return existing;
		const name = [input.firstName, input.lastName].filter(Boolean).join(" ") || input.email;
		try {
			const user = await this.client().users.create({ email: input.email, password: input.password, name });
			return { id: user.id, email: user.email ?? input.email };
		} catch (err) {
			// The docs do not say what create-user answers for an existing email, so a refusal that reads as "exists"
			// is checked against the list again instead of being believed.
			if (err instanceof ProviderApiError && looksLikeAlreadyExists(err)) {
				const raced = await this.findByEmail(input.email);
				if (raced) return raced;
			}
			throw err;
		}
	}

	private async findByEmail(email: string): Promise<AuthUser | undefined> {
		const page = await this.client().users.list({ searchField: "email", searchValue: email, limit: 100 });
		const wanted = email.toLowerCase();
		const match = page.users.find((user) => user.email.toLowerCase() === wanted);
		return match ? { id: match.id, email: match.email } : undefined;
	}
}

/** A 409, or a 400 or 422 whose text says the user "already" exists; `details` is the raw response text. */
function looksLikeAlreadyExists(err: ProviderApiError): boolean {
	if (err.status === 409) return true;
	if (err.status !== 400 && err.status !== 422) return false;
	const text = String(err.details).toLowerCase();
	return text.includes("already") || text.includes("exists");
}
