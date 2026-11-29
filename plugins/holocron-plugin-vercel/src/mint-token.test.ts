import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

const SECRET = "vc_minted_secret";
const now = () => new Date("2026-11-28T00:00:00Z");
const DAY = 86_400_000;

function plugin(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { mint: createPlugin({ cliToken: "bootstrap", fetch }).mintToken, calls };
}

describe("mintToken (vercel)", () => {
	it("makes a token that expires after the declared rotation, and says it cannot be scoped", async () => {
		const { mint, calls } = plugin([{ body: { token: { id: "tok_7" }, bearerToken: SECRET } }]);
		const made = await mint({ name: "holocron-vercel-ci", layer: "ci", now });
		expect(made).toMatchObject({ value: SECRET, envName: "HOLOCRON_VERCEL_TOKEN", id: "tok_7" });
		expect(made.expiresAt).toBe(new Date(now().getTime() + 90 * DAY).toISOString());
		expect(made.notes[0]).toContain("cannot limit an account token by permission");
		expect(calls[0]?.body).toEqual({ name: "holocron-vercel-ci", expiresAt: now().getTime() + 90 * DAY });
	});

	it("takes the lifetime the caller asks for, and leaves out an id Vercel did not give", async () => {
		const { mint, calls } = plugin([{ body: { bearerToken: SECRET } }]);
		const made = await mint({ name: "n", layer: "dev", expiresInDays: 7, now });
		expect(made).not.toHaveProperty("id");
		expect(calls[0]?.body).toMatchObject({ expiresAt: now().getTime() + 7 * DAY });
	});

	it("refuses a layer the plugin declares no token for, before calling Vercel", async () => {
		const { mint, calls } = plugin([]);
		await expect(mint({ name: "n", layer: "prod", now })).rejects.toThrow(/not declared for `prod`/);
		expect(calls).toHaveLength(0);
	});

	it("fails when Vercel returns no value", async () => {
		const { mint } = plugin([{ body: { token: { id: "tok_8" } } }]);
		await expect(mint({ name: "n", layer: "ci", now })).rejects.toThrow(/returned no value/);
	});

	it("uses the real clock when none is given", async () => {
		const { mint, calls } = plugin([{ body: { bearerToken: SECRET } }]);
		await mint({ name: "n", layer: "ci" });
		expect((calls[0]?.body as { expiresAt: number }).expiresAt).toBeGreaterThan(Date.now());
	});
});
