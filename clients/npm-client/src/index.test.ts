import { ProviderApiError } from "@theholocron/http-client";
import { stubFetch } from "@theholocron/http-client/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createNpmClient } from "./index.js";

const TOKEN = "npm-test-token";

describe("createNpmClient whoami", () => {
	it("asks /-/whoami with a Bearer authorization header", async () => {
		const { fetch, calls } = stubFetch([{ body: { username: "holocron-bot" } }]);
		const who = await createNpmClient({ token: TOKEN, fetch }).whoami();
		expect(who).toEqual({ username: "holocron-bot" });
		expect(calls[0]?.url).toBe("https://registry.npmjs.org/-/whoami");
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.headers.authorization).toBe(`Bearer ${TOKEN}`);
		expect(calls[0]?.headers.accept).toBe("application/json");
	});

	it("respects the baseUrl override", async () => {
		const { fetch, calls } = stubFetch([{ body: { username: "a" } }]);
		await createNpmClient({ token: TOKEN, baseUrl: "https://registry.test.invalid/", fetch }).whoami();
		expect(calls[0]?.url).toBe("https://registry.test.invalid/-/whoami");
	});

	it("rejects with a ProviderApiError carrying the status for a refused token", async () => {
		const { fetch } = stubFetch([{ status: 401, body: { error: "unauthorized" } }]);
		const err = await createNpmClient({ token: TOKEN, fetch })
			.whoami()
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(401);
		expect((err as ProviderApiError).message).not.toContain(TOKEN);
	});
});

describe("createNpmClient timeout", () => {
	/** A fetch whose connection stays open and says nothing until the request's signal aborts it. */
	const stalled: typeof fetch = (_input, init) =>
		new Promise((_resolve, reject) => {
			init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
		});

	it("gives up on a registry that never answers, for whoami and for a package lookup", async () => {
		const client = createNpmClient({ token: TOKEN, fetch: stalled, timeoutMs: 20 });
		await expect(client.whoami()).rejects.toBeDefined();
		await expect(client.packages.latestVersion("left-pad")).rejects.toBeDefined();
	});

	afterEach(() => vi.unstubAllGlobals());

	it("uses the global fetch when none is given", async () => {
		const { fetch, calls } = stubFetch([{ body: { username: "global" } }]);
		vi.stubGlobal("fetch", fetch);
		expect(await createNpmClient({ token: TOKEN }).whoami()).toEqual({ username: "global" });
		expect(calls[0]?.url).toBe("https://registry.npmjs.org/-/whoami");
	});

	it("gives every request a signal, with the default timeout when none is set", async () => {
		const seen: Array<AbortSignal | null | undefined> = [];
		const spy: typeof fetch = async (_input, init) => {
			seen.push(init?.signal);
			return new Response(JSON.stringify({ username: "a" }), { headers: { "content-type": "application/json" } });
		};
		await createNpmClient({ token: TOKEN, fetch: spy }).whoami();
		expect(seen[0]).toBeInstanceOf(AbortSignal);
		expect(seen[0]?.aborted).toBe(false);
	});
});

describe("createNpmClient packages.latestVersion", () => {
	it("reads dist-tags.latest and asks for the abbreviated document", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { name: "left-pad", "dist-tags": { latest: "1.3.0", next: "2.0.0" } } },
		]);
		const version = await createNpmClient({ token: TOKEN, fetch }).packages.latestVersion("left-pad");
		expect(version).toBe("1.3.0");
		expect(calls[0]?.url).toBe("https://registry.npmjs.org/left-pad");
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.headers.accept).toBe("application/vnd.npm.install-v1+json");
		expect(calls[0]?.headers.authorization).toBe(`Bearer ${TOKEN}`);
	});

	it("writes a scoped name as @scope%2Fname", async () => {
		const { fetch, calls } = stubFetch([{ body: { "dist-tags": { latest: "5.0.0-alpha.1" } } }]);
		const version = await createNpmClient({ token: TOKEN, fetch }).packages.latestVersion("@theholocron/cli");
		expect(version).toBe("5.0.0-alpha.1");
		expect(calls[0]?.url).toBe("https://registry.npmjs.org/@theholocron%2Fcli");
		expect(calls[0]?.method).toBe("GET");
	});

	it("encodes every slash of a name, not only the first", async () => {
		const { fetch, calls } = stubFetch([{ body: { "dist-tags": { latest: "1.0.0" } } }]);
		await createNpmClient({ token: TOKEN, fetch }).packages.latestVersion("@scope/a/b");
		expect(calls[0]?.url).toBe("https://registry.npmjs.org/@scope%2Fa%2Fb");
	});

	it("is undefined when the registry does not have the package (404)", async () => {
		const { fetch } = stubFetch([{ status: 404, body: { error: "Not found" } }]);
		expect(
			await createNpmClient({ token: TOKEN, fetch }).packages.latestVersion("@theholocron/nope")
		).toBeUndefined();
	});

	it("is undefined when the document has no dist-tags", async () => {
		const { fetch } = stubFetch([{ body: { name: "bare" } }]);
		expect(await createNpmClient({ token: TOKEN, fetch }).packages.latestVersion("bare")).toBeUndefined();
	});

	it("is undefined when the document has no latest tag", async () => {
		const { fetch } = stubFetch([{ body: { "dist-tags": { next: "2.0.0" } } }]);
		expect(await createNpmClient({ token: TOKEN, fetch }).packages.latestVersion("pre")).toBeUndefined();
	});

	it("rejects for any other failure", async () => {
		const { fetch } = stubFetch([{ status: 403, body: { error: "forbidden" } }]);
		const err = await createNpmClient({ token: TOKEN, fetch })
			.packages.latestVersion("private-thing")
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(403);
	});
});
