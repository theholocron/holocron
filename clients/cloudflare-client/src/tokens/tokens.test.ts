import { describe, expect, it } from "vitest";

import { createCloudflareClient } from "../index.js";
import { cfOk, stubFetch } from "../test-helpers.js";

const BASE = "https://cf.test/client/v4";

function client(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return {
		tokens: createCloudflareClient({ token: "tok", baseUrl: BASE, fetch }).tokens,
		calls,
	};
}

describe("tokens.verify", () => {
	it("GETs /user/tokens/verify and returns status", async () => {
		const { tokens, calls } = client([cfOk({ id: "tok-123", status: "active" })]);
		const result = await tokens.verify();
		expect(calls[0]?.url).toContain(`${BASE}/user/tokens/verify`);
		expect(result).toEqual({ id: "tok-123", status: "active" });
	});

	it("returns the expiry and start of validity when Cloudflare gives them", async () => {
		const body = {
			id: "tok-1",
			status: "active",
			expires_on: "2027-01-01T00:00:00Z",
			not_before: "2026-10-01T00:00:00Z",
		};
		const { tokens } = client([cfOk(body)]);
		expect(await tokens.verify()).toEqual(body);
	});
});

describe("tokens.permissionGroups", () => {
	it("GETs /user/tokens/permission_groups", async () => {
		const groups = [{ id: "g1", name: "DNS Write", scopes: ["com.cloudflare.api.account.zone"] }];
		const { tokens, calls } = client([cfOk(groups)]);
		expect(await tokens.permissionGroups()).toEqual(groups);
		expect(calls[0]?.url).toContain(`${BASE}/user/tokens/permission_groups`);
	});
});

describe("tokens.create", () => {
	it("POSTs /user/tokens with the policies and returns the value once", async () => {
		const input = {
			name: "ci",
			policies: [
				{
					effect: "allow" as const,
					resources: { "com.cloudflare.api.account.acc": "*" },
					permission_groups: [{ id: "g2" }],
				},
			],
			expires_on: "2027-01-01T00:00:00Z",
		};
		const { tokens, calls } = client([cfOk({ id: "tok-9", value: "cf-secret", expires_on: input.expires_on })]);
		const result = await tokens.create(input);
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain(`${BASE}/user/tokens`);
		expect(calls[0]?.body).toEqual(input);
		expect(result).toEqual({ id: "tok-9", value: "cf-secret", expires_on: input.expires_on });
	});
});

describe("tokens.delete", () => {
	it("DELETEs /user/tokens/{id} with the id encoded and returns the destroyed id", async () => {
		const { tokens, calls } = client([cfOk({ id: "a/b" })]);
		expect(await tokens.delete("a/b")).toEqual({ id: "a/b" });
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toBe(`${BASE}/user/tokens/a%2Fb`);
	});
});
