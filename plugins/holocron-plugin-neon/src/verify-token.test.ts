import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { verifyToken } from "./verify-token.js";

describe("verifyToken", () => {
	it("returns ok with the user email when /users/me returns 200", async () => {
		const stub = stubFetch([{ status: 200, body: { email: "c@example.com", login: "cnewton" } }]);
		const result = await verifyToken("pat-abc", { fetch: stub.fetch });
		expect(result.ok).toBe(true);
		expect((result as { ok: boolean; subject?: string; message?: string }).subject).toMatch(/user @ c@example.com/);
		expect(stub.calls[0]?.url).toMatch(/\/users\/me/);
	});

	it("falls back to login when email is absent", async () => {
		const stub = stubFetch([{ status: 200, body: { login: "cnewton" } }]);
		const result = await verifyToken("pat-abc", { fetch: stub.fetch });
		expect(result.ok).toBe(true);
		expect((result as { ok: boolean; subject?: string; message?: string }).subject).toMatch(/user @ cnewton/);
	});

	it("falls back to 'unknown' when the body is empty", async () => {
		const stub = stubFetch([{ status: 200, body: {} }]);
		const result = await verifyToken("pat-abc", { fetch: stub.fetch });
		expect(result.ok).toBe(true);
		expect((result as { ok: boolean; subject?: string; message?: string }).subject).toMatch(/user @ unknown/);
	});

	it("returns ok:false with the error message on 401", async () => {
		const stub = stubFetch([{ status: 401, body: { message: "Unauthorized" } }]);
		const result = await verifyToken("bad", { fetch: stub.fetch });
		expect(result.ok).toBe(false);
		expect((result as { ok: boolean; subject?: string; message?: string }).message).toMatch(/→ 401/);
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
		const stub = stubFetch([{ status: 200, body: { email: "x@y.com" } }]);
		await verifyToken("t", { fetch: stub.fetch, baseUrl: "https://console.neon.example/api/v2" });
		expect(stub.calls[0]?.url).toMatch(/^https:\/\/console\.neon\.example\/api\/v2\/users\/me/);
	});

	describe("organization and project-scoped keys (users/me is 404)", () => {
		it("a project-scoped key passes through GET /projects/{projectId} and names the project", async () => {
			const stub = stubFetch([
				{ status: 404, body: {} },
				{ status: 200, body: { project: { id: "proj-1", name: "app" } } },
			]);
			const result = await verifyToken("pk", { fetch: stub.fetch, projectId: "proj-1" });
			expect(result.ok).toBe(true);
			expect((result as { subject?: string }).subject).toBe("project @ proj-1 (app)");
			expect(stub.calls[1]?.url).toMatch(/\/projects\/proj-1$/);
		});

		it("names a project-scoped key by the bound id when the project has no name or the body is empty", async () => {
			const unnamed = stubFetch([
				{ status: 404, body: {} },
				{ status: 200, body: { project: { id: "proj-1" } } },
			]);
			const one = await verifyToken("pk", { fetch: unnamed.fetch, projectId: "proj-1" });
			expect((one as { subject?: string }).subject).toBe("project @ proj-1");
			const empty = stubFetch([
				{ status: 404, body: {} },
				{ status: 200, body: {} },
			]);
			const two = await verifyToken("pk", { fetch: empty.fetch, projectId: "proj-1" });
			expect((two as { subject?: string }).subject).toBe("project @ proj-1");
		});

		it("an organization key passes through GET /projects when the project read fails", async () => {
			const stub = stubFetch([
				{ status: 404, body: {} },
				{ status: 403, body: {} },
				{ status: 200, body: { projects: [{ id: "p1", org_id: "org-abc" }] } },
			]);
			const result = await verifyToken("ok", { fetch: stub.fetch, projectId: "proj-1" });
			expect(result.ok).toBe(true);
			expect((result as { subject?: string }).subject).toBe("organization @ org-abc");
			expect(stub.calls[2]?.url).toMatch(/\/projects\?limit=1$/);
		});

		it("an organization key with no project bound goes straight to GET /projects", async () => {
			const stub = stubFetch([
				{ status: 404, body: {} },
				{ status: 200, body: { projects: [{ id: "p1", org_id: "org-abc" }] } },
			]);
			const result = await verifyToken("ok", { fetch: stub.fetch });
			expect((result as { subject?: string }).subject).toBe("organization @ org-abc");
			expect(stub.calls).toHaveLength(2);
		});

		it("accepts an organization key whose organization has no projects", async () => {
			const stub = stubFetch([
				{ status: 404, body: {} },
				{ status: 200, body: { projects: [] } },
			]);
			const result = await verifyToken("ok", { fetch: stub.fetch });
			expect(result.ok).toBe(true);
			expect((result as { subject?: string }).subject).toMatch(/^organization key/);
		});

		it("keeps the users/me message when every fallback fails", async () => {
			const stub = stubFetch([
				{ status: 404, body: {} },
				{ status: 403, body: {} },
				{ status: 403, body: {} },
			]);
			const result = await verifyToken("odd", { fetch: stub.fetch, projectId: "proj-1" });
			expect(result.ok).toBe(false);
			expect((result as { message?: string }).message).toMatch(/users\/me → 404/);
		});

		it("does not fall back on 401 or 403", async () => {
			const stub = stubFetch([{ status: 403, body: { message: "forbidden" } }]);
			const result = await verifyToken("bad", { fetch: stub.fetch, projectId: "proj-1" });
			expect(result.ok).toBe(false);
			expect((result as { message?: string }).message).toMatch(/→ 403/);
			expect(stub.calls).toHaveLength(1);
		});
	});
});
