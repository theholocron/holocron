import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { fetchSpecToFile } from "./fetch-spec-to-file.js";

const URL_ = "https://api.example.test/v1/openapi.json";

function respond(body: string, init: { status?: number; contentType?: string } = {}): Response {
	return new Response(body, {
		status: init.status ?? 200,
		statusText: init.status === 502 ? "Bad Gateway" : "OK",
		headers: { "content-type": init.contentType ?? "application/json" },
	});
}

describe("fetchSpecToFile", () => {
	it("writes the parsed spec, re-serialised, and cleans it up", async () => {
		const fetchStub = vi.fn(async () => respond('{ "openapi": "3.1.0",\n "paths": {} }'));
		const spec = await fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} });

		// Re-serialised from the parsed object, not the raw response text.
		expect(readFileSync(spec.path, "utf-8")).toBe('{"openapi":"3.1.0","paths":{}}');
		expect(fetchStub).toHaveBeenCalledWith(URL_, {
			headers: { accept: "application/json" },
			redirect: "error",
		});

		spec.cleanup();
		expect(existsSync(spec.path)).toBe(false);
		// A second cleanup (the file is already gone) does not throw.
		expect(() => spec.cleanup()).not.toThrow();
	});

	it("writes to a fresh temporary directory under a literal file name", async () => {
		const fetchStub = vi.fn(async () => respond("{}"));
		const spec = await fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} });
		expect(basename(spec.path)).toBe("openapi.json");
		expect(dirname(spec.path).startsWith(join(tmpdir(), "holocron-spec-lint-"))).toBe(true);
		spec.cleanup();
	});

	it("sends the Vercel protection bypass header when the secret is set", async () => {
		const fetchStub = vi.fn(async () => respond("{}"));
		const spec = await fetchSpecToFile(URL_, {
			fetch: fetchStub as unknown as typeof fetch,
			env: { VERCEL_AUTOMATION_BYPASS_SECRET: "s3cret" },
		});
		expect(fetchStub).toHaveBeenCalledWith(
			URL_,
			expect.objectContaining({ headers: { accept: "application/json", "x-vercel-protection-bypass": "s3cret" } })
		);
		spec.cleanup();
	});

	it("falls back to the process environment and the global fetch", async () => {
		const original = globalThis.fetch;
		const stub = vi.fn(async () => respond("{}"));
		globalThis.fetch = stub as unknown as typeof fetch;
		try {
			const spec = await fetchSpecToFile(URL_);
			expect(stub).toHaveBeenCalledTimes(1);
			spec.cleanup();
		} finally {
			globalThis.fetch = original;
		}
	});

	it("explains a failed request and names the bypass secret", async () => {
		const fetchStub = vi.fn(async () => {
			throw new TypeError("redirect mode is set to error");
		});
		const err = await fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} }).catch(
			(e: unknown) => e
		);
		expect((err as Error).message).toMatch(
			/Failed to fetch .*redirect mode is set to error.*VERCEL_AUTOMATION_BYPASS_SECRET/
		);
		expect((err as Error).cause).toBeInstanceOf(TypeError);
	});

	it("explains a request that throws something that is not an Error", async () => {
		const fetchStub = vi.fn(async () => {
			throw "offline";
		});
		const err = await fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} }).catch(
			(e: unknown) => e
		);
		expect((err as Error).message).toMatch(/Failed to fetch .*: offline\./);
	});

	it("reports a non-2xx status", async () => {
		const fetchStub = vi.fn(async () => respond("nope", { status: 502 }));
		await expect(fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} })).rejects.toThrow(
			/Failed to fetch .*: 502 Bad Gateway/
		);
	});

	it("refuses a response that is not JSON (the SSO interstitial)", async () => {
		const fetchStub = vi.fn(async () => respond("<html></html>", { contentType: "text/html" }));
		await expect(fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} })).rejects.toThrow(
			/Expected JSON spec .*"text\/html".*SSO interstitial/
		);
	});

	it("accepts a +json content type", async () => {
		const fetchStub = vi.fn(async () => respond("{}", { contentType: "application/vnd.oai.openapi+json" }));
		const spec = await fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} });
		expect(readFileSync(spec.path, "utf-8")).toBe("{}");
		spec.cleanup();
	});

	it("treats a missing content type as not JSON", async () => {
		// A real Response always gets a type from its body, so stub one that has no header at all.
		const noHeader = { ok: true, headers: { get: () => null }, text: async () => "{}" };
		const fetchStub = vi.fn(async () => noHeader);
		await expect(fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} })).rejects.toThrow(
			/got Content-Type ""/
		);
	});

	it("refuses a body that does not parse", async () => {
		const fetchStub = vi.fn(async () => respond("{ not json"));
		const err = await fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} }).catch(
			(e: unknown) => e
		);
		expect((err as Error).message).toMatch(/did not parse as JSON/);
		expect((err as Error).cause).toBeInstanceOf(SyntaxError);
	});

	it("ignores a file that cleanup cannot delete", async () => {
		const fetchStub = vi.fn(async () => respond("{}"));
		const spec = await fetchSpecToFile(URL_, { fetch: fetchStub as unknown as typeof fetch, env: {} });
		unlinkSync(spec.path);
		expect(() => spec.cleanup()).not.toThrow();
	});
});
