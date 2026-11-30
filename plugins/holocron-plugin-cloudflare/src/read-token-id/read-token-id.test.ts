import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { cfOk } from "../helpers.js";
import { createPlugin } from "../index.js";

const failure = (status: number) => ({ status, body: { success: false, errors: [{ code: 1 }], result: null } });

function plugin(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { read: createPlugin({ cliToken: "caller", fetch, env: {} }).readTokenId, calls };
}

describe("readTokenId (cloudflare)", () => {
	it("returns the id /user/tokens/verify gives for the token in use", async () => {
		const { read, calls } = plugin([cfOk({ id: "tok-abc", status: "active" })]);
		expect(await read()).toBe("tok-abc");
		expect(calls[0]?.url).toContain("/user/tokens/verify");
	});

	it("is undefined when Cloudflare names no id", async () => {
		const { read } = plugin([cfOk({ id: "", status: "active" })]);
		expect(await read()).toBeUndefined();
	});

	it.each([401, 403])("is undefined for the %i an account or zone token gets", async (status) => {
		const { read } = plugin([failure(status)]);
		expect(await read()).toBeUndefined();
	});

	it("throws any other failure", async () => {
		const { read } = plugin([failure(500)]);
		await expect(read()).rejects.toThrow();
	});
});
