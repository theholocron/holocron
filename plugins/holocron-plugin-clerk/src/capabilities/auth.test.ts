import { ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createClerkClient } from "../rest.js";
import { ClerkAuth } from "./auth.js";

function makeAuth(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const client = createClerkClient({ token: "sk_test_pat", fetch });
	const auth = new ClerkAuth(() => client);
	return { auth, calls };
}

describe("ClerkAuth identity", () => {
	it("reports key and providerName for the capability map", () => {
		const { auth } = makeAuth([]);
		expect(auth.key).toBe("auth");
		expect(auth.providerName).toBe("clerk");
	});
});

describe("ClerkAuth.describe", () => {
	it("lists the runtime env keys a Clerk-using app needs", async () => {
		const { auth } = makeAuth([]);
		const desc = await auth.describe();
		expect(desc.provider).toBe("clerk");
		expect(desc.envKeys).toEqual(["CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"]);
	});
});

describe("ClerkAuth.whoami", () => {
	it("GETs /users/count and surfaces total_count", async () => {
		const { auth, calls } = makeAuth([{ status: 200, body: { total_count: 42 } }]);
		const result = await auth.whoami();
		expect(calls[0]?.url).toBe("https://api.clerk.com/v1/users/count");
		expect(result.provider).toBe("clerk");
		expect(result.details?.userCount).toBe(42);
	});

	it("propagates ProviderApiError on auth failure", async () => {
		const { auth } = makeAuth([{ status: 401, text: "invalid secret key" }]);
		await expect(auth.whoami()).rejects.toBeInstanceOf(ProviderApiError);
	});
});

describe("ClerkAuth.ensureWebhookApp", () => {
	it("POSTs /webhooks/svix on a fresh instance", async () => {
		const { auth, calls } = makeAuth([{ status: 200, body: {} }]);
		const result = await auth.ensureWebhookApp!();
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://api.clerk.com/v1/webhooks/svix");
		expect(result).toEqual({ alreadyExists: false });
	});

	it('treats "already exists" errors as a successful no-op', async () => {
		const { auth } = makeAuth([{ status: 400, text: "you_already_have_a_svix_app" }]);
		const result = await auth.ensureWebhookApp!();
		expect(result).toEqual({ alreadyExists: true });
	});

	it('detects "already" in a free-form error body too', async () => {
		const { auth } = makeAuth([{ status: 400, text: '{"errors":[{"message":"this app already exists"}]}' }]);
		expect(await auth.ensureWebhookApp!()).toEqual({ alreadyExists: true });
	});

	it("treats Clerk's real svix_app_exists answer as a successful no-op", async () => {
		const { auth } = makeAuth([
			{
				status: 400,
				body: {
					errors: [
						{
							message: "Only one Svix app is allowed per instance.",
							long_message: "Only one Svix app is allowed per instance.",
							code: "svix_app_exists",
						},
					],
				},
			},
		]);
		expect(await auth.ensureWebhookApp!()).toEqual({ alreadyExists: true });
	});

	it("matches the message when the code is missing", async () => {
		const { auth } = makeAuth([
			{ status: 400, body: { errors: [{ message: "Only one Svix app is allowed per instance." }] } },
		]);
		expect(await auth.ensureWebhookApp!()).toEqual({ alreadyExists: true });
	});

	it("treats a 409 as already there", async () => {
		const { auth } = makeAuth([{ status: 409, text: "conflict" }]);
		expect(await auth.ensureWebhookApp!()).toEqual({ alreadyExists: true });
	});

	it("still fails on a 400 with another code, even one that says exists", async () => {
		const { auth } = makeAuth([
			{
				status: 400,
				body: { errors: [{ message: "That identifier is taken.", code: "form_identifier_exists" }] },
			},
		]);
		await expect(auth.ensureWebhookApp!()).rejects.toBeInstanceOf(ProviderApiError);
	});

	it("rethrows unrelated errors (e.g. 401 invalid auth)", async () => {
		const { auth } = makeAuth([{ status: 401, text: "invalid secret key" }]);
		await expect(auth.ensureWebhookApp!()).rejects.toBeInstanceOf(ProviderApiError);
	});
});

describe("ClerkAuth.getWebhookDashboardUrl", () => {
	it("POSTs /webhooks/svix_url and returns the url field", async () => {
		const { auth, calls } = makeAuth([{ status: 200, body: { url: "https://app.svix.com/login/abc" } }]);
		const result = await auth.getWebhookDashboardUrl!();
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://api.clerk.com/v1/webhooks/svix_url");
		expect(result).toEqual({ url: "https://app.svix.com/login/abc" });
	});

	it("falls back to svix_url when older shape responds", async () => {
		const { auth } = makeAuth([{ status: 200, body: { svix_url: "https://app.svix.com/login/legacy" } }]);
		const result = await auth.getWebhookDashboardUrl!();
		expect(result.url).toBe("https://app.svix.com/login/legacy");
	});

	it("throws when neither url field is present", async () => {
		const { auth } = makeAuth([{ status: 200, body: {} }]);
		await expect(auth.getWebhookDashboardUrl!()).rejects.toThrow(/no `url` field/);
	});
});

describe("ClerkAuth.ensureRelaySource", () => {
	const input = {
		source: "clerk",
		url: "https://comlink.example.dev/clerk",
		name: "Clerk",
		events: ["user.created", "user.deleted"],
		secret: "a".repeat(64),
	};

	it("makes sure the Svix app exists, creates no endpoint and returns the dashboard steps as a todo", async () => {
		const { auth, calls } = makeAuth([{ status: 200, body: {} }]);
		const result = await auth.ensureRelaySource!(input);
		expect(calls).toHaveLength(1);
		expect(calls[0]?.url).toBe("https://api.clerk.com/v1/webhooks/svix");
		expect(result.created).toBe(false);
		expect(result.updated).toEqual([]);
		expect(result.secret).toBeUndefined();
		const todo = (result.todo ?? []).join(" ");
		expect(todo).toContain("https://comlink.example.dev/clerk");
		expect(todo).toContain("user.created, user.deleted");
		expect(todo).toContain("COMLINK_CLERK_SECRET");
		expect(todo).toContain("whsec_");
		expect(todo).not.toContain(input.secret);
	});

	it("tolerates an existing Svix app and lists the default events when none are declared", async () => {
		const { auth } = makeAuth([{ status: 400, text: "you_already_have_a_svix_app" }]);
		const { events: _e, ...rest } = input;
		const result = await auth.ensureRelaySource!(rest);
		expect((result.todo ?? []).join(" ")).toContain("the events the Comlink clerk source carries");
	});

	it("returns no todo once the layout says the endpoint is made", async () => {
		const { auth } = makeAuth([{ status: 400, text: "you_already_have_a_svix_app" }]);
		expect(await auth.ensureRelaySource!({ ...input, options: { confirmed: true } })).toEqual({
			created: false,
			updated: [],
		});
	});

	it("propagates a Clerk failure", async () => {
		const { auth } = makeAuth([{ status: 401, text: "invalid secret key" }]);
		await expect(auth.ensureRelaySource!(input)).rejects.toBeInstanceOf(ProviderApiError);
	});

	it("has no inspectRelaySource, because nothing about an endpoint can be read", () => {
		const { auth } = makeAuth([]);
		expect("inspectRelaySource" in auth).toBe(false);
	});
});

describe("ClerkAuth.createUser", () => {
	it("POSTs /users with email + password + names, maps response", async () => {
		const { auth, calls } = makeAuth([
			{
				status: 200,
				body: {
					id: "user_2abc",
					email_addresses: [{ email_address: "jane@example.com" }],
				},
			},
		]);
		const result = await auth.createUser!({
			email: "jane@example.com",
			password: "hunter22",
			firstName: "Jane",
			lastName: "Doe",
		});
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://api.clerk.com/v1/users");
		expect(calls[0]?.body).toEqual({
			email_address: ["jane@example.com"],
			password: "hunter22",
			first_name: "Jane",
			last_name: "Doe",
		});
		expect(result).toEqual({ id: "user_2abc", email: "jane@example.com" });
	});

	it("omits first/last name from the body when not provided", async () => {
		const { auth, calls } = makeAuth([
			{
				status: 200,
				body: { id: "user_x", email_addresses: [{ email_address: "a@b.com" }] },
			},
		]);
		await auth.createUser!({ email: "a@b.com", password: "p" });
		expect(calls[0]?.body).toEqual({
			email_address: ["a@b.com"],
			password: "p",
		});
	});

	it("falls back to the input email when Clerk returns no email_addresses", async () => {
		const { auth } = makeAuth([{ status: 200, body: { id: "user_x", email_addresses: [] } }]);
		const result = await auth.createUser!({ email: "a@b.com", password: "p" });
		expect(result.email).toBe("a@b.com");
	});
});

describe("ClerkAuth.createSignInToken", () => {
	const record = { id: "sit_1", object: "sign_in_token", user_id: "user_1", status: "pending", token: "ticket_abc" };

	it("POSTs /sign_in_tokens for the user with a two-minute lifetime and names the redeem parameter", async () => {
		const { auth, calls } = makeAuth([{ status: 200, body: record }]);
		const result = await auth.createSignInToken!({ userId: "user_1" });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://api.clerk.com/v1/sign_in_tokens");
		expect(calls[0]?.body).toEqual({ user_id: "user_1", expires_in_seconds: 120 });
		expect(result).toEqual({ id: "sit_1", token: "ticket_abc", queryParam: "__clerk_ticket" });
	});

	it("passes a lifetime the caller asks for", async () => {
		const { auth, calls } = makeAuth([{ status: 200, body: record }]);
		await auth.createSignInToken!({ userId: "user_1", expiresInSeconds: 30 });
		expect(calls[0]?.body).toEqual({ user_id: "user_1", expires_in_seconds: 30 });
	});
});

describe("ClerkAuth.revokeSignInToken", () => {
	it("POSTs /sign_in_tokens/{id}/revoke", async () => {
		const { auth, calls } = makeAuth([{ status: 200, body: { id: "sit_1", status: "revoked" } }]);
		await auth.revokeSignInToken!("sit_1");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://api.clerk.com/v1/sign_in_tokens/sit_1/revoke");
	});
});

describe("ClerkAuth.ensureWebhookApp — non-string details", () => {
	it("rethrows when ProviderApiError.details is not a string (covers isAlreadyExistsError false branch)", async () => {
		// The HTTP client always stores `details` as a string (raw response text).
		// To reach the `return false` branch we bypass the HTTP layer and throw
		// a ProviderApiError with an object in `details` directly.
		const mockClient = {
			webhooks: {
				ensureSvixApp: async () => {
					throw new ProviderApiError("Webhook error", 500, { nested: "object" });
				},
			},
		};
		const auth = new ClerkAuth(() => mockClient as unknown as import("../rest.js").ClerkClient);
		await expect(auth.ensureWebhookApp!()).rejects.toBeInstanceOf(ProviderApiError);
	});
});
