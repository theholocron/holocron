import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { cfOk } from "../helpers.js";
import { createPlugin } from "../index.js";

const failure = (status: number) => ({ status, body: { success: false, errors: [{ code: 1 }], result: null } });

function plugin(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { revoke: createPlugin({ cliToken: "caller", fetch, env: {} }).revokeToken, calls };
}

describe("revokeToken (cloudflare)", () => {
	it("deletes the token and says what to do next", async () => {
		const { revoke, calls } = plugin([cfOk({ id: "me", status: "active" }), cfOk({ id: "old" })]);
		const done = await revoke({ id: "old" });
		expect(done.revoked).toBe(true);
		expect(done.notes[0]).toContain("sync secrets");
		expect(done.notes).toHaveLength(1);
		expect(calls[1]?.method).toBe("DELETE");
		expect(calls[1]?.url).toContain("/user/tokens/old");
	});

	it("puts the id in the path encoded", async () => {
		const { revoke, calls } = plugin([cfOk({ id: "me", status: "active" }), cfOk({ id: "a:b" })]);
		await revoke({ id: "a:b" });
		expect(calls[1]?.url).toContain("/user/tokens/a%3Ab");
	});

	it("refuses the id of the token the call is made with, before deleting", async () => {
		const { revoke, calls } = plugin([cfOk({ id: "me", status: "active" })]);
		await expect(revoke({ id: "me" })).rejects.toThrow(/lock the run out/);
		expect(calls).toHaveLength(1);
	});

	it("deletes anyway when the token cannot say which it is, and says so", async () => {
		const { revoke } = plugin([failure(401), cfOk({ id: "old" })]);
		const done = await revoke({ id: "old" });
		expect(done.revoked).toBe(true);
		expect(done.notes.join(" ")).toContain("could not tell");
	});

	it("is not a failure when the token is already gone (404)", async () => {
		const { revoke } = plugin([cfOk({ id: "me", status: "active" }), failure(404)]);
		const done = await revoke({ id: "old" });
		expect(done.revoked).toBe(false);
		expect(done.notes[0]).toContain("nothing to delete");
	});

	it("throws when Cloudflare refuses (403)", async () => {
		const { revoke } = plugin([cfOk({ id: "me", status: "active" }), failure(403)]);
		await expect(revoke({ id: "old" })).rejects.toMatchObject({ status: 403 });
	});

	it("throws when there is no token", async () => {
		const revoke = createPlugin({ env: {}, keyring: () => null }).revokeToken;
		await expect(revoke({ id: "old" })).rejects.toThrow(/token/i);
	});
});
