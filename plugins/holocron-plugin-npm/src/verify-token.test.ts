import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { verifyToken } from "./verify-token.js";

describe("verifyToken", () => {
	it("returns the user name from /-/whoami", async () => {
		const stub = stubFetch([{ body: { username: "holocron-bot" } }]);
		const result = await verifyToken("npm-tok", { fetch: stub.fetch });
		expect(result).toEqual({ ok: true, subject: "user holocron-bot" });
		expect(stub.calls[0]?.url).toBe("https://registry.npmjs.org/-/whoami");
	});

	it("passes baseUrl through", async () => {
		const stub = stubFetch([{ body: { username: "a" } }]);
		await verifyToken("npm-tok", { baseUrl: "https://registry.test.invalid", fetch: stub.fetch });
		expect(stub.calls[0]?.url).toBe("https://registry.test.invalid/-/whoami");
	});

	it("returns the error message, without the token, for a refused token", async () => {
		const stub = stubFetch([{ status: 401, body: { error: "unauthorized" } }]);
		const result = await verifyToken("npm-secret-tok", { fetch: stub.fetch });
		expect(result.ok).toBe(false);
		expect((result as { message: string }).message).toMatch(/401/);
		expect(JSON.stringify(result)).not.toContain("npm-secret-tok");
	});
});
