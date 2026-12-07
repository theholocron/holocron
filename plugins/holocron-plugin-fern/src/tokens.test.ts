import { describe, expect, it } from "vitest";

import { tokens } from "./index.js";

describe("the plugin's tokens export", () => {
	it("lists each token the plugin resolves, with where it is looked up", () => {
		expect(tokens).toEqual([
			{
				envName: "HOLOCRON_FERN_TOKEN",
				vendorEnvName: "FERN_TOKEN",
				keyringKey: "fern",
				// CI only: a copy in any other layer fails `doctor tokens` (#2825).
				expect: { layers: ["ci"], forbiddenLayers: ["local", "dev", "prod", "preview", "agent"] },
			},
		]);
	});
});
