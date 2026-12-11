import { describe, expect, it, vi } from "vitest";

import { checkHealth } from "./check-health.js";
import { BUILD_COMMIT, handleHealthRequest } from "./health.js";

const url = "https://sentinel.example.dev";
const answer =
	(body: unknown, status = 200) =>
	async () =>
		Response.json(body, { status });
const quick = { url, commit: "abc", attempts: 2, sleep: async () => {} };

describe("handleHealthRequest", () => {
	it("names the commit it was built from", async () => {
		const response = handleHealthRequest(new Request(`${url}/api/health`));

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ status: "ok", commit: BUILD_COMMIT });
	});

	it("answers only GET", () => {
		expect(handleHealthRequest(new Request(`${url}/api/health`, { method: "POST" })).status).toBe(405);
	});
});

describe("checkHealth", () => {
	it("uses the global fetch and a real wait when none is given", async () => {
		const fetch = vi
			.fn()
			.mockImplementationOnce(answer({}))
			.mockImplementationOnce(() => Promise.reject("offline"));
		vi.stubGlobal("fetch", fetch);

		const result = await checkHealth({ url, commit: "abc", attempts: 2, delayMs: 0 });
		vi.unstubAllGlobals();

		expect(result.ok).toBe(false);
		expect(result.message).toContain("offline");
		expect(fetch).toHaveBeenCalledTimes(2);
	});

	it("passes once the deployed commit is served", async () => {
		const fetch = vi
			.fn()
			.mockImplementationOnce(answer({ commit: "old" }))
			.mockImplementationOnce(answer({ commit: "abc" }));

		const result = await checkHealth({ ...quick, fetch });

		expect(result.ok).toBe(true);
		expect(fetch).toHaveBeenCalledTimes(2);
		expect(fetch.mock.calls[0]?.[0]).toBe(`${url}/api/health`);
	});

	it("fails when another commit is still served", async () => {
		const result = await checkHealth({ ...quick, fetch: answer({ commit: "old" }) });

		expect(result.ok).toBe(false);
		expect(result.message).toContain("it serves old, not abc");
	});

	it("fails when the build crashes", async () => {
		const result = await checkHealth({ ...quick, fetch: answer("FUNCTION_INVOCATION_FAILED", 500) });

		expect(result.ok).toBe(false);
		expect(result.message).toContain("HTTP 500");
	});

	it("fails when nothing answers", async () => {
		const result = await checkHealth({ ...quick, fetch: async () => Promise.reject(new Error("fetch failed")) });

		expect(result.ok).toBe(false);
		expect(result.message).toContain("fetch failed");
	});
});
