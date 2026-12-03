import { AuthError, ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

const PERSONAL = "xapt-personal";
const ENV = { HOLOCRON_AXIOM_PERSONAL_TOKEN: PERSONAL, HOLOCRON_AXIOM_ORG: "acme-1a2b" };

function plugin(responses: Parameters<typeof stubFetch>[0], env: Record<string, string> = ENV) {
	const { fetch, calls } = stubFetch(responses);
	const made = createPlugin({ cliToken: "dataset-token", dataset: "holocron", env, fetch });
	return { revoke: made.revokeToken, calls };
}

describe("revokeToken (axiom)", () => {
	it("deletes the token with the personal token and org id", async () => {
		const { revoke, calls } = plugin([{ status: 204 }]);
		const result = await revoke({ id: "t1" });
		expect(result.revoked).toBe(true);
		expect(result.notes.join(" ")).toContain("stops working");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toContain("/v2/tokens/t1");
		expect(calls[0]?.headers.authorization).toBe(`Bearer ${PERSONAL}`);
		expect(calls[0]?.headers["x-axiom-org-id"]).toBe("acme-1a2b");
	});

	it("reports a token Axiom does not have as already gone", async () => {
		const { revoke } = plugin([{ status: 404, body: { message: "not found" } }]);
		const result = await revoke({ id: "t1" });
		expect(result.revoked).toBe(false);
		expect(result.notes.join(" ")).toContain("t1");
	});

	it("throws when Axiom refuses", async () => {
		const { revoke } = plugin([{ status: 403, body: { message: "forbidden" } }]);
		const err = await revoke({ id: "t1" }).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(403);
	});

	it("throws what is not an API error", async () => {
		const made = createPlugin({ env: ENV, fetch: (() => Promise.reject(new Error("boom"))) as typeof fetch });
		const err = await made.revokeToken({ id: "t1" }).catch((e: unknown) => e);
		expect(err).not.toBeInstanceOf(AuthError);
		expect(err).toBeInstanceOf(Error);
	});

	it("encodes the id in the path", async () => {
		const { revoke, calls } = plugin([{ status: 204 }]);
		await revoke({ id: "a/b?c" });
		expect(calls[0]?.url).toContain("/v2/tokens/a%2Fb%3Fc");
	});

	it("refuses with no personal token, before any call", async () => {
		const { revoke, calls } = plugin([], { HOLOCRON_AXIOM_ORG: "acme-1a2b", HOLOCRON_AXIOM_TOKEN: "api" });
		await expect(revoke({ id: "t1" })).rejects.toBeInstanceOf(AuthError);
		expect(calls).toHaveLength(0);
	});

	it("refuses with no org id, before any call", async () => {
		const { revoke, calls } = plugin([], { HOLOCRON_AXIOM_PERSONAL_TOKEN: PERSONAL });
		await expect(revoke({ id: "t1" })).rejects.toThrow(/organization id is required/);
		expect(calls).toHaveLength(0);
	});
});
