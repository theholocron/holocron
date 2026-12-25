import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { verifyToken } from "./verify-token.js";

describe("verifyToken", () => {
	it("lists one user and names the application and its user count", async () => {
		const { fetch, calls } = stubFetch([{ body: { users: [], total: 7 } }]);
		const result = await verifyToken("key_1", { baseUrl: "https://app.example.com", fetch });
		expect(result).toEqual({ ok: true, subject: "https://app.example.com (7 users)" });
		expect(calls[0]?.url).toBe("https://app.example.com/api/auth/admin/list-users?limit=1");
		expect(calls[0]?.headers["x-api-key"]).toBe("key_1");
	});

	it("honours a custom base path", async () => {
		const { fetch, calls } = stubFetch([{ body: { users: [], total: 0 } }]);
		await verifyToken("key_1", { baseUrl: "https://app.example.com", basePath: "/auth", fetch });
		expect(calls[0]?.url).toBe("https://app.example.com/auth/admin/list-users?limit=1");
	});

	it("reports the reason for a refused key and never the key", async () => {
		const { fetch } = stubFetch([{ status: 403, text: "forbidden" }]);
		const result = await verifyToken("key_secret_1", { baseUrl: "https://app.example.com", fetch });
		expect(result.ok).toBe(false);
		expect(JSON.stringify(result)).not.toContain("key_secret_1");
	});
});
