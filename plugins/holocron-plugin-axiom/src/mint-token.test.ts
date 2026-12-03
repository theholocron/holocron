import { AuthError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

const SECRET = "xaat-minted-secret";
const PERSONAL = "xapt-personal";
const ENV = { HOLOCRON_AXIOM_PERSONAL_TOKEN: PERSONAL, HOLOCRON_AXIOM_ORG: "acme-1a2b" };
const NOW = () => new Date("2026-11-29T00:00:00.000Z");

function plugin(
	responses: Parameters<typeof stubFetch>[0],
	over: { env?: Record<string, string>; dataset?: string | null } = {}
) {
	const { fetch, calls } = stubFetch(responses);
	const dataset = over.dataset === null ? undefined : (over.dataset ?? "holocron");
	const made = createPlugin({
		cliToken: "dataset-token",
		...(dataset ? { dataset } : {}),
		env: over.env ?? ENV,
		fetch,
	});
	return { mint: made.mintToken, calls };
}

describe("mintToken (axiom)", () => {
	it("makes a dataset-scoped token with the personal token and org id, and returns the value once", async () => {
		const { mint, calls } = plugin([
			{ body: { id: "t1", name: "n", token: SECRET, expiresAt: "2027-02-27T00:00:00Z" } },
		]);
		const made = await mint({ name: "holocron-axiom-ci", layer: "ci", now: NOW });
		expect(made).toMatchObject({
			value: SECRET,
			envName: "HOLOCRON_AXIOM_TOKEN",
			id: "t1",
			expiresAt: "2027-02-27T00:00:00Z",
		});
		expect(calls[0]?.url).toContain("/v2/tokens");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.headers.authorization).toBe(`Bearer ${PERSONAL}`);
		expect(calls[0]?.headers["x-axiom-org-id"]).toBe("acme-1a2b");
		expect(calls[0]?.body).toEqual({
			name: "holocron-axiom-ci",
			description: "Made by holocron for the ci layer",
			expiresAt: "2027-02-27T00:00:00.000Z",
			datasetCapabilities: { holocron: { ingest: { Access: "allow", Actions: ["create"] } } },
		});
		expect((calls[0]?.body as Record<string, unknown>).orgCapabilities).toBeUndefined();
		const notes = made.notes.join(" ");
		expect(notes).toContain("`holocron` dataset only");
		expect(notes).toContain("read");
		expect(JSON.stringify(made.notes)).not.toContain(SECRET);
	});

	it("uses the expiry the caller gives and leaves out an expiry Axiom did not return", async () => {
		const { mint, calls } = plugin([{ body: { id: "t1", name: "n", token: SECRET } }]);
		const made = await mint({ name: "n", layer: "dev", expiresInDays: 1, now: NOW });
		expect((calls[0]?.body as { expiresAt: string }).expiresAt).toBe("2026-11-30T00:00:00.000Z");
		expect(made).not.toHaveProperty("expiresAt");
	});

	it("refuses a layer with no declared permissions, before any call", async () => {
		const { mint, calls } = plugin([]);
		await expect(mint({ name: "n", layer: "test" as never })).rejects.toThrow(/declares no permissions/);
		expect(calls).toHaveLength(0);
	});

	it("refuses with no dataset, before any call", async () => {
		const { mint, calls } = plugin([], { dataset: null });
		await expect(mint({ name: "n", layer: "ci" })).rejects.toThrow(/dataset is required/);
		expect(calls).toHaveLength(0);
	});

	it("refuses with no org id, before any call", async () => {
		const { mint, calls } = plugin([], { env: { HOLOCRON_AXIOM_PERSONAL_TOKEN: PERSONAL } });
		await expect(mint({ name: "n", layer: "ci" })).rejects.toThrow(/organization id is required/);
		expect(calls).toHaveLength(0);
	});

	it("refuses with no personal token, before any call, and never falls back to the dataset token", async () => {
		const { mint, calls } = plugin([], { env: { HOLOCRON_AXIOM_ORG: "acme-1a2b", HOLOCRON_AXIOM_TOKEN: "api" } });
		await expect(mint({ name: "n", layer: "ci" })).rejects.toBeInstanceOf(AuthError);
		expect(calls).toHaveLength(0);
	});

	it("fails when Axiom returns no value", async () => {
		const { mint } = plugin([{ body: { id: "t1", name: "n" } }]);
		await expect(mint({ name: "n", layer: "ci" })).rejects.toThrow(/returned no value/);
	});
});
