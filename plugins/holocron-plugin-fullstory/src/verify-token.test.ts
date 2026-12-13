import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { verifyToken } from "./verify-token.js";

const BASE = "https://fullstory.test";

describe("verifyToken", () => {
	it("returns ok:true with the org label and sessions used", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { session_quota: { usage: "12", limit: "1000" }, server_event_quota: {} } },
		]);
		const result = await verifyToken("na1.key", { baseUrl: BASE, fetch });
		expect(result).toEqual({ ok: true, subject: "fullstory (na1), sessions 12 of 1000" });
		expect(calls[0]?.headers.authorization).toBe("Basic na1.key");
	});

	it("returns ok:false on 401", async () => {
		const { fetch } = stubFetch([
			{ status: 401, body: { message: "access is unauthorized", code: "unauthorized" } },
		]);
		const result = await verifyToken("bad", { baseUrl: BASE, fetch });
		expect(result.ok).toBe(false);
	});
});
