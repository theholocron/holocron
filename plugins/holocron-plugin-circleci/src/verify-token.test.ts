import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { verifyToken } from "./verify-token.js";

describe("verifyToken", () => {
	it("names the login and display name", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "1", login: "newton", name: "Newton" } }]);
		expect(await verifyToken("tok", { fetch })).toEqual({ ok: true, subject: "newton (Newton)" });
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/me");
	});

	it("names the login alone when there is no display name, and honours baseUrl", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "1", login: "newton" } }]);
		expect(await verifyToken("tok", { fetch, baseUrl: "https://x.invalid/api/v2" })).toEqual({
			ok: true,
			subject: "newton",
		});
		expect(calls[0]?.url).toBe("https://x.invalid/api/v2/me");
	});

	it("answers the failure message for a refused token, never the token", async () => {
		const { fetch } = stubFetch([{ status: 401, body: { message: "You must log in first." } }]);
		const out = await verifyToken("tok-secret", { fetch });
		expect(out.ok).toBe(false);
		expect(JSON.stringify(out)).not.toContain("tok-secret");
	});
});
