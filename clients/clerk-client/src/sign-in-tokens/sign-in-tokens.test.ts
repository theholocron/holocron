import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createClerkClient } from "../index.js";

const TOKEN = "sk_test_abc123";

function makeClient(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const client = createClerkClient({ token: TOKEN, fetch });
	return { client, calls };
}

const signInToken = {
	id: "sit_1",
	object: "sign_in_token",
	user_id: "user_1",
	status: "pending",
	token: "ticket_abc",
	created_at: 1,
	updated_at: 1,
};

describe("signInTokens.create", () => {
	it("POST /sign_in_tokens with the user and the lifetime", async () => {
		const { client, calls } = makeClient([{ body: signInToken }]);
		const result = await client.signInTokens.create({ user_id: "user_1", expires_in_seconds: 120 });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/sign_in_tokens");
		expect(calls[0]?.body).toEqual({ user_id: "user_1", expires_in_seconds: 120 });
		expect(result.token).toBe("ticket_abc");
	});

	it("sends Bearer authorization header", async () => {
		const { client, calls } = makeClient([{ body: signInToken }]);
		await client.signInTokens.create({ user_id: "user_1" });
		expect(calls[0]?.headers.authorization).toBe(`Bearer ${TOKEN}`);
	});
});

describe("signInTokens.revoke", () => {
	it("POST /sign_in_tokens/{id}/revoke", async () => {
		const { client, calls } = makeClient([{ body: { ...signInToken, status: "revoked" } }]);
		const result = await client.signInTokens.revoke("sit_1");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/sign_in_tokens/sit_1/revoke");
		expect(result.status).toBe("revoked");
	});
});
