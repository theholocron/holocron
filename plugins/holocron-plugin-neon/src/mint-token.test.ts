import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

const SECRET = "napi_minted_secret";

function plugin(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	return { mint: createPlugin({ projectId: "p", cliToken: "bootstrap", fetch }).mintToken, calls };
}

describe("mintToken (neon)", () => {
	it("makes a key and says it cannot be scoped or expire", async () => {
		const { mint, calls } = plugin([{ body: { id: 7, key: SECRET } }]);
		const made = await mint({ name: "holocron-neon-dev", layer: "dev" });
		expect(made).toMatchObject({ value: SECRET, envName: "HOLOCRON_NEON_API_KEY", id: "7" });
		expect(made).not.toHaveProperty("expiresAt");
		expect(made.notes.join(" ")).toContain("cannot limit an API key");
		expect(calls[0]?.url).toContain("/api_keys");
		expect(calls[0]?.body).toEqual({ key_name: "holocron-neon-dev" });
	});

	it("leaves out an id Neon did not give", async () => {
		const { mint } = plugin([{ body: { key: SECRET } }]);
		expect(await mint({ name: "n", layer: "local" })).not.toHaveProperty("id");
	});

	it("refuses a layer the plugin declares no token for, before calling Neon", async () => {
		const { mint, calls } = plugin([]);
		await expect(mint({ name: "n", layer: "prod" })).rejects.toThrow(/not declared for `prod`/);
		expect(calls).toHaveLength(0);
	});

	it("fails when Neon returns no value", async () => {
		const { mint } = plugin([{ body: { id: 1 } }]);
		await expect(mint({ name: "n", layer: "dev" })).rejects.toThrow(/returned no value/);
	});
});
