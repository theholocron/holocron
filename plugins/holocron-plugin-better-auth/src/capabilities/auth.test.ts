import { ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createBetterAuthClient } from "../rest.js";
import { BetterAuthAuth, ENV_KEYS } from "./auth.js";

const URL_ = "https://app.example.com";
const JANE = { id: "u1", email: "Jane@Example.com", name: "Jane" };

function makeAuth(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const client = createBetterAuthClient({ token: "key_1", url: URL_, fetch });
	return {
		auth: new BetterAuthAuth(
			() => client,
			() => URL_
		),
		calls,
	};
}

describe("BetterAuthAuth identity", () => {
	it("reports key and providerName for the capability map", () => {
		const { auth } = makeAuth([]);
		expect(auth.key).toBe("auth");
		expect(auth.providerName).toBe("better-auth");
	});

	it("implements none of the webhook or sign-in-ticket methods, which Better Auth has no equivalent for", () => {
		const { auth } = makeAuth([]);
		const bare = auth as unknown as Record<string, unknown>;
		for (const method of [
			"ensureWebhookApp",
			"getWebhookDashboardUrl",
			"ensureRelaySource",
			"syncWebhook",
			"createSignInToken",
			"revokeSignInToken",
		]) {
			expect(bare[method]).toBeUndefined();
		}
	});

	it("falls back to an empty address when none is given", async () => {
		const { fetch } = stubFetch([{ body: { users: [], total: 0 } }]);
		const client = createBetterAuthClient({ token: "key_1", url: URL_, fetch });
		const identity = await new BetterAuthAuth(() => client).whoami();
		expect(identity.details?.baseUrl).toBe("");
	});
});

describe("BetterAuthAuth.describe", () => {
	it("lists the runtime env keys, with the Apple ones and no admin key", async () => {
		const { auth } = makeAuth([]);
		const desc = await auth.describe();
		expect(desc.provider).toBe("better-auth");
		expect(desc.envKeys).toEqual([
			"BETTER_AUTH_SECRET",
			"BETTER_AUTH_URL",
			"APPLE_CLIENT_ID",
			"APPLE_TEAM_ID",
			"APPLE_KEY_ID",
			"APPLE_PRIVATE_KEY",
		]);
		expect(desc.envKeys).not.toContain("BETTER_AUTH_API_KEY");
	});

	it("returns a copy, so a caller cannot change the declared list", async () => {
		const { auth } = makeAuth([]);
		(await auth.describe()).envKeys.push("X");
		expect(ENV_KEYS).not.toContain("X");
	});
});

describe("BetterAuthAuth.whoami", () => {
	it("lists one user and surfaces the total and the address", async () => {
		const { auth, calls } = makeAuth([{ body: { users: [], total: 42 } }]);
		const result = await auth.whoami();
		expect(calls[0]?.url).toBe("https://app.example.com/api/auth/admin/list-users?limit=1");
		expect(result).toEqual({ provider: "better-auth", details: { userCount: 42, baseUrl: URL_ } });
	});

	it("propagates ProviderApiError when the key is refused", async () => {
		const { auth } = makeAuth([{ status: 401, text: "unauthorized" }]);
		await expect(auth.whoami()).rejects.toBeInstanceOf(ProviderApiError);
	});
});

describe("BetterAuthAuth.createUser", () => {
	it("creates a user who is not there, naming them from the first and last name", async () => {
		const { auth, calls } = makeAuth([
			{ body: { users: [], total: 0 } },
			{ body: { id: "u2", email: "new@example.com", name: "New Person" } },
		]);
		const user = await auth.createUser({
			email: "new@example.com",
			password: "pw",
			firstName: "New",
			lastName: "Person",
		});
		expect(user).toEqual({ id: "u2", email: "new@example.com" });
		expect(calls[0]?.url).toContain("searchField=email");
		expect(calls[0]?.url).toContain("searchValue=new%40example.com");
		expect(calls[1]?.method).toBe("POST");
		expect(calls[1]?.body).toEqual({ email: "new@example.com", password: "pw", name: "New Person" });
	});

	it("names the user after the email when no name is given", async () => {
		const { auth, calls } = makeAuth([
			{ body: { users: [], total: 0 } },
			{ body: { id: "u2", email: "n@example.com" } },
		]);
		await auth.createUser({ email: "n@example.com", password: "pw" });
		expect((calls[1]?.body as { name: string }).name).toBe("n@example.com");
	});

	it("falls back to the given email when the server's answer has none", async () => {
		const { auth } = makeAuth([{ body: { users: [], total: 0 } }, { body: { id: "u2" } }]);
		expect(await auth.createUser({ email: "n@example.com", password: "pw" })).toEqual({
			id: "u2",
			email: "n@example.com",
		});
	});

	it("returns an existing user, matched by email without regard to case, and creates nothing", async () => {
		const { auth, calls } = makeAuth([{ body: { users: [JANE], total: 1 } }]);
		const user = await auth.createUser({ email: "jane@example.com", password: "pw" });
		expect(user).toEqual({ id: "u1", email: "Jane@Example.com" });
		expect(calls).toHaveLength(1);
	});

	it("does not take a partial search hit for the user", async () => {
		const other = { id: "u9", email: "jane@example.com.au", name: "Other" };
		const { auth, calls } = makeAuth([
			{ body: { users: [other], total: 1 } },
			{ body: { id: "u2", email: "jane@example.com", name: "jane@example.com" } },
		]);
		expect((await auth.createUser({ email: "jane@example.com", password: "pw" })).id).toBe("u2");
		expect(calls).toHaveLength(2);
	});

	it.each([
		[409, "conflict"],
		[400, "User already exists"],
		[422, "email exists"],
	])("returns the user the list then shows when create answers %i (%s)", async (status, text) => {
		const { auth, calls } = makeAuth([
			{ body: { users: [], total: 0 } },
			{ status, text },
			{ body: { users: [JANE], total: 1 } },
		]);
		const user = await auth.createUser({ email: "jane@example.com", password: "pw" });
		expect(user.id).toBe("u1");
		expect(calls).toHaveLength(3);
	});

	it("throws a refusal that reads as 'exists' when the user is still not in the list", async () => {
		const { auth } = makeAuth([
			{ body: { users: [], total: 0 } },
			{ status: 409, text: "conflict" },
			{ body: { users: [], total: 0 } },
		]);
		await expect(auth.createUser({ email: "x@example.com", password: "pw" })).rejects.toBeInstanceOf(
			ProviderApiError
		);
	});

	it.each([
		[400, "password too short"],
		[403, "already forbidden"],
		[500, "boom"],
	])("throws any other failure, %i (%s), without a second look", async (status, text) => {
		const { auth, calls } = makeAuth([{ body: { users: [], total: 0 } }, { status, text }]);
		await expect(auth.createUser({ email: "x@example.com", password: "pw" })).rejects.toBeInstanceOf(
			ProviderApiError
		);
		expect(calls).toHaveLength(2);
	});
});
