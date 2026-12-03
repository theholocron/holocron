import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { verifyToken } from "./verify-token.js";

describe("verifyToken", () => {
	it("returns ok with the user email when /v2/user returns 200", async () => {
		const stub = stubFetch([{ status: 200, body: { user: { email: "c@example.com", username: "cnewton" } } }]);
		const result = await verifyToken("pat-abc", { fetch: stub.fetch });
		expect(result.ok).toBe(true);
		expect((result as { ok: boolean; subject?: string; message?: string }).subject).toMatch(/user @ c@example.com/);
		expect(stub.calls[0]?.url).toMatch(/\/v2\/user/);
	});

	it("falls back to username when email is absent", async () => {
		const stub = stubFetch([{ status: 200, body: { user: { username: "cnewton" } } }]);
		const result = await verifyToken("pat-abc", { fetch: stub.fetch });
		expect(result.ok).toBe(true);
		expect((result as { ok: boolean; subject?: string; message?: string }).subject).toMatch(/user @ cnewton/);
	});

	it("falls back to 'unknown' when the user body is empty", async () => {
		const stub = stubFetch([{ status: 200, body: { user: {} } }]);
		const result = await verifyToken("pat-abc", { fetch: stub.fetch });
		expect(result.ok).toBe(true);
		expect((result as { ok: boolean; subject?: string; message?: string }).subject).toMatch(/user @ unknown/);
	});

	it("returns ok:false with the error message on 401", async () => {
		const stub = stubFetch([{ status: 401, body: { error: { code: "forbidden" } } }]);
		const result = await verifyToken("bad", { fetch: stub.fetch });
		expect(result.ok).toBe(false);
		expect((result as { ok: boolean; subject?: string; message?: string }).message).toMatch(/→ 401/);
	});

	it.each([403, 404])("accepts a project-scoped token on %i by listing its projects", async (status) => {
		const stub = stubFetch([
			{ status, body: { error: { code: "not_found" } } },
			{ status: 200, body: { projects: [{ id: "p1" }, { id: "p2" }] } },
		]);
		const result = await verifyToken("scoped", { fetch: stub.fetch });
		expect(result.ok).toBe(true);
		expect((result as { ok: boolean; subject?: string; message?: string }).subject).toBe(
			"scoped token (2 projects)"
		);
		expect(stub.calls[1]?.url).toMatch(/\/v10\/projects/);
	});

	it("rejects a token whose project list is refused too, naming both calls", async () => {
		const stub = stubFetch([
			{ status: 404, body: { error: { code: "not_found" } } },
			{ status: 403, body: { error: { code: "forbidden" } } },
		]);
		const result = await verifyToken("scoped", { fetch: stub.fetch });
		expect(result.ok).toBe(false);
		const message = (result as { ok: boolean; subject?: string; message?: string }).message ?? "";
		expect(message).toMatch(/\/v2\/user → 404/);
		expect(message).toMatch(/projects list: .*→ 403/);
	});

	it("does not list projects after a 401", async () => {
		const stub = stubFetch([{ status: 401, body: { error: { code: "forbidden" } } }]);
		await verifyToken("bad", { fetch: stub.fetch });
		expect(stub.calls).toHaveLength(1);
	});

	it("returns ok:false when the network layer throws", async () => {
		const throwing: typeof fetch = async () => {
			throw new TypeError("network down");
		};
		const result = await verifyToken("t", { fetch: throwing });
		expect(result.ok).toBe(false);
		expect((result as { ok: boolean; subject?: string; message?: string }).message).toMatch(/network down/);
	});

	it("hits the configured base URL", async () => {
		const stub = stubFetch([{ status: 200, body: { user: { email: "x@y.com" } } }]);
		await verifyToken("t", { fetch: stub.fetch, baseUrl: "https://vercel.example.com" });
		expect(stub.calls[0]?.url).toMatch(/^https:\/\/vercel\.example\.com\/v2\/user/);
	});
});
