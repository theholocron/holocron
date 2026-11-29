import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createNeonClient } from "../index.js";

describe("apiKeys.create", () => {
	it("POST /api_keys with the key name", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: 7, key: "napi_new", name: "ci" } }]);
		const result = await createNeonClient({ token: "t", fetch }).apiKeys.create("ci");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/api_keys");
		expect(calls[0]?.body).toEqual({ key_name: "ci" });
		expect(result.key).toBe("napi_new");
	});
});
