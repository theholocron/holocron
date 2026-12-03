import type { Cache, CacheTokenCheck } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { NO_TEAM } from "./capabilities/cache.js";
import { verifyToken } from "./verify-token.js";

const cacheOf = (check: CacheTokenCheck) => ({ checkToken: async () => check }) as unknown as Cache;

describe("verifyToken", () => {
	it("names the team and the cache state", async () => {
		const result = await verifyToken(cacheOf({ ok: true, status: "enabled" }), () => "acme");
		expect(result).toEqual({ ok: true, subject: "team acme: remote cache enabled" });
	});

	it("says when the token is read only", async () => {
		const result = await verifyToken(cacheOf({ ok: true, status: "enabled", readOnly: true }), () => "acme");
		expect(result).toEqual({ ok: true, subject: "team acme: remote cache enabled (read only)" });
	});

	it("fails with the check's reason, naming HOLOCRON_TURBO_TEAM for a token with no team", async () => {
		const result = await verifyToken(cacheOf({ ok: false, problem: "team", reason: NO_TEAM }), () => undefined);
		expect(result).toEqual({ ok: false, message: NO_TEAM });
		expect(NO_TEAM).toContain("HOLOCRON_TURBO_TEAM");
	});
});
