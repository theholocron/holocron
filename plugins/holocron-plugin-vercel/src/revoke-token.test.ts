import { ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

const own = { body: { token: { id: "tok_own" } } };

function plugin(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { revoke: createPlugin({ cliToken: "caller", fetch }).revokeToken, calls };
}

describe("revokeToken (vercel)", () => {
	it("deletes the token and says what stops working", async () => {
		const { revoke, calls } = plugin([own, { body: { tokenId: "tok_old" } }]);
		const result = await revoke({ id: "tok_old" });
		expect(result.revoked).toBe(true);
		expect(result.notes[0]).toContain("sync secrets");
		expect(calls[1]?.method).toBe("DELETE");
		expect(calls[1]?.url).toContain("/v3/user/tokens/tok_old");
		expect(JSON.stringify(result)).not.toContain("caller");
	});

	it("reports a token Vercel does not have as not revoked", async () => {
		const { revoke } = plugin([own, { status: 404, body: { error: { code: "not_found" } } }]);
		const result = await revoke({ id: "tok_gone" });
		expect(result.revoked).toBe(false);
		expect(result.notes[0]).toContain("already deleted");
	});

	it("throws when Vercel refuses", async () => {
		const { revoke } = plugin([own, { status: 403, body: { error: { code: "forbidden" } } }]);
		const err = await revoke({ id: "tok_x" }).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(403);
	});

	it("throws an error that is not an API error as it is", async () => {
		const fail = (() => Promise.reject(new Error("offline"))) as unknown as typeof fetch;
		const first = stubFetch([own]).fetch;
		let n = 0;
		const mixed = ((...args: Parameters<typeof fetch>) =>
			n++ === 0 ? first(...args) : fail(...args)) as typeof fetch;
		const err = await createPlugin({ cliToken: "caller", fetch: mixed })
			.revokeToken({ id: "tok_x" })
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(Error);
		expect(err).not.toMatchObject({ status: 404 });
	});

	it("refuses the id of the token the call is made with, and deletes nothing", async () => {
		const { revoke, calls } = plugin([own]);
		await expect(revoke({ id: "tok_own" })).rejects.toThrow(/lock the run out/);
		expect(calls).toHaveLength(1);
	});

	it("refuses the word current without calling Vercel", async () => {
		const { revoke, calls } = plugin([]);
		await expect(revoke({ id: "Current" })).rejects.toThrow(/`current`/);
		expect(calls).toHaveLength(0);
	});

	it("deletes nothing when it cannot read its own token id", async () => {
		const failed = plugin([{ status: 500, body: {} }]);
		await expect(failed.revoke({ id: "tok_x" })).rejects.toThrow(/cannot tell which token/);
		expect(failed.calls).toHaveLength(1);
		const empty = plugin([{ body: {} }]);
		await expect(empty.revoke({ id: "tok_x" })).rejects.toThrow(/cannot tell which token/);
		expect(empty.calls).toHaveLength(1);
	});

	it("puts the id in the path only encoded", async () => {
		const { revoke, calls } = plugin([own, { body: {} }]);
		await revoke({ id: "a/b?c" });
		expect(calls[1]?.url).toContain("/v3/user/tokens/a%2Fb%3Fc");
	});
});
