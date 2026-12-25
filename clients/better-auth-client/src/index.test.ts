import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { authBaseUrl, createBetterAuthClient, DEFAULT_BASE_PATH } from "./index.js";

describe("createBetterAuthClient", () => {
	it("sends the API key as x-api-key, not as a bearer token", async () => {
		const { fetch, calls } = stubFetch([{ body: { users: [], total: 0 } }]);
		await createBetterAuthClient({ token: "key_1", url: "https://app.example.com", fetch }).users.list();
		expect(calls[0]?.headers["x-api-key"]).toBe("key_1");
		expect(calls[0]?.headers["authorization"]).toBeUndefined();
	});

	it("uses the application's own address and a custom base path", async () => {
		const { fetch, calls } = stubFetch([{ body: { users: [], total: 0 } }]);
		await createBetterAuthClient({
			token: "key_1",
			url: "http://localhost:3000/",
			basePath: "/auth/",
			fetch,
		}).users.list();
		expect(calls[0]?.url).toBe("http://localhost:3000/auth/admin/list-users");
	});
});

describe("authBaseUrl", () => {
	it("defaults to /api/auth and drops extra slashes", () => {
		expect(DEFAULT_BASE_PATH).toBe("/api/auth");
		expect(authBaseUrl("https://a.example.com///")).toBe("https://a.example.com/api/auth");
	});

	it("leaves the address alone for an empty base path", () => {
		expect(authBaseUrl("https://a.example.com", "/")).toBe("https://a.example.com");
	});
});
