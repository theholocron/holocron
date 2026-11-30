import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

function plugin(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { revoke: createPlugin({ cliToken: "napi_in_use", fetch }).revokeToken, calls };
}

describe("revokeToken (neon)", () => {
	it("deletes the key and says it cannot tell which key is in use", async () => {
		const { revoke, calls } = plugin([{ body: { id: 7, revoked: true } }]);
		const result = await revoke({ id: "7" });
		expect(result.revoked).toBe(true);
		expect(result.notes.join(" ")).toContain("cannot say which key");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toContain("/api_keys/7");
	});

	it("encodes the id in the path", async () => {
		const { revoke, calls } = plugin([{ body: { revoked: true } }]);
		await revoke({ id: "a:b" });
		expect(calls[0]?.url).toContain("/api_keys/a%3Ab");
	});

	it("reports a key Neon does not have as already gone", async () => {
		const { revoke } = plugin([{ status: 404, text: "not found" }]);
		const result = await revoke({ id: "9" });
		expect(result.revoked).toBe(false);
		expect(result.notes[0]).toContain("no API key 9");
	});

	it("throws when Neon refuses", async () => {
		const { revoke } = plugin([{ status: 403, text: "forbidden" }]);
		await expect(revoke({ id: "9" })).rejects.toThrow(/403/);
	});
});
