import { describe, expect, it } from "vitest";

import { stubFetch } from "../__tests__/helpers";
import { ProviderApiError } from "../domain/errors";
import { HttpRegistryProvider } from "./http-registry";

const make = (responses: Parameters<typeof stubFetch>[0], baseUrl = "https://api.test/v1") => {
	const stub = stubFetch(responses);
	return { stub, provider: new HttpRegistryProvider({ token: "tok", baseUrl, fetch: stub.fetch }) };
};

describe("HttpRegistryProvider", () => {
	it("gets an item, sending the bearer token", async () => {
		const { stub, provider } = make([{ body: { id: "i1", name: "a b", extra: true } }]);
		expect(await provider.getItem("a b")).toEqual({ id: "i1", name: "a b" });
		expect(stub.calls[0]).toMatchObject({ url: "https://api.test/v1/items/a%20b", method: "GET" });
		expect(stub.calls[0]?.headers["Authorization"]).toBe("Bearer tok");
	});

	it("resolves null for a 404 and rethrows any other error", async () => {
		expect(await make([{ status: 404, body: "no" }]).provider.getItem("a")).toBeNull();
		await expect(make([{ status: 500, body: "boom" }]).provider.getItem("a")).rejects.toMatchObject({
			provider: "example",
			status: 500,
			body: "boom",
		});
	});

	it("creates an item with a JSON body", async () => {
		const { stub, provider } = make([{ status: 201, body: { id: "i2", name: "a" } }]);
		expect(await provider.createItem("a")).toEqual({ id: "i2", name: "a" });
		expect(stub.calls[0]).toMatchObject({ url: "https://api.test/v1/items", method: "POST", body: { name: "a" } });
	});

	it("surfaces a 409 as a ProviderApiError the caller can treat as success", async () => {
		const { provider } = make([{ status: 409, body: "exists" }]);
		await expect(provider.createItem("a")).rejects.toMatchObject({ status: 409 });
	});

	it("turns a network failure into a status-0 ProviderApiError", async () => {
		const provider = new HttpRegistryProvider({
			token: "t",
			fetch: (async () => {
				throw new TypeError("offline");
			}) as typeof fetch,
		});
		const error = await provider.getItem("a").catch((e: unknown) => e);
		expect(error).toBeInstanceOf(ProviderApiError);
		expect(error).toMatchObject({ status: 0 });
		expect((error as Error).message).toMatch(/api\.example\.com.*TypeError: offline/);
		await expect(
			new HttpRegistryProvider({ token: "t", fetch: (async () => Promise.reject("x")) as typeof fetch }).getItem(
				"a"
			)
		).rejects.toMatchObject({ status: 0 });
	});
});
